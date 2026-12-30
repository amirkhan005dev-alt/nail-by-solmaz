export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "rejected";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface SessionUser {
  id: number;
  name: string;
  phone: string;
  role: "customer" | "admin";
}

export interface ServiceCategory {
  id: string;
  title: string;
  sortOrder: number;
}

export interface Service {
  id: string;
  categoryId: string | null;
  categoryTitle: string;
  title: string;
  description: string;
  details: string[];
  price: number;
  startsFrom: boolean;
  durationMin: number;
  image: string;
  popular: boolean;
  active: boolean;
  sortOrder: number;
}

export interface Appointment {
  id: number;
  reference: string;
  userId: number;
  serviceId: string;
  serviceTitle: string;
  servicePrice: number;
  durationMin: number;
  date: string;
  startMin: number;
  endMin: number;
  status: AppointmentStatus;
  customerName: string;
  customerPhone: string;
  notes: string;
  paymentStatus: PaymentStatus;
  paymentAmount: number;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  cancelledBy: string | null;
  /** Joined from users, only for admin lists. */
  userPhone?: string;
}

export interface TimeSlot {
  startMin: number;
  endMin: number;
}

export interface DayAvailability {
  date: string;
  open: boolean;
  /** Persian reason when the day is not bookable. */
  reason: string;
  slots: TimeSlot[];
}

export interface WorkingHour {
  weekday: number;
  isClosed: boolean;
  openMin: number;
  closeMin: number;
}

export interface Holiday {
  date: string;
  reason: string;
}

export interface BlockedSlot {
  id: number;
  date: string;
  startMin: number;
  endMin: number;
  reason: string;
}

export interface NotificationRecord {
  id: number;
  appointmentId: number | null;
  type: string;
  channel: string;
  recipient: string;
  subject: string;
  body: string;
  status: "queued" | "sent" | "failed" | "skipped";
  error: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: number;
  appointmentId: number;
  amount: number;
  method: string;
  status: PaymentStatus;
  provider: string;
  providerRef: string;
  createdAt: string;
  paidAt: string | null;
}

export interface SalonSettings {
  slotStepMin: number;
  bookingWindowDays: number;
  minLeadMinutes: number;
  cancellationCutoffHours: number;
  rescheduleCutoffHours: number;
  depositPercent: number;
}

export interface PublicConfig {
  settings: SalonSettings;
  smsConfigured: boolean;
  paymentConfigured: boolean;
  depositPercent: number;
  workingHours: WorkingHour[];
  holidays: Holiday[];
  adminPhoneHint: string;
}

export type ApiResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? unknown : { data: T }))
  | { ok: false; error: string };
