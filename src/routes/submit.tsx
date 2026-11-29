import { createFileRoute } from "@tanstack/react-router";
import { Check, ChevronDown } from "lucide-react";
import { useActionState, type ReactNode, type SelectHTMLAttributes } from "react";
import { LandingShell } from "@/components/landing/landing-shell";
import { Link } from "@/components/link";
import { useViewer } from "@/components/viewer";
import { CATEGORIES } from "@/data/taxonomy";
import { PLATFORM_LABELS, PLATFORMS } from "@/lib/types";
import { seo } from "@/lib/seo";
import { fetchLanding } from "@/server/catalog";
import { submitApp, type SubmitState } from "@/server/submit";

export const Route = createFileRoute("/submit")({
  // The landing frame's sidebar folder and footer stickers come from the same data.
  loader: () => fetchLanding(),
  head: () => ({
    meta: seo({
      title: "Submit your app",
      description: "Submit your open-source app for review. Approved apps are listed when opendirectory opens to the public.",
    }),
  }),
  component: SubmitPage,
});

// Soft filled fields: a grey well at rest, white with a blue ring on focus, red ring when invalid.
const inputCls =
  "mt-1.5 h-11 w-full rounded-xl bg-surface px-4 text-[1rem] text-ink outline-none ring-1 ring-inset ring-transparent transition placeholder:text-muted hover:bg-surface-2 focus:bg-paper focus:ring-2 focus:ring-blue aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-bad";

function Field({
  label,
  name,
  optional,
  error,
  children,
}: {
  label: string;
  name: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-[0.95rem] text-ink">
        {label}
        {optional && <span className="text-muted"> (optional)</span>}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-[0.88rem] text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${inputCls} cursor-pointer appearance-none pr-10`}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        size={16}
        strokeWidth={1.8}
        className="pointer-events-none absolute right-4 top-1/2 mt-[3px] -translate-y-1/2 text-muted"
      />
    </div>
  );
}

function SubmitForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(
    (_prev, formData) => submitApp({ data: formData }),
    { status: "idle" },
  );
  const { viewer } = useViewer();

  if (state.status === "success") {
    return (
      <div className="rounded-3xl bg-tint-green p-8 text-on-tint">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-on-tint text-tint-green">
          <Check size={20} strokeWidth={2.4} />
        </span>
        <h2 className="mt-5 font-display text-[1.6rem] leading-tight tracking-[-0.02em]">{state.name} is in the review queue.</h2>
        <p className="mt-2 leading-relaxed">
          An editor will check it, usually within a week. If it&apos;s approved, it&apos;ll be listed when opendirectory opens
          to the public, and we&apos;ll email you.
        </p>
        {state.notes.length > 0 && (
          <div className="mt-5 rounded-2xl bg-white/70 p-4 text-[0.95rem]">
            <p>Our automatic check noticed:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {state.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <Link
          href={viewer ? "/me?tab=submissions" : "/"}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-on-tint px-5 text-tint-green transition-transform hover:scale-[1.03]"
        >
          {viewer ? "Follow it on My apps" : "Back to opendirectory"}
        </Link>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors ?? {} : {};
  const values = (state.status === "error" ? state.values : undefined) ?? {};
  const v = (k: string) => (typeof values[k] === "string" ? (values[k] as string) : undefined);
  const prevPlatforms = Array.isArray(values.platforms) ? (values.platforms as string[]) : [];
  const aria = (name: string) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.status === "error" && (
        <p role="alert" className="rounded-2xl bg-red-soft px-5 py-3.5 text-bad">
          {state.message}
        </p>
      )}

      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Field label="Source code" name="repoUrl" error={errors.repoUrl}>
        <input
          id="repoUrl"
          name="repoUrl"
          type="url"
          required
          placeholder="https://github.com/you/your-app"
          defaultValue={v("repoUrl")}
          className={inputCls}
          {...aria("repoUrl")}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="App name" name="name" error={errors.name}>
          <input id="name" name="name" required maxLength={60} defaultValue={v("name")} className={inputCls} {...aria("name")} />
        </Field>
        <Field label="Category" name="category" error={errors.category}>
          <Select id="category" name="category" defaultValue={v("category") ?? ""} {...aria("category")}>
            <option value="" disabled>
              Choose one
            </option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="What it does" name="tagline" error={errors.tagline}>
        <input
          id="tagline"
          name="tagline"
          required
          maxLength={90}
          placeholder="One line, under 90 characters"
          defaultValue={v("tagline")}
          className={inputCls}
          {...aria("tagline")}
        />
      </Field>
      <fieldset aria-describedby={errors.platforms ? "platforms-error" : undefined}>
        <legend className="text-[0.95rem] text-ink">Runs on</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLATFORMS.map((p) => (
            <label
              key={p}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 text-[0.92rem] text-ink transition-colors hover:bg-surface-2 has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue"
            >
              <input type="checkbox" name="platforms" value={p} defaultChecked={prevPlatforms.includes(p)} className="peer sr-only" />
              <Check aria-hidden="true" size={14} strokeWidth={2.4} className="-ml-0.5 hidden peer-checked:block" />
              {PLATFORM_LABELS[p]}
            </label>
          ))}
        </div>
        {errors.platforms && (
          <p id="platforms-error" className="mt-1.5 text-[0.88rem] text-bad">
            {errors.platforms}
          </p>
        )}
      </fieldset>
      <Field label="Developer or team" name="developerName" optional error={errors.developerName}>
        <input
          id="developerName"
          name="developerName"
          maxLength={80}
          placeholder="Who makes the app"
          defaultValue={v("developerName")}
          className={inputCls}
          {...aria("developerName")}
        />
      </Field>
      <Field label="Your email" name="submitterEmail" error={errors.submitterEmail}>
        <input
          id="submitterEmail"
          name="submitterEmail"
          type="email"
          required
          autoComplete="email"
          placeholder="We'll only email you about this app"
          defaultValue={v("submitterEmail") ?? viewer?.email}
          className={inputCls}
          {...aria("submitterEmail")}
        />
      </Field>

      <button
        type="submit"
        disabled={pending}
        className="!mt-7 inline-flex h-12 w-full items-center justify-center rounded-full bg-ink px-7 text-[1.05rem] text-canvas transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:scale-100 disabled:opacity-50 sm:w-auto"
      >
        {pending ? "Checking and sending…" : "Submit for review"}
      </button>
    </form>
  );
}

function SubmitPage() {
  const { pipeline, appCount, stickers } = Route.useLoaderData();
  return (
    <LandingShell appCount={appCount} apps={pipeline} stickers={stickers} showCta={false}>
      <section className="mx-auto max-w-[1200px] px-5 pt-8 sm:px-10 sm:pt-12">
        <div className="max-w-[560px]">
          <h1 className="font-display text-[clamp(2.2rem,4vw,3.2rem)] leading-[1.04] tracking-[-0.04em]">Submit your app</h1>
          <p className="mb-9 mt-3 text-[1.05rem] leading-relaxed text-muted">
            opendirectory opens to the public soon. Send your open-source app in now: an editor reviews every one, and
            approved apps are listed at launch.
          </p>
          <SubmitForm />
        </div>
      </section>
    </LandingShell>
  );
}
