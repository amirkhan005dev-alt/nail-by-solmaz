import { formatDateFullFa, formatTimeFa, isValidDateString, tehranToday } from "@/lib/datetime";
import type {
  Appointment,
  AppointmentStatus,
  NotificationRecord,
  Service,
  ServiceCategory,
  WorkingHour,
} from "@/features/booking/types";
import {
  availabilityForDate,
  cancelAppointment,
  listPaymentsForAppointment,
  listServices,
  rescheduleAppointment,
  serializeAppointment,
} from "./booking.server";
import { getDb, getSettingNumber, setSetting, transaction } from "./db.server";
import { notify } from "./notify.server";

export interface Overview {
  today: string;
  todayCount: number;
  upcomingCount: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  paidRevenue: number;
  expectedRevenue: number;
  todayAppointments: Appointment[];
  pendingAppointments: Appointment[];
  recentNotifications: NotificationRecord[];
}

export function adminOverview(): Overview {
  const db = getDb();
  const today = tehranToday();
  const count = (sql: string, ...params: string[]): number =>
    (db.prepare(sql).get(...params) as { n: number }).n;

  return {
    today,
    todayCount: count("SELECT COUNT(*) AS n FROM appointments WHERE date = ? AND status NOT IN ('cancelled', 'rejected')", today),
    upcomingCount: count("SELECT COUNT(*) AS n FROM appointments WHERE date >= ? AND status IN ('pending', 'confirmed')", today),
    pendingCount: count("SELECT COUNT(*) AS n FROM appointments WHERE status = 'pending' AND date >= ?", today),
    confirmedCount: count("SELECT COUNT(*) AS n FROM appointments WHERE status = 'confirmed' AND date >= ?", today),
    completedCount: count("SELECT COUNT(*) AS n FROM appointments WHERE status = 'completed'"),
    cancelledCount: count("SELECT COUNT(*) AS n FROM appointments WHERE status IN ('cancelled', 'rejected')"),
    paidRevenue: count("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE status = 'paid'"),
    expectedRevenue: count(
      "SELECT COALESCE(SUM(service_price), 0) AS n FROM appointments WHERE date >= ? AND status IN ('pending', 'confirmed')",
      today,
    ),
    todayAppointments: listForRange(today, today),
    pendingAppointments: listPending(),
    recentNotifications: listNotifications(8),
  };
}

function listForRange(from: string, to: string): Appointment[] {
  const rows = getDb()
    .prepare(
      `SELECT a.*, u.phone AS user_phone FROM appointments a JOIN users u ON u.id = a.user_id
       WHERE a.date >= ? AND a.date <= ? ORDER BY a.date, a.start_min`,
    )
    .all(from, to) as unknown as Parameters<typeof serializeAppointment>[0][];
  return rows.map(serializeAppointment);
}

function listPending(): Appointment[] {
  const rows = getDb()
    .prepare(
      `SELECT a.*, u.phone AS user_phone FROM appointments a JOIN users u ON u.id = a.user_id
       WHERE a.status = 'pending' AND a.date >= ? ORDER BY a.date, a.start_min LIMIT 20`,
    )
    .all(tehranToday()) as unknown as Parameters<typeof serializeAppointment>[0][];
  return rows.map(serializeAppointment);
}

export function listNotifications(limit = 50): NotificationRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM notifications ORDER BY id DESC LIMIT ?")
    .all(limit) as unknown as {
    id: number;
    appointment_id: number | null;
    type: string;
    channel: string;
    recipient: string;
    subject: string;
    body: string;
    status: NotificationRecord["status"];
    error: string;
    created_at: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    appointmentId: row.appointment_id,
    type: row.type,
    channel: row.channel,
    recipient: row.recipient,
    subject: row.subject,
    body: row.body,
    status: row.status,
    error: row.error,
    createdAt: row.created_at,
  }));
}

export type AdminActionResult = { ok: true; appointment?: Appointment } | { ok: false; error: string };

export function updateAppointmentStatus(
  id: number,
  action: "confirm" | "reject" | "complete" | "cancel",
): AdminActionResult {
  try {
    const result = transaction((db) => {
      const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as unknown as
        | Parameters<typeof serializeAppointment>[0]
        | undefined;
      if (!row) throw new AdminError("نوبت پیدا نشد.");

      const now = new Date().toISOString();
      const set = (status: AppointmentStatus, extra?: () => void) => {
        db.prepare("UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?").run(status, now, row.id);
        extra?.();
      };

      if (action === "confirm") {
        if (row.status !== "pending") throw new AdminError("فقط نوبت در انتظار تأیید را می‌توان تأیید کرد.");
        set("confirmed");
      } else if (action === "reject") {
        if (row.status !== "pending") throw new AdminError("فقط نوبت در انتظار تأیید را می‌توان رد کرد.");
        set("rejected", () => {
          db.prepare("UPDATE appointments SET cancelled_at = ?, cancelled_by = 'admin' WHERE id = ?").run(now, row.id);
        });
      } else if (action === "complete") {
        if (row.status !== "confirmed" && row.status !== "pending") throw new AdminError("این نوبت قابل تکمیل نیست.");
        set("completed");
      } else {
        if (row.status === "cancelled" || row.status === "rejected") throw new AdminError("این نوبت قبلاً لغو شده است.");
        if (row.status === "completed") throw new AdminError("نوبت انجام‌شده را نمی‌توان لغو کرد.");
        set("cancelled", () => {
          db.prepare(
            "UPDATE appointments SET cancelled_at = ?, cancelled_by = 'admin', updated_at = ? WHERE id = ?",
          ).run(now, now, row.id);
          db.prepare("UPDATE payments SET status = CASE WHEN status = 'paid' THEN 'refunded' ELSE status END WHERE appointment_id = ?").run(row.id);
        });
      }
      const next = db.prepare("SELECT * FROM appointments WHERE id = ?").get(row.id) as unknown as Parameters<typeof serializeAppointment>[0];
      return serializeAppointment(next);
    });

    const type =
      action === "confirm"
        ? "booking_confirmed"
        : action === "reject"
          ? "booking_rejected"
          : action === "complete"
            ? "booking_completed"
            : "booking_cancelled";
    const subject =
      action === "confirm"
        ? "تأیید نوبت"
        : action === "reject"
          ? "رد درخواست نوبت"
          : action === "complete"
            ? "انجام نوبت"
            : "لغو نوبت توسط سالن";
    notify({
      appointmentId: result.id,
      userId: result.userId,
      type,
      recipient: result.customerPhone,
      subject,
      body: `نوبت ${result.reference} برای ${result.serviceTitle} در ${formatDateFullFa(result.date)} ساعت ${formatTimeFa(result.startMin)}: ${subject}.`,
    });
    return { ok: true, appointment: result };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "به‌روزرسانی نوبت با خطا روبه‌رو شد." };
  }
}

export function adminCancelAppointment(reference: string): AdminActionResult {
  return cancelAppointment(reference, { userId: 0, isAdmin: true });
}

export function adminReschedule(reference: string, date: string, startMin: number): AdminActionResult {
  return rescheduleAppointment(reference, date, startMin, { userId: 0, isAdmin: true });
}

class AdminError extends Error {}

export interface ServiceInput {
  id?: string;
  categoryId: string | null;
  title: string;
  description: string;
  details: string[];
  price: number;
  startsFrom: boolean;
  durationMin: number;
  image: string;
  popular: boolean;
  active: boolean;
}

function slugify(value: string): string {
  const base = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `service-${Date.now().toString(36)}`;
}

export function saveService(input: ServiceInput): { ok: true; service: Service } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 2) return { ok: false, error: "نام خدمت را وارد کنید." };
  if (!Number.isFinite(input.price) || input.price < 0) return { ok: false, error: "قیمت معتبر نیست." };
  if (!Number.isInteger(input.durationMin) || input.durationMin < 5 || input.durationMin > 600)
    return { ok: false, error: "مدت زمان باید بین ۵ تا ۶۰۰ دقیقه باشد." };
  const db = getDb();
  const details = JSON.stringify(input.details.map((item) => item.trim()).filter(Boolean).slice(0, 10));
  const image = input.image.trim();

  let id = input.id ?? "";
  if (input.id) {
    const exists = db.prepare("SELECT 1 FROM services WHERE id = ?").get(input.id);
    if (!exists) return { ok: false, error: "خدمت پیدا نشد." };
    db.prepare(
      `UPDATE services SET category_id = ?, title = ?, description = ?, details = ?, price = ?, starts_from = ?, duration_min = ?, image = ?, popular = ?, active = ? WHERE id = ?`,
    ).run(
      input.categoryId,
      title,
      input.description.trim(),
      details,
      Math.round(input.price),
      input.startsFrom ? 1 : 0,
      input.durationMin,
      image,
      input.popular ? 1 : 0,
      input.active ? 1 : 0,
      input.id,
    );
  } else {
    const base = slugify(title);
    id = base;
    let counter = 2;
    while (db.prepare("SELECT 1 FROM services WHERE id = ?").get(id)) id = `${base}-${counter++}`;
    const sortRow = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS max FROM services").get() as { max: number };
    db.prepare(
      `INSERT INTO services (id, category_id, title, description, details, price, starts_from, duration_min, image, popular, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.categoryId,
      title,
      input.description.trim(),
      details,
      Math.round(input.price),
      input.startsFrom ? 1 : 0,
      input.durationMin,
      image,
      input.popular ? 1 : 0,
      input.active ? 1 : 0,
      sortRow.max + 1,
    );
  }
  const saved = listServices({ includeInactive: true }).find((service) => service.id === id);
  if (!saved) return { ok: false, error: "ذخیره خدمت ناموفق بود." };
  return { ok: true, service: saved };
}

export function deleteService(id: string): { ok: true; deactivated: boolean } | { ok: false; error: string } {
  const db = getDb();
  const used = db.prepare("SELECT 1 FROM appointments WHERE service_id = ? LIMIT 1").get(id);
  if (used) {
    db.prepare("UPDATE services SET active = 0 WHERE id = ?").run(id);
    return { ok: true, deactivated: true };
  }
  db.prepare("DELETE FROM services WHERE id = ?").run(id);
  return { ok: true, deactivated: false };
}

export function saveCategory(input: { id: string | null; title: string }): { ok: true; categories: ServiceCategory[] } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 2) return { ok: false, error: "نام دسته‌بندی را وارد کنید." };
  const db = getDb();
  if (input.id) {
    const result = db.prepare("UPDATE categories SET title = ? WHERE id = ?").run(title, input.id);
    if (result.changes === 0) return { ok: false, error: "دسته‌بندی پیدا نشد." };
  } else {
    let id = slugify(title);
    if (!/^[a-z0-9-]+$/.test(id)) id = `cat-${Date.now().toString(36)}`;
    const base = id;
    let counter = 2;
    while (db.prepare("SELECT 1 FROM categories WHERE id = ?").get(id)) id = `${base}-${counter++}`;
    const sortRow = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS max FROM categories").get() as { max: number };
    db.prepare("INSERT INTO categories (id, title, sort_order) VALUES (?, ?, ?)").run(id, title, sortRow.max + 1);
  }
  return { ok: true, categories: listCategoriesForAdmin() };
}

function listCategoriesForAdmin(): ServiceCategory[] {
  const rows = getDb().prepare("SELECT id, title, sort_order FROM categories ORDER BY sort_order, title").all() as unknown as {
    id: string;
    title: string;
    sort_order: number;
  }[];
  return rows.map((row) => ({ id: row.id, title: row.title, sortOrder: row.sort_order }));
}

export function deleteCategory(id: string): { ok: true } | { ok: false; error: string } {
  const db = getDb();
  const used = db.prepare("SELECT 1 FROM services WHERE category_id = ? LIMIT 1").get(id);
  if (used) return { ok: false, error: "ابتدا خدمات این دسته‌بندی را جابه‌جا یا حذف کنید." };
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return { ok: true };
}

export function saveWorkingHours(hours: WorkingHour[]): { ok: true; hours: WorkingHour[] } | { ok: false; error: string } {
  if (!Array.isArray(hours) || hours.length !== 7) return { ok: false, error: "ساعت کاری هفت روز هفته را کامل وارد کنید." };
  for (const day of hours) {
    if (!Number.isInteger(day.weekday) || day.weekday < 0 || day.weekday > 6) return { ok: false, error: "روز هفته نامعتبر است." };
    if (!day.isClosed && (day.openMin < 0 || day.closeMin > 1440 || day.openMin >= day.closeMin))
      return { ok: false, error: "ساعت شروع باید قبل از ساعت پایان باشد." };
  }
  transaction((db) => {
    const stmt = db.prepare(
      "INSERT INTO working_hours (weekday, is_closed, open_min, close_min) VALUES (?, ?, ?, ?) ON CONFLICT(weekday) DO UPDATE SET is_closed = excluded.is_closed, open_min = excluded.open_min, close_min = excluded.close_min",
    );
    for (const day of hours) stmt.run(day.weekday, day.isClosed ? 1 : 0, day.openMin, day.closeMin);
  });
  return { ok: true, hours };
}

export function addHoliday(date: string, reason: string): { ok: true } | { ok: false; error: string } {
  if (!isValidDateString(date)) return { ok: false, error: "تاریخ معتبر نیست." };
  getDb().prepare("INSERT INTO holidays (date, reason) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET reason = excluded.reason").run(date, reason.trim().slice(0, 80));
  return { ok: true };
}

export function removeHoliday(date: string): { ok: true } {
  getDb().prepare("DELETE FROM holidays WHERE date = ?").run(date);
  return { ok: true };
}

export function addBlockedSlot(date: string, startMin: number, endMin: number, reason: string): { ok: true; id: number } | { ok: false; error: string } {
  if (!isValidDateString(date)) return { ok: false, error: "تاریخ معتبر نیست." };
  if (!Number.isInteger(startMin) || !Number.isInteger(endMin) || startMin < 0 || endMin > 1440 || startMin >= endMin)
    return { ok: false, error: "بازه زمانی معتبر نیست." };
  const info = getDb()
    .prepare("INSERT INTO blocked_slots (date, start_min, end_min, reason) VALUES (?, ?, ?, ?)")
    .run(date, startMin, endMin, reason.trim().slice(0, 80));
  return { ok: true, id: Number(info.lastInsertRowid) };
}

export function removeBlockedSlot(id: number): { ok: true } {
  getDb().prepare("DELETE FROM blocked_slots WHERE id = ?").run(id);
  return { ok: true };
}

export function saveSettings(input: Partial<Record<string, number>>): { ok: true } | { ok: false; error: string } {
  const limits: Record<string, [number, number]> = {
    slot_step_min: [5, 120],
    booking_window_days: [1, 365],
    min_lead_minutes: [0, 1440],
    cancellation_cutoff_hours: [0, 168],
    reschedule_cutoff_hours: [0, 168],
    deposit_percent: [0, 100],
  };
  for (const [key, value] of Object.entries(input)) {
    if (!(key in limits)) continue;
    const limit = limits[key];
    if (!limit) continue;
    const [min, max] = limit;
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
      return { ok: false, error: "مقدار وارد شده برای تنظیمات معتبر نیست." };
  }
  for (const [key, value] of Object.entries(input)) {
    if (key in limits && typeof value === "number") setSetting(key, String(Math.round(value)));
  }
  return { ok: true };
}

export function markPaymentPaid(appointmentId: number): { ok: true; appointment: Appointment } | { ok: false; error: string } {
  try {
    const result = transaction((db) => {
      const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(appointmentId) as unknown as
        | Parameters<typeof serializeAppointment>[0]
        | undefined;
      if (!row) throw new AdminError("نوبت پیدا نشد.");
      if (row.status === "cancelled" || row.status === "rejected") throw new AdminError("نوبت لغوشده قابل پرداخت نیست.");
      const existing = listPaymentsForAppointment(row.id).find((payment) => payment.status === "unpaid");
      const now = new Date().toISOString();
      if (existing) {
        db.prepare("UPDATE payments SET status = 'paid', amount = ?, method = 'onsite', paid_at = ? WHERE id = ?").run(
          row.service_price,
          now,
          existing.id,
        );
      } else {
        db.prepare(
          "INSERT INTO payments (appointment_id, amount, method, status, provider, paid_at) VALUES (?, ?, 'onsite', 'paid', '', ?)",
        ).run(row.id, row.service_price, now);
      }
      db.prepare("UPDATE appointments SET payment_status = 'paid', payment_amount = ?, updated_at = ? WHERE id = ?").run(
        row.service_price,
        now,
        row.id,
      );
      return serializeAppointment(db.prepare("SELECT * FROM appointments WHERE id = ?").get(row.id) as unknown as Parameters<typeof serializeAppointment>[0]);
    });
    return { ok: true, appointment: result };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "ثبت پرداخت با خطا روبه‌رو شد." };
  }
}

export function adminCalendarData(from: string, to: string) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*, u.phone AS user_phone FROM appointments a JOIN users u ON u.id = a.user_id
       WHERE a.date >= ? AND a.date <= ? ORDER BY a.date, a.start_min`,
    )
    .all(from, to) as unknown as Parameters<typeof serializeAppointment>[0][];
  const blockedRows = db
    .prepare("SELECT id, date, start_min, end_min, reason FROM blocked_slots WHERE date >= ? AND date <= ? ORDER BY date, start_min")
    .all(from, to) as unknown as { id: number; date: string; start_min: number; end_min: number; reason: string }[];
  const holidayRows = db
    .prepare("SELECT date, reason FROM holidays WHERE date >= ? AND date <= ? ORDER BY date")
    .all(from, to) as unknown as { date: string; reason: string }[];
  const hoursRows = db
    .prepare("SELECT weekday, is_closed, open_min, close_min FROM working_hours ORDER BY weekday")
    .all() as unknown as { weekday: number; is_closed: number; open_min: number; close_min: number }[];
  return {
    appointments: rows.map(serializeAppointment),
    blocked: blockedRows.map((row) => ({ id: row.id, date: row.date, startMin: row.start_min, endMin: row.end_min, reason: row.reason })),
    holidays: holidayRows.map((row) => ({ date: row.date, reason: row.reason })),
    hours: hoursRows.map((row) => ({ weekday: row.weekday, isClosed: Boolean(row.is_closed), openMin: row.open_min, closeMin: row.close_min })),
  };
}

export { availabilityForDate };
