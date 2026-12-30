import { fromJalali, jalaliOf, tehranToday } from "@/lib/datetime";
import { toPersianNumber } from "@/lib/format";
import { JALALI_MONTHS, jalaaliMonthLength } from "@/lib/jalali";

interface Props {
  value: string;
  onChange: (date: string) => void;
  idPrefix?: string;
  /** Earliest selectable date (YYYY-MM-DD). Defaults to today in Tehran. */
  minDate?: string;
}

/** Three-part Solar Hijri date picker that returns a Gregorian YYYY-MM-DD string. */
export function JalaliDateInput({ value, onChange, idPrefix = "jd", minDate }: Props) {
  const today = tehranToday();
  const fallback = jalaliOf(minDate && minDate > today ? minDate : today);
  const current = value ? jalaliOf(value) : fallback;
  const { jy, jm, jd } = current;
  const length = jalaaliMonthLength(jy, jm);

  function emit(nextY: number, nextM: number, nextD: number) {
    const maxDay = jalaaliMonthLength(nextY, nextM);
    const day = Math.min(Math.max(1, nextD), maxDay);
    onChange(fromJalali(nextY, nextM, day));
  }

  const years = [fallback.jy - 0, fallback.jy + 1, fallback.jy + 2];

  return (
    <div className="flex gap-2" dir="ltr">
      <select
        aria-label="روز"
        id={`${idPrefix}-day`}
        value={jd}
        onChange={(event) => emit(jy, jm, Number(event.target.value))}
        className="h-11 flex-1 cursor-pointer rounded-full border border-input bg-background px-3 text-sm"
      >
        {Array.from({ length }, (_, index) => index + 1).map((day) => (
          <option key={day} value={day}>
            {toPersianNumber(day)}
          </option>
        ))}
      </select>
      <select
        aria-label="ماه"
        id={`${idPrefix}-month`}
        value={jm}
        onChange={(event) => emit(jy, Number(event.target.value), jd)}
        className="h-11 flex-1 cursor-pointer rounded-full border border-input bg-background px-3 text-sm"
      >
        {JALALI_MONTHS.map((month, index) => (
          <option key={month} value={index + 1}>
            {month}
          </option>
        ))}
      </select>
      <select
        aria-label="سال"
        id={`${idPrefix}-year`}
        value={jy}
        onChange={(event) => emit(Number(event.target.value), jm, jd)}
        className="h-11 w-24 cursor-pointer rounded-full border border-input bg-background px-3 text-sm"
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {toPersianNumber(year)}
          </option>
        ))}
      </select>
    </div>
  );
}
