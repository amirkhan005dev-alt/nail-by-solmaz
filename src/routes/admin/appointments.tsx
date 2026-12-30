import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Eye, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

import { RescheduleDialog } from "@/components/booking/reschedule-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PAYMENT_LABELS, STATUS_STYLES, statusLabel } from "@/features/booking/labels";
import type { Appointment, NotificationRecord, PaymentRecord } from "@/features/booking/types";
import { formatDateLongFa, formatTimeFa } from "@/lib/datetime";
import { formatToman, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  adminAppointmentDetailFn,
  adminAppointmentsFn,
  adminMarkPaidFn,
  adminUpdateStatusFn,
} from "@/api";

export const Route = createFileRoute("/admin/appointments")({
  loader: async () => {
    const result = await adminAppointmentsFn({ data: { status: "all" } });
    return result.ok ? result.appointments : [];
  },
  component: AdminAppointmentsPage,
});

const STATUS_FILTERS = [
  ["all", "همه"],
  ["pending", "در انتظار تأیید"],
  ["confirmed", "تأیید شده"],
  ["completed", "انجام شده"],
  ["cancelled", "لغو شده"],
  ["rejected", "رد شده"],
] as const;

type Detail = { appointment: Appointment; payments: PaymentRecord[]; notifications: NotificationRecord[] };

function AdminAppointmentsPage() {
  const initial = Route.useLoaderData();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>(initial);
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number][0]>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim();
    return appointments.filter((item) => {
      if (status !== "all" && item.status !== status) return false;
      if (needle && !`${item.reference} ${item.customerName} ${item.customerPhone} ${item.serviceTitle}`.includes(needle)) return false;
      return true;
    });
  }, [appointments, status, query]);

  async function reload() {
    const result = await adminAppointmentsFn({ data: { status: "all" } });
    if (result.ok) setAppointments(result.appointments);
    await router.invalidate();
  }

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, okText: string) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await action();
      if (!result.ok) {
        setMessage({ type: "error", text: result.error ?? "عملیات ناموفق بود." });
        return false;
      }
      setMessage({ type: "ok", text: okText });
      await reload();
      return true;
    } catch {
      setMessage({ type: "error", text: "ارتباط با سرور برقرار نشد." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function openDetail(reference: string) {
    const result = await adminAppointmentDetailFn({ data: { reference } });
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    setDetail({ appointment: result.appointment, payments: result.payments, notifications: result.notifications });
  }

  return (
    <div className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl font-medium">مدیریت نوبت‌ها</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجوی نام، شماره یا کد پیگیری"
            aria-label="جستجوی نوبت"
            className="h-11 w-full rounded-full border border-input bg-background px-4 text-sm sm:w-64"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            aria-label="فیلتر وضعیت"
            className="h-11 cursor-pointer rounded-full border border-input bg-background px-4 text-sm"
          >
            {STATUS_FILTERS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {message && (
        <p role="status" className={cn("mt-4 rounded-xl px-4 py-2.5 text-sm", message.type === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-destructive/10 text-destructive")}>
          {message.text}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">نوبتی با این فیلتر پیدا نشد.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[54rem] text-sm">
            <thead className="text-start text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pe-3 text-start font-medium">کد پیگیری</th>
                <th className="py-2 pe-3 text-start font-medium">مشتری</th>
                <th className="py-2 pe-3 text-start font-medium">خدمت</th>
                <th className="py-2 pe-3 text-start font-medium">تاریخ و ساعت</th>
                <th className="py-2 pe-3 text-start font-medium">مبلغ / پرداخت</th>
                <th className="py-2 pe-3 text-start font-medium">وضعیت</th>
                <th className="py-2 text-start font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className="border-b align-top last:border-0">
                  <td className="py-3 pe-3">
                    <bdi dir="ltr" className="font-semibold">{item.reference}</bdi>
                  </td>
                  <td className="py-3 pe-3">
                    <p className="font-bold">{item.customerName}</p>
                    <bdi dir="ltr" className="text-xs text-muted-foreground">{toPersianDigits(item.customerPhone)}</bdi>
                  </td>
                  <td className="py-3 pe-3">{item.serviceTitle}</td>
                  <td className="py-3 pe-3">
                    <p>{formatDateLongFa(item.date)}</p>
                    <p className="text-xs text-muted-foreground">{formatTimeFa(item.startMin)} تا {formatTimeFa(item.endMin)}</p>
                  </td>
                  <td className="py-3 pe-3">
                    <p>{item.servicePrice === 0 ? "رایگان" : formatToman(item.servicePrice)}</p>
                    <p className="text-xs text-muted-foreground">{PAYMENT_LABELS[item.paymentStatus]}</p>
                  </td>
                  <td className="py-3 pe-3">
                    <span className={cn("inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", STATUS_STYLES[item.status])}>
                      {statusLabel(item.status)}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => void openDetail(item.reference)}>
                        <Eye aria-hidden="true" />
                        جزئیات
                      </Button>
                      {item.status === "pending" && (
                        <>
                          <Button size="sm" disabled={busy} onClick={() => void run(() => adminUpdateStatusFn({ data: { id: item.id, action: "confirm" } }), "نوبت تأیید شد.")}>
                            تأیید
                          </Button>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(() => adminUpdateStatusFn({ data: { id: item.id, action: "reject" } }), "درخواست رد شد.")}>
                            رد
                          </Button>
                        </>
                      )}
                      {(item.status === "pending" || item.status === "confirmed") && (
                        <>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => setRescheduling(item)}>
                            <RefreshCw aria-hidden="true" />
                            جابه‌جایی
                          </Button>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(() => adminUpdateStatusFn({ data: { id: item.id, action: "complete" } }), "نوبت انجام‌شده ثبت شد.")}>
                            انجام شد
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => adminUpdateStatusFn({ data: { id: item.id, action: "cancel" } }), "نوبت لغو شد.")}>
                            لغو
                          </Button>
                        </>
                      )}
                      {item.paymentStatus === "unpaid" && item.status !== "cancelled" && item.status !== "rejected" && (
                        <Button size="sm" variant="blush" disabled={busy} onClick={() => void run(() => adminMarkPaidFn({ data: { id: item.id } }), "پرداخت در سالن ثبت شد.")}>
                          ثبت پرداخت
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        {detail && (
          <DialogContent className="max-w-xl">
            <DialogTitle className="font-display text-3xl font-medium">جزئیات نوبت {detail.appointment.reference}</DialogTitle>
            <DialogDescription className="sr-only">اطلاعات کامل مشتری، پرداخت و اطلاع‌رسانی‌ها</DialogDescription>
            <dl className="divide-y divide-border text-sm">
              {[
                ["مشتری", detail.appointment.customerName],
                ["موبایل", toPersianDigits(detail.appointment.customerPhone)],
                ["شماره حساب کاربری", toPersianDigits(detail.appointment.userPhone ?? "")],
                ["خدمت", detail.appointment.serviceTitle],
                ["تاریخ", formatDateLongFa(detail.appointment.date)],
                ["ساعت", `${formatTimeFa(detail.appointment.startMin)} تا ${formatTimeFa(detail.appointment.endMin)}`],
                ["مبلغ", detail.appointment.servicePrice === 0 ? "رایگان" : formatToman(detail.appointment.servicePrice)],
                ["وضعیت", statusLabel(detail.appointment.status)],
                ["توضیحات مشتری", detail.appointment.notes || "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="text-end font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h3 className="text-sm font-bold">پرداخت‌ها</h3>
              {detail.payments.length === 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">پرداختی ثبت نشده است.</p>
              ) : (
                <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                  {detail.payments.map((payment) => (
                    <li key={payment.id}>
                      {formatToman(payment.amount)} — {PAYMENT_LABELS[payment.status]} — {payment.method === "onsite" ? "حضوری در سالن" : payment.method}
                      {payment.paidAt ? ` (${payment.paidAt.slice(0, 16).replace("T", " ")})` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold">اطلاع‌رسانی‌ها</h3>
              {detail.notifications.length === 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">اطلاع‌رسانی‌ای برای این نوبت ثبت نشده است.</p>
              ) : (
                <ul className="mt-1 space-y-1.5 text-xs text-muted-foreground">
                  {detail.notifications.map((item) => (
                    <li key={item.id}>
                      <span className="font-semibold text-foreground">{item.subject}:</span> {item.status === "sent" ? "ارسال شد" : item.status === "skipped" ? "ارسال نشد (سرویس پیامک متصل نیست)" : item.status === "failed" ? `خطا (${item.error})` : "در صف ارسال"}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      <RescheduleDialog
        appointment={rescheduling}
        mode="admin"
        onClose={() => setRescheduling(null)}
        onDone={() => {
          setRescheduling(null);
          setMessage({ type: "ok", text: "نوبت جابه‌جا شد." });
          void reload();
        }}
      />
    </div>
  );
}
