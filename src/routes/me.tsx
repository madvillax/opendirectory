import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import type { ReactNode } from "react";
import { AppList } from "@/components/app-row";
import { InstalledToggle } from "@/components/installed-toggle";
import { Link } from "@/components/link";
import { Container } from "@/components/page-header";
import { seo } from "@/lib/seo";
import { PLATFORM_LABELS, type Platform } from "@/lib/types";
import { fetchMyApps } from "@/server/me";

type Tab = "favorites" | "installed" | "submissions";

export const Route = createFileRoute("/me")({
  validateSearch: (raw: Record<string, unknown>): { tab?: Tab } => ({
    tab: raw.tab === "installed" || raw.tab === "submissions" ? raw.tab : undefined,
  }),
  // Signed-out visitors are redirected to /sign-in by the server function.
  loader: () => fetchMyApps(),
  staleTime: 0,
  head: () => ({ meta: seo({ title: "My apps", noindex: true }) }),
  component: MyAppsPage,
});

const day = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const STATUS = {
  pending: { label: "In review", className: "bg-surface text-muted" },
  approved: { label: "Published", className: "bg-green-soft text-good" },
  rejected: { label: "Declined", className: "bg-red-soft text-bad" },
} as const;

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line p-8">
      <h2 className="font-display text-xl">{title}</h2>
      <p className="mt-2 max-w-lg text-muted">{children}</p>
    </div>
  );
}

function MyAppsPage() {
  const { viewer, favorites, installed, submissions } = Route.useLoaderData();
  const { tab = "favorites" } = Route.useSearch();
  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "favorites", label: "Favourites", count: favorites.length },
    { key: "installed", label: "Installed", count: installed.length },
    { key: "submissions", label: "Submissions", count: submissions.length },
  ];

  return (
    <Container className="max-w-[880px] pt-6 lg:pt-[26px]">
      <h1 className="font-display text-[2.2rem] leading-tight">My apps</h1>
      <p className="mt-1 text-muted">Signed in as {viewer.email}</p>

      <nav className="mt-6 flex gap-2 border-b border-line" aria-label="My lists">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "favorites" ? "/me" : `/me?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 ${tab === t.key ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label} <span className="tabular-nums text-muted">{t.count}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "favorites" &&
          (favorites.length > 0 ? (
            <AppList apps={favorites} />
          ) : (
            <Empty title="No favourites yet">
              Tap the <Heart size={15} className="inline align-[-2px] text-pink" fill="currentColor" aria-label="heart" /> on any app
              to save it here.{" "}
              <Link href="/discover" className="prose-link">
                Discover apps
              </Link>
            </Empty>
          ))}

        {tab === "installed" &&
          (installed.length > 0 ? (
            <ul className="divide-y divide-line border-y border-line">
              {installed.map(({ app, platform, at }) => (
                <li key={app.slug} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <Link href={`/apps/${app.slug}`} className="font-medium hover:text-blue-ink">
                      {app.name}
                    </Link>
                    <p className="text-[0.85rem] text-muted">
                      {platform ? `${PLATFORM_LABELS[platform as Platform] ?? platform} · ` : ""}added {day(at)}
                      {app.metrics.latestVersion && ` · latest ${app.metrics.latestVersion}`}
                    </p>
                  </div>
                  <InstalledToggle slug={app.slug} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing installed yet">
              Apps you download from an app&apos;s install section show up here. You can also use “Mark as installed” on any app
              page.
            </Empty>
          ))}

        {tab === "submissions" &&
          (submissions.length > 0 ? (
            <ul className="space-y-3">
              {submissions.map((s) => (
                <li key={s.id} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-medium">{s.name}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[0.8rem] ${STATUS[s.status].className}`}>
                      {STATUS[s.status].label}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.85rem] text-muted">
                    Sent {day(s.createdAt)}
                    {s.reviewedAt && ` · reviewed ${day(s.reviewedAt)}`} ·{" "}
                    <a href={s.repoUrl} target="_blank" rel="noreferrer" className="prose-link">
                      source
                    </a>
                  </p>
                  {s.publishedSlug && (
                    <Link href={`/apps/${s.publishedSlug}`} className="prose-link mt-2 inline-block text-[0.9rem]">
                      View the listing
                    </Link>
                  )}
                  {s.status === "rejected" && s.reviewNote && (
                    <p className="mt-2 text-[0.9rem]">Editor&apos;s note: “{s.reviewNote}”</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No submissions yet">
              Built something open source, or found an app that deserves more users?{" "}
              <Link href="/submit" className="prose-link">
                Submit an app
              </Link>{" "}
              and follow its review here.
            </Empty>
          ))}
      </div>
    </Container>
  );
}
