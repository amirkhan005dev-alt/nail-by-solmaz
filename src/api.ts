import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { addDays, isValidDateString, tehranToday } from "@/lib/datetime";
import type {
  Appointment,
  AppointmentStatus,
  DayAvailability,
  PaymentRecord,
  PublicConfig,
  Service,
  ServiceCategory,
  WorkingHour,
} from "@/features/booking/types";
import {
  adminCalendarData,
  adminCancelAppointment,
  adminOverview,
  adminReschedule,
  addBlockedSlot,
  addHoliday,
  deleteCategory,
  deleteService,
  listNotifications,
  markPaymentPaid,
  removeBlockedSlot,
  removeHoliday,
  saveCategory,
  saveService,
  saveSettings,
  saveWorkingHours,
  updateAppointmentStatus,
  type Overview,
  type ServiceInput,
} from "./server/admin.server";
import {
  createSession,
  createUser,
  destroySession,
  ensureAdmin,
  findUserByPhone,
  getCurrentUser,
  isValidPhone,
  normalizePhone,
  verifyPassword,
  type SessionUser,
} from "./server/auth.server";
import {
  availabilityForDate,
  availabilityRange,
  cancelAppointment,
  createAppointment,
  getAppointmentByReference,
  getSalonSettings,
  getService,
  listAllAppointments,
  listCategories,
  listHolidays,
  listPaymentsForAppointment,
  listServices,
  listUserAppointments,
  listWorkingHours,
  rescheduleAppointment,
} from "./server/booking.server";
import { smsProviderName } from "./server/notify.server";

const phoneSchema = z.string().min(1).max(20);

// ---------- auth ----------

export const getSessionFn = createServerFn({ method: "GET" }).handler(async (): Promise<SessionUser | null> => {
  ensureAdmin();
  return getCurrentUser();
});

export const registerFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ name: z.string().min(2).max(80), phone: phoneSchema, password: z.string().min(6).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> => {
    ensureAdmin();
    const phone = normalizePhone(data.phone);
    if (!isValidPhone(phone)) return { ok: false, error: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود." };
    if (data.password.length < 6) return { ok: false, error: "رمز عبور باید حداقل ۶ کاراکتر باشد." };
    if (findUserByPhone(phone)) return { ok: false, error: "این شماره قبلاً ثبت شده است. وارد شوید." };
    const user = createUser(data.name.trim(), phone, data.password);
    createSession(user.id);
    return { ok: true, user };
  });

export const loginFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ phone: phoneSchema, password: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> => {
    ensureAdmin();
    const phone = normalizePhone(data.phone);
    const user = findUserByPhone(phone);
    if (!user || !verifyPassword(data.password, user.password_hash)) {
      return { ok: false, error: "شماره موبایل یا رمز عبور درست نیست." };
    }
    createSession(user.id);
    return { ok: true, user: { id: user.id, name: user.name, phone: user.phone, role: user.role } };
  });

export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  destroySession();
  return { ok: true };
});

// ---------- public catalog ----------

export const listServicesFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ services: Service[]; categories: ServiceCategory[] }> => {
    return { services: listServices(), categories: listCategories() };
  },
);

export const getServiceFn = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ id: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<Service | null> => {
    const service = getService(data.id);
    return service && service.active ? service : null;
  });

export const getPublicConfigFn = createServerFn({ method: "GET" }).handler(async (): Promise<PublicConfig> => {
  const today = tehranToday();
  const settings = getSalonSettings();
  return {
    settings,
    smsConfigured: smsProviderName() !== null,
    paymentConfigured: Boolean(process.env["PAYMENT_GATEWAY_MERCHANT_ID"]),
    depositPercent: settings.depositPercent,
    workingHours: listWorkingHours(),
    holidays: listHolidays(today, addDays(today, settings.bookingWindowDays)),
    adminPhoneHint: "",
  };
});

export const getAvailabilityFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ serviceId: z.string().min(1).max(100), date: z.string().min(8).max(10) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; availability: DayAvailability } | { ok: false; error: string }> => {
    const service = getService(data.serviceId);
    if (!service || !service.active) return { ok: false, error: "خدمت انتخابی در دسترس نیست." };
    if (!isValidDateString(data.date)) return { ok: false, error: "تاریخ معتبر نیست." };
    return { ok: true, availability: availabilityForDate(data.date, service.durationMin) };
  });

export const getAvailabilityRangeFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ serviceId: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; days: DayAvailability[] } | { ok: false; error: string }> => {
    const service = getService(data.serviceId);
    if (!service || !service.active) return { ok: false, error: "خدمت انتخابی در دسترس نیست." };
    return { ok: true, days: availabilityRange(service.durationMin) };
  });

// ---------- customer bookings ----------

export const createAppointmentFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({
        serviceId: z.string().min(1).max(100),
        date: z.string().min(8).max(10),
        startMin: z.number().int(),
        name: z.string().min(2).max(80),
        phone: phoneSchema,
        notes: z.string().max(500).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const user = getCurrentUser();
    if (!user) return { ok: false as const, error: "برای ثبت نوبت ابتدا وارد حساب خود شوید." };
    const phone = normalizePhone(data.phone);
    if (!isValidPhone(phone)) return { ok: false as const, error: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود." };
    return createAppointment({
      userId: user.id,
      serviceId: data.serviceId,
      date: data.date,
      startMin: data.startMin,
      customerName: data.name,
      customerPhone: phone,
      notes: data.notes ?? "",
    });
  });

export const getAppointmentFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ reference: z.string().min(3).max(30) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; appointment: Appointment } | { ok: false; error: string }> => {
    const user = getCurrentUser();
    if (!user) return { ok: false, error: "ابتدا وارد حساب خود شوید." };
    const appointment = getAppointmentByReference(data.reference);
    if (!appointment || (appointment.userId !== user.id && user.role !== "admin")) {
      return { ok: false, error: "نوبتی با این کد پیگیری پیدا نشد." };
    }
    return { ok: true, appointment };
  });

export const myAppointmentsFn = createServerFn({ method: "GET" }).handler(async (): Promise<Appointment[]> => {
  const user = getCurrentUser();
  if (!user) return [];
  return listUserAppointments(user.id);
});

export const cancelAppointmentFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ reference: z.string().min(3).max(30) }).parse(data))
  .handler(async ({ data }) => {
    const user = getCurrentUser();
    if (!user) return { ok: false as const, error: "ابتدا وارد حساب خود شوید." };
    return cancelAppointment(data.reference, { userId: user.id, isAdmin: user.role === "admin" });
  });

export const rescheduleAppointmentFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ reference: z.string().min(3).max(30), date: z.string().min(8).max(10), startMin: z.number().int() }).parse(data),
  )
  .handler(async ({ data }) => {
    const user = getCurrentUser();
    if (!user) return { ok: false as const, error: "ابتدا وارد حساب خود شوید." };
    return rescheduleAppointment(data.reference, data.date, data.startMin, {
      userId: user.id,
      isAdmin: user.role === "admin",
    });
  });

// ---------- admin ----------

const ADMIN_DENIED = { ok: false as const, error: "دسترسی به پنل مدیریت مجاز نیست." };

function adminGuard(): SessionUser | null {
  const user = getCurrentUser();
  return user && user.role === "admin" ? user : null;
}

export const adminOverviewFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ ok: true; overview: Overview } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return { ok: true, overview: adminOverview() };
  },
);

export const adminAppointmentsFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({
        status: z.enum(["all", "pending", "confirmed", "completed", "cancelled", "rejected"]).optional(),
        from: z.string().max(10).optional(),
        to: z.string().max(10).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true; appointments: Appointment[] } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return {
      ok: true,
      appointments: listAllAppointments({
        status: (data.status ?? "all") as AppointmentStatus | "all",
        ...(data.from ? { from: data.from } : {}),
        ...(data.to ? { to: data.to } : {}),
      }),
    };
  });

export const adminUpdateStatusFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ id: z.number().int(), action: z.enum(["confirm", "reject", "complete", "cancel"]) }).parse(data),
  )
  .handler(async ({ data }) => {
    if (!adminGuard()) return ADMIN_DENIED;
    return updateAppointmentStatus(data.id, data.action);
  });

export const adminRescheduleFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ reference: z.string().min(3).max(30), date: z.string().min(8).max(10), startMin: z.number().int() }).parse(data),
  )
  .handler(async ({ data }) => {
    if (!adminGuard()) return ADMIN_DENIED;
    return adminReschedule(data.reference, data.date, data.startMin);
  });

export const adminCancelFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ reference: z.string().min(3).max(30) }).parse(data))
  .handler(async ({ data }) => {
    if (!adminGuard()) return ADMIN_DENIED;
    return adminCancelAppointment(data.reference);
  });

export const adminMarkPaidFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ id: z.number().int() }).parse(data))
  .handler(async ({ data }) => {
    if (!adminGuard()) return ADMIN_DENIED;
    return markPaymentPaid(data.id);
  });

export const adminAppointmentDetailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ reference: z.string().min(3).max(30) }).parse(data))
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; appointment: Appointment; payments: PaymentRecord[]; notifications: ReturnType<typeof listNotifications> }
      | { ok: false; error: string }
    > => {
      if (!adminGuard()) return ADMIN_DENIED;
      const appointment = getAppointmentByReference(data.reference);
      if (!appointment) return { ok: false, error: "نوبت پیدا نشد." };
      const notifications = listNotifications(200).filter((item) => item.appointmentId === appointment.id);
      return { ok: true, appointment, payments: listPaymentsForAppointment(appointment.id), notifications };
    },
  );

export const adminServicesFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ ok: true; services: Service[]; categories: ServiceCategory[] } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return { ok: true, services: listServices({ includeInactive: true }), categories: listCategories() };
  },
);

const serviceInputSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  categoryId: z.string().max(100).nullable(),
  title: z.string().min(2).max(100),
  description: z.string().max(1000),
  details: z.array(z.string().max(200)).max(10),
  price: z.number().min(0),
  startsFrom: z.boolean(),
  durationMin: z.number().int(),
  image: z.string().max(2_000_000),
  popular: z.boolean(),
  active: z.boolean(),
});

export const adminSaveServiceFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => serviceInputSchema.parse(data))
  .handler(async ({ data }): Promise<{ ok: true; service: Service } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return saveService(data as ServiceInput);
  });

export const adminDeleteServiceFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ id: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; deactivated: boolean } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return deleteService(data.id);
  });

export const adminSaveCategoryFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ id: z.string().max(100).nullable(), title: z.string().min(2).max(80) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; categories: ServiceCategory[] } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return saveCategory(data);
  });

export const adminDeleteCategoryFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ id: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return deleteCategory(data.id);
  });

export const adminCalendarFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ from: z.string().min(8).max(10), to: z.string().min(8).max(10) }).parse(data))
  .handler(async ({ data }) => {
    if (!adminGuard()) return ADMIN_DENIED;
    if (!isValidDateString(data.from) || !isValidDateString(data.to) || data.from > data.to)
      return { ok: false as const, error: "بازه تاریخ معتبر نیست." };
    return { ok: true as const, ...adminCalendarData(data.from, data.to) };
  });

export const adminSaveWorkingHoursFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .array(
        z.object({
          weekday: z.number().int().min(0).max(6),
          isClosed: z.boolean(),
          openMin: z.number().int(),
          closeMin: z.number().int(),
        }),
      )
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true; hours: WorkingHour[] } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return saveWorkingHours(data);
  });

export const adminAddHolidayFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ date: z.string().min(8).max(10), reason: z.string().max(80).optional() }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return addHoliday(data.date, data.reason ?? "");
  });

export const adminRemoveHolidayFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ date: z.string().min(8).max(10) }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return removeHoliday(data.date);
  });

export const adminAddBlockedSlotFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({ date: z.string().min(8).max(10), startMin: z.number().int(), endMin: z.number().int(), reason: z.string().max(80).optional() })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true; id: number } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return addBlockedSlot(data.date, data.startMin, data.endMin, data.reason ?? "");
  });

export const adminRemoveBlockedSlotFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ id: z.number().int() }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return removeBlockedSlot(data.id);
  });

export const adminSaveSettingsFn = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({
        slot_step_min: z.number().optional(),
        booking_window_days: z.number().optional(),
        min_lead_minutes: z.number().optional(),
        cancellation_cutoff_hours: z.number().optional(),
        reschedule_cutoff_hours: z.number().optional(),
        deposit_percent: z.number().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!adminGuard()) return ADMIN_DENIED;
    return saveSettings(data);
  });

export const adminHolidaysFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<
    | { ok: true; holidays: ReturnType<typeof listHolidays>; hours: WorkingHour[]; settings: ReturnType<typeof getSalonSettings> }
    | { ok: false; error: string }
  > => {
    if (!adminGuard()) return ADMIN_DENIED;
    const today = tehranToday();
    return {
      ok: true,
      holidays: listHolidays(today, addDays(today, 400)),
      hours: listWorkingHours(),
      settings: getSalonSettings(),
    };
  },
);
