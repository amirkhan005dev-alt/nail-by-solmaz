import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { CalendarDays, CalendarPlus, Clock, LogIn, RefreshCw, XCircle } from "lucide-react";
import { useMemo, useState } from "react";

import { RescheduleDialog } from "@/components/booking/reschedule-dialog";
import { Container } from "@/components/site/primitives";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/features/booking/types";
import { PAYMENT_LABELS, STATUS_STYLES, appointmentKey, nowKey, statusLabel } from "@/features/booking/labels";
import { formatDateLongFa, formatDurationFa, formatTimeFa } from "@/lib/datetime";
import { formatToman, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { cancelAppointmentFn, getSessionFn, myAppointmentsFn } from "@/api";

export const Route = createFileRoute("/my-appointments")({
  loader: async () => {
    const session = await getSessionFn();
    const appointments = session ? await myAppointmentsFn() : [];
    return { session, appointments };
  },
  head: () => ({
    meta: [{ title: "نوبت‌های من | Nail by Solmaz" }],
  }),
  component: MyAppointmentsPage,
});

function MyAppointmentsPage() {
  const { session, appointments } = Route.useLoaderData();
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const { upcoming, past } = useMemo(() => {
    const now = nowKey();
    const up: Appointment[] = [];
    const pa: Appointment[] = [];
    for (const item of appointments) {
      const isFuture = appointmentKey(item.date, item.startMin) >= now;
      if (isFuture && (item.status === "pending" || item.status === "confirmed")) up.push(item);
      else pa.push(item);
    }
    up.sort((a, b) => (a.date + a.startMin).localeCompare(b.date + b.startMin));
    pa.sort((a, b) => (b.date + b.startMin).localeCompare(a.date + a.startMin));
    return { upcoming: up, past: pa };
  }, [appointments]);

  async function reload() {
    await router.invalidate();
  }

  async function cancel(reference: string) {
    setBusy(reference);
    setMessage(null);
    try {
      const result = await cancelAppointmentFn({ data: { reference } });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        return;
      }
      setConfirmCancel(null);
      setMessage({ type: "ok", text: "نوبت لغو شد." });
      await reload();
    } catch {
      setMessage({ type: "error", text: "ارتباط با سرور برقرار نشد." });
    } finally {
      setBusy(null);
    }
  }

  const list = tab === "upcoming" ? upcoming : past;
  const canModify = (item: Appointment) => item.status === "pending" || item.status === "confirmed";

  return (
    <>
      <SiteHeader />
      <main className="bg-blush-soft/40 pb-16">
        <section className="border-b border-border/60 py-8 lg:py-10">
          <Container className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-rosewood">حساب من</p>
              <h1 className="mt-1 font-display text-5xl leading-tight font-medium">نوبت‌های من</h1>
            </div>
            <Button asChild>
              <Link to="/booking">
                <CalendarPlus aria-hidden="true" />
                رزرو نوبت جدید
              </Link>
            </Button>
          </Container>
        </section>

        <Container className="mt-8">
          {!session ? (
            <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center shadow-card">
              <LogIn className="mx-auto size-10 text-rosewood" strokeWidth={1.4} aria-hidden="true" />
              <h2 className="mt-3 font-display text-3xl font-medium">برای دیدن نوبت‌ها وارد شوید</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                نوبت‌های هر شخص فقط با حساب خودش نمایش داده می‌شود.
              </p>
              <Button asChild className="mt-5">
                <Link to="/account" search={{ redirect: "/my-appointments" }}>
                  ورود یا ثبت‌نام
                </Link>
              </Button>
            </div>
          ) : (
            <>
              {message && (
                <p
                  role="status"
                  className={cn(
                    "mb-4 rounded-xl px-4 py-2.5 text-sm",
                    message.type === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-destructive/10 text-destructive",
                  )}
                >
                  {message.text}
                </p>
              )}

              <div className="inline-flex max-w-full flex-wrap rounded-3xl bg-card p-1 shadow-card sm:rounded-full" role="tablist" aria-label="فیلتر نوبت‌ها">
                {(
                  [
                    ["upcoming", `نوبت‌های پیش‌رو (${toPersianDigits(String(upcoming.length))})`],
                    ["past", `گذشته و لغوشده (${toPersianDigits(String(past.length))})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm",
                      tab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {list.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-14 text-center">
                  <CalendarDays className="mx-auto size-10 text-rosewood" strokeWidth={1.4} aria-hidden="true" />
                  <h2 className="mt-3 font-display text-3xl font-medium">
                    {tab === "upcoming" ? "هنوز نوبت پیش‌رویی نداری" : "نوبتی در این بخش نیست"}
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {tab === "upcoming"
                      ? "از بین خدمات سالن یکی را انتخاب کن و در چند مرحله نوبتت را ثبت کن."
                      : "نوبت‌های انجام‌شده، لغوشده یا ردشده اینجا نمایش داده می‌شوند."}
                  </p>
                  {tab === "upcoming" && (
                    <Button asChild className="mt-5">
                      <Link to="/designs">مشاهده خدمات</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                  {list.map((item) => (
                    <li key={item.reference} className="rounded-2xl bg-card p-5 shadow-card">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">کد پیگیری</p>
                          <bdi dir="ltr" className="font-display text-xl font-semibold tracking-wider">
                            {item.reference}
                          </bdi>
                        </div>
                        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLES[item.status])}>
                          {statusLabel(item.status)}
                        </span>
                      </div>

                      <h2 className="mt-3 text-lg font-bold">{item.serviceTitle}</h2>
                      <dl className="mt-2 space-y-1.5 text-sm">
                        <div className="flex items-center gap-2">
                          <dt className="flex items-center gap-1.5 text-muted-foreground">
                            <CalendarDays className="size-4" aria-hidden="true" />
                            تاریخ:
                          </dt>
                          <dd className="font-medium">{formatDateLongFa(item.date)}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                          <dt className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="size-4" aria-hidden="true" />
                            ساعت:
                          </dt>
                          <dd className="font-medium">
                            {formatTimeFa(item.startMin)} تا {formatTimeFa(item.endMin)} ({formatDurationFa(item.durationMin)})
                          </dd>
                        </div>
                        <div className="flex items-center gap-2">
                          <dt className="text-muted-foreground">مبلغ:</dt>
                          <dd className="font-medium">{item.servicePrice === 0 ? "رایگان" : formatToman(item.servicePrice)}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                          <dt className="text-muted-foreground">پرداخت:</dt>
                          <dd className="font-medium">{PAYMENT_LABELS[item.paymentStatus]}</dd>
                        </div>
                        {item.notes && (
                          <div className="flex items-start gap-2">
                            <dt className="shrink-0 text-muted-foreground">توضیحات:</dt>
                            <dd>{item.notes}</dd>
                          </div>
                        )}
                      </dl>

                      {canModify(item) && (
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                          {confirmCancel === item.reference ? (
                            <>
                              <span className="text-xs text-muted-foreground">از لغو این نوبت مطمئنی؟</span>
                              <Button size="sm" variant="destructive" disabled={busy === item.reference} onClick={() => void cancel(item.reference)}>
                                {busy === item.reference ? "در حال لغو…" : "بله، لغو کن"}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setConfirmCancel(null)}>
                                انصراف
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button size="sm" variant="outline" onClick={() => setRescheduling(item)}>
                                <RefreshCw aria-hidden="true" />
                                جابه‌جایی نوبت
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(item.reference)}>
                                <XCircle aria-hidden="true" />
                                لغو نوبت
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Container>
      </main>

      <RescheduleDialog
        appointment={rescheduling}
        mode="customer"
        onClose={() => setRescheduling(null)}
        onDone={() => {
          setRescheduling(null);
          setMessage({ type: "ok", text: "نوبت جابه‌جا شد." });
          void reload();
        }}
      />
      <SiteFooter />
    </>
  );
}
