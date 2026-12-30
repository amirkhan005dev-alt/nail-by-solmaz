import { images } from "@/content/images";

export const SALON_CATEGORIES = [
  { id: "extensions", title: "کاشت ناخن", sort_order: 1 },
  { id: "care", title: "ترمیم و مراقبت", sort_order: 2 },
  { id: "color", title: "رنگ و ژلیش", sort_order: 3 },
  { id: "art", title: "طراحی و هنر", sort_order: 4 },
];

export interface ServiceSeed {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  details: string[];
  price: number;
  startsFrom?: boolean;
  durationMin: number;
  image: string;
  popular?: boolean;
}

const SEED_SERVICES: ServiceSeed[] = [
  {
    id: "powder-extension",
    categoryId: "extensions",
    title: "کاشت ناخن با پودر",
    description: "استحکام بالا و فرم دلخواه، مناسب ناخن‌های کوتاه و شکننده.",
    details: ["فرم‌دهی کامل و انتخاب طول با شما", "متریال باکیفیت و بهداشتی", "قابل ترکیب با طراحی و ژلیش"],
    price: 850_000,
    durationMin: 150,
    image: images.pricePowder,
    popular: true,
  },
  {
    id: "gel-extension",
    categoryId: "extensions",
    title: "کاشت ژل",
    description: "سبک و شفاف، با ظاهری نزدیک به ناخن طبیعی.",
    details: ["ظاهر طبیعی و سبک", "مناسب ناخن‌های ظریف", "امکان انتخاب فرم و رنگ"],
    price: 950_000,
    durationMin: 120,
    image: images.priceGel,
  },
  {
    id: "refill",
    categoryId: "care",
    title: "ترمیم کاشت",
    description: "پر کردن فاصله رشد ناخن و بازگرداندن فرم اولیه کاشت.",
    details: ["پر کردن فاصله رشد", "اصلاح فرم و لبه‌ها", "امکان تغییر رنگ و طرح"],
    price: 550_000,
    durationMin: 90,
    image: images.priceRefill,
  },
  {
    id: "laminate",
    categoryId: "care",
    title: "لمینت ناخن",
    description: "لایه‌ای نازک برای تقویت و زیبایی ناخن طبیعی.",
    details: ["کاهش شکنندگی ناخن", "ظاهر طبیعی و براق", "بدون افزایش طول"],
    price: 650_000,
    durationMin: 75,
    image: images.priceLaminate,
  },
  {
    id: "gel-polish",
    categoryId: "color",
    title: "ژلیش ناخن طبیعی",
    description: "رنگ یکدست و براق روی ناخن خودت، بدون افزایش طول.",
    details: ["رنگ‌های کلاسیک و روز", "خشک شدن سریع زیر دستگاه", "ماندگاری چند هفته‌ای"],
    price: 450_000,
    durationMin: 60,
    image: images.priceGelPolish,
  },
  {
    id: "nail-art",
    categoryId: "art",
    title: "طراحی ناخن",
    description: "از خطوط مینیمال تا گل‌های برجسته، متناسب با سلیقه تو.",
    details: ["طرح گل، خط، پاپیون و ماربل", "اجرا از روی عکس دلخواه شما", "روی کاشت یا ناخن طبیعی"],
    price: 100_000,
    startsFrom: true,
    durationMin: 30,
    image: images.priceNailArt,
    popular: true,
  },
  {
    id: "mani-pedi",
    categoryId: "care",
    title: "مانیکور و پدیکور",
    description: "مراقبت تخصصی و زیبایی دست و پا.",
    details: ["مرتب کردن کوتیکول", "سوهان و فرم‌دهی", "ماساژ و مرطوب‌سازی"],
    price: 400_000,
    durationMin: 60,
    image: images.nailSpa,
  },
  {
    id: "consultation",
    categoryId: "care",
    title: "مشاوره رایگان",
    description: "صحبت کوتاه درباره فرم، بلندی و طرح پیش از رزرو.",
    details: ["انتخاب فرم مناسب دست", "برآورد زمان و هزینه", "بدون هزینه"],
    price: 0,
    durationMin: 15,
    image: images.manicure,
  },
];

export const SERVICE_SEED: ServiceSeed[] = SEED_SERVICES;

export interface WorkingHourSeed {
  weekday: number;
  isClosed: boolean;
  openMin: number;
  closeMin: number;
}

/** 0 = Sunday … 6 = Saturday. The salon is open Saturday to Thursday, 10:00–20:00. */
const SEED_HOURS: WorkingHourSeed[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  isClosed: weekday === 5,
  openMin: 10 * 60,
  closeMin: 20 * 60,
}));

export const WORKING_HOURS_DEFAULTS: WorkingHourSeed[] = SEED_HOURS;

const SEED_SETTINGS: Record<string, string> = {
  slot_step_min: "30",
  booking_window_days: "60",
  min_lead_minutes: "30",
  cancellation_cutoff_hours: "6",
  reschedule_cutoff_hours: "6",
  deposit_percent: "0",
};

export const SETTINGS_DEFAULTS: Record<string, string> = SEED_SETTINGS;
