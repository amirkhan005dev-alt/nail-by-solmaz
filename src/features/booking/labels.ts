import type { AppointmentStatus, PaymentStatus } from "./types";
import { tehranNowMinutes, tehranToday } from "@/lib/datetime";

export const STATUS_STYLES: Record<AppointmentStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-emerald-100 text-emerald-900",
  completed: "bg-blush text-foreground",
  cancelled: "bg-muted text-muted-foreground",
  rejected: "bg-destructive/10 text-destructive",
};

export function statusLabel(status: AppointmentStatus): string {
  switch (status) {
    case "pending":
      return "در انتظار تأیید";
    case "confirmed":
      return "تأیید شده";
    case "completed":
      return "انجام شده";
    case "cancelled":
      return "لغو شده";
    case "rejected":
      return "رد شده";
  }
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "پرداخت‌نشده (پرداخت در سالن)",
  paid: "پرداخت‌شده",
  refunded: "بازگشت وجه",
};

/** Current Tehran date and time as a sortable key: YYYY-MM-DDTHH:MM. */
export function nowKey(): string {
  const minutes = tehranNowMinutes();
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${tehranToday()}T${h}:${m}`;
}

/** Sortable key for an appointment start. */
export function appointmentKey(date: string, startMin: number): string {
  const h = String(Math.floor(startMin / 60)).padStart(2, "0");
  const m = String(startMin % 60).padStart(2, "0");
  return `${date}T${h}:${m}`;
}
