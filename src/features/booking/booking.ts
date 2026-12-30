import {
  offer,
  priceList,
  salon,
  unpricedServices,
  type BookingChannel,
  type PricedService,
} from "@/content/salon";
import { applyDiscount, formatToman, toPersianNumber } from "@/lib/format";

/**
 * One booking request, independent of how it is delivered. Online scheduling can
 * later add the nail artist, an exact time slot and a payment to this shape, and
 * replace `buildBookingUrl` with a call to the server.
 */
export interface BookingRequest {
  serviceId: string;
  name: string;
  /** Human-readable day, e.g. «شنبه ۱۳ دی». */
  day?: string;
  period?: string;
  useOffer: boolean;
}

export interface BookableService {
  id: string;
  title: string;
  priced?: PricedService;
}

export const bookableServices: BookableService[] = [
  ...priceList.map((item) => ({ id: item.id, title: item.title, priced: item })),
  ...unpricedServices,
];

export const dayPeriods = ["صبح", "بعدازظهر", "عصر"];

export function findService(id: string): BookableService | undefined {
  return bookableServices.find((service) => service.id === id);
}

export function priceLabel(service: BookableService, useOffer: boolean): string {
  if (service.id === "consultation") return "رایگان";
  if (!service.priced) return "با هماهنگی سالن";
  const { price, startsFrom } = service.priced;
  const amount = useOffer ? applyDiscount(price, offer.percent) : price;
  return `${startsFrom ? "از " : ""}${formatToman(amount)}`;
}

export function buildBookingMessage(request: BookingRequest): string {
  const service = findService(request.serviceId);
  if (!service) throw new Error(`Unknown service: ${request.serviceId}`);
  const discounted = request.useOffer && Boolean(service.priced);

  return [
    `سلام، می‌خواهم در ${salon.name} نوبت بگیرم.`,
    `نام: ${request.name.trim()}`,
    `خدمت: ${service.title}`,
    `تعرفه: ${priceLabel(service, discounted)}`,
    discounted ? `با تخفیف ${toPersianNumber(offer.percent)}٪ اولین مراجعه` : "",
    request.day ? `روز پیشنهادی: ${request.day}` : "",
    request.period ? `ساعت پیشنهادی: ${request.period}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildBookingUrl(channel: BookingChannel, message: string): string {
  const { whatsapp, mobile, phone, instagram } = salon.contact;
  switch (channel) {
    case "whatsapp":
      return `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
    case "sms":
      // "?&body=" is read by both iPhone and Android.
      return `sms:${mobile}?&body=${encodeURIComponent(message)}`;
    case "phone":
      return `tel:${phone}`;
    case "instagram":
      return instagram ? `https://ig.me/m/${instagram}` : "https://www.instagram.com/";
  }
}

export const channelHint: Record<BookingChannel, string> = {
  whatsapp: "درخواستت به شکل پیام آماده در واتساپ باز می‌شود؛ کافی است آن را بفرستی.",
  sms: "درخواستت به شکل پیامک آماده باز می‌شود؛ کافی است آن را بفرستی.",
  phone: "با زدن دکمه، تماس با سالن برقرار می‌شود.",
  instagram: "با زدن دکمه، گفت‌وگو با سالن در اینستاگرام باز می‌شود.",
};

/** The next open days, as labels in the Persian calendar. */
export function upcomingDays(from: Date, count = 7): string[] {
  const weekday = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" });
  const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" });
  const days: string[] = [];
  const cursor = new Date(from);
  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    if (!salon.contact.closedWeekdays.includes(cursor.getDay())) {
      days.push(`${weekday.format(cursor)} ${date.format(cursor)}`);
    }
  }
  return days;
}
