import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Lock, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AuthForm } from "@/components/booking/auth-form";
import { JalaliCalendar } from "@/components/booking/jalali-calendar";
import { Container } from "@/components/site/primitives";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import type { DayAvailability, PublicConfig, Service } from "@/features/booking/types";
import { formatDateLongFa, formatDurationFa, formatTimeFa } from "@/lib/datetime";
import { formatToman, toPersianDigits } from "@/lib/format";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import {
  createAppointmentFn,
  getAvailabilityFn,
  getAvailabilityRangeFn,
  getPublicConfigFn,
  getSessionFn,
  listServicesFn,
} from "@/api";
import type { SessionUser } from "@/features/booking/types";

export const Route = createFileRoute("/booking/")({
  validateSearch: (search: Record<string, unknown>): { service?: string; date?: string; time?: number } => {
    const result: { service?: string; date?: string; time?: number } = {};
    if (typeof search["service"] === "string" && search["service"]) result.service = search["service"];
    if (typeof search["date"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["date"])) result.date = search["date"];
    if (typeof search["time"] === "number" && Number.isInteger(search["time"])) result.time = search["time"];
    return result;
  },
  loader: async () => {
    const [catalog, config, session] = await Promise.all([listServicesFn(), getPublicConfigFn(), getSessionFn()]);
    return { ...catalog, config, session };
  },
  head: () => ({
    meta: [
      { title: "رزرو نوبت آنلاین | Nail by Solmaz" },
      { name: "description", content: "رزرو نوبت آنلاین در سالن ناخن سولماز: انتخاب خدمت، تاریخ شمسی، ساعت آزاد و ثبت نوبت با کد پیگیری." },
    ],
  }),
  component: BookingPage,
});

const STEPS = ["انتخاب خدمت", "انتخاب تاریخ", "انتخاب ساعت", "اطلاعات شما", "تأیید نهایی"];

function priceText(service: Service): string {
  if (service.price === 0) return "رایگان";
  return `${service.startsFrom ? "از " : ""}${formatToman(service.price)}`;
}

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="مراحل رزرو">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:text-[0.8125rem]",
                active && "bg-primary text-primary-foreground",
                done && "bg-blush text-foreground",
                !active && !done && "bg-card text-muted-foreground ring-1 ring-border",
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden="true" /> : <span>{toPersianDigits(String(index + 1))}</span>}
              {label}
            </span>
            {index < STEPS.length - 1 && <span aria-hidden="true" className="hidden h-px w-4 bg-border sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}

function BookingPage() {
  const { services, config, session } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();

  const initialService = services.find((item) => item.id === search.service)?.id ?? null;
  const [step, setStep] = useState(initialService ? (search.date ? (search.time !== undefined ? 3 : 2) : 1) : 0);
  const [serviceId, setServiceId] = useState<string | null>(initialService);
  const [date, setDate] = useState<string | null>(search.date ?? null);
  const [startMin, setStartMin] = useState<number | null>(search.time ?? null);
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(session);
  const [name, setName] = useState(session?.name ?? "");
  const [phone, setPhone] = useState(session?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const service = useMemo(() => services.find((item) => item.id === serviceId) ?? null, [services, serviceId]);
  const dayAvailability = useMemo(() => days?.find((day) => day.date === date) ?? null, [days, date]);
  const maxDate = days?.at(-1)?.date ?? "";

  // Load the availability of every day in the booking window for the selected service.
  useEffect(() => {
    if (!serviceId) {
      setDays(null);
      return;
    }
    let cancelled = false;
    setDays(null);
    getAvailabilityRangeFn({ data: { serviceId } })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setDays(result.days);
        else setError(result.error);
      })
      .catch(() => !cancelled && setError("دریافت زمان‌های آزاد ناموفق بود."));
    return () => {
      cancelled = true;
    };
  }, [serviceId]);

  // Drop selections that are no longer valid for the chosen service.
  useEffect(() => {
    if (!days) return;
    if (date && !days.some((day) => day.date === date && day.open)) {
      setDate(null);
      setStartMin(null);
    }
  }, [days, date]);

  function refreshDay(targetDate: string): Promise<void> {
    if (!service) return Promise.resolve();
    setLoadingSlots(true);
    return getAvailabilityFn({ data: { serviceId: service.id, date: targetDate } })
      .then((result) => {
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setDays((current) => {
          if (!current) return current;
          const next = current.map((day) => (day.date === targetDate ? result.availability : day));
          return next.some((day) => day.date === targetDate) ? next : [...next, result.availability];
        });
        if (!result.availability.slots.some((slot) => slot.startMin === startMin)) setStartMin(null);
      })
      .catch(() => setError("بروزرسانی زمان‌های آزاد ناموفق بود."))
      .finally(() => setLoadingSlots(false));
  }

  function goToStep(next: number) {
    setError("");
    if (next === 2 && date) void refreshDay(date);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function confirm() {
    if (!service || !date || startMin === null) return;
    setError("");
    setSubmitting(true);
    try {
      const result = await createAppointmentFn({
        data: { serviceId: service.id, date, startMin, name, phone, notes },
      });
      if (!result.ok) {
        setError(result.error);
        void refreshDay(date);
        return;
      }
      await navigate({ to: "/booking/success", search: { ref: result.appointment.reference } });
    } catch {
      setError("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  }

  const normalizedPhone = normalizePhone(phone);
  const detailsValid = name.trim().length >= 2 && isValidPhone(normalizedPhone);

  function timePeriod(start: number): string {
    if (start < 12 * 60) return "صبح";
    if (start < 17 * 60) return "بعدازظهر";
    return "عصر";
  }

  const groupedSlots = useMemo(() => {
    const slots = dayAvailability?.slots ?? [];
    const groups: { label: string; slots: DayAvailability["slots"] }[] = [
      { label: "صبح", slots: [] },
      { label: "بعدازظهر", slots: [] },
      { label: "عصر", slots: [] },
    ];
    for (const slot of slots) {
      const label = timePeriod(slot.startMin);
      groups.find((group) => group.label === label)?.slots.push(slot);
    }
    return groups.filter((group) => group.slots.length > 0);
  }, [dayAvailability]);

  return (
    <>
      <SiteHeader />
      <main className="bg-blush-soft/40 pb-16">
        <section className="border-b border-border/60 py-8 lg:py-10">
          <Container>
            <p className="text-sm font-medium text-rosewood">رزرو آنلاین</p>
            <h1 className="mt-1 font-display text-4xl leading-tight font-medium sm:text-5xl">نوبتت را رزرو کن</h1>
            <div className="mt-5">
              <StepIndicator current={step} />
            </div>
          </Container>
        </section>

        <Container className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="min-w-0 rounded-2xl bg-card p-5 shadow-card sm:p-7">
            {step === 0 && (
              <>
                <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-base">۱</span>
                  چه خدمتی می‌خواهی؟
                </h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  تعرفه و مدت زمان هر خدمت از قبل مشخص است. در هر نوبت یک خدمت رزرو می‌شود؛ برای خدمات بیشتر می‌توانی نوبت جداگانه بگیری.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {services.map((item) => {
                    const active = item.id === serviceId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          if (item.id !== serviceId) {
                            setServiceId(item.id);
                            setDate(null);
                            setStartMin(null);
                          }
                        }}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-start transition-all duration-300",
                          active ? "border-primary bg-blush-soft/70 shadow-card" : "border-border hover:border-foreground/40",
                        )}
                      >
                        <img src={item.image} alt="" className="size-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold">{item.title}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                            <Clock className="size-3.5" aria-hidden="true" />
                            {formatDurationFa(item.durationMin)}
                          </span>
                          <span className="mt-1 block text-sm font-semibold">{priceText(item)}</span>
                        </span>
                        {active && <Check className="size-5 shrink-0 text-rosewood" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-6 flex justify-end">
                  <Button disabled={!serviceId} onClick={() => goToStep(1)}>
                    ادامه: انتخاب تاریخ
                    <ArrowLeft aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}

            {step === 1 && service && (
              <>
                <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-base">۲</span>
                  چه روزی برایت بهتر است؟
                </h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  روزهای فعال با رنگ روشن مشخص‌اند. جمعه‌ها، تعطیلات و روزهای پر از نوبت غیرفعال هستند.
                </p>
                {!days ? (
                  <p className="mt-6 text-sm text-muted-foreground">در حال دریافت تقویم…</p>
                ) : (
                  <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
                    <JalaliCalendar days={days} selected={date} onSelect={(value) => setDate(value)} />
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-3 rounded-full bg-primary" aria-hidden="true" /> روز انتخاب‌شده
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-3 rounded-full ring-1 ring-rosewood" aria-hidden="true" /> امروز
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-3 rounded-full bg-blush" aria-hidden="true" /> روزهای آزاد قابل انتخاب
                      </div>
                      {date && (
                        <div className="mt-4 rounded-xl bg-blush-soft p-4">
                          <p className="font-bold">{formatDateLongFa(date)}</p>
                          <p className="mt-1 text-xs leading-6 text-muted-foreground">
                            خدمات: {service.title} · {formatDurationFa(service.durationMin)}
                          </p>
                        </div>
                      )}
                      {maxDate && (
                        <p className="text-xs leading-6 text-muted-foreground">
                          نوبت‌دهی تا {formatDateLongFa(maxDate)} باز است.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div className="mt-6 flex justify-between gap-3">
                  <Button variant="outline" onClick={() => goToStep(0)}>
                    <ArrowRight aria-hidden="true" />
                    مرحله قبل
                  </Button>
                  <Button disabled={!date} onClick={() => goToStep(2)}>
                    ادامه: انتخاب ساعت
                    <ArrowLeft aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}

            {step === 2 && service && date && (
              <>
                <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-base">۳</span>
                  چه ساعتی؟
                </h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  <CalendarDays className="me-1 inline size-4" aria-hidden="true" />
                  {formatDateLongFa(date)} — زمان‌ها بر اساس مدت خدمت ({formatDurationFa(service.durationMin)}) و نوبت‌های ثبت‌شده محاسبه شده‌اند.
                </p>

                {error && (
                  <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                    {error}
                  </p>
                )}

                {loadingSlots && !days ? (
                  <p className="mt-6 text-sm text-muted-foreground">در حال بررسی زمان‌های آزاد…</p>
                ) : groupedSlots.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-input px-5 py-8 text-center">
                    <p className="font-bold">برای این روز ساعت آزادی باقی نمانده</p>
                    <p className="mt-1 text-sm text-muted-foreground">روز دیگری را انتخاب کن.</p>
                    <Button variant="outline" className="mt-4" onClick={() => goToStep(1)}>
                      تغییر تاریخ
                    </Button>
                  </div>
                ) : (
                  <div className="mt-5 space-y-5">
                    {groupedSlots.map((group) => (
                      <div key={group.label}>
                        <h3 className="text-sm font-bold text-muted-foreground">{group.label}</h3>
                        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                          {group.slots.map((slot) => (
                            <button
                              key={slot.startMin}
                              type="button"
                              aria-pressed={startMin === slot.startMin}
                              onClick={() => setStartMin(slot.startMin)}
                              className={cn(
                                "cursor-pointer rounded-xl border px-2 py-2.5 text-center transition-colors",
                                startMin === slot.startMin
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-background hover:border-foreground",
                              )}
                            >
                              <span className="block text-sm font-bold">{formatTimeFa(slot.startMin)}</span>
                              <span className={cn("mt-0.5 block text-[0.6875rem]", startMin === slot.startMin ? "text-primary-foreground/80" : "text-muted-foreground")}>
                                تا {formatTimeFa(slot.endMin)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-3">
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => goToStep(1)}>
                      <ArrowRight aria-hidden="true" />
                      مرحله قبل
                    </Button>
                    <Button variant="ghost" disabled={loadingSlots} onClick={() => void refreshDay(date)}>
                      بروزرسانی زمان‌ها
                    </Button>
                  </div>
                  <Button disabled={startMin === null} onClick={() => goToStep(3)}>
                    ادامه: اطلاعات من
                    <ArrowLeft aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-base">۴</span>
                  اطلاعات شما
                </h2>

                {!user ? (
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <AuthForm
                      title="برای ثبت نوبت وارد شوید"
                      onSuccess={(nextUser) => {
                        setUser(nextUser);
                        if (!name) setName(nextUser.name);
                        setPhone(nextUser.phone);
                        setError("");
                      }}
                    />
                    <div className="rounded-2xl bg-blush-soft/70 p-5 text-sm leading-7">
                      <h3 className="flex items-center gap-2 font-bold">
                        <Lock className="size-4" aria-hidden="true" />
                        چرا حساب کاربری؟
                      </h3>
                      <p className="mt-2 text-muted-foreground">
                        نوبت‌هایت در حساب کاربری و پایگاه‌داده سالن ثبت می‌شود تا هر زمان بتوانی آن‌ها را ببینی، جابه‌جا یا لغو کنی.
                      </p>
                      <p className="mt-3 text-muted-foreground">
                        ورود با شماره موبایل و رمز عبور است؛ سرویس پیامک در حال حاضر متصل نیست، پس کد یک‌بارمصرف فرستاده نمی‌شود.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-center gap-2 rounded-xl bg-blush-soft/70 px-4 py-3 text-sm">
                      <UserRound className="size-4" aria-hidden="true" />
                      وارد شده با شماره <bdi dir="ltr" className="font-bold">{toPersianDigits(user.phone)}</bdi>
                    </div>
                    <div>
                      <label htmlFor="booking-name" className="mb-1.5 block text-sm font-bold">
                        نام و نام خانوادگی
                      </label>
                      <input
                        id="booking-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        autoComplete="name"
                        maxLength={80}
                        className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
                      />
                    </div>
                    <div>
                      <label htmlFor="booking-phone" className="mb-1.5 block text-sm font-bold">
                        شماره موبایل
                      </label>
                      <input
                        id="booking-phone"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        inputMode="tel"
                        autoComplete="tel"
                        dir="ltr"
                        maxLength={20}
                        className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
                      />
                      {phone.length > 0 && !isValidPhone(normalizedPhone) && (
                        <p className="mt-1.5 text-xs text-destructive">شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="booking-notes" className="mb-1.5 block text-sm font-bold">
                        توضیحات (اختیاری)
                      </label>
                      <textarea
                        id="booking-notes"
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="مثلاً رنگ یا طرح دلخواه، حساسیت پوستی یا نکته خاص"
                        className="w-full rounded-2xl border border-input bg-background px-5 py-3 text-base"
                      />
                    </div>
                    <div className="flex flex-wrap justify-between gap-3 pt-2">
                      <Button variant="outline" onClick={() => goToStep(2)}>
                        <ArrowRight aria-hidden="true" />
                        مرحله قبل
                      </Button>
                      <Button disabled={!detailsValid} onClick={() => goToStep(4)}>
                        ادامه: بازبینی نهایی
                        <ArrowLeft aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {step === 4 && service && date && startMin !== null && (
              <>
                <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-base">۵</span>
                  بازبینی و تأیید
                </h2>
                <dl className="mt-5 divide-y divide-border rounded-2xl border border-border">
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="flex items-center gap-3 text-sm text-muted-foreground">
                      <img src={service.image} alt="" className="size-12 rounded-xl object-cover" />
                      خدمت
                    </dt>
                    <dd className="text-end text-sm font-bold">{service.title}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="text-sm text-muted-foreground">تاریخ</dt>
                    <dd className="text-sm font-bold">{formatDateLongFa(date)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="text-sm text-muted-foreground">ساعت</dt>
                    <dd className="text-sm font-bold">
                      {formatTimeFa(startMin)} تا {formatTimeFa(startMin + service.durationMin)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="text-sm text-muted-foreground">مدت زمان</dt>
                    <dd className="text-sm font-bold">{formatDurationFa(service.durationMin)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="text-sm text-muted-foreground">نام</dt>
                    <dd className="text-sm font-bold">{name.trim()}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <dt className="text-sm text-muted-foreground">موبایل</dt>
                    <dd className="text-sm font-bold">
                      <bdi dir="ltr">{toPersianDigits(normalizedPhone)}</bdi>
                    </dd>
                  </div>
                  {notes.trim() && (
                    <div className="flex items-start justify-between gap-4 p-4">
                      <dt className="shrink-0 text-sm text-muted-foreground">توضیحات</dt>
                      <dd className="text-end text-sm">{notes.trim()}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4 rounded-b-2xl bg-blush-soft/60 p-4">
                    <dt className="text-sm font-bold">مبلغ قابل پرداخت</dt>
                    <dd className="font-display text-2xl font-semibold">{priceText(service)}</dd>
                  </div>
                </dl>

                <div className="mt-4 space-y-2 rounded-xl bg-card text-xs leading-6 text-muted-foreground ring-1 ring-border">
                  <div className="p-4">
                    <p>
                      پرداخت در سالن انجام می‌شود و درگاه پرداخت آنلاین هنوز متصل نیست.
                      {config.depositPercent > 0 && ` پیش‌پرداخت ${toPersianDigits(String(config.depositPercent))}٪ هنگام حضور دریافت می‌شود.`}
                    </p>
                    <p className="mt-1">
                      نوبت پس از ثبت، «در انتظار تأیید» است و با تأیید سالن قطعی می‌شود. کد پیگیری بلافاصله به شما نمایش داده می‌شود.
                      {!config.smsConfigured && " سرویس پیامک متصل نیست؛ اطلاع‌رسانی فعلاً در پنل سالن ثبت می‌شود."}
                    </p>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-3">
                  <Button variant="outline" disabled={submitting} onClick={() => goToStep(3)}>
                    <ArrowRight aria-hidden="true" />
                    مرحله قبل
                  </Button>
                  <Button disabled={submitting} onClick={() => void confirm()}>
                    {submitting ? "در حال ثبت نوبت…" : "تأیید و ثبت نوبت"}
                    <Check aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}

            {step > 0 && error && step !== 2 && step !== 4 && (
              <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <aside className="rounded-2xl bg-card p-5 shadow-card lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-medium">خلاصه رزرو</h2>
            {service ? (
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center gap-3">
                  <img src={service.image} alt="" className="size-14 rounded-xl object-cover" />
                  <div>
                    <p className="font-bold">{service.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDurationFa(service.durationMin)}</p>
                  </div>
                </div>
                <p className="pt-2 text-muted-foreground">
                  تاریخ: <span className="font-medium text-foreground">{date ? formatDateLongFa(date) : "انتخاب نشده"}</span>
                </p>
                <p className="text-muted-foreground">
                  ساعت: <span className="font-medium text-foreground">{startMin !== null ? formatTimeFa(startMin) : "انتخاب نشده"}</span>
                </p>
                <p className="border-t pt-3 text-muted-foreground">
                  مبلغ: <span className="font-display text-xl font-semibold text-foreground">{priceText(service)}</span>
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">هنوز خدمتی انتخاب نشده است.</p>
            )}
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              لغو یا جابه‌جایی نوبت تا {toPersianDigits(String(config.settings.cancellationCutoffHours))} ساعت قبل از نوبت از بخش «نوبت‌های من» ممکن است.
            </p>
            <Link to="/designs" className="mt-3 inline-block text-xs font-semibold text-rosewood hover:underline">
              مشاهده همه خدمات و جزئیات
            </Link>
          </aside>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
