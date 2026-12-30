import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CheckCircle2, Clock, Copy, Hourglass, UserRound } from "lucide-react";
import { useState } from "react";

import { Container } from "@/components/site/primitives";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import { formatDateLongFa, formatDurationFa, formatTimeFa } from "@/lib/datetime";
import { formatToman, toPersianDigits } from "@/lib/format";
import { getAppointmentFn } from "@/api";

export const Route = createFileRoute("/booking/success")({
  validateSearch: (search: Record<string, unknown>): { ref?: string } => ({
    ...(typeof search["ref"] === "string" && search["ref"] ? { ref: search["ref"] } : {}),
  }),
  loaderDeps: ({ search }) => ({ ref: search.ref ?? "" }),
  loader: async ({ deps }) => {
    if (!/^NB-[A-Z0-9]{6}$/.test(deps.ref)) {
      return { ok: false as const, error: "کد پیگیری معتبر نیست." };
    }
    try {
      return await getAppointmentFn({ data: { reference: deps.ref } });
    } catch {
      return { ok: false as const, error: "دریافت اطلاعات نوبت ناموفق بود." };
    }
  },
  head: () => ({
    meta: [{ title: "نوبت ثبت شد | Nail by Solmaz" }],
  }),
  component: BookingSuccessPage,
});

function BookingSuccessPage() {
  const result = Route.useLoaderData();
  const [copied, setCopied] = useState(false);

  async function copyReference(reference: string) {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access can be refused by the browser; the code is visible on screen.
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="bg-blush-soft/40 py-12 lg:py-16">
        <Container className="max-w-2xl">
          {!result.ok ? (
            <div className="rounded-2xl bg-card p-8 text-center shadow-card">
              <h1 className="font-display text-4xl font-medium">نوبت پیدا نشد</h1>
              <p role="alert" className="mt-2 text-sm leading-7 text-muted-foreground">
                {result.error}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link to="/booking">رزرو نوبت جدید</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/my-appointments">نوبت‌های من</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-card p-6 text-center shadow-card sm:p-9">
              <CheckCircle2 className="mx-auto size-14 text-rosewood" strokeWidth={1.4} aria-hidden="true" />
              <h1 className="mt-3 font-display text-4xl leading-tight font-medium sm:text-5xl">درخواست نوبت ثبت شد</h1>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                نوبت شما در پایگاه‌داده سالن ذخیره شد و در انتظار تأیید سالن است.
              </p>

              <div className="mx-auto mt-6 inline-flex items-center gap-3 rounded-2xl bg-blush-soft px-5 py-3">
                <span className="text-sm text-muted-foreground">کد پیگیری</span>
                <bdi dir="ltr" className="font-display text-3xl font-semibold tracking-wider">
                  {result.appointment.reference}
                </bdi>
                <button
                  type="button"
                  onClick={() => void copyReference(result.appointment.reference)}
                  aria-label="کپی کد پیگیری"
                  className="grid size-9 cursor-pointer place-items-center rounded-full transition-colors hover:bg-blush"
                >
                  <Copy className="size-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1 h-5 text-xs text-rosewood" aria-live="polite">
                {copied ? "کپی شد" : ""}
              </p>

              <dl className="mt-5 divide-y divide-border rounded-2xl border border-border text-start text-sm">
                <div className="flex items-center justify-between gap-4 p-4">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4" aria-hidden="true" />
                    تاریخ
                  </dt>
                  <dd className="font-bold">{formatDateLongFa(result.appointment.date)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 p-4">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-4" aria-hidden="true" />
                    ساعت
                  </dt>
                  <dd className="font-bold">
                    {formatTimeFa(result.appointment.startMin)} تا {formatTimeFa(result.appointment.endMin)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 p-4">
                  <dt className="text-muted-foreground">خدمت</dt>
                  <dd className="font-bold">{result.appointment.serviceTitle}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 p-4">
                  <dt className="text-muted-foreground">مدت</dt>
                  <dd className="font-bold">{formatDurationFa(result.appointment.durationMin)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 p-4">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <UserRound className="size-4" aria-hidden="true" />
                    به نام
                  </dt>
                  <dd className="font-bold">{result.appointment.customerName}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-b-2xl bg-blush-soft/60 p-4">
                  <dt className="font-bold">مبلغ</dt>
                  <dd className="font-display text-2xl font-semibold">
                    {result.appointment.servicePrice === 0 ? "رایگان" : formatToman(result.appointment.servicePrice)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 flex items-start gap-2 rounded-xl bg-blush-soft/60 p-4 text-start text-xs leading-6 text-muted-foreground">
                <Hourglass className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                وضعیت فعلی: <strong className="text-foreground">در انتظار تأیید سالن</strong>. پرداخت در سالن انجام می‌شود. برای دیدن، جابه‌جایی یا لغو نوبت به «نوبت‌های من» برو
                {result.appointment.customerPhone && ` (ورود با شماره ${toPersianDigits(result.appointment.customerPhone)})`}.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link to="/my-appointments">نوبت‌های من</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/designs">مشاهده خدمات</Link>
                </Button>
              </div>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
