import { getDb } from "./db.server";

export type NotificationType =
  | "booking_created"
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_rejected"
  | "booking_rescheduled"
  | "booking_reminder"
  | "booking_completed";

export interface NotificationInput {
  appointmentId: number | null;
  userId: number | null;
  type: NotificationType;
  recipient: string;
  subject: string;
  body: string;
}

/** True only when a real SMS provider is configured with credentials. */
export function smsProviderName(): string | null {
  if (process.env["KAVENEGAR_API_KEY"]) return "kavenegar";
  if (process.env["MELIPAYAMAK_API_KEY"] && process.env["MELIPAYAMAK_SENDER"]) return "melipayamak";
  return null;
}

async function sendSms(provider: string, recipient: string, body: string): Promise<void> {
  if (provider === "kavenegar") {
    const key = process.env["KAVENEGAR_API_KEY"]!;
    const template = process.env["KAVENEGAR_TEMPLATE"] || "booking";
    const url = `https://api.kavenegar.com/v1/${encodeURIComponent(key)}/verify/lookup.json?receptor=${encodeURIComponent(recipient)}&template=${encodeURIComponent(template)}&token=${encodeURIComponent(body.slice(0, 60))}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Kavenegar HTTP ${response.status}`);
    return;
  }
  if (provider === "melipayamak") {
    const key = process.env["MELIPAYAMAK_API_KEY"]!;
    const sender = process.env["MELIPAYAMAK_SENDER"]!;
    const response = await fetch("https://console.melipayamak.com/api/send/simple/" + encodeURIComponent(key), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: sender, to: recipient, text: body }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Melipayamak HTTP ${response.status}`);
    return;
  }
  throw new Error("SMS provider is not configured");
}

/**
 * Saves a notification record. Delivery happens through the configured SMS
 * provider, otherwise the record is stored as "skipped" with the reason.
 * Nothing pretends to be sent.
 */
export async function queueNotification(input: NotificationInput): Promise<void> {
  const db = getDb();
  const provider = smsProviderName();
  const info = db
    .prepare(
      `INSERT INTO notifications (appointment_id, user_id, type, channel, recipient, subject, body, status, error)
       VALUES (?, ?, ?, 'sms', ?, ?, ?, ?, ?)`,
    )
    .run(
      input.appointmentId,
      input.userId,
      input.type,
      input.recipient,
      input.subject,
      input.body,
      provider ? "queued" : "skipped",
      provider ? "" : "سرویس پیامک متصل نیست",
    );
  if (!provider) return;
  const id = Number(info.lastInsertRowid);
  try {
    await sendSms(provider, input.recipient, input.body);
    db.prepare("UPDATE notifications SET status = 'sent' WHERE id = ?").run(id);
  } catch (error) {
    db.prepare("UPDATE notifications SET status = 'failed', error = ? WHERE id = ?").run(
      error instanceof Error ? error.message : String(error),
      id,
    );
  }
}

/** Runs notifications without blocking or failing the request that triggered them. */
export function notify(input: NotificationInput): void {
  void queueNotification(input).catch((error) => console.error("notification failed", error));
}
