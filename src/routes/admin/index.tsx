import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { BellOff, CalendarCheck, CalendarClock, CircleDollarSign, Clock, ListChecks, Wallet, XCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { STATUS_STYLES, statusLabel } from "@/features/booking/labels";
import type { Appointment } from "@/features/booking/types";
import { formatDateLongFa, formatTimeFa } from "@/lib/datetime";
import { formatToman, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminOverviewFn, adminUpdateStatusFn } from "@/api";

export const Route = createFileRoute("/admin/")({
  loader: async () => {
    const result = await adminOverviewFn();
    return result.ok ? result.overview : null;
  },
  component: AdminOverviewPage,
});

function Stat({ label, value, icon: Icon, hint }: { label: string; value: string; icon: typeof Clock; hint?: string }) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className="grid size-9 place-items-center rounded-full bg-blush">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function AdminOverviewPage() {
  const overview = Route.useLoaderData();
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  if (!overview) {
    return (
      <div className="rounded-2xl bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">دسترسی به اطلاعات مدیریت ممکن نیست.</p>
      </div>
    );
  }

  async function act(id: number, action: "confirm" | "reject") {
    setBusy(id);
    setError("");
    try {
      const result = await adminUpdateStatusFn({ data: { id, action } });
      if (!result.ok) setError(result.error);
      else await router.invalidate();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="نوبت‌های امروز" value={toPersianDigits(String(overview.todayCount))} icon={CalendarCheck} hint={formatDateLongFa(overview.today)} />
        <Stat label="نوبت‌های پیش‌رو" value={toPersianDigits(String(overview.upcomingCount))} icon={CalendarClock} />
        <Stat label="در انتظار تأیید" value={toPersianDigits(String(overview.pendingCount))} icon={ListChecks} hint={`${toPersianDigits(String(overview.confirmedCount))} نوبت تأییدشده`} />
        <Stat label="لغو یا ردشده" value={toPersianDigits(String(overview.cancelledCount))} icon={XCircle} />
        <Stat label="انجام‌شده" value={toPersianDigits(String(overview.completedCount))} icon={CalendarCheck} />
        <Stat label="درآمد دریافت‌شده" value={formatToman(overview.paidRevenue)} icon={Wallet} hint="پرداخت‌های ثبت‌شده در سالن" />
        <Stat label="درآمد مورد انتظار" value={formatToman(overview.expectedRevenue)} icon={CircleDollarSign} hint="جمع مبلغ نوبت‌های پیش‌رو" />
        <Stat label="سرویس پیامک" value={overview.recentNotifications.length > 0 ? "ثبت‌شده" : "بدون پیام"} icon={BellOff} hint="وضعیت ارسال در پایین" />
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-card p-5 shadow-card">
          <h2 className="flex items-center justify-between gap-3 font-display text-2xl font-medium">
            نوبت‌های امروز
            <Link to="/admin/calendar" className="text-xs font-semibold text-rosewood hover:underline">
              تقویم کامل
            </Link>
          </h2>
          {overview.todayAppointments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">امروز نوبتی ثبت نشده است.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {overview.todayAppointments.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-bold">{formatTimeFa(item.startMin)} — {item.customerName}</p>
                    <p className="text-xs text-muted-foreground">{item.serviceTitle} · {item.reference}</p>
                  </div>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLES[item.status])}>
                    {statusLabel(item.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-card p-5 shadow-card">
          <h2 className="font-display text-2xl font-medium">در انتظار تأیید</h2>
          {overview.pendingAppointments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">نوبت در انتظار تأییدی وجود ندارد.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {overview.pendingAppointments.map((item: Appointment) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold">{item.customerName} — {item.serviceTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateLongFa(item.date)}، ساعت {formatTimeFa(item.startMin)} · <bdi dir="ltr">{toPersianDigits(item.customerPhone)}</bdi>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy === item.id} onClick={() => void act(item.id, "confirm")}>
                      تأیید
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy === item.id} onClick={() => void act(item.id, "reject")}>
                      رد
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {overview.recentNotifications.length > 0 && (
        <section className="rounded-2xl bg-card p-5 shadow-card">
          <h2 className="font-display text-2xl font-medium">آخرین اطلاع‌رسانی‌ها</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {overview.recentNotifications.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="font-bold">{item.subject}</p>
                  <p className="text-xs leading-6 text-muted-foreground">{item.body}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    item.status === "sent" && "bg-emerald-100 text-emerald-900",
                    item.status === "failed" && "bg-destructive/10 text-destructive",
                    (item.status === "skipped" || item.status === "queued") && "bg-amber-100 text-amber-900",
                  )}
                >
                  {item.status === "sent" ? "ارسال شد" : item.status === "failed" ? `خطا: ${item.error}` : item.status === "queued" ? "در صف ارسال" : "ارسال نشد — پیامک متصل نیست"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
