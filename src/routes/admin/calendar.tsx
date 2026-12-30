import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { STATUS_STYLES, statusLabel } from "@/features/booking/labels";
import type { Appointment, BlockedSlot, Holiday, WorkingHour } from "@/features/booking/types";
import {
  addDays,
  formatDateLongFa,
  formatDateShortFa,
  formatTimeFa,
  fromJalali,
  jalaliOf,
  tehranToday,
  weekdayOf,
} from "@/lib/datetime";
import { toPersianNumber } from "@/lib/format";
import { JALALI_MONTHS, WEEKDAYS_LONG, WEEKDAYS_SHORT, jalaaliMonthLength } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { adminCalendarFn } from "@/api";

export const Route = createFileRoute("/admin/calendar")({
  head: () => ({ meta: [{ title: "تقویم نوبت‌ها | Nail by Solmaz" }] }),
  component: AdminCalendarPage,
});

type View = "day" | "week" | "month";
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

function weekStart(date: string): string {
  return addDays(date, -((weekdayOf(date) + 1) % 7));
}

function monthRange(date: string): { from: string; to: string; jy: number; jm: number } {
  const { jy, jm } = jalaliOf(date);
  return { from: fromJalali(jy, jm, 1), to: fromJalali(jy, jm, jalaaliMonthLength(jy, jm)), jy, jm };
}

function AdminCalendarPage() {
  const today = tehranToday();
  const [view, setView] = useState<View>("day");
  const [anchor, setAnchor] = useState(today);
  const [data, setData] = useState<{
    appointments: Appointment[];
    blocked: BlockedSlot[];
    holidays: Holiday[];
    hours: WorkingHour[];
  } | null>(null);
  const [error, setError] = useState("");

  const range = useMemo(() => {
    if (view === "day") return { from: anchor, to: anchor };
    if (view === "week") {
      const from = weekStart(anchor);
      return { from, to: addDays(from, 6) };
    }
    const m = monthRange(anchor);
    return { from: m.from, to: m.to };
  }, [anchor, view]);

  useEffect(() => {
    let cancelled = false;
    setError("");
    adminCalendarFn({ data: range })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setData({ appointments: result.appointments, blocked: result.blocked, holidays: result.holidays, hours: result.hours });
        } else setError(result.error);
      })
      .catch(() => !cancelled && setError("دریافت تقویم ناموفق بود."));
    return () => {
      cancelled = true;
    };
  }, [range]);

  function step(delta: number) {
    if (view === "day") setAnchor(addDays(anchor, delta));
    else if (view === "week") setAnchor(addDays(anchor, delta * 7));
    else {
      const { jy, jm } = jalaliOf(anchor);
      const { jd } = jalaliOf(anchor);
      let ny = jy;
      let nm = jm + delta;
      if (nm < 1) {
        nm = 12;
        ny -= 1;
      } else if (nm > 12) {
        nm = 1;
        ny += 1;
      }
      const day = Math.min(jd, jalaaliMonthLength(ny, nm));
      setAnchor(fromJalali(ny, nm, day));
    }
  }

  const byDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const item of data?.appointments ?? []) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [data]);

  const holidayOf = (date: string) => data?.holidays.find((item) => item.date === date);
  const hoursOf = (date: string) => data?.hours.find((item) => item.weekday === weekdayOf(date));

  const heading = (() => {
    if (view === "day") return formatDateLongFa(anchor);
    if (view === "week") return `${formatDateShortFa(range.from)} تا ${formatDateShortFa(range.to)}`;
    const { jy, jm } = jalaliOf(anchor);
    return `${JALALI_MONTHS[jm - 1]} ${toPersianNumber(jy)}`;
  })();

  const anchorAppointments = byDate.get(anchor) ?? [];
  const anchorBlocked = data?.blocked.filter((item) => item.date === anchor) ?? [];

  return (
    <div className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl font-medium">تقویم نوبت‌ها</h2>
        <div className="inline-flex rounded-full bg-blush-soft p-1" role="tablist" aria-label="نمای تقویم">
          {(
            [
              ["day", "روزانه"],
              ["week", "هفتگی"],
              ["month", "ماهانه"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              onClick={() => setView(key)}
              className={cn(
                "cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                view === key ? "bg-card shadow-card" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="بازه قبل"
            className="grid size-10 cursor-pointer place-items-center rounded-full border border-input hover:bg-blush-soft"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
          <p className="min-w-44 text-center font-display text-2xl font-medium">{heading}</p>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="بازه بعد"
            className="grid size-10 cursor-pointer place-items-center rounded-full border border-input hover:bg-blush-soft"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
        </div>
        <Button variant="outline" size="sm" onClick={() => setAnchor(today)}>
          امروز
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}

      {!data ? (
        <p className="mt-6 text-sm text-muted-foreground">در حال دریافت تقویم…</p>
      ) : view === "day" ? (
        <div className="mt-5 space-y-4">
          {holidayOf(anchor) ? (
            <p className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
              این روز تعطیل است{holidayOf(anchor)?.reason ? `: ${holidayOf(anchor)?.reason}` : ""}.
            </p>
          ) : hoursOf(anchor)?.isClosed ? (
            <p className="rounded-xl bg-muted px-4 py-2.5 text-sm text-muted-foreground">این روز در ساعات کاری تعطیل است.</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              ساعت کاری: {formatTimeFa(hoursOf(anchor)?.openMin ?? 0)} تا {formatTimeFa(hoursOf(anchor)?.closeMin ?? 0)}
            </p>
          )}

          {anchorBlocked.length > 0 && (
            <div>
              <h3 className="text-sm font-bold">زمان‌های مسدودشده</h3>
              <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                {anchorBlocked.map((slot) => (
                  <li key={slot.id}>
                    {formatTimeFa(slot.startMin)} تا {formatTimeFa(slot.endMin)}
                    {slot.reason ? ` — ${slot.reason}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold">نوبت‌های این روز</h3>
            {anchorAppointments.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">نوبتی ثبت نشده است.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {[...anchorAppointments]
                  .sort((a, b) => a.startMin - b.startMin)
                  .map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div>
                        <p className="font-bold">
                          {formatTimeFa(item.startMin)} تا {formatTimeFa(item.endMin)} — {item.customerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.serviceTitle} · {item.reference}
                        </p>
                      </div>
                      <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLES[item.status])}>
                        {statusLabel(item.status)}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      ) : view === "week" ? (
        <div className="mt-5 grid gap-3 md:grid-cols-7">
          {Array.from({ length: 7 }).map((_, index) => {
            const date = addDays(range.from, index);
            const items = (byDate.get(date) ?? []).slice().sort((a, b) => a.startMin - b.startMin);
            const holiday = holidayOf(date);
            const closed = hoursOf(date)?.isClosed;
            return (
              <div key={date} className={cn("rounded-xl border border-border p-2.5", date === today && "border-rosewood bg-blush-soft/40")}>
                <button
                  type="button"
                  onClick={() => {
                    setAnchor(date);
                    setView("day");
                  }}
                  className="mb-2 block w-full cursor-pointer text-start text-xs font-bold hover:text-rosewood"
                >
                  {WEEKDAYS_LONG[weekdayOf(date)]} {formatDateShortFa(date)}
                </button>
                {holiday && <p className="mb-1 text-[0.6875rem] text-destructive">تعطیل{holiday.reason ? `: ${holiday.reason}` : ""}</p>}
                {!holiday && closed && <p className="mb-1 text-[0.6875rem] text-muted-foreground">تعطیل هفتگی</p>}
                <ul className="space-y-1.5">
                  {items.map((item) => (
                    <li key={item.id} className={cn("rounded-lg px-2 py-1.5 text-[0.6875rem] leading-5", STATUS_STYLES[item.status])}>
                      <span className="block font-bold">{formatTimeFa(item.startMin)} — {item.customerName}</span>
                      <span className="block opacity-80">{item.serviceTitle}</span>
                    </li>
                  ))}
                  {items.length === 0 && !holiday && !closed && <li className="text-[0.6875rem] text-muted-foreground">خالی</li>}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        (() => {
          const { jy, jm } = jalaliOf(anchor);
          const length = jalaaliMonthLength(jy, jm);
          const cells = Array.from({ length }, (_, i) => fromJalali(jy, jm, i + 1));
          const offset = (weekdayOf(cells[0]!) + 1) % 7;
          return (
            <div className="mt-5">
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
                {WEEK_ORDER.map((day) => (
                  <span key={day} className="py-1">{WEEKDAYS_SHORT[day]}</span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {Array.from({ length: offset }).map((_, index) => (
                  <span key={`empty-${index}`} />
                ))}
                {cells.map((date) => {
                  const jd = jalaliOf(date).jd;
                  const items = byDate.get(date) ?? [];
                  const holiday = holidayOf(date);
                  const closed = hoursOf(date)?.isClosed;
                  return (
                    <button
                      key={date}
                      type="button"
                      onClick={() => {
                        setAnchor(date);
                        setView("day");
                      }}
                      className={cn(
                        "min-h-20 cursor-pointer rounded-xl border border-border p-1.5 text-start text-xs transition-colors hover:border-foreground/50",
                        (holiday || closed) && "bg-muted/60 text-muted-foreground",
                        date === today && "border-rosewood ring-1 ring-rosewood",
                      )}
                    >
                      <span className="block font-bold">{toPersianNumber(jd)}</span>
                      {holiday && <span className="mt-0.5 block text-[0.625rem] text-destructive">تعطیل</span>}
                      {items.slice(0, 2).map((item) => (
                        <span key={item.id} className={cn("mt-1 block truncate rounded px-1 py-0.5 text-[0.625rem]", STATUS_STYLES[item.status])}>
                          {formatTimeFa(item.startMin)} {item.customerName}
                        </span>
                      ))}
                      {items.length > 2 && <span className="mt-1 block text-[0.625rem] text-muted-foreground">+{toPersianNumber(items.length - 2)} نوبت دیگر</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
