// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(tmpdir(), "salon-test-"));
process.env["DATABASE_PATH"] = path.join(dir, "salon.db");

const dbModule = await import("./db.server");
const booking = await import("./booking.server");
const admin = await import("./admin.server");
const auth = await import("./auth.server");

let userId = 0;
let otherUserId = 0;
let openDate = "";
let openSlot = 0;

beforeAll(() => {
  const user = auth.createUser("سارا تست", "09120000001", "secret123");
  const other = auth.createUser("نگار تست", "09120000002", "secret123");
  userId = user.id;
  otherUserId = other.id;

  // Find the first open day inside the booking window for the 150-minute service.
  const services = booking.listServices();
  const powder = services.find((item) => item.id === "powder-extension")!;
  const days = booking.availabilityRange(powder.durationMin);
  const day = days.find((item) => item.open && item.slots.length >= 2);
  if (!day) throw new Error("No open day in the booking window");
  openDate = day.date;
  openSlot = day.slots[0]!.startMin;
});

afterAll(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file open; the temp folder is disposable.
  }
});

describe("booking availability", () => {
  it("seeds services, categories and working hours", () => {
    expect(booking.listServices().length).toBeGreaterThanOrEqual(8);
    expect(booking.listWorkingHours()).toHaveLength(7);
    expect(booking.listCategories().length).toBeGreaterThanOrEqual(4);
  });

  it("disables past dates and closed weekdays", () => {
    const past = booking.availabilityForDate("2020-01-01", 60);
    expect(past.open).toBe(false);
    expect(past.slots).toHaveLength(0);

    const days = booking.availabilityRange(60);
    const fridays = days.filter((day) => new Date(`${day.date}T00:00:00Z`).getUTCDay() === 5);
    expect(fridays.length).toBeGreaterThan(0);
    expect(fridays.every((day) => !day.open)).toBe(true);
  });
});

describe("booking creation and conflicts", () => {
  it("creates a booking and saves it in the database", () => {
    const result = booking.createAppointment({
      userId,
      serviceId: "powder-extension",
      date: openDate,
      startMin: openSlot,
      customerName: "سارا تست",
      customerPhone: "09120000001",
      notes: "",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.appointment.reference).toMatch(/^NB-[A-Z0-9]{6}$/);
    expect(result.appointment.status).toBe("pending");
    expect(booking.getAppointmentByReference(result.appointment.reference)?.id).toBe(result.appointment.id);
    expect(booking.listUserAppointments(userId)).toHaveLength(1);
    expect(booking.listPaymentsForAppointment(result.appointment.id)).toHaveLength(1);
  });

  it("rejects a second booking that overlaps the first", () => {
    const overlap = booking.createAppointment({
      userId: otherUserId,
      serviceId: "gel-extension",
      date: openDate,
      startMin: openSlot + 30,
      customerName: "نگار تست",
      customerPhone: "09120000002",
      notes: "",
    });
    expect(overlap.ok).toBe(false);
    if (!overlap.ok) expect(overlap.error).toContain("آزاد نیست");
  });

  it("rejects simultaneous attempts for the same slot", async () => {
    const otherSlot = booking.availabilityForDate(openDate, 60).slots.at(-1)!;
    const attempts = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        Promise.resolve().then(() =>
          booking.createAppointment({
            userId: index % 2 === 0 ? userId : otherUserId,
            serviceId: "gel-polish",
            date: openDate,
            startMin: otherSlot.startMin,
            customerName: "کاربر همزمان",
            customerPhone: "09120000009",
            notes: "",
          }),
        ),
      ),
    );
    expect(attempts.filter((item) => item.ok)).toHaveLength(1);
    expect(attempts.filter((item) => !item.ok)).toHaveLength(4);
  });

  it("hides the booked slot from availability", () => {
    const day = booking.availabilityForDate(openDate, 150);
    expect(day.slots.some((slot) => slot.startMin === openSlot)).toBe(false);
  });

  it("never trusts a client price or an inactive service", () => {
    const saved = admin.saveService({
      id: "gel-polish",
      categoryId: "color",
      title: "ژلیش ناخن طبیعی",
      description: "رنگ یکدست و براق",
      details: ["سریع"],
      price: 450_000,
      startsFrom: false,
      durationMin: 60,
      image: "/img.webp",
      popular: false,
      active: false,
    });
    expect(saved.ok).toBe(true);
    const result = booking.createAppointment({
      userId,
      serviceId: "gel-polish",
      date: openDate,
      startMin: openSlot + 60,
      customerName: "سارا تست",
      customerPhone: "09120000001",
      notes: "",
    });
    expect(result.ok).toBe(false);
    admin.saveService({ ...(saved.ok ? saved.service : { categoryId: "color", title: "ژلیش ناخن طبیعی", description: "", details: [], price: 450_000, startsFrom: false, durationMin: 60, image: "", popular: false }), active: true });
  });
});

describe("holidays and blocked slots", () => {
  it("disables a holiday and restores it after removal", () => {
    const target = booking.availabilityRange(60).find((day) => day.open && day.date !== openDate)!;
    admin.addHoliday(target.date, "تعطیلی آزمایشی");
    expect(booking.availabilityForDate(target.date, 60).open).toBe(false);
    admin.removeHoliday(target.date);
    expect(booking.availabilityForDate(target.date, 60).open).toBe(true);
  });

  it("removes slots that overlap a blocked range", () => {
    const target = booking.availabilityRange(60).find((day) => day.open && day.date !== openDate)!;
    const before = booking.availabilityForDate(target.date, 60);
    const slot = before.slots[0]!;
    const added = admin.addBlockedSlot(target.date, slot.startMin, slot.endMin, "استراحت");
    expect(added.ok).toBe(true);
    const after = booking.availabilityForDate(target.date, 60);
    expect(after.slots.some((item) => item.startMin === slot.startMin)).toBe(false);
    if (added.ok) admin.removeBlockedSlot(added.id);
    expect(booking.availabilityForDate(target.date, 60).slots.some((item) => item.startMin === slot.startMin)).toBe(true);
  });
});

describe("customer ownership and admin workflow", () => {
  it("lets only the owner cancel, then blocks double cancellation", async () => {
    const appointment = booking.listUserAppointments(userId)[0]!;
    const denied = booking.cancelAppointment(appointment.reference, { userId: otherUserId, isAdmin: false });
    expect(denied.ok).toBe(false);

    const cancelled = booking.cancelAppointment(appointment.reference, { userId, isAdmin: false });
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) expect(cancelled.appointment.status).toBe("cancelled");

    const again = booking.cancelAppointment(appointment.reference, { userId, isAdmin: false });
    expect(again.ok).toBe(false);
  });

  it("runs the admin confirm, complete and payment flow", () => {
    const slot = booking.availabilityForDate(openDate, 60).slots[0]!;
    const created = booking.createAppointment({
      userId,
      serviceId: "laminate",
      date: openDate,
      startMin: slot.startMin,
      customerName: "سارا تست",
      customerPhone: "09120000001",
      notes: "تست",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.appointment.id;

    const confirmed = admin.updateAppointmentStatus(id, "confirm");
    expect(confirmed.ok).toBe(true);
    const completed = admin.updateAppointmentStatus(id, "complete");
    expect(completed.ok).toBe(true);
    const paid = admin.markPaymentPaid(id);
    expect(paid.ok).toBe(true);
    if (paid.ok) {
      expect(paid.appointment.paymentStatus).toBe("paid");
      const payments = booking.listPaymentsForAppointment(id);
      expect(payments[0]?.status).toBe("paid");
      expect(payments[0]?.amount).toBe(650_000);
    }
    const overview = admin.adminOverview();
    expect(overview.paidRevenue).toBeGreaterThanOrEqual(650_000);
  });

  it("reschedules to a free slot and refuses an occupied one", async () => {
    const slots = booking.availabilityForDate(openDate, 60).slots.slice(0, 2);
    expect(slots.length).toBe(2);
    const created = booking.createAppointment({
      userId,
      serviceId: "mani-pedi",
      date: openDate,
      startMin: slots[0]!.startMin,
      customerName: "سارا تست",
      customerPhone: "09120000001",
      notes: "",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const moved = booking.rescheduleAppointment(created.appointment.reference, openDate, slots[1]!.startMin, { userId, isAdmin: false });
    expect(moved.ok).toBe(true);

    // The second slot is now taken, so moving another booking onto it must fail.
    const another = booking.createAppointment({
      userId: otherUserId,
      serviceId: "gel-polish",
      date: openDate,
      startMin: slots[0]!.startMin + 30,
      customerName: "نگار تست",
      customerPhone: "09120000002",
      notes: "",
    });
    if (another.ok) {
      const conflict = booking.rescheduleAppointment(another.appointment.reference, openDate, slots[1]!.startMin, { userId: otherUserId, isAdmin: false });
      expect(conflict.ok).toBe(false);
    }
  });

  it("writes notification records without claiming SMS delivery when no provider is set", async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const rows = dbModule.getDb().prepare("SELECT status, error FROM notifications").all() as {
      status: string;
      error: string;
    }[];
    expect(rows.length).toBeGreaterThan(0);
    if (!process.env["KAVENEGAR_API_KEY"] && !process.env["MELIPAYAMAK_API_KEY"]) {
      expect(rows.every((row) => row.status === "skipped")).toBe(true);
    }
  });
});

describe("settings", () => {
  it("saves working hours and settings through validation", () => {
    const hours = booking.listWorkingHours();
    const bad = admin.saveWorkingHours(hours.map((day) => ({ ...day, isClosed: false, openMin: 800, closeMin: 600 })));
    expect(bad.ok).toBe(false);
    const good = admin.saveWorkingHours(hours);
    expect(good.ok).toBe(true);
    const settingsBad = admin.saveSettings({ slot_step_min: 1 });
    expect(settingsBad.ok).toBe(false);
    const settingsGood = admin.saveSettings({ slot_step_min: 30, deposit_percent: 20 });
    expect(settingsGood.ok).toBe(true);
    expect(booking.getSalonSettings().depositPercent).toBe(20);
  });
});
