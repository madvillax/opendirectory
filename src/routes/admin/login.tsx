import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useActionState } from "react";
import { Container } from "@/components/page-header";
import { seo } from "@/lib/seo";
import { fetchLoginStatus, login } from "@/server/admin";

export const Route = createFileRoute("/admin/login")({
  // Reads ADMIN_TOKEN at request time, so changing it doesn't need a rebuild.
  loader: async () => {
    const status = await fetchLoginStatus();
    if (status.signedIn) throw redirect({ to: "/admin" });
    return status;
  },
  staleTime: 0,
  head: () => ({ meta: seo({ title: "Editor sign-in", noindex: true }) }),
  component: LoginPage,
});

function LoginPage() {
  const { configured } = Route.useLoaderData();
  return (
    <Container className="max-w-md py-16">
      <h1 className="font-display text-4xl">Editor sign-in</h1>
      {configured ? (
        <LoginForm />
      ) : (
        <p className="mt-4 text-muted">
          The review queue is turned off. Set <code className="font-mono">ADMIN_TOKEN</code> (16+ characters) in{" "}
          <code className="font-mono">.env.local</code> and restart the server.
        </p>
      )}
    </Container>
  );
}

function LoginForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (_prev: { error?: string }, formData: FormData) => {
    const result = await login({ data: formData });
    if (!result.error) await router.navigate({ to: "/admin" });
    return result;
  }, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="token" className="font-medium">
          Admin token
        </label>
        <input
          id="token"
          name="token"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "token-error" : undefined}
          className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-ink"
        />
        {state.error && (
          <p id="token-error" className="mt-1 text-sm font-medium text-bad">
            {state.error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-6 py-3 font-medium text-paper hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
