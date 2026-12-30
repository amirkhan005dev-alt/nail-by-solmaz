import { useEffect, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { JalaliCalendar } from "@/components/booking/jalali-calendar";
import type { Appointment, DayAvailability } from "@/features/booking/types";
import { formatDateLongFa, formatTimeFa } from "@/lib/datetime";
import { adminRescheduleFn, getAvailabilityFn, getAvailabilityRangeFn, rescheduleAppointmentFn } from "@/api";

interface Props {
  appointment: Appointment | null;
  mode: "customer" | "admin";
  onClose: () => void;
  onDone: () => void;
}

export function RescheduleDialog({ appointment, mode, onClose, onDone }: Props) {
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [startMin, setStartMin] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!appointment) return;
    let cancelled = false;
    setDays(null);
    setDate(null);
    setStartMin(null);
    setError("");
    getAvailabilityRangeFn({ data: { serviceId: appointment.serviceId } })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setDays(result.days);
        else setError(result.error);
      })
      .catch(() => !cancelled && setError("دریافت زمان‌های آزاد ناموفق بود."));
    return () => {
      cancelled = true;
    };
  }, [appointment]);

  async function selectDate(value: string) {
    if (!appointment) return;
    setDate(value);
    setStartMin(null);
    const result = await getAvailabilityFn({ data: { serviceId: appointment.serviceId, date: value } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDays((current) => current?.map((day) => (day.date === value ? result.availability : day)) ?? current);
  }

  async function submit() {
    if (!appointment || !date || startMin === null) return;
    setPending(true);
    setError("");
    try {
      const result =
        mode === "admin"
          ? await adminRescheduleFn({ data: { reference: appointment.reference, date, startMin } })
          : await rescheduleAppointmentFn({ data: { reference: appointment.reference, date, startMin } });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setPending(false);
    }
  }

  const day = days?.find((item) => item.date === date);

  return (
    <Dialog open={appointment !== null} onOpenChange={(open) => !open && onClose()}>
      {appointment && (
        <DialogContent className="max-w-3xl">
          <DialogTitle className="font-display text-3xl font-medium">جابه‌جایی نوبت</DialogTitle>
          <DialogDescription className="text-sm leading-7">
            {appointment.serviceTitle} — زمان فعلی: {formatDateLongFa(appointment.date)}، ساعت {formatTimeFa(appointment.startMin)}
          </DialogDescription>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              {!days ? (
                <p className="text-sm text-muted-foreground">در حال دریافت تقویم…</p>
              ) : (
                <JalaliCalendar days={days} selected={date} onSelect={(value) => void selectDate(value)} />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold">زمان‌های آزاد {date ? `— ${formatDateLongFa(date)}` : ""}</h3>
              {!date ? (
                <p className="mt-2 text-sm text-muted-foreground">ابتدا یک روز را از تقویم انتخاب کن.</p>
              ) : !day || day.slots.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">برای این روز ساعت آزادی نیست.</p>
              ) : (
                <div className="mt-2 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pe-1">
                  {day.slots.map((slot) => (
                    <button
                      key={slot.startMin}
                      type="button"
                      aria-pressed={startMin === slot.startMin}
                      onClick={() => setStartMin(slot.startMin)}
                      className={`cursor-pointer rounded-xl border px-2 py-2 text-sm font-bold transition-colors ${startMin === slot.startMin ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-foreground"}`}
                    >
                      {formatTimeFa(slot.startMin)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="mt-2 flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              انصراف
            </Button>
            <Button disabled={pending || !date || startMin === null} onClick={() => void submit()}>
              {pending ? "در حال ثبت…" : "ثبت زمان جدید"}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
