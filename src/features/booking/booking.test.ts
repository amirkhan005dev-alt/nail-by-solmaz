import { describe, expect, it } from "vitest";

import { priceList, salon } from "@/content/salon";
import { applyDiscount, formatToman, normalizePersian, toPersianDigits } from "@/lib/format";
import {
  buildBookingMessage,
  buildBookingUrl,
  findService,
  priceLabel,
  upcomingDays,
} from "./booking";

describe("prices", () => {
  it("shows prices in thousands of toman", () => {
    expect(formatToman(850_000)).toBe("۸۵۰ هزار تومان");
  });

  it("takes 20 percent off for the first visit", () => {
    expect(applyDiscount(850_000, 20)).toBe(680_000);
    const powder = findService("powder-extension");
    expect(powder && priceLabel(powder, true)).toBe("۶۸۰ هزار تومان");
  });

  it("marks nail art as a starting price", () => {
    const art = findService("nail-art");
    expect(art && priceLabel(art, false)).toBe("از ۱۰۰ هزار تومان");
  });

  it("labels exactly one service as most popular", () => {
    expect(priceList.filter((item) => item.popular).map((item) => item.id)).toEqual([
      "powder-extension",
    ]);
  });
});

describe("booking request", () => {
  it("carries the visitor's choices and discount", () => {
    const message = buildBookingMessage({
      serviceId: "refill",
      name: " نگار ",
      day: "شنبه ۱۳ دی",
      period: "عصر",
      useOffer: true,
    });
    expect(message).toContain("نام: نگار\n");
    expect(message).toContain("خدمت: ترمیم کاشت");
    expect(message).toContain("تعرفه: ۴۴۰ هزار تومان");
    expect(message).toContain("تخفیف ۲۰٪");
    expect(message).toContain("روز پیشنهادی: شنبه ۱۳ دی");
  });

  it("does not promise a discount on services without a price", () => {
    const message = buildBookingMessage({ serviceId: "mani-pedi", name: "نگار", useOffer: true });
    expect(message).not.toContain("تخفیف");
  });

  it("goes out as a ready-made text message to the salon's mobile", () => {
    const message = buildBookingMessage({ serviceId: "refill", name: "نگار", useOffer: false });
    expect(message).toContain("Nail by Solmaz");
    const url = buildBookingUrl(salon.bookingChannel, message);
    expect(url.startsWith("sms:09309440781?")).toBe(true);
    expect(decodeURIComponent(url.split("body=")[1] ?? "")).toBe(message);
  });

  it("never offers a Friday", () => {
    const days = upcomingDays(new Date(2026, 11, 30), 7);
    expect(days).toHaveLength(7);
    expect(days.some((day) => day.startsWith("جمعه"))).toBe(false);
  });
});

it("keeps the leading zero of a phone number", () => {
  expect(toPersianDigits("09309440781")).toBe("۰۹۳۰۹۴۴۰۷۸۱");
});

it("search ignores half-spaces and Arabic letter forms", () => {
  expect(normalizePersian("ناخن‌كاري")).toBe(normalizePersian("ناخن کاری"));
});
