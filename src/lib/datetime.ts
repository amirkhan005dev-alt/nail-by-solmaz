import { JALALI_MONTHS, WEEKDAYS_LONG, toGregorian, toJalaali } from "./jalali";
import { toPersianDigits } from "./format";

/** Salon local time zone. All booking dates are wall-clock dates in Tehran. */
export const SALON_TZ = "Asia/Tehran";

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: SALON_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: SALON_TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Today's date in Tehran as YYYY-MM-DD. */
export function tehranToday(): string {
  return dateFmt.format(new Date());
}

/** Current wall-clock time in Tehran, as minutes after midnight. */
export function tehranNowMinutes(): number {
  const parts = timeFmt.format(new Date()).split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return h * 60 + m;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateString(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseDate(date: string): { y: number; m: number; d: number } {
  const match = DATE_RE.exec(date);
  if (!match) throw new Error(`Invalid date: ${date}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatDate(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function addDays(date: string, days: number): string {
  const { y, m, d } = parseDate(date);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return formatDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(from: string, to: string): number {
  const a = parseDate(from);
  const b = parseDate(to);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

/** JS weekday number: 0 = Sunday … 6 = Saturday. */
export function weekdayOf(date: string): number {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function jalaliOf(date: string): { jy: number; jm: number; jd: number } {
  const { y, m, d } = parseDate(date);
  return toJalaali(y, m, d);
}

/** Date string for a Jalali date. */
export function fromJalali(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return formatDate(gy, gm, gd);
}

export function minutesToTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function timeToMinutes(time: string): number {
  const parts = time.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return h * 60 + m;
}

/** «۱۰:۳۰» */
export function formatTimeFa(minutes: number): string {
  return toPersianDigits(minutesToTime(minutes));
}

/** «شنبه ۹ دی ۱۴۰۵» */
export function formatDateLongFa(date: string): string {
  const { jy, jm, jd } = jalaliOf(date);
  return `${WEEKDAYS_LONG[weekdayOf(date)]!} ${toPersianDigits(String(jd))} ${JALALI_MONTHS[jm - 1]!} ${toPersianDigits(String(jy))}`;
}

/** «۹ دی ۱۴۰۵» */
export function formatDateFullFa(date: string): string {
  const { jy, jm, jd } = jalaliOf(date);
  return `${toPersianDigits(String(jd))} ${JALALI_MONTHS[jm - 1]!} ${toPersianDigits(String(jy))}`;
}

/** «۹ دی» */
export function formatDateShortFa(date: string): string {
  const { jm, jd } = jalaliOf(date);
  return `${toPersianDigits(String(jd))} ${JALALI_MONTHS[jm - 1]!}`;
}

export function formatDurationFa(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${toPersianDigits(String(h))} ساعت و ${toPersianDigits(String(m))} دقیقه`;
  if (h) return `${toPersianDigits(String(h))} ساعت`;
  return `${toPersianDigits(String(m))} دقیقه`;
}
