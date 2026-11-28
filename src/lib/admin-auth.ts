import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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

export async function isAdmin(): Promise<boolean> {
  // Read the cookie before anything else: it marks this render as per-request,
  // so a build without ADMIN_TOKEN can't bake a permanent redirect into /admin.
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!adminConfigured()) return false;
  if (!value || value.length !== 64) return false;
  return timingSafeEqual(Buffer.from(value, "hex"), Buffer.from(sessionValue(), "hex"));
}

/** Call at the top of every admin server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
