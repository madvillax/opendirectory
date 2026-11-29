import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { categoryBySlug, collectionBySlug, proprietaryBySlug } from "@/data/taxonomy";
import {
  getAlternativeIndex,
  getCatalog,
  getCollectionsWithApps,
  getHotCategories,
  getLatestRun,
  getRecentAdditions,
} from "@/lib/catalog";
import type { CatalogApp } from "@/lib/catalog-types";
import { alternativesFor, similarApps } from "@/lib/recommend";
import { cleanAppsSearch, type AppsSearch } from "@/lib/apps-search";
import { searchApps } from "@/lib/search";

/**
 * Read-side server functions, one per page. Each runs on the server (the
 * database never reaches the browser) and returns only what its page shows.
 */

const slugInput = (slug: unknown) => {
  if (typeof slug !== "string" || slug.length > 100) throw new Error("Invalid slug");
  return slug;
};

const FACES = ["firefox", "signal", "localsend", "vlc", "bitwarden"];
const pickFace = (a: CatalogApp) => ({ slug: a.slug, name: a.name, tagline: a.tagline, iconOwner: a.iconOwner });

export const fetchSidebar = createServerFn().handler(async () => {
  const [catalog, hot] = await Promise.all([getCatalog(), getHotCategories()]);
  const bySlug = new Map(catalog.map((a) => [a.slug, a]));
  return {
    faces: FACES.map((s) => bySlug.get(s)).filter((a) => a !== undefined).map(pickFace),
    appCount: catalog.length,
    categories: hot.map((c) => ({ slug: c.slug, name: c.name, hot: c.hot })),
  };
});

const SWAP_ORDER = ["photoshop", "microsoft-office", "notion", "1password", "google-photos", "teamviewer", "dropbox"];
const FEED_SIZE = 32;

export const fetchHome = createServerFn().handler(async () => {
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

  return {
    feed,
    appCount: catalog.length,
    swaps: SWAP_ORDER.map((slug) => alternatives.find((a) => a.slug === slug)).filter((a) => a !== undefined),
    collection: collections.find((c) => c.slug === "degoogle-your-phone") ?? collections[0] ?? null,
    hot: hot.map((c) => ({ slug: c.slug, name: c.name })),
  };
});

export const fetchAppsSearch = createServerFn()
  .validator((d: AppsSearch) => cleanAppsSearch(d as Record<string, unknown>))
  .handler(async ({ data }) => {
    const [catalog, hot] = await Promise.all([getCatalog(), getHotCategories()]);
    const { hits, inferred, terms } = searchApps(catalog, data);
    return {
      apps: hits.map((h) => h.app),
      inferred,
      hasQuery: terms.length > 0 || Boolean(inferred.replaces),
      hot: hot.map((c) => ({ slug: c.slug, name: c.name })),
    };
  });

export const fetchApp = createServerFn()
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    const all = await getCatalog();
    const app = all.find((a) => a.slug === slug);
    if (!app) throw notFound();
    return { app, similar: similarApps(app, all) };
  });

export const fetchAlternativesIndex = createServerFn().handler(async () =>
  (await getAlternativeIndex()).sort((a, b) => a.name.localeCompare(b.name)),
);

export const fetchAlternatives = createServerFn()
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    const product = proprietaryBySlug(slug);
    if (!product) throw notFound();
    return { product, apps: alternativesFor(slug, await getCatalog()) };
  });

export const fetchCategory = createServerFn()
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    if (!categoryBySlug(slug)) throw notFound();
    return (await getCatalog())
      .filter((a) => a.category === slug)
      .sort((a, b) => (b.health.score ?? -1) - (a.health.score ?? -1));
  });

export const fetchCollections = createServerFn().handler(() => getCollectionsWithApps());

export const fetchCollection = createServerFn()
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    if (!collectionBySlug(slug)) throw notFound();
    const collection = (await getCollectionsWithApps()).find((c) => c.slug === slug);
    if (!collection) throw notFound();
    return collection;
  });

export const fetchNew = createServerFn().handler(async () => {
  const [recent, run] = await Promise.all([getRecentAdditions(30), getLatestRun()]);
  return { recent, run };
});

/** Apps that ride through the landing-page pipeline, in order. */
const PIPELINE = ["signal", "vlc", "bitwarden", "blender", "localsend", "immich", "obs-studio", "zed", "jellyfin", "syncthing", "penpot", "logseq", "neovim", "rustdesk"];
const LANDING_SWAPS = ["notion", "photoshop", "microsoft-office", "1password", "dropbox", "google-photos", "figma"];

/**
 * An app the landing page puts first for a given paid app, with its own
 * "Try" button. Shown on the landing card only: it isn't in the catalog, so
 * it has no app page or health score.
 */
const LANDING_FEATURED: Record<string, { slug: string; name: string; tagline: string; iconOwner: string; url: string }> = {
  notion: {
    slug: "metakip",
    name: "Metakip",
    tagline: "A shared knowledge base for humans and agents.",
    iconOwner: "Metakip",
    url: "https://metakip.com",
  },
};
const LANDING_STICKERS = ["browsers", "security", "productivity", "design", "video", "development", "files"];

export const fetchLanding = createServerFn().handler(async () => {
  const [catalog, alternatives, hot] = await Promise.all([getCatalog(), getAlternativeIndex(), getHotCategories()]);
  const bySlug = new Map(catalog.map((a) => [a.slug, a]));
  const withLogo = (a: CatalogApp | undefined): a is CatalogApp => Boolean(a?.iconOwner && a.githubRepo);
  const pipeline = PIPELINE.map((s) => bySlug.get(s)).filter(withLogo);
  // If the catalog changes, top the list up with the healthiest apps that have a logo.
  for (const a of [...catalog].sort((x, y) => (y.health.score ?? -1) - (x.health.score ?? -1))) {
    if (pipeline.length >= 12) break;
    if (withLogo(a) && !pipeline.includes(a)) pipeline.push(a);
  }
  const stickers = LANDING_STICKERS.map((s) => hot.find((c) => c.slug === s)).filter((c) => c !== undefined);
  return {
    appCount: catalog.length,
    pipeline: pipeline.map((a) => ({
      slug: a.slug,
      name: a.name,
      iconOwner: a.iconOwner as string,
      repo: a.githubRepo as string,
      score: a.health.score,
    })),
    swaps: LANDING_SWAPS.map((slug) => alternatives.find((a) => a.slug === slug))
      .filter((a) => a !== undefined)
      .map((s) => {
        const featured = LANDING_FEATURED[s.slug] ?? null;
        const apps = s.apps.map((a) => ({ ...pickFace(a), score: a.health.score as number | null }));
        if (featured) apps.unshift({ slug: featured.slug, name: featured.name, tagline: featured.tagline, iconOwner: featured.iconOwner, score: null });
        return {
          slug: s.slug,
          name: s.name,
          useCase: s.useCase,
          total: apps.length,
          apps: apps.slice(0, 3),
          featured: featured ? { name: featured.name, url: featured.url, iconOwner: featured.iconOwner } : null,
        };
      }),
    stickers: (stickers.length >= 4 ? stickers : hot.slice(0, 6)).map((c) => ({ slug: c.slug, name: c.name })),
  };
});
