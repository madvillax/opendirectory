/**
 * Picks the key that signs session cookies.
 *
 * It never falls back to Better Auth's built-in default secret. That string is
 * public, so anyone could forge a session cookie (an editor's included) with
 * it. Better Auth only refuses the default when NODE_ENV is "production",
 * which a Worker doesn't set on its own.
 *
 * Without BETTER_AUTH_SECRET we sign with a random key that lives only in this
 * process and turn sign-in off: nobody can sign in, and nobody can forge a
 * cookie either. The catalog keeps working.
 */
export interface AuthSecret {
  secret: string;
  /** False when BETTER_AUTH_SECRET is missing: sign-in must stay off. */
  signInAllowed: boolean;
}

export function resolveAuthSecret(configured: string | undefined): AuthSecret {
  if (configured) return { secret: configured, signInAllowed: true };
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return {
    secret: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""),
    signInAllowed: false,
  };
}
