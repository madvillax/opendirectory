import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Machine access for the catalog jobs: `bun run sync` and `bun run discover`
 * call POST /api/revalidate with ADMIN_TOKEN as a bearer token. People sign in
 * with Google instead (editors are listed in ADMIN_EMAILS, see ./session).
 */

const digest = (value: string) => createHash("sha256").update(`opendirectory:${value}`).digest();

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_TOKEN && process.env.ADMIN_TOKEN.length >= 16);
}

export function tokenMatches(candidate: string): boolean {
  if (!adminConfigured()) return false;
  return timingSafeEqual(digest(candidate), digest(process.env.ADMIN_TOKEN!));
}
