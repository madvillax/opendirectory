import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppGrid } from "@/components/app-card";
import { CategoryTabs, FilterPanel, TitleRow } from "@/components/filter-menu";
import { Container } from "@/components/page-header";
import { SearchBox } from "@/components/search-box";
import { categoryBySlug, proprietaryBySlug } from "@/data/taxonomy";
import { getCatalog, getHotCategories } from "@/lib/catalog";
import { CATEGORY_SHORT } from "@/lib/hot";
import type { LicenseFamily } from "@/lib/health";
import { isPlatform, searchApps, type SortKey } from "@/lib/search";
import { PLATFORM_LABELS, type Platform } from "@/lib/types";

export const metadata: Metadata = {
  title: "All apps",
  description: "Search and filter open-source apps by platform, category and licence.",
};

type Params = Record<string, string | undefined>;

const SORTS: { value: SortKey; label: string }[] = [
  { value: "relevance", label: "Best match" },
  { value: "health", label: "Health" },
  { value: "stars", label: "Popular" },
  { value: "name", label: "Name" },
  { value: "new", label: "Newest" },
];

const PLATFORM_OPTIONS = (["macos", "windows", "linux", "android", "ios", "web"] as Platform[]).map((p) => ({
  value: p,
  label: PLATFORM_LABELS[p],
}));

const LICENSES: { value: LicenseFamily; label: string }[] = [
  { value: "permissive", label: "Permissive" },
  { value: "copyleft", label: "Copyleft" },
];

function hrefWith(params: Params, key: string, value: string | undefined): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== key) next.set(k, v);
  if (value) next.set(key, value);
  const qs = next.toString();
  return qs ? `/apps?${qs}` : "/apps";
}

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params: Params = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const platform = isPlatform(params.platform) ? (params.platform as Platform) : undefined;
  const category = params.category && categoryBySlug(params.category) ? params.category : undefined;
  const license = params.license === "permissive" || params.license === "copyleft" ? params.license : undefined;
  const sort = SORTS.some((s) => s.value === params.sort) ? (params.sort as SortKey) : undefined;

  const [catalog, hot] = await Promise.all([getCatalog(), getHotCategories()]);
  const { hits, inferred, terms } = searchApps(catalog, { q: params.q, platform, category, license, sort });
  const hasQuery = terms.length > 0 || Boolean(inferred.replaces);
  const activeSort = sort ?? (hasQuery ? "relevance" : "health");

  const summary: string[] = [];
  if (inferred.replaces) summary.push(`replacing ${inferred.replaces.map((s) => proprietaryBySlug(s)?.name).join(" or ")}`);
  if (inferred.platform) summary.push(`for ${PLATFORM_LABELS[inferred.platform]}`);
  if (category) summary.push(`in ${categoryBySlug(category)?.name}`);
  else if (inferred.category) summary.push(`in ${categoryBySlug(inferred.category)?.name}`);

  return (
    <>
      <Container wide className="pb-5 pt-6 lg:pt-[26px]">
        <TitleRow
          title={params.q ? <>Results for “{params.q}”</> : "All apps"}
          subtitle={
            <>
              {hits.length} {hits.length === 1 ? "app" : "apps"}
              {summary.length > 0 && <> {summary.join(" ")}</>}
            </>
          }
        />
        {/* Desktop searches from the field at the top right; phones get one here. */}
        <div className={`mt-4 max-w-2xl ${params.q ? "" : "lg:hidden"}`}>
          <SearchBox defaultValue={params.q} hidden={{ platform, category, license }} />
        </div>
      </Container>

      <Container wide>
        <div className="flex items-center gap-3">
          <CategoryTabs
            all={{ href: hrefWith(params, "category", undefined), label: "All", active: !category }}
            tabs={hot.map((c) => ({
              href: hrefWith(params, "category", c.slug),
              label: CATEGORY_SHORT[c.slug] ?? c.name,
              active: category === c.slug,
            }))}
          />
          <FilterPanel
            summary={
              [
                platform && PLATFORM_LABELS[platform],
                license && LICENSES.find((l) => l.value === license)!.label,
                sort && SORTS.find((x) => x.value === sort)!.label,
              ]
                .filter(Boolean)
                .join(", ") || undefined
            }
            clearHref={params.q ? `/apps?q=${encodeURIComponent(params.q)}` : "/apps"}
            groups={[
              {
                title: "Platform",
                options: [{ value: "", label: "All" }, ...PLATFORM_OPTIONS].map((o) => ({
                  href: hrefWith(params, "platform", o.value || undefined),
                  label: o.label,
                  active: (platform ?? "") === o.value,
                })),
              },
              {
                title: "Licence",
                options: [{ value: "", label: "Any" }, ...LICENSES].map((o) => ({
                  href: hrefWith(params, "license", o.value || undefined),
                  label: o.label,
                  active: (license ?? "") === o.value,
                })),
              },
              {
                title: "Sort by",
                options: SORTS.filter((x) => x.value !== "relevance" || hasQuery).map((o) => ({
                  href: hrefWith(params, "sort", o.value),
                  label: o.label,
                  active: activeSort === o.value,
                })),
              },
            ]}
          />
        </div>

        {hits.length > 0 ? (
          <div className="mt-5" aria-live="polite">
            <AppGrid apps={hits.map((h) => h.app)} />
          </div>
        ) : (
          <div className="py-14">
            <h2 className="font-display text-[1.6rem]">No apps match yet</h2>
            <p className="mt-2 max-w-xl text-muted">
              Try fewer words or remove a filter. You can also describe what you need to the AI guide.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/apps" className="rounded-full bg-surface px-4 py-2 text-[0.92rem] hover:bg-surface-2">
                Clear search
              </Link>
              <Link
                href={`/ask?q=${encodeURIComponent(params.q ?? "")}`}
                className="rounded-full bg-ink px-4 py-2 text-[0.92rem] font-medium text-paper hover:opacity-85"
              >
                Ask AI instead
              </Link>
            </div>
          </div>
        )}
      </Container>
    </>
  );
}

function ResultsFallback() {
  return (
    <Container wide className="pt-6 lg:pt-[26px]">
      <TitleRow title="All apps" />
      <p className="mt-8 text-muted">Loading apps…</p>
    </Container>
  );
}

export default function AppsPage({ searchParams }: PageProps<"/apps">) {
  return (
    <Suspense fallback={<ResultsFallback />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}
