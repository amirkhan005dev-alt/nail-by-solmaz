import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import type { DayAvailability } from "@/features/booking/types";
import { addDays, fromJalali, jalaliOf, tehranToday, weekdayOf } from "@/lib/datetime";
import { JALALI_MONTHS, WEEKDAYS_SHORT, jalaaliMonthLength } from "@/lib/jalali";
import { toPersianDigits, toPersianNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Props {
  days: DayAvailability[];
  selected: string | null;
  onSelect: (date: string) => void;
  /** Optional excluded day check, e.g. the original date during rescheduling. */
  minDate?: string;
}

/** Week starts on Saturday. Order of JS weekday numbers from Saturday to Friday. */
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export function JalaliCalendar({ days, selected, onSelect, minDate }: Props) {
  const today = tehranToday();
  const todayJ = jalaliOf(today);
  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  const dates = useMemo(() => {
    const sorted = days.map((day) => day.date).sort();
    return sorted;
  }, [days]);

  const firstDate = minDate && minDate > today ? minDate : today;
  const lastDate = dates.length ? dates[dates.length - 1]! : addDays(today, 59);
  const [view, setView] = useState<{ jy: number; jm: number }>(() => {
    const j = jalaliOf(firstDate);
    return { jy: j.jy, jm: j.jm };
  });

  const firstJ = jalaliOf(firstDate);
  const lastJ = jalaliOf(lastDate);
  const canPrev = view.jy > firstJ.jy || (view.jy === firstJ.jy && view.jm > firstJ.jm);
  const canNext = view.jy < lastJ.jy || (view.jy === lastJ.jy && view.jm < lastJ.jm);

  function move(delta: number) {
    setView((current) => {
      let jm = current.jm + delta;
      let jy = current.jy;
      if (jm < 1) {
        jm = 12;
        jy -= 1;
      } else if (jm > 12) {
        jm = 1;
        jy += 1;
      }
      return { jy, jm };
    });
  }

  const length = jalaaliMonthLength(view.jy, view.jm);
  const cells: { date: string; jd: number }[] = [];
  for (let jd = 1; jd <= length; jd += 1) cells.push({ date: fromJalali(view.jy, view.jm, jd), jd });
  const offset = (weekdayOf(cells[0]!.date) + 1) % 7;
  const todayInView = todayJ.jy === view.jy && todayJ.jm === view.jm;
  const selectedJ = selected ? jalaliOf(selected) : null;
  const headerDay =
    selectedJ && selectedJ.jy === view.jy && selectedJ.jm === view.jm ? selectedJ.jd : todayInView ? todayJ.jd : 1;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={!canPrev}
          aria-label="ماه قبل"
          className="grid size-10 cursor-pointer place-items-center rounded-full border border-input transition-colors hover:bg-blush-soft disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
        <p className="font-display text-2xl font-medium" aria-live="polite">
          {toPersianDigits(String(headerDay))} / {JALALI_MONTHS[view.jm - 1]} / {toPersianDigits(String(view.jy))}
        </p>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={!canNext}
          aria-label="ماه بعد"
          className="grid size-10 cursor-pointer place-items-center rounded-full border border-input transition-colors hover:bg-blush-soft disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEK_ORDER.map((day) => (
          <span key={day} className="py-1">
            {WEEKDAYS_SHORT[day]}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: offset }).map((_, index) => (
          <span key={`empty-${index}`} />
        ))}
        {cells.map(({ date, jd }) => {
          const availability = byDate.get(date);
          const disabled = !availability || !availability.open || date < firstDate;
          const isToday = date === today;
          const isSelected = date === selected;
          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              aria-label={`${toPersianNumber(jd)} ${JALALI_MONTHS[view.jm - 1]}${isToday ? "، امروز" : ""}${disabled ? `، ${availability?.reason || "غیرفعال"}` : ""}`}
              title={disabled ? availability?.reason || "غیرفعال" : undefined}
              onClick={() => onSelect(date)}
              className={cn(
                "relative grid h-11 cursor-pointer place-items-center rounded-xl text-sm font-medium transition-colors duration-200 sm:h-12",
                disabled && "cursor-not-allowed text-muted-foreground/45",
                !disabled && !isSelected && "hover:bg-blush-soft",
                isSelected && "bg-primary text-primary-foreground shadow-card",
                isToday && !isSelected && "ring-1 ring-rosewood",
                todayInView && isToday && "font-bold",
              )}
            >
              {toPersianNumber(jd)}
              {isToday && (
                <span
                  aria-hidden="true"
                  className={cn("absolute bottom-1 size-1 rounded-full", isSelected ? "bg-primary-foreground" : "bg-rosewood")}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
