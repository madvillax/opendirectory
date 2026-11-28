import { createFileRoute } from "@tanstack/react-router";
import { useActionState, type ReactNode } from "react";
import { Link } from "@/components/link";
import { Container, PageHeader } from "@/components/page-header";
import { useViewer } from "@/components/viewer";
import { CATEGORIES } from "@/data/taxonomy";
import { PLATFORM_LABELS, PLATFORMS } from "@/lib/types";
import { seo } from "@/lib/seo";
import { submitApp, type SubmitState } from "@/server/submit";

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: seo({
      title: "Submit an app",
      description: "Submit your open-source application for review and listing on opendirectory.",
    }),
  }),
  component: SubmitPage,
});

const LICENSES = ["MIT", "Apache-2.0", "GPL-3.0", "GPL-2.0", "AGPL-3.0", "LGPL-3.0", "MPL-2.0", "BSD-3-Clause", "BSD-2-Clause", "ISC"];

const inputCls =
  "mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-blue aria-[invalid=true]:border-bad";

function Field({
  label,
  name,
  hint,
  error,
  children,
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm font-medium text-bad">
          {error}
        </p>
      )}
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
      <div className="rounded-3xl bg-surface p-8 text-ink">
        <h2 className="font-display text-3xl">Thanks, {state.name} is in the review queue.</h2>
        <p className="mt-3 max-w-xl">
          An editor will review it against our quality criteria, usually within a week. We&apos;ll email you when it&apos;s
          listed or if we have questions.
        </p>
        {state.notes.length > 0 && (
          <div className="mt-5 rounded-2xl bg-white/80 p-4">
            <p className="font-medium">Our automatic check noticed:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {state.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <Link
          href={viewer ? "/me?tab=submissions" : "/"}
          className="mt-6 inline-block font-medium underline decoration-2 underline-offset-4"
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
    <form action={action} className="space-y-6" noValidate>
      {state.status === "error" && (
        <p role="alert" className="rounded-2xl border-2 border-bad p-4 font-medium text-bad">
          {state.message}
        </p>
      )}

      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="space-y-5">
        <legend className="font-display mb-1 text-2xl">About the app</legend>
        <Field label="App name" name="name" error={errors.name}>
          <input id="name" name="name" required maxLength={60} defaultValue={v("name")} className={inputCls} {...aria("name")} />
        </Field>
        <Field label="Source code" name="repoUrl" hint="Link to the public repository on GitHub, GitLab, Codeberg or elsewhere." error={errors.repoUrl}>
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
        <Field label="Website (optional)" name="homepageUrl" error={errors.homepageUrl}>
          <input id="homepageUrl" name="homepageUrl" type="url" defaultValue={v("homepageUrl")} className={inputCls} {...aria("homepageUrl")} />
        </Field>
        <Field label="One-line description" name="tagline" hint="What does it do for the person using it? Under 90 characters." error={errors.tagline}>
          <input id="tagline" name="tagline" required maxLength={90} defaultValue={v("tagline")} className={inputCls} {...aria("tagline")} />
        </Field>
        <Field label="Longer description" name="description" hint="Two or three sentences in plain language. Avoid jargon." error={errors.description}>
          <textarea
            id="description"
            name="description"
            required
            rows={4}
            maxLength={1200}
            defaultValue={v("description")}
            className={inputCls}
            {...aria("description")}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" name="category" error={errors.category}>
            <select id="category" name="category" defaultValue={v("category") ?? ""} className={inputCls} {...aria("category")}>
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Licence" name="license" error={errors.license}>
            <select id="license" name="license" defaultValue={v("license") ?? ""} className={inputCls} {...aria("license")}>
              <option value="" disabled>
                Choose a licence
              </option>
              {LICENSES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              <option value="other">Other (type it below)</option>
            </select>
            <input
              name="licenseOther"
              aria-label="Other licence (SPDX identifier)"
              placeholder="SPDX identifier, if other"
              className={`${inputCls} mt-2`}
            />
          </Field>
        </div>
        <fieldset aria-describedby={errors.platforms ? "platforms-error" : undefined}>
          <legend className="font-medium">Platforms it runs on</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <label
                key={p}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper"
              >
                <input type="checkbox" name="platforms" value={p} defaultChecked={prevPlatforms.includes(p)} className="sr-only" />
                {PLATFORM_LABELS[p]}
              </label>
            ))}
          </div>
          {errors.platforms && (
            <p id="platforms-error" className="mt-1 text-sm font-medium text-bad">
              {errors.platforms}
            </p>
          )}
        </fieldset>
      </fieldset>

      <fieldset className="space-y-5 border-t border-line pt-6">
        <legend className="font-display mb-1 pt-6 text-2xl">About you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name" name="submitterName" error={errors.submitterName}>
            <input id="submitterName" name="submitterName" required defaultValue={v("submitterName") ?? viewer?.name} className={inputCls} {...aria("submitterName")} />
          </Field>
          <Field label="Email" name="submitterEmail" hint="Only used to tell you about your submission." error={errors.submitterEmail}>
            <input
              id="submitterEmail"
              name="submitterEmail"
              type="email"
              required
              defaultValue={v("submitterEmail") ?? viewer?.email}
              className={inputCls}
              {...aria("submitterEmail")}
            />
          </Field>
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" name="isMaintainer" defaultChecked={values.isMaintainer === true} className="size-5 accent-[#0095ff]" />
          I maintain or contribute to this project
        </label>
        <Field label="Anything else for the editors? (optional)" name="notes">
          <textarea id="notes" name="notes" rows={3} maxLength={1000} defaultValue={v("notes")} className={inputCls} />
        </Field>
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-7 py-3.5 text-lg font-medium text-paper transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "Checking and sending…" : "Submit for review"}
      </button>
    </form>
  );
}

function SubmitPage() {
  return (
    <>
      <PageHeader
        title="Submit an app"
        intro="Built something open source, or found an app that deserves more users? Send it in. An editor reviews every submission."
      />
      <Container className="mt-10 grid gap-12 lg:grid-cols-[1fr_300px]">
        <div className="max-w-2xl">
          <SubmitForm />
        </div>
        <aside className="space-y-4 text-[0.97rem] lg:pt-12">
          <h2 className="font-display text-xl">What we look for</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>An OSI-approved open-source licence</li>
            <li>An app people install and use, not a library or framework</li>
            <li>Active maintenance and a working release</li>
            <li>Clear install instructions for at least one platform</li>
          </ul>
          <p>
            Read the full{" "}
            <Link href="/about#criteria" className="prose-link">
              quality criteria
            </Link>
            .
          </p>
        </aside>
      </Container>
    </>
  );
}
