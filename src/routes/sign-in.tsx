import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Container } from "@/components/page-header";
import { useViewer } from "@/components/viewer";
import { authClient } from "@/lib/auth-client";
import { safeRedirect } from "@/lib/safe-redirect";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (raw: Record<string, unknown>): { redirect?: string; error?: string } => ({
    redirect: raw.redirect === undefined ? undefined : safeRedirect(raw.redirect),
    error: typeof raw.error === "string" ? raw.error : undefined,
  }),
  head: () => ({ meta: seo({ title: "Sign in", noindex: true }) }),
  component: SignInPage,
});

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function SignInPage() {
  const { redirect: to = "/me", error } = Route.useSearch();
  const { viewer, googleEnabled } = useViewer();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<string | null>(error ? "Google sign-in didn't complete. Try again." : null);

  const router = useRouter();
  // Already signed in (e.g. the back button after signing in): go on.
  useEffect(() => {
    if (viewer) void router.navigate({ href: to, replace: true });
  }, [viewer, router, to]);
  if (viewer) return null;

  return (
    <Container className="max-w-md py-16">
      <h1 className="font-display text-4xl">Sign in</h1>
      <p className="mt-3 text-muted">
        Save apps you love with a heart, keep track of what you&apos;ve installed, and follow the apps you submit.
      </p>
      {googleEnabled ? (
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setFailed(null);
            const { error: err } = await authClient.signIn.social({
              provider: "google",
              callbackURL: to,
              errorCallbackURL: `/sign-in?error=google&redirect=${encodeURIComponent(to)}`,
            });
            // On success the browser is already on its way to Google.
            if (err) {
              setPending(false);
              setFailed(err.message ?? "Couldn't start Google sign-in.");
            }
          }}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-line bg-paper px-6 py-3 font-medium transition-colors hover:bg-hover disabled:opacity-60"
        >
          <GoogleLogo />
          {pending ? "Opening Google…" : "Continue with Google"}
        </button>
      ) : (
        <p className="mt-8 rounded-2xl bg-surface p-4 text-[0.93rem] text-muted">
          Google sign-in isn&apos;t set up on this server yet. Set <code className="font-mono">GOOGLE_CLIENT_ID</code> and{" "}
          <code className="font-mono">GOOGLE_CLIENT_SECRET</code> (see .env.example) and restart.
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-4 text-[0.93rem] text-bad">
          {failed}
        </p>
      )}
      <p className="mt-6 text-[0.84rem] text-faint">We only use your name, email and profile picture from Google.</p>
    </Container>
  );
}
