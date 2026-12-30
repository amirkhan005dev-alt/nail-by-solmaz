import { randomInt } from "node:crypto";

import {
  addDays,
  diffDays,
  formatDateFullFa,
  formatTimeFa,
  isValidDateString,
  tehranNowMinutes,
  tehranToday,
  weekdayOf,
} from "@/lib/datetime";
import type {
  Appointment,
  AppointmentStatus,
  BlockedSlot,
  DayAvailability,
  Holiday,
  PaymentRecord,
  SalonSettings,
  Service,
  ServiceCategory,
  TimeSlot,
  WorkingHour,
} from "@/features/booking/types";
import { getDb, getSettingNumber, transaction } from "./db.server";
import { notify } from "./notify.server";

interface ServiceRow {
  id: string;
  category_id: string | null;
  category_title: string | null;
  title: string;
  description: string;
  details: string;
  price: number;
  starts_from: number;
  duration_min: number;
  image: string;
  popular: number;
  active: number;
  sort_order: number;
}

interface AppointmentRow {
  id: number;
  reference: string;
  user_id: number;
  service_id: string;
  service_title: string;
  service_price: number;
  duration_min: number;
  date: string;
  start_min: number;
  end_min: number;
  status: AppointmentStatus;
  customer_name: string;
  customer_phone: string;
  notes: string;
  payment_status: Appointment["paymentStatus"];
  payment_amount: number;
  created_at: string;
  updated_at: string;
  cancelled_at: string | null;
  cancelled_by: string | null;
  user_phone?: string;
}

export function serializeService(row: ServiceRow): Service {
  let details: string[] = [];
  try {
    const parsed = JSON.parse(row.details);
    if (Array.isArray(parsed)) details = parsed.filter((item): item is string => typeof item === "string");
  } catch {
    details = [];
  }
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryTitle: row.category_title ?? "",
    title: row.title,
    description: row.description,
    details,
    price: row.price,
    startsFrom: Boolean(row.starts_from),
    durationMin: row.duration_min,
    image: row.image,
    popular: Boolean(row.popular),
    active: Boolean(row.active),
    sortOrder: row.sort_order,
  };
}

export function serializeAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    serviceId: row.service_id,
    serviceTitle: row.service_title,
    servicePrice: row.service_price,
    durationMin: row.duration_min,
    date: row.date,
    startMin: row.start_min,
    endMin: row.end_min,
    status: row.status,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    notes: row.notes,
    paymentStatus: row.payment_status,
    paymentAmount: row.payment_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    cancelledAt: row.cancelled_at,
    cancelledBy: row.cancelled_by,
    ...(row.user_phone ? { userPhone: row.user_phone } : {}),
  };
}

const SERVICE_SELECT = `SELECT s.*, c.title AS category_title FROM services s LEFT JOIN categories c ON c.id = s.category_id`;

export function listServices(options: { includeInactive?: boolean } = {}): Service[] {
  const where = options.includeInactive ? "" : "WHERE s.active = 1";
  const rows = getDb()
    .prepare(`${SERVICE_SELECT} ${where} ORDER BY s.sort_order, s.title`)
    .all() as unknown as ServiceRow[];
  return rows.map(serializeService);
}

export function getService(id: string): Service | null {
  const row = getDb().prepare(`${SERVICE_SELECT} WHERE s.id = ?`).get(id) as unknown as
    | ServiceRow
    | undefined;
  return row ? serializeService(row) : null;
}

export function listCategories(): ServiceCategory[] {
  const rows = getDb().prepare("SELECT id, title, sort_order FROM categories ORDER BY sort_order, title").all() as unknown as {
    id: string;
    title: string;
    sort_order: number;
  }[];
  return rows.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sort_order }));
}

export function listWorkingHours(): WorkingHour[] {
  const rows = getDb()
    .prepare("SELECT weekday, is_closed, open_min, close_min FROM working_hours ORDER BY weekday")
    .all() as unknown as { weekday: number; is_closed: number; open_min: number; close_min: number }[];
  return rows.map((row) => ({
    weekday: row.weekday,
    isClosed: Boolean(row.is_closed),
    openMin: row.open_min,
    closeMin: row.close_min,
  }));
}

export function listHolidays(from?: string, to?: string): Holiday[] {
  const db = getDb();
  const rows = (
    from && to
      ? db.prepare("SELECT date, reason FROM holidays WHERE date >= ? AND date <= ? ORDER BY date").all(from, to)
      : db.prepare("SELECT date, reason FROM holidays WHERE date >= ? ORDER BY date").all(tehranToday())
  ) as unknown as { date: string; reason: string }[];
  return rows.map((row) => ({ date: row.date, reason: row.reason }));
}

export function listBlockedSlots(from: string, to: string): BlockedSlot[] {
  const rows = getDb()
    .prepare("SELECT id, date, start_min, end_min, reason FROM blocked_slots WHERE date >= ? AND date <= ? ORDER BY date, start_min")
    .all(from, to) as unknown as { id: number; date: string; start_min: number; end_min: number; reason: string }[];
  return rows.map((row) => ({
    id: row.id,
    date: row.date,
    startMin: row.start_min,
    endMin: row.end_min,
    reason: row.reason,
  }));
}

export function getSalonSettings(): SalonSettings {
  return {
    slotStepMin: Math.max(5, getSettingNumber("slot_step_min") || 30),
    bookingWindowDays: Math.max(1, getSettingNumber("booking_window_days") || 60),
    minLeadMinutes: Math.max(0, getSettingNumber("min_lead_minutes") || 0),
    cancellationCutoffHours: Math.max(0, getSettingNumber("cancellation_cutoff_hours") || 0),
    rescheduleCutoffHours: Math.max(0, getSettingNumber("reschedule_cutoff_hours") || 0),
    depositPercent: Math.min(100, Math.max(0, getSettingNumber("deposit_percent") || 0)),
  };
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

interface BusyRow {
  id: number;
  start_min: number;
  end_min: number;
}

function busyForDay(date: string, excludeAppointmentId?: number): { busy: BusyRow[]; blocked: BusyRow[] } {
  const db = getDb();
  const appointments = db
    .prepare(
      "SELECT id, start_min, end_min FROM appointments WHERE date = ? AND status IN ('pending', 'confirmed')",
    )
    .all(date) as unknown as BusyRow[];
  const blocked = db
    .prepare("SELECT id, start_min, end_min FROM blocked_slots WHERE date = ?")
    .all(date) as unknown as BusyRow[];
  return {
    busy: appointments.filter((row) => row.id !== excludeAppointmentId),
    blocked,
  };
}

/** Availability for one date, computed from real working hours, holidays, blocks and appointments. */
export function availabilityForDate(
  date: string,
  durationMin: number,
  excludeAppointmentId?: number,
): DayAvailability {
  const settings = getSalonSettings();
  const today = tehranToday();
  const maxDate = addDays(today, settings.bookingWindowDays - 1);
  if (!isValidDateString(date)) return { date, open: false, reason: "تاریخ نامعتبر", slots: [] };
  if (date < today) return { date, open: false, reason: "تاریخ گذشته", slots: [] };
  if (date > maxDate) return { date, open: false, reason: "خارج از بازه رزرو", slots: [] };

  const hours = listWorkingHours().find((day) => day.weekday === weekdayOf(date));
  if (!hours || hours.isClosed) return { date, open: false, reason: "تعطیل", slots: [] };

  const holiday = getDb().prepare("SELECT reason FROM holidays WHERE date = ?").get(date) as
    | { reason: string }
    | undefined;
  if (holiday) return { date, open: false, reason: holiday.reason || "تعطیل رسمی", slots: [] };

  const { busy, blocked } = busyForDay(date, excludeAppointmentId);
  const earliest = date === today ? tehranNowMinutes() + settings.minLeadMinutes : 0;
  const slots: TimeSlot[] = [];
  for (let start = hours.openMin; start + durationMin <= hours.closeMin; start += settings.slotStepMin) {
    if (start < earliest) continue;
    const end = start + durationMin;
    if (blocked.some((row) => overlaps(start, end, row.start_min, row.end_min))) continue;
    if (busy.some((row) => overlaps(start, end, row.start_min, row.end_min))) continue;
    slots.push({ startMin: start, endMin: end });
  }
  return {
    date,
    open: slots.length > 0,
    reason: slots.length > 0 ? "" : "ظرفیت تکمیل",
    slots,
  };
}

/** Availability for every day of the booking window, for the date picker. */
export function availabilityRange(durationMin: number): DayAvailability[] {
  const settings = getSalonSettings();
  const today = tehranToday();
  const days: DayAvailability[] = [];
  for (let i = 0; i < settings.bookingWindowDays; i += 1) {
    days.push(availabilityForDate(addDays(today, i), durationMin));
  }
  return days;
}

function minutesBetween(date: string, startMin: number): number {
  const today = tehranToday();
  const dayDiff = startMin - tehranNowMinutes();
  return diffDays(today, date) * 1440 + dayDiff;
}

function generateReference(db: ReturnType<typeof getDb>): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 10; attempt += 1) {
    let code = "";
    for (let i = 0; i < 6; i += 1) code += alphabet[randomInt(0, alphabet.length)];
    const reference = `NB-${code}`;
    const exists = db.prepare("SELECT 1 FROM appointments WHERE reference = ?").get(reference);
    if (!exists) return reference;
  }
  throw new Error("Could not generate a booking reference");
}

export interface CreateAppointmentInput {
  userId: number;
  serviceId: string;
  date: string;
  startMin: number;
  customerName: string;
  customerPhone: string;
  notes: string;
}

export type CreateAppointmentResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; error: string };

export function createAppointment(input: CreateAppointmentInput): CreateAppointmentResult {
  if (!isValidDateString(input.date)) return { ok: false, error: "تاریخ انتخاب‌شده معتبر نیست." };
  if (!Number.isInteger(input.startMin) || input.startMin < 0 || input.startMin >= 1440)
    return { ok: false, error: "ساعت انتخاب‌شده معتبر نیست." };
  const name = input.customerName.trim();
  const notes = input.notes.trim().slice(0, 500);
  if (name.length < 2) return { ok: false, error: "نام و نام خانوادگی را کامل وارد کنید." };

  let appointment: Appointment;
  try {
    appointment = transaction((db) => {
      const serviceRow = db.prepare(`${SERVICE_SELECT} WHERE s.id = ?`).get(input.serviceId) as unknown as
        | ServiceRow
        | undefined;
      if (!serviceRow || !serviceRow.active) throw new BookingError("این خدمت در حال حاضر فعال نیست.");
      const service = serializeService(serviceRow);

      const availability = availabilityForDate(input.date, service.durationMin);
      const slot = availability.slots.find((item) => item.startMin === input.startMin);
      if (!slot) {
        const hoursRow = db.prepare("SELECT is_closed FROM working_hours WHERE weekday = ?").get(weekdayOf(input.date)) as
          | { is_closed: number }
          | undefined;
        const rawHours = hoursRow?.is_closed;
        throw new BookingError(
          rawHours === 1 || availability.reason === "تعطیل" || availability.reason === "تاریخ گذشته" || availability.reason === "خارج از بازه رزرو"
            ? "این روز قابل رزرو نیست."
            : "این ساعت دیگر آزاد نیست. لطفاً ساعت دیگری انتخاب کنید.",
        );
      }

      const now = new Date().toISOString();
      const reference = generateReference(db);
      const deposit = Math.round((service.price * getSalonSettings().depositPercent) / 100);
      const info = db
        .prepare(
          `INSERT INTO appointments (reference, user_id, service_id, service_title, service_price, duration_min, date, start_min, end_min, status, customer_name, customer_phone, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`,
        )
        .run(
          reference,
          input.userId,
          service.id,
          service.title,
          service.price,
          service.durationMin,
          input.date,
          slot.startMin,
          slot.endMin,
          name,
          input.customerPhone,
          notes,
          now,
          now,
        );
      const id = Number(info.lastInsertRowid);
      db.prepare(
        "INSERT INTO payments (appointment_id, amount, method, status, provider) VALUES (?, ?, 'onsite', 'unpaid', '')",
      ).run(id, deposit || service.price);
      const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as unknown as AppointmentRow;
      return serializeAppointment(row);
    });
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "ثبت نوبت با خطا روبه‌رو شد. لطفاً دوباره تلاش کنید." };
  }

  notify({
    appointmentId: appointment.id,
    userId: appointment.userId,
    type: "booking_created",
    recipient: appointment.customerPhone,
    subject: "ثبت درخواست نوبت",
    body: `نوبت شما برای ${appointment.serviceTitle} در ${formatDateFullFa(appointment.date)} ساعت ${formatTimeFa(appointment.startMin)} ثبت شد و در انتظار تأیید سالن است. کد پیگیری: ${appointment.reference}`,
  });
  return { ok: true, appointment };
}

class BookingError extends Error {}

export function cancelAppointment(
  reference: string,
  actor: { userId: number; isAdmin: boolean },
): { ok: true; appointment: Appointment } | { ok: false; error: string } {
  try {
    const appointment = transaction((db) => {
      const row = db.prepare("SELECT * FROM appointments WHERE reference = ?").get(reference) as unknown as
        | AppointmentRow
        | undefined;
      if (!row) throw new BookingError("نوبت پیدا نشد.");
      if (!actor.isAdmin && row.user_id !== actor.userId) throw new BookingError("دسترسی به این نوبت مجاز نیست.");
      if (row.status === "cancelled" || row.status === "rejected") throw new BookingError("این نوبت قبلاً لغو شده است.");
      if (row.status === "completed") throw new BookingError("نوبت انجام‌شده را نمی‌توان لغو کرد.");
      if (!actor.isAdmin) {
        const cutoff = getSalonSettings().cancellationCutoffHours * 60;
        if (minutesBetween(row.date, row.start_min) < cutoff) {
          throw new BookingError(
            `لغو نوبت تا ${getSalonSettings().cancellationCutoffHours} ساعت قبل از زمان نوبت ممکن است. لطفاً با سالن تماس بگیرید.`,
          );
        }
      }
      const now = new Date().toISOString();
      db.prepare(
        "UPDATE appointments SET status = 'cancelled', cancelled_at = ?, cancelled_by = ?, updated_at = ? WHERE id = ?",
      ).run(now, actor.isAdmin ? "admin" : "customer", now, row.id);
      db.prepare(
        "UPDATE payments SET status = CASE WHEN status = 'paid' THEN 'refunded' ELSE status END WHERE appointment_id = ?",
      ).run(row.id);
      return serializeAppointment(db.prepare("SELECT * FROM appointments WHERE id = ?").get(row.id) as unknown as AppointmentRow);
    });
    notify({
      appointmentId: appointment.id,
      userId: appointment.userId,
      type: "booking_cancelled",
      recipient: appointment.customerPhone,
      subject: "لغو نوبت",
      body: `نوبت ${appointment.reference} برای ${appointment.serviceTitle} در ${formatDateFullFa(appointment.date)} ساعت ${formatTimeFa(appointment.startMin)} لغو شد.`,
    });
    return { ok: true, appointment };
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "لغو نوبت با خطا روبه‌رو شد." };
  }
}

export function rescheduleAppointment(
  reference: string,
  date: string,
  startMin: number,
  actor: { userId: number; isAdmin: boolean },
): { ok: true; appointment: Appointment } | { ok: false; error: string } {
  if (!isValidDateString(date)) return { ok: false, error: "تاریخ انتخاب‌شده معتبر نیست." };
  try {
    const appointment = transaction((db) => {
      const row = db.prepare("SELECT * FROM appointments WHERE reference = ?").get(reference) as unknown as
        | AppointmentRow
        | undefined;
      if (!row) throw new BookingError("نوبت پیدا نشد.");
      if (!actor.isAdmin && row.user_id !== actor.userId) throw new BookingError("دسترسی به این نوبت مجاز نیست.");
      if (row.status !== "pending" && row.status !== "confirmed") {
        throw new BookingError("فقط نوبت‌های آینده را می‌توان جابه‌جا کرد.");
      }
      if (!actor.isAdmin) {
        const cutoff = getSalonSettings().rescheduleCutoffHours * 60;
        if (minutesBetween(row.date, row.start_min) < cutoff) {
          throw new BookingError(
            `جابه‌جایی نوبت تا ${getSalonSettings().rescheduleCutoffHours} ساعت قبل از زمان نوبت ممکن است. لطفاً با سالن تماس بگیرید.`,
          );
        }
      }
      if (row.date === date && row.start_min === startMin) {
        throw new BookingError("نوبت جدید با نوبت فعلی یکی است.");
      }
      const availability = availabilityForDate(date, row.duration_min, row.id);
      const slot = availability.slots.find((item) => item.startMin === startMin);
      if (!slot) throw new BookingError("این ساعت آزاد نیست. لطفاً زمان دیگری انتخاب کنید.");
      const now = new Date().toISOString();
      db.prepare("UPDATE appointments SET date = ?, start_min = ?, end_min = ?, updated_at = ? WHERE id = ?").run(
        date,
        slot.startMin,
        slot.endMin,
        now,
        row.id,
      );
      return serializeAppointment(db.prepare("SELECT * FROM appointments WHERE id = ?").get(row.id) as unknown as AppointmentRow);
    });
    notify({
      appointmentId: appointment.id,
      userId: appointment.userId,
      type: "booking_rescheduled",
      recipient: appointment.customerPhone,
      subject: "جابه‌جایی نوبت",
      body: `نوبت ${appointment.reference} به ${formatDateFullFa(appointment.date)} ساعت ${formatTimeFa(appointment.startMin)} جابه‌جا شد.`,
    });
    return { ok: true, appointment };
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "جابه‌جایی نوبت با خطا روبه‌رو شد." };
  }
}

export function listUserAppointments(userId: number): Appointment[] {
  const rows = getDb()
    .prepare("SELECT * FROM appointments WHERE user_id = ? ORDER BY date DESC, start_min DESC")
    .all(userId) as unknown as AppointmentRow[];
  return rows.map(serializeAppointment);
}

export function getAppointmentByReference(reference: string): Appointment | null {
  const row = getDb().prepare("SELECT * FROM appointments WHERE reference = ?").get(reference) as unknown as
    | AppointmentRow
    | undefined;
  return row ? serializeAppointment(row) : null;
}

export interface AdminAppointmentFilter {
  status?: AppointmentStatus | "all";
  from?: string;
  to?: string;
  limit?: number;
}

export function listAllAppointments(filter: AdminAppointmentFilter = {}): Appointment[] {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (filter.status && filter.status !== "all") {
    where.push("a.status = ?");
    params.push(filter.status);
  }
  if (filter.from) {
    where.push("a.date >= ?");
    params.push(filter.from);
  }
  if (filter.to) {
    where.push("a.date <= ?");
    params.push(filter.to);
  }
  const sql = `SELECT a.*, u.phone AS user_phone FROM appointments a JOIN users u ON u.id = a.user_id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY a.date DESC, a.start_min DESC LIMIT ?`;
  params.push(filter.limit ?? 200);
  const rows = getDb().prepare(sql).all(...params) as unknown as AppointmentRow[];
  return rows.map(serializeAppointment);
}

export function listAllBlockedSlots(from: string, to: string): BlockedSlot[] {
  return listBlockedSlots(from, to);
}

export function listPaymentsForAppointment(appointmentId: number): PaymentRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM payments WHERE appointment_id = ? ORDER BY id")
    .all(appointmentId) as unknown as {
    id: number;
    appointment_id: number;
    amount: number;
    method: string;
    status: PaymentRecord["status"];
    provider: string;
    provider_ref: string;
    created_at: string;
    paid_at: string | null;
  }[];
  return rows.map((row) => ({
    id: row.id,
    appointmentId: row.appointment_id,
    amount: row.amount,
    method: row.method,
    status: row.status,
    provider: row.provider,
    providerRef: row.provider_ref,
    createdAt: row.created_at,
    paidAt: row.paid_at,
  }));
}

export function queueReminderForAppointment(appointment: Appointment): void {
  notify({
    appointmentId: appointment.id,
    userId: appointment.userId,
    type: "booking_reminder",
    recipient: appointment.customerPhone,
    subject: "یادآوری نوبت",
    body: `یادآوری: نوبت شما برای ${appointment.serviceTitle} در ${formatDateFullFa(appointment.date)} ساعت ${formatTimeFa(appointment.startMin)} است. کد پیگیری: ${appointment.reference}`,
  });
}
