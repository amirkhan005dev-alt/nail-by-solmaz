import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

import { salon } from "@/content/salon";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { getDb } from "./db.server";
export { isValidPhone, normalizePhone };

const COOKIE = "nbs_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: number;
  name: string;
  phone: string;
  role: "customer" | "admin";
}

interface UserRow {
  id: number;
  name: string;
  phone: string;
  role: "customer" | "admin";
  password_hash: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

interface SessionContext {
  userId: number;
  token: string;
}

function readSession(): SessionContext | null {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const row = getDb()
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token = ?")
    .get(token) as { user_id: number; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return { userId: row.user_id, token };
}

export function getCurrentUser(): SessionUser | null {
  const session = readSession();
  if (!session) return null;
  const row = getDb()
    .prepare("SELECT id, name, phone, role FROM users WHERE id = ?")
    .get(session.userId) as SessionUser | undefined;
  return row ?? null;
}

export function createSession(userId: number): void {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_DAYS * 86_400_000;
  getDb()
    .prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
    .run(token, userId, expiresAt);
  setCookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env["NODE_ENV"] === "production",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export function destroySession(): void {
  const session = readSession();
  if (session) getDb().prepare("DELETE FROM sessions WHERE token = ?").run(session.token);
  deleteCookie(COOKIE, { path: "/" });
}

export function findUserByPhone(phone: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE phone = ?").get(phone) as UserRow | undefined;
}

export function createUser(name: string, phone: string, password: string): SessionUser {
  const info = getDb()
    .prepare("INSERT INTO users (name, phone, password_hash, role) VALUES (?, ?, ?, 'customer')")
    .run(name, phone, hashPassword(password));
  return { id: Number(info.lastInsertRowid), name, phone, role: "customer" };
}

/**
 * Creates the salon admin on first run. Credentials come from ADMIN_PHONE and
 * ADMIN_PASSWORD. Without them the salon's public mobile and a default password
 * are used; the report tells the owner to change it.
 */
export function ensureAdmin(): void {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existing) return;
  const phone = normalizePhone(process.env["ADMIN_PHONE"] || salon.contact.mobile);
  const password = process.env["ADMIN_PASSWORD"] || "admin1234";
  const name = process.env["ADMIN_NAME"] || "مدیر سالن";
  const byPhone = findUserByPhone(phone);
  if (byPhone) {
    db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?").run(
      hashPassword(password),
      byPhone.id,
    );
    return;
  }
  db.prepare("INSERT INTO users (name, phone, password_hash, role) VALUES (?, ?, ?, 'admin')").run(
    name,
    phone,
    hashPassword(password),
  );
}
