import "@tanstack/react-start/server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { resolveAuthSecret } from "./auth-secret";

/**
 * Better Auth: Google sign-in, sessions stored in Turso through Drizzle.
 *
 * Env: BETTER_AUTH_SECRET (32+ random chars), GOOGLE_CLIENT_ID,
 * GOOGLE_CLIENT_SECRET, and SITE_URL (or BETTER_AUTH_URL) for the public origin.
 * Google's authorised redirect URI is <SITE_URL>/api/auth/callback/google.
 */

const hasGoogleKeys = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Sign-in needs the Google keys and BETTER_AUTH_SECRET (see ./auth-secret). */
export function googleConfigured(): boolean {
  return hasGoogleKeys() && Boolean(process.env.BETTER_AUTH_SECRET);
}

function createAuth() {
  const { secret, signInAllowed } = resolveAuthSecret(process.env.BETTER_AUTH_SECRET);
  if (!signInAllowed && hasGoogleKeys()) {
    console.error("BETTER_AUTH_SECRET is not set, so Google sign-in is turned off. Set it with `wrangler secret put BETTER_AUTH_SECRET`.");
  }
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL ?? process.env.SITE_URL ?? "http://localhost:3000",
    secret,
    database: drizzleAdapter(db(), { provider: "sqlite", schema: { user, session, account, verification } }),
    // Cloudflare sets CF-Connecting-IP to the real client address. X-Forwarded-For
    // (Better Auth's default) can carry a value the client chose, which would let
    // anyone dodge Better Auth's per-IP rate limits.
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    socialProviders: googleConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            // Always let people pick which Google account to use.
            prompt: "select_account",
          },
        }
      : {},
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh the expiry at most daily
      // Signed cookie cache: most requests skip the session lookup in the database.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    // Must be last: copies Better Auth's Set-Cookie headers onto TanStack Start responses.
    plugins: [tanstackStartCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __odAuth?: Auth };

/** One Better Auth instance per process, created on first use (after env is loaded). */
export function getAuth(): Auth {
  globalForAuth.__odAuth ??= createAuth();
  return globalForAuth.__odAuth;
}
