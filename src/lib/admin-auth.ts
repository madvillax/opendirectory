import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";

/**
 * Single-editor auth for the review queue: one shared ADMIN_TOKEN from the
 * environment. The cookie stores a hash of the token, never the token itself.
 * Replace with real accounts (e.g. GitHub OAuth) before adding more editors.
 */

export const ADMIN_COOKIE = "od_admin";

const digest = (value: string) => createHash("sha256").update(`opendirectory:${value}`).digest();

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_TOKEN && process.env.ADMIN_TOKEN.length >= 16);
}

export function tokenMatches(candidate: string): boolean {
  if (!adminConfigured()) return false;
  return timingSafeEqual(digest(candidate), digest(process.env.ADMIN_TOKEN!));
}

export function sessionValue(): string {
  return digest(process.env.ADMIN_TOKEN!).toString("hex");
}

/** Reads the session cookie of the current request. Server functions only. */
export function isAdmin(): boolean {
  const value = getCookie(ADMIN_COOKIE);
  if (!adminConfigured()) return false;
  if (!value || value.length !== 64) return false;
  return timingSafeEqual(Buffer.from(value, "hex"), Buffer.from(sessionValue(), "hex"));
}

/** Call at the top of every admin server function. */
export function requireAdmin(): void {
  if (!isAdmin()) throw redirect({ to: "/admin/login" });
}
