import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Link } from "@/components/link";
import { Container } from "@/components/page-header";
import type { DiscoveryRow, SubmissionRow } from "@/db/schema";
import { CATEGORIES } from "@/data/taxonomy";
import { seo } from "@/lib/seo";
import { PLATFORM_LABELS, PLATFORMS, type Platform } from "@/lib/types";
import {
  approveDiscovery,
  approveSubmission,
  fetchDashboard,
  rejectDiscovery,
  rejectSubmission,
  runDiscoveryNow,
} from "@/server/admin";

type Tab = "submissions" | "discoveries" | "runs";

export const Route = createFileRoute("/admin/")({
  validateSearch: (raw: Record<string, unknown>): { tab?: Tab; published?: string } => ({
    tab: raw.tab === "discoveries" || raw.tab === "runs" ? raw.tab : undefined,
    published: typeof raw.published === "string" ? raw.published : undefined,
  }),
  // Sends signed-out people to /sign-in; non-editors get a message.
  loader: () => fetchDashboard(),
  staleTime: 0,
  head: () => ({ meta: seo({ title: "Review queue", noindex: true }) }),
  pendingComponent: () => <p className="text-muted">Loading queue…</p>,
  component: AdminPage,
});

/**
 * Runs an editor server function from a <form action>, then goes where it
 * says and reloads the queue. useServerFn follows a sign-in redirect.
 */
function useAdminAction(fn: (opts: { data: FormData }) => Promise<{ to: string }>) {
  const call = useServerFn(fn);
  const router = useRouter();
  return async (formData: FormData) => {
    const next = await call({ data: formData });
    await router.navigate({ href: next.to });
    await router.invalidate();
  };
}

/** A submit button that shows progress while its form's action runs. */
function Submit({ children, busy, className, formAction }: { children: ReactNode; busy: string; className: string; formAction?: (fd: FormData) => Promise<void> }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} formAction={formAction} className={`${className} disabled:opacity-50`}>
      {pending ? busy : children}
    </button>
  );
}

const input = "mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 outline-none focus:border-blue";
const when = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

/** The editable fields an editor confirms before anything is published. */
function PublishFields(d: {
  name: string;
  tagline: string;
  description: string;
  category: string;
  platforms: Platform[];
  license: string;
  tags: string[];
  alternativeTo: string[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">
        Name
        <input name="name" defaultValue={d.name} required className={input} />
      </label>
      <label className="text-sm font-medium">
        Licence
        <input name="license" defaultValue={d.license} required className={input} />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Tagline
        <input name="tagline" defaultValue={d.tagline} required maxLength={120} className={input} />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Description
        <textarea name="description" defaultValue={d.description} required rows={3} className={input} />
      </label>
      <label className="text-sm font-medium">
        Category
        <select name="category" defaultValue={d.category} className={input}>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        Tags (comma-separated)
        <input name="tags" defaultValue={d.tags.join(", ")} className={input} />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Replaces (proprietary slugs, comma-separated)
        <input name="alternativeTo" defaultValue={d.alternativeTo.join(", ")} className={input} />
      </label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Platforms</legend>
        <div className="mt-1 flex flex-wrap gap-3">
          {PLATFORMS.map((p) => (
            <label key={p} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="platforms" value={p} defaultChecked={d.platforms.includes(p)} className="accent-[#0095ff]" />
              {PLATFORM_LABELS[p]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function SubmissionCard({ s }: { s: SubmissionRow }) {
  const approve = useAdminAction(approveSubmission);
  const reject = useAdminAction(rejectSubmission);
  return (
    <li className="rounded-3xl border border-line p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl">{s.name}</h3>
        <span className="text-sm text-muted">Submitted {when(s.createdAt)}</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        By {s.submitterName} ({s.submitterEmail}){s.isMaintainer ? ", a maintainer" : ""} ·{" "}
        <a href={s.repoUrl} target="_blank" rel="noreferrer" className="prose-link">
          {s.repoUrl}
        </a>
      </p>
      {s.autoCheck && (
        <div className={`mt-4 rounded-2xl p-4 text-sm ${s.autoCheck.ok ? "bg-blue-soft" : "border-2 border-bad"}`}>
          <p className="font-medium">
            Automatic check: {s.autoCheck.ok ? "passed" : "needs attention"}
            {s.autoCheck.stars !== null && ` · ${s.autoCheck.stars.toLocaleString("en")} stars`}
            {s.autoCheck.license && ` · ${s.autoCheck.license}`}
          </p>
          {s.autoCheck.notes.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {s.autoCheck.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {s.notes && <p className="mt-3 text-sm">“{s.notes}”</p>}
      <form action={approve} className="mt-5">
        <input type="hidden" name="id" value={s.id} />
        <PublishFields
          name={s.name}
          tagline={s.tagline}
          description={s.description}
          category={s.category}
          platforms={s.platforms}
          license={s.license}
          tags={[]}
          alternativeTo={[]}
        />
        <Submit busy="Publishing…" className="mt-4 rounded-full bg-ink px-5 py-2.5 font-medium text-paper hover:opacity-85">
          Publish app
        </Submit>
      </form>
      <form action={reject} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={s.id} />
        <label className="flex-1 text-sm font-medium">
          Reason for declining (optional)
          <input name="reviewNote" className={input} />
        </label>
        <Submit busy="Declining…" className="rounded-full border border-line px-5 py-2.5 font-medium hover:bg-blue-soft">
          Decline
        </Submit>
      </form>
    </li>
  );
}

function DiscoveryCard({ d }: { d: DiscoveryRow }) {
  const approve = useAdminAction(approveDiscovery);
  const reject = useAdminAction(rejectDiscovery);
  const v = d.verdict;
  const repoName = d.githubRepo.split("/")[1] ?? d.githubRepo;
  return (
    <li className="rounded-3xl border border-line p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl">{v?.name ?? repoName}</h3>
        <span className="text-sm tabular-nums text-muted">
          Health {Math.round(d.healthScore)}
          {v && ` · Quality ${v.qualityScore}`} · {d.stars?.toLocaleString("en")} stars
        </span>
      </div>
      <p className="mt-1 text-sm">
        <a href={d.repoUrl} target="_blank" rel="noreferrer" className="prose-link">
          {d.githubRepo}
        </a>
        {d.license && <span className="text-muted"> · {d.license}</span>}
        {d.latestVersion && <span className="text-muted"> · {d.latestVersion}</span>}
      </p>
      {v ? (
        <div className="mt-4 rounded-2xl bg-blue-soft p-4 text-sm">
          <p className="font-medium">Claude&apos;s review: {v.recommend === "accept" ? "recommend listing" : "recommend declining"}</p>
          <ul className="mt-1 list-disc pl-5">
            {v.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-blue-soft p-4 text-sm">No AI review for this candidate. Check the README yourself.</p>
      )}
      <form action={approve} className="mt-5">
        <input type="hidden" name="id" value={d.id} />
        <PublishFields
          name={v?.name ?? repoName}
          tagline={v?.tagline ?? d.description ?? ""}
          description={v?.summary ?? d.description ?? ""}
          category={v?.category ?? "utilities"}
          platforms={v?.platforms ?? []}
          license={d.license ?? ""}
          tags={v?.tags ?? d.topics.slice(0, 5)}
          alternativeTo={v?.alternativeTo ?? []}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Submit busy="Working…" className="rounded-full bg-ink px-5 py-2.5 font-medium text-paper hover:opacity-85">
            Publish app
          </Submit>
          <Submit busy="Working…" formAction={reject} className="rounded-full border border-line px-5 py-2.5 font-medium hover:bg-blue-soft">
            Decline
          </Submit>
        </div>
      </form>
    </li>
  );
}

function AdminPage() {
  const data = Route.useLoaderData();
  if (data.forbidden) {
    return (
      <Container className="max-w-xl py-16">
        <h1 className="font-display text-4xl">Editors only</h1>
        <p className="mt-4 text-muted">
          You&apos;re signed in as {data.email}, which isn&apos;t an editor account. Editors are the Google accounts listed in{" "}
          <code className="font-mono">ADMIN_EMAILS</code>.
        </p>
      </Container>
    );
  }
  return <Queue {...data} />;
}

function Queue({ subs, discs, runs, aiEnabled }: Extract<Awaited<ReturnType<typeof fetchDashboard>>, { forbidden: false }>) {
  const { tab = "submissions", published } = Route.useSearch();
  const discover = useAdminAction(runDiscoveryNow as unknown as (opts: { data: FormData }) => Promise<{ to: string }>);

  const tabs = [
    { key: "submissions", label: "Submissions", count: subs.length },
    { key: "discoveries", label: "Discoveries", count: discs.length },
    { key: "runs", label: "Agent runs", count: runs.length },
  ];

  return (
    <Container className="py-10">
      <h1 className="font-display text-4xl">Review queue</h1>
      {published && (
        <p role="status" className="mt-6 rounded-2xl bg-surface p-4 font-medium text-ink">
          Published.{" "}
          <Link href={`/apps/${published}`} className="underline">
            View /apps/{published}
          </Link>
        </p>
      )}
      <nav className="mt-6 flex gap-2 border-b border-line" aria-label="Queues">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 font-medium ${tab === t.key ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label} <span className="tabular-nums text-muted">{t.count}</span>
          </Link>
        ))}
      </nav>

      {tab === "submissions" && (
        <ul className="mt-6 space-y-6">
          {subs.length === 0 ? <p className="text-muted">No submissions waiting. Nice.</p> : subs.map((s) => <SubmissionCard key={s.id} s={s} />)}
        </ul>
      )}

      {tab === "discoveries" && (
        <>
          <form action={discover} className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-blue-soft p-4">
            <Submit busy="Running discovery…" className="rounded-full bg-ink px-5 py-2.5 font-medium text-paper hover:opacity-85">
              Run discovery now
            </Submit>
            <span className="text-sm text-muted">
              Reviews up to 5 new candidates{aiEnabled ? " with Claude" : " (Claude review is off: set ANTHROPIC_API_KEY)"}. Takes
              about a minute.
            </span>
          </form>
          <ul className="mt-6 space-y-6">
            {discs.length === 0 ? (
              <p className="text-muted">No candidates waiting. Run discovery or wait for the weekly run.</p>
            ) : (
              discs.map((d) => <DiscoveryCard key={d.id} d={d} />)
            )}
          </ul>
        </>
      )}

      {tab === "runs" && (
        <ul className="mt-6 space-y-4">
          {runs.length === 0 && <p className="text-muted">The agent hasn&apos;t run yet.</p>}
          {runs.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line p-4">
              <p className="font-medium">
                Run #{r.id} · {when(r.startedAt)} · reviewed {r.scanned}, queued {r.queued}
                {r.usedAi ? " · Claude review" : " · heuristics only"}
              </p>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-muted">Log ({r.log.length} lines)</summary>
                <pre className="mt-2 max-h-80 overflow-auto rounded-xl bg-ink p-3 font-mono text-xs text-paper">{r.log.join("\n")}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
