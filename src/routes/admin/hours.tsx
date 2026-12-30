import { CalendarOff, Clock, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { JalaliDateInput } from "@/components/booking/jalali-date-input";
import { Button } from "@/components/ui/button";
import type { BlockedSlot, Holiday, SalonSettings, WorkingHour } from "@/features/booking/types";
import { addDays, formatDateFullFa, formatTimeFa, minutesToTime, tehranToday, timeToMinutes } from "@/lib/datetime";
import { toPersianDigits } from "@/lib/format";
import { WEEKDAYS_LONG } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import {
  adminAddBlockedSlotFn,
  adminAddHolidayFn,
  adminCalendarFn,
  adminHolidaysFn,
  adminRemoveBlockedSlotFn,
  adminRemoveHolidayFn,
  adminSaveSettingsFn,
  adminSaveWorkingHoursFn,
} from "@/api";

export const Route = createFileRoute("/admin/hours")({
  loader: async () => {
    const today = tehranToday();
    const [holidaysResult, calendarResult] = await Promise.all([
      adminHolidaysFn(),
      adminCalendarFn({ data: { from: today, to: addDays(today, 90) } }),
    ]);
    return {
      holidays: holidaysResult.ok ? holidaysResult.holidays : [],
      hours: holidaysResult.ok ? holidaysResult.hours : [],
      settings: holidaysResult.ok ? holidaysResult.settings : null,
      blocked: calendarResult.ok ? calendarResult.blocked : [],
    };
  },
  head: () => ({ meta: [{ title: "ساعات کاری و تنظیمات | Nail by Solmaz" }] }),
  component: AdminHoursPage,
});

const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

interface SettingsForm {
  slotStepMin: string;
  bookingWindowDays: string;
  minLeadMinutes: string;
  cancellationCutoffHours: string;
  rescheduleCutoffHours: string;
  depositPercent: string;
}

function settingsToForm(settings: SalonSettings | null): SettingsForm {
  return {
    slotStepMin: String(settings?.slotStepMin ?? 30),
    bookingWindowDays: String(settings?.bookingWindowDays ?? 60),
    minLeadMinutes: String(settings?.minLeadMinutes ?? 30),
    cancellationCutoffHours: String(settings?.cancellationCutoffHours ?? 6),
    rescheduleCutoffHours: String(settings?.rescheduleCutoffHours ?? 6),
    depositPercent: String(settings?.depositPercent ?? 0),
  };
}

function AdminHoursPage() {
  const initial = Route.useLoaderData();
  const [hours, setHours] = useState<WorkingHour[]>(initial.hours);
  const [holidays, setHolidays] = useState<Holiday[]>(initial.holidays);
  const [blocked, setBlocked] = useState<BlockedSlot[]>(initial.blocked);
  const [settingsForm, setSettingsForm] = useState<SettingsForm>(settingsToForm(initial.settings));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const [holidayDate, setHolidayDate] = useState(tehranToday());
  const [holidayReason, setHolidayReason] = useState("");
  const [blockDate, setBlockDate] = useState(tehranToday());
  const [blockStart, setBlockStart] = useState("12:00");
  const [blockEnd, setBlockEnd] = useState("14:00");
  const [blockReason, setBlockReason] = useState("");

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, okText: string): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const result = await action();
      if (!result.ok) {
        setMessage({ type: "error", text: result.error ?? "عملیات ناموفق بود." });
        return false;
      }
      setMessage({ type: "ok", text: okText });
      return true;
    } catch {
      setMessage({ type: "error", text: "ارتباط با سرور برقرار نشد." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function reloadExtras() {
    const today = tehranToday();
    const [holidaysResult, calendarResult] = await Promise.all([
      adminHolidaysFn(),
      adminCalendarFn({ data: { from: today, to: addDays(today, 90) } }),
    ]);
    if (holidaysResult.ok) setHolidays(holidaysResult.holidays);
    if (calendarResult.ok) setBlocked(calendarResult.blocked);
  }

  async function saveHours() {
    const ok = await run(() => adminSaveWorkingHoursFn({ data: hours }), "ساعات کاری ذخیره شد.");
    if (ok) await reloadExtras();
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    const ok = await run(
      () =>
        adminSaveSettingsFn({
          data: {
            slot_step_min: Number(settingsForm.slotStepMin),
            booking_window_days: Number(settingsForm.bookingWindowDays),
            min_lead_minutes: Number(settingsForm.minLeadMinutes),
            cancellation_cutoff_hours: Number(settingsForm.cancellationCutoffHours),
            reschedule_cutoff_hours: Number(settingsForm.rescheduleCutoffHours),
            deposit_percent: Number(settingsForm.depositPercent),
          },
        }),
      "تنظیمات ذخیره شد.",
    );
    if (ok) await reloadExtras();
  }

  async function addHoliday() {
    const ok = await run(() => adminAddHolidayFn({ data: { date: holidayDate, reason: holidayReason } }), "تعطیلی ثبت شد.");
    if (ok) {
      setHolidayReason("");
      await reloadExtras();
    }
  }

  async function addBlock() {
    const ok = await run(
      () => adminAddBlockedSlotFn({ data: { date: blockDate, startMin: timeToMinutes(blockStart), endMin: timeToMinutes(blockEnd), reason: blockReason } }),
      "زمان مسدود ثبت شد.",
    );
    if (ok) {
      setBlockReason("");
      await reloadExtras();
    }
  }

  function updateHour(weekday: number, patch: Partial<WorkingHour>) {
    setHours((current) => current.map((day) => (day.weekday === weekday ? { ...day, ...patch } : day)));
  }

  const timeInput = "h-11 cursor-pointer rounded-full border border-input bg-background px-3 text-sm";

  return (
    <div className="space-y-6">
      {message && (
        <p role="status" className={cn("rounded-xl px-4 py-2.5 text-sm", message.type === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-destructive/10 text-destructive")}>
          {message.text}
        </p>
      )}

      <section className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
          <Clock className="size-6 text-rosewood" aria-hidden="true" />
          ساعات کاری هفته
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">ساعت شروع و پایان هر روز؛ روزهای تعطیل را تیک بزنید.</p>
        <div className="mt-4 divide-y divide-border">
          {WEEK_ORDER.map((weekday) => {
            const day = hours.find((item) => item.weekday === weekday);
            if (!day) return null;
            return (
              <div key={weekday} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <label className="flex min-w-40 cursor-pointer items-center gap-2 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={day.isClosed}
                    onChange={(event) => updateHour(weekday, { isClosed: event.target.checked })}
                    className="size-4"
                  />
                  {WEEKDAYS_LONG[weekday]}
                </label>
                {day.isClosed ? (
                  <span className="text-sm text-muted-foreground">تعطیل</span>
                ) : (
                  <div className="flex items-center gap-2 text-sm">
                    <label htmlFor={`open-${weekday}`} className="text-muted-foreground">از</label>
                    <input
                      id={`open-${weekday}`}
                      type="time"
                      value={minutesToTime(day.openMin)}
                      onChange={(event) => updateHour(weekday, { openMin: timeToMinutes(event.target.value || "00:00") })}
                      className={timeInput}
                    />
                    <label htmlFor={`close-${weekday}`} className="text-muted-foreground">تا</label>
                    <input
                      id={`close-${weekday}`}
                      type="time"
                      value={minutesToTime(day.closeMin)}
                      onChange={(event) => updateHour(weekday, { closeMin: timeToMinutes(event.target.value || "00:00") })}
                      className={timeInput}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <Button className="mt-4" disabled={busy} onClick={() => void saveHours()}>
          ذخیره ساعات کاری
        </Button>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
            <CalendarOff className="size-6 text-rosewood" aria-hidden="true" />
            روزهای تعطیل
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">در این روزها هیچ نوبتی قابل رزرو نیست.</p>
          <div className="mt-4 space-y-3">
            <div>
              <span className="mb-1.5 block text-sm font-bold">تاریخ</span>
              <JalaliDateInput value={holidayDate} onChange={setHolidayDate} idPrefix="holiday" />
            </div>
            <div>
              <label htmlFor="holiday-reason" className="mb-1.5 block text-sm font-bold">دلیل (اختیاری)</label>
              <input id="holiday-reason" value={holidayReason} onChange={(e) => setHolidayReason(e.target.value)} maxLength={80} className="h-11 w-full rounded-full border border-input bg-background px-4 text-sm" />
            </div>
            <Button variant="outline" disabled={busy} onClick={() => void addHoliday()}>
              <Plus aria-hidden="true" />
              افزودن تعطیلی
            </Button>
          </div>
          {holidays.length > 0 && (
            <ul className="mt-4 divide-y divide-border text-sm">
              {holidays.map((item) => (
                <li key={item.date} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {formatDateFullFa(item.date)}
                    {item.reason && <span className="text-muted-foreground"> — {item.reason}</span>}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={async () => {
                      const ok = await run(() => adminRemoveHolidayFn({ data: { date: item.date } }), "تعطیلی حذف شد.");
                      if (ok) await reloadExtras();
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                    حذف
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
          <h2 className="font-display text-3xl font-medium">مسدود کردن زمان</h2>
          <p className="mt-1 text-sm text-muted-foreground">برای استراحت یا کار شخصی، بازه‌ای از یک روز را از رزرو خارج کنید.</p>
          <div className="mt-4 space-y-3">
            <div>
              <span className="mb-1.5 block text-sm font-bold">تاریخ</span>
              <JalaliDateInput value={blockDate} onChange={setBlockDate} idPrefix="block" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="block-start" className="text-sm text-muted-foreground">از</label>
              <input id="block-start" type="time" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className={timeInput} />
              <label htmlFor="block-end" className="text-sm text-muted-foreground">تا</label>
              <input id="block-end" type="time" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className={timeInput} />
            </div>
            <div>
              <label htmlFor="block-reason" className="mb-1.5 block text-sm font-bold">دلیل (اختیاری)</label>
              <input id="block-reason" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} maxLength={80} className="h-11 w-full rounded-full border border-input bg-background px-4 text-sm" />
            </div>
            <Button variant="outline" disabled={busy} onClick={() => void addBlock()}>
              <Plus aria-hidden="true" />
              افزودن بازه مسدود
            </Button>
          </div>
          {blocked.length > 0 && (
            <ul className="mt-4 divide-y divide-border text-sm">
              {blocked.map((slot) => (
                <li key={slot.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {formatDateFullFa(slot.date)}، {formatTimeFa(slot.startMin)} تا {formatTimeFa(slot.endMin)}
                    {slot.reason && <span className="text-muted-foreground"> — {slot.reason}</span>}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={async () => {
                      const ok = await run(() => adminRemoveBlockedSlotFn({ data: { id: slot.id } }), "بازه مسدود حذف شد.");
                      if (ok) await reloadExtras();
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                    حذف
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
        <h2 className="font-display text-3xl font-medium">تنظیمات رزرو</h2>
        <form onSubmit={saveSettings} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["slotStepMin", "فاصله زمانی نوبت‌ها (دقیقه)", "۵ تا ۱۲۰"],
              ["bookingWindowDays", "بازه رزرو پیش‌رو (روز)", "۱ تا ۳۶۵"],
              ["minLeadMinutes", "حداقل فاصله تا نوبت (دقیقه)", "۰ تا ۱۴۴۰"],
              ["cancellationCutoffHours", "مهلت لغو نوبت (ساعت قبل)", "۰ تا ۱۶۸"],
              ["rescheduleCutoffHours", "مهلت جابه‌جایی نوبت (ساعت قبل)", "۰ تا ۱۶۸"],
              ["depositPercent", "درصد پیش‌پرداخت (بدون درگاه فعال، فقط اطلاع‌رسانی)", "۰ تا ۱۰۰"],
            ] as const
          ).map(([key, label, hint]) => (
            <div key={key}>
              <label htmlFor={`setting-${key}`} className="mb-1.5 block text-sm font-bold">
                {label}
              </label>
              <input
                id={`setting-${key}`}
                type="number"
                value={settingsForm[key]}
                onChange={(event) => setSettingsForm({ ...settingsForm, [key]: event.target.value })}
                className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
              />
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            </div>
          ))}
          <div className="flex items-end sm:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={busy}>
              ذخیره تنظیمات
            </Button>
            <span className="ms-4 text-xs text-muted-foreground">
              پیش‌پرداخت فعلی: {toPersianDigits(settingsForm.depositPercent)}٪ — درگاه پرداخت متصل نیست، پس پرداخت فقط حضوری ثبت می‌شود.
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
