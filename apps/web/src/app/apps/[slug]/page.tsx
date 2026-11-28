import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppIcon } from "@/components/app-icon";
import { AppList } from "@/components/app-row";
import { CATEGORY_ICONS } from "@/components/icons";
import { HealthPanel, HealthRing } from "@/components/health";
import { InstallPanel } from "@/components/install-panel";
import { Container, SectionHeading } from "@/components/page-header";
import { PlatformChips } from "@/components/platform-chips";
import { categoryBySlug, proprietaryBySlug } from "@/data/taxonomy";
import { getApp, getCatalog } from "@/lib/catalog";
import { GRADE_LABELS } from "@/lib/health";
import { similarApps } from "@/lib/recommend";

export async function generateStaticParams() {
  const all = await getCatalog();
  return all.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/apps/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const app = await getApp(slug);
  if (!app) return { title: "App not found" };
  return {
    title: `${app.name}: ${app.tagline}`,
    description: app.description,
    openGraph: { title: app.name, description: app.tagline },
  };
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const monthYear = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }) : null;

const SOURCE_NOTE = {
  curated: "Hand-picked by the opendirectory editors",
  submission: "Submitted by its developers and reviewed by an editor",
  discovery: "Found by the discovery agent and approved by an editor",
} as const;

/** One cell of the App Store-style info strip. */
function Stat({ label, value, caption }: { label: string; value: ReactNode; caption?: string }) {
  return (
    <div className="flex min-w-[120px] flex-1 flex-col items-center px-4 py-1 text-center">
      <span className="text-[0.75rem] text-faint">{label}</span>
      <span className="mt-1 flex h-11 items-center text-[1.35rem] text-ink/80">{value}</span>
      {caption && <span className="text-[0.78rem] text-muted">{caption}</span>}
    </div>
  );
}

function CategoryStat({ slug, name }: { slug: string; name: string }) {
  const Icon = CATEGORY_ICONS[slug];
  return <Stat label="Category" value={<Icon size={26} strokeWidth={1.4} aria-hidden="true" />} caption={name} />;
}

async function AppDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [app, all] = await Promise.all([getApp(slug), getCatalog()]);
  if (!app) notFound();

  const category = categoryBySlug(app.category);
  const similar = similarApps(app, all);
  const replaces = app.alternativeTo.map(proprietaryBySlug).filter((p) => p !== undefined);
  const m = app.metrics;

  return (
    <>
      <Container className="pt-8 sm:pt-12">
        <nav aria-label="Breadcrumb" className="text-[0.88rem] text-muted">
          <Link href="/apps" className="hover:text-ink">
            Apps
          </Link>
          {category && (
            <>
              <span aria-hidden="true"> › </span>
              <Link href={`/categories/${category.slug}`} className="hover:text-ink">
                {category.name}
              </Link>
            </>
          )}
        </nav>

        <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          <AppIcon name={app.name} slug={app.slug} iconOwner={app.iconOwner} size={128} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[2.6rem] leading-[1.05] sm:text-[3.4rem]">{app.name}</h1>
            <p className="mt-2 max-w-2xl text-[1.1rem] text-muted">{app.tagline}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href="#install"
                className="rounded-full bg-ink px-6 py-2 text-[0.95rem] font-medium text-paper hover:opacity-85"
              >
                Get
              </a>
              {app.homepageUrl && (
                <a href={app.homepageUrl} target="_blank" rel="noreferrer" className="prose-link text-[0.95rem]">
                  Website
                </a>
              )}
              <a href={app.repoUrl} target="_blank" rel="noreferrer" className="prose-link text-[0.95rem]">
                Source code
              </a>
            </div>
          </div>
        </header>

        {/* Info strip, as on a Mac App Store product page. */}
        <div className="scrollbar-none mt-10 flex overflow-x-auto border-y border-line py-4 [&>*+*]:border-l [&>*+*]:border-line">
          <Stat
            label="Health"
            value={
              <span className="relative flex items-center justify-center">
                <HealthRing health={app.health} />
                <span className="absolute text-[0.95rem] tabular-nums">{app.health.score ?? "–"}</span>
              </span>
            }
            caption={GRADE_LABELS[app.health.grade]}
          />
          <Stat label="Stars" value={m.stars !== null ? compact.format(m.stars) : "–"} caption="on GitHub" />
          <Stat label="Contributors" value={m.contributors !== null ? compact.format(m.contributors) : "–"} caption="people" />
          <Stat label="Version" value={<span className="max-w-[140px] truncate text-[1.1rem]">{m.latestVersion ?? "–"}</span>} caption={monthYear(m.lastReleaseAt) ?? "No releases"} />
          <Stat label="Licence" value={<span className="whitespace-nowrap text-[0.98rem]" title={app.license}>{app.license.replace("-or-later", "+")}</span>} caption="Open source" />
          {category && <CategoryStat slug={category.slug} name={category.name} />}
        </div>
      </Container>

      <Container className="mt-12 max-w-[880px] space-y-14">
        <section aria-labelledby="about-heading">
          <h2 id="about-heading" className="font-display text-[1.6rem]">
            About
          </h2>
          <p className="mt-3 text-[1.05rem] leading-relaxed">{app.description}</p>
          {replaces.length > 0 && (
            <p className="mt-4 text-[0.97rem] text-muted">
              Use it instead of{" "}
              {replaces.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 && (i === replaces.length - 1 ? " or " : ", ")}
                  <Link href={`/alternatives/${p.slug}`} className="prose-link">
                    {p.name}
                  </Link>
                </span>
              ))}
              .
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <PlatformChips platforms={app.platforms} />
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.88rem]" aria-label="Tags">
            {app.tags.map((t) => (
              <li key={t}>
                <Link href={`/apps?q=${encodeURIComponent(t)}`} className="text-muted hover:text-blue-ink">
                  #{t.replace(/\s+/g, "")}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <InstallPanel name={app.name} install={app.install} platforms={app.platforms} repoUrl={app.repoUrl} />

        <div>
          <HealthPanel health={app.health} />
          <p className="mt-6 text-[0.84rem] text-faint">
            {SOURCE_NOTE[app.source]}.{" "}
            {m.syncedAt ? `Metrics updated ${monthYear(m.syncedAt)}.` : "Metrics haven't been measured yet."}{" "}
            <Link href="/about#health" className="prose-link">
              How scores work
            </Link>
          </p>
        </div>
      </Container>

      {similar.length > 0 && (
        <Container className="mt-16">
          <SectionHeading title="You might also like" />
          <AppList apps={similar} columns={3} />
        </Container>
      )}
    </>
  );
}

export default function AppPage({ params }: PageProps<"/apps/[slug]">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Loading app…</Container>}>
      <AppDetail params={params} />
    </Suspense>
  );
}
