import Link from "next/link";
import type { ReactNode } from "react";
import { AppTile, Masonry } from "@/components/app-card";
import { AppIcon } from "@/components/app-icon";
import { CategoryTabs, FilterPanel, TitleRow } from "@/components/filter-menu";
import { Container } from "@/components/page-header";
import { SearchBox } from "@/components/search-box";
import type { CatalogApp } from "@/lib/catalog-types";
import { getAlternativeIndex, getCatalog, getCollectionsWithApps, getHotCategories } from "@/lib/catalog";
import { CATEGORY_SHORT } from "@/lib/hot";
import { PLATFORM_LABELS, type Platform } from "@/lib/types";

const SWAP_ORDER = ["photoshop", "microsoft-office", "notion", "1password", "google-photos", "teamviewer", "dropbox"];
const FEED_SIZE = 32;

type Alternatives = Awaited<ReturnType<typeof getAlternativeIndex>>;
type Collections = Awaited<ReturnType<typeof getCollectionsWithApps>>;

/** A text-light card inside the feed, for people leaving paid software. */
function SwapCard({ swaps }: { swaps: Alternatives }) {
  return (
    <section aria-label="Replace paid apps" className="rounded-2xl bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[1rem] text-muted">Replace paid apps</h2>
        <Link href="/alternatives" className="rounded-full bg-paper px-3 py-1 text-[0.85rem] text-muted hover:text-ink">
          View all
        </Link>
      </div>
      <ul className="mt-4 space-y-3.5">
        {swaps.map((s) => (
          <li key={s.slug}>
            <Link href={`/alternatives/${s.slug}`} className="group flex items-center gap-3">
              <AppIcon name={s.apps[0].name} slug={s.apps[0].slug} iconOwner={s.apps[0].iconOwner} size={40} />
              <span className="min-w-0">
                <span className="struck block truncate text-[0.92rem]">{s.name}</span>
                <span className="block truncate text-[1rem] group-hover:underline group-hover:underline-offset-2">
                  {s.apps
                    .slice(0, 2)
                    .map((a) => a.name)
                    .join(", ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/alternatives" className="mt-5 block border-t border-line pt-3 text-[0.92rem] text-muted hover:text-ink">
        See all alternatives
      </Link>
    </section>
  );
}

/** An editorial card inside the feed, pointing at a collection. */
function CollectionCard({ collection }: { collection: Collections[number] }) {
  return (
    <Link href={`/collections/${collection.slug}`} className="group block rounded-2xl border border-line p-5 hover:bg-hover">
      <span className="rounded-full bg-surface px-2.5 py-1 text-[0.8rem] text-muted">Collection</span>
      <h2 className="font-display mt-5 text-[1.45rem] leading-snug">{collection.title}</h2>
      <p className="mt-2 text-[0.9rem] text-muted">{collection.description}</p>
      <div className="mt-5 flex -space-x-1.5">
        {collection.resolved.slice(0, 6).map((a) => (
          <span key={a.slug} className="rounded-[23%] ring-2 ring-paper">
            <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={32} />
          </span>
        ))}
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const [catalog, alternatives, collections, hot] = await Promise.all([
    getCatalog(),
    getAlternativeIndex(),
    getCollectionsWithApps(),
    getHotCategories(),
  ]);

  // Screenshots lead (editors' picks first), then the best-maintained apps.
  const byHealth = [...catalog].sort(
    (a, b) => (b.health.score ?? -1) - (a.health.score ?? -1) || (b.metrics.stars ?? 0) - (a.metrics.stars ?? 0),
  );
  const rank = (a: CatalogApp) => (a.screenshotUrl ? 0 : 2) + (a.featured ? 0 : 1);
  const feed = [...byHealth].sort((a, b) => rank(a) - rank(b)).slice(0, FEED_SIZE);

  const swaps = SWAP_ORDER.map((slug) => alternatives.find((a) => a.slug === slug)).filter((a) => a !== undefined);
  const collection = collections.find((c) => c.slug === "degoogle-your-phone") ?? collections[0];

  const items: ReactNode[] = feed.map((a) => <AppTile key={a.slug} app={a} />);
  items.splice(3, 0, <SwapCard key="swaps" swaps={swaps} />);
  if (collection) items.splice(9, 0, <CollectionCard key="collection" collection={collection} />);

  return (
    <Container wide className="pt-6 lg:pt-[26px]">
      <TitleRow title="Discover" subtitle="The best open-source apps on the internet." />
      <div className="mt-4 lg:hidden">
        <SearchBox placeholder="Search apps" />
      </div>

      <div className="mt-6 flex items-center gap-3">
        <CategoryTabs
          all={{ href: "/", label: "All", active: true }}
          tabs={hot.map((c) => ({ href: `/categories/${c.slug}`, label: CATEGORY_SHORT[c.slug] ?? c.name }))}
        />
        <FilterPanel
          groups={[
            {
              title: "Platform",
              options: (["macos", "windows", "linux", "android", "ios", "web"] as Platform[]).map((p) => ({
                href: `/apps?platform=${p}`,
                label: PLATFORM_LABELS[p],
              })),
            },
            {
              title: "Sort by",
              options: [
                { href: "/", label: "Featured", active: true },
                { href: "/apps?sort=health", label: "Healthiest" },
                { href: "/apps?sort=stars", label: "Most popular" },
                { href: "/apps?sort=new", label: "Recently added" },
              ],
            },
          ]}
        />
      </div>

      <div className="mt-5">
        <Masonry>{items}</Masonry>
      </div>

      <div className="mt-8 flex justify-center">
        <Link href="/apps" className="rounded-full border border-line px-5 py-2 text-[0.95rem] hover:bg-hover">
          Browse all {catalog.length} apps
        </Link>
      </div>
    </Container>
  );
}
