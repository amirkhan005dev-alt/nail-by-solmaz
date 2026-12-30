import { images } from "./images";

/**
 * Everything the salon owner may want to change lives in this file:
 * name, contact details, prices, offer, reviews and questions.
 * A future admin panel can replace these constants with data of the same shape.
 */

export type BookingChannel = "whatsapp" | "sms" | "phone" | "instagram";

export const salon = {
  name: "Nail by Solmaz",
  /** The logo sets the name in two lines. */
  wordmarkLead: "NAIL BY",
  wordmark: "SOLMAZ",
  tagline: "سالن تخصصی کاشت و طراحی ناخن؛ جایی برای آرامش، ظرافت و حس خوب.",
  seo: {
    title: "Nail by Solmaz | کاشت، ترمیم و طراحی تخصصی ناخن",
    description:
      "کاشت ناخن، ترمیم، ژلیش، لمینت و طراحی اختصاصی ناخن با متریال باکیفیت و تعرفه شفاف. خدمت دلخواهت را انتخاب کن و نوبت بگیر.",
  },
  contact: {
    /** Receives booking texts; empty lets the visitor choose the recipient. */
    mobile: "09309440781",
    phoneDisplay: "۰۹۳۰۹۴۴۰۷۸۱",
    phone: "09309440781",
    // Placeholders from here on, until the owner sends the real details.
    /** International format without "+", e.g. 98912…; empty lets the visitor choose the chat. */
    whatsapp: "",
    /** Handles without "@"; empty links to the network's home page. */
    instagram: "",
    telegram: "",
    address: "تهران، خیابان نمونه، پلاک ۰۰، طبقه ۰",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Tehran",
    hours: ["شنبه تا پنجشنبه: ۱۰ تا ۲۰", "جمعه‌ها: تعطیل"],
    /** JavaScript weekday numbers (0 = Sunday … 5 = Friday). */
    closedWeekdays: [5],
  },
  /** Where booking requests go until online scheduling exists. */
  bookingChannel: "sms" as BookingChannel,
};

export const offer = {
  percent: 20,
  eyebrow: "پیشنهاد ویژه",
  title: "زیبایی بیشتر، هزینه کمتر",
  description: "برای اولین مراجعه، از تخفیف ویژه خدمات سالن بهره‌مند شوید. اعمال تخفیف هنگام تأیید نوبت توسط سالن انجام می‌شود.",
};

export const navigation = [
  { to: "/", label: "خانه" },
  { to: "/designs", label: "طراحی ناخن" },
  { to: "/salon", label: "سالن" },
  { to: "/contact", label: "تماس" },
  { to: "/my-appointments", label: "نوبت‌های من" },
] as const;

export interface PricedService {
  id: string;
  title: string;
  description: string;
  /** In toman. */
  price: number;
  /** True when the price is a starting point. */
  startsFrom?: boolean;
  duration: string;
  image: string;
  popular?: boolean;
}

export const priceList: PricedService[] = [
  {
    id: "powder-extension",
    title: "کاشت ناخن با پودر",
    description: "استحکام بالا و فرم دلخواه، مناسب ناخن‌های کوتاه و شکننده.",
    price: 850_000,
    duration: "حدود ۲ ساعت و نیم",
    image: images.pricePowder,
    popular: true,
  },
  {
    id: "gel-extension",
    title: "کاشت ژل",
    description: "سبک و شفاف، با ظاهری نزدیک به ناخن طبیعی.",
    price: 950_000,
    duration: "حدود ۲ ساعت",
    image: images.priceGel,
  },
  {
    id: "refill",
    title: "ترمیم کاشت",
    description: "پر کردن فاصله رشد ناخن و بازگرداندن فرم اولیه کاشت.",
    price: 550_000,
    duration: "حدود ۱ ساعت و نیم",
    image: images.priceRefill,
  },
  {
    id: "laminate",
    title: "لمینت ناخن",
    description: "لایه‌ای نازک برای تقویت و زیبایی ناخن طبیعی.",
    price: 650_000,
    duration: "حدود ۷۵ دقیقه",
    image: images.priceLaminate,
  },
  {
    id: "gel-polish",
    title: "ژلیش ناخن طبیعی",
    description: "رنگ یکدست و براق روی ناخن خودت، بدون افزایش طول.",
    price: 450_000,
    duration: "حدود ۱ ساعت",
    image: images.priceGelPolish,
  },
  {
    id: "nail-art",
    title: "طراحی ناخن",
    description: "از خطوط مینیمال تا گل‌های برجسته، متناسب با سلیقه تو.",
    price: 100_000,
    startsFrom: true,
    duration: "از ۲۰ دقیقه",
    image: images.priceNailArt,
  },
];

export type ServiceIcon = "extension" | "refill" | "polish" | "art" | "laminate" | "spa";

export interface SalonService {
  id: string;
  title: string;
  description: string;
  details: string[];
  icon: ServiceIcon;
  image: string;
  imageAlt: string;
  /** Item in the price list or in `unpricedServices` that this card books. */
  bookingId: string;
}

export const services: SalonService[] = [
  {
    id: "extensions",
    title: "کاشت ناخن",
    description: "ایجاد فرم زیبا و مقاوم متناسب با فرم دست.",
    details: ["با پودر یا ژل", "انتخاب فرم و بلندی با تو", "قابل ترکیب با طراحی و ژلیش"],
    icon: "extension",
    image: images.extensions,
    imageAlt: "ناخن‌های کاشته‌شده فرنچ با نوک سفید",
    bookingId: "powder-extension",
  },
  {
    id: "refill",
    title: "ترمیم ناخن",
    description: "بازسازی و ترمیم کاشت قبلی با ظرافت.",
    details: ["پر کردن فاصله رشد", "اصلاح فرم و لبه‌ها", "امکان تغییر رنگ و طرح"],
    icon: "refill",
    image: images.darkRed,
    imageAlt: "ناخن‌های بلند زرشکی براق پس از ترمیم",
    bookingId: "refill",
  },
  {
    id: "gel-polish",
    title: "ژلیش ناخن",
    description: "رنگی درخشان و ماندگار برای ناخن‌های طبیعی.",
    details: ["مناسب ناخن طبیعی", "رنگ‌های کلاسیک و روز", "خشک شدن سریع زیر دستگاه"],
    icon: "polish",
    image: images.gelPolish,
    imageAlt: "ژلیش صورتی ملایم روی ناخن طبیعی",
    bookingId: "gel-polish",
  },
  {
    id: "nail-art",
    title: "طراحی ناخن",
    description: "طراحی هنری، مینیمال و اختصاصی.",
    details: ["طرح گل، خط، پاپیون و ماربل", "اجرا از روی عکس دلخواه تو", "روی کاشت یا ناخن طبیعی"],
    icon: "art",
    image: images.nailArt,
    imageAlt: "طراحی گل سفید و طلایی روی ناخن نود",
    bookingId: "nail-art",
  },
  {
    id: "laminate",
    title: "لمینت ناخن",
    description: "تقویت و زیباسازی ناخن طبیعی.",
    details: ["کمک به کاهش شکنندگی", "ظاهر طبیعی و براق", "بدون افزایش طول"],
    icon: "laminate",
    image: images.manicure,
    imageAlt: "ناخن‌های لمینت‌شده با ظاهر طبیعی",
    bookingId: "laminate",
  },
  {
    id: "mani-pedi",
    title: "مانیکور و پدیکور",
    description: "مراقبت تخصصی و زیبایی دست و پا.",
    details: ["مرتب کردن کوتیکول", "سوهان و فرم‌دهی", "ماساژ و مرطوب‌سازی دست و پا"],
    icon: "spa",
    image: images.nailSpa,
    imageAlt: "فضای مانیکور با شمع، گل رز و دستگاه خشک‌کن",
    bookingId: "mani-pedi",
  },
];

/** Bookable items whose price is agreed with the salon. */
export const unpricedServices = [
  { id: "mani-pedi", title: "مانیکور و پدیکور" },
  { id: "consultation", title: "مشاوره رایگان" },
];

export const gallery = [
  { image: images.galleryPink, title: "کاشت نود و صورتی" },
  { image: images.galleryBurgundy, title: "طراحی زرشکی" },
  { image: images.galleryBow, title: "طراحی پاپیونی" },
  { image: images.galleryFloral, title: "طراحی سفید و گل‌دار" },
  { image: images.galleryOlive, title: "طراحی سبز زیتونی" },
  { image: images.galleryBlue, title: "طراحی آبی" },
];

/** Shown after “view all”. */
export const moreGallery = [
  { image: images.extensions, title: "فرنچ کلاسیک" },
  { image: images.darkRed, title: "زرشکی بلند و براق" },
  { image: images.nailArt, title: "شکوفه و طلا" },
  { image: images.priceNailArt, title: "گل سفید مینیمال" },
  { image: images.priceGelPolish, title: "ژلیش رز" },
  { image: images.gelPolish, title: "صورتی ملایم" },
];

/** Sample reviews: replace with real ones before launch. */
export const testimonials = [
  {
    name: "نگار احمدی",
    avatar: images.clients[0],
    rating: 5,
    text: "فرم کاشت دقیقاً همونی شد که می‌خواستم. خیلی تمیز و با حوصله کار کردن.",
  },
  {
    name: "مریم رضایی",
    avatar: images.clients[1],
    rating: 5,
    text: "فضای سالن آروم و قشنگه و از رعایت بهداشت واقعاً خیالم راحت بود.",
  },
  {
    name: "شیرین کاظمی",
    avatar: images.clients[2],
    rating: 5,
    text: "قیمت از اول مشخص بود و آخر کار هیچ هزینه اضافه‌ای نداشت.",
  },
  {
    name: "الناز مرادی",
    avatar: images.clients[3],
    rating: 5,
    text: "عکس طرح رو نشون دادم و حتی قشنگ‌تر از عکس دراومد!",
  },
  {
    name: "پروانه صادقی",
    avatar: images.clients[4],
    rating: 5,
    text: "لمینت ناخن‌هام خیلی طبیعی شده و دیگه مثل قبل نمی‌شکنه.",
  },
  {
    name: "سارا حسینی",
    avatar: images.clients[5],
    rating: 5,
    text: "ترمیمم سر وقت انجام شد و ناخن‌هام مثل روز اول شدن.",
  },
];

export const faqs = [
  {
    question: "کاشت ناخن چقدر زمان می‌برد؟",
    answer:
      "بسته به روش کاشت، بلندی و طرح انتخابی، معمولاً بین ۲ تا ۳ ساعت. اگر طراحی پرجزئیات می‌خواهی، زمان بیشتری در نظر بگیر.",
  },
  {
    question: "ماندگاری کاشت ناخن چقدر است؟",
    answer:
      "کاشت با ترمیم منظم و مراقبت درست معمولاً چند ماه زیبا می‌ماند. سرعت رشد ناخن و کار روزانه با دست‌ها هم روی ماندگاری اثر دارد.",
  },
  {
    question: "هر چند وقت یک‌بار به ترمیم نیاز داریم؟",
    answer:
      "معمولاً هر ۳ تا ۴ هفته یک‌بار. اگر گوشه‌ای از کاشت بلند شد یا ترک خورد، زودتر برای ترمیم بیا.",
  },
  {
    question: "آیا امکان انتخاب طرح اختصاصی وجود دارد؟",
    answer:
      "بله. عکس طرح دلخواهت را همراه بیاور یا برایمان بفرست تا متناسب با فرم ناخن و رنگ پوستت اجرا کنیم.",
  },
  {
    question: "چگونه می‌توان نوبت رزرو کرد؟",
    answer:
      "در بخش رزرو نوبت، خدمت و زمان دلخواهت را انتخاب کن و درخواست را برای سالن بفرست. نوبت بعد از تأیید سالن قطعی می‌شود.",
  },
  {
    question: "شرایط لغو یا تغییر نوبت چیست؟",
    answer:
      "اگر برنامه‌ات تغییر کرد، هرچه زودتر با سالن تماس بگیر تا زمان دیگری برایت هماهنگ کنیم.",
  },
];

export const legal = {
  terms: {
    title: "قوانین و مقررات",
    paragraphs: [
      "قیمت‌های این صفحه تعرفه پایه خدمات است و مبلغ نهایی پیش از شروع کار با تو هماهنگ می‌شود.",
      "ارسال درخواست رزرو به معنی قطعی شدن نوبت نیست؛ نوبت پس از تأیید سالن ثبت می‌شود.",
      "تخفیف ویژه فقط برای اولین مراجعه در نظر گرفته می‌شود.",
    ],
  },
  privacy: {
    title: "حریم خصوصی",
    paragraphs: [
      "نام، شماره موبایل و نوبت‌های شما فقط برای مدیریت نوبت‌های سالن در پایگاه‌داده این سایت ذخیره می‌شود.",
      "نوبت‌های شما فقط برای خودتان و مدیر سالن قابل مشاهده است و در اختیار شخص دیگری قرار نمی‌گیرد.",
    ],
  },
};
