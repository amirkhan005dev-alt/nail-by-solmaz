import { describe, expect, it } from "vitest";

import {
  addDays,
  formatDateLongFa,
  formatDateShortFa,
  fromJalali,
  jalaliOf,
  tehranToday,
} from "./datetime";
import { jalaaliMonthLength, toGregorian, toJalaali } from "./jalali";

describe("jalali calendar", () => {
  it("converts known dates", () => {
    expect(toJalaali(2026, 12, 30)).toEqual({ jy: 1405, jm: 10, jd: 9 });
    expect(toJalaali(2026, 3, 21)).toEqual({ jy: 1405, jm: 1, jd: 1 });
    expect(toJalaali(2024, 3, 20)).toEqual({ jy: 1403, jm: 1, jd: 1 });
    expect(toJalaali(2025, 3, 21)).toEqual({ jy: 1404, jm: 1, jd: 1 });
  });

  it("round-trips through Gregorian", () => {
    const g = toGregorian(1405, 10, 9);
    expect(g).toEqual({ gy: 2026, gm: 12, gd: 30 });
    expect(fromJalali(1405, 10, 9)).toBe("2026-12-30");
  });

  it("knows month lengths and leap years", () => {
    expect(jalaaliMonthLength(1403, 12)).toBe(30);
    expect(jalaaliMonthLength(1404, 12)).toBe(29);
    expect(jalaaliMonthLength(1405, 7)).toBe(30);
  });

  it("formats Persian dates", () => {
    expect(jalaliOf("2026-12-30")).toEqual({ jy: 1405, jm: 10, jd: 9 });
    expect(formatDateLongFa("2026-12-30")).toBe("چهارشنبه ۹ دی ۱۴۰۵");
    expect(formatDateShortFa("2026-12-30")).toBe("۹ دی");
  });

  it("does date math and returns today", () => {
    expect(addDays("2026-12-30", 2)).toBe("2027-01-01");
    expect(addDays("2026-03-20", 1)).toBe("2026-03-21");
    expect(tehranToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
