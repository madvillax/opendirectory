import type { CatalogApp } from "./catalog-types";

/**
 * Content-based recommendations: no tracking required.
 *
 * Two apps are similar when they share a category, tags, the proprietary
 * product they replace, and the platforms they run on. Health breaks ties so
 * we recommend well-maintained projects first.
 */

function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const A = new Set(a.map((x) => x.toLowerCase()));
  const B = new Set(b.map((x) => x.toLowerCase()));
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

export function similarity(a: CatalogApp, b: CatalogApp): number {
  let s = 0;
  if (a.category === b.category) s += 3;
  s += jaccard(a.tags, b.tags) * 6;
  const sharedAlts = a.alternativeTo.filter((x) => b.alternativeTo.includes(x)).length;
  s += Math.min(sharedAlts, 2) * 2.5;
  const sharedPlatforms = a.platforms.filter((p) => b.platforms.includes(p)).length;
  s += (sharedPlatforms / Math.max(a.platforms.length, 1)) * 1;
  return s;
}

export function similarApps(app: CatalogApp, all: CatalogApp[], limit = 6): CatalogApp[] {
  return all
    .filter((other) => other.slug !== app.slug)
    .map((other) => ({ other, s: similarity(app, other) + (other.health.score ?? 40) / 200 }))
    .filter(({ s }) => s >= 2.5)
    .sort((x, y) => y.s - x.s)
    .slice(0, limit)
    .map(({ other }) => other);
}

export function alternativesFor(proprietarySlug: string, all: CatalogApp[]): CatalogApp[] {
  return all
    .filter((a) => a.alternativeTo.includes(proprietarySlug))
    .sort((a, b) => (b.health.score ?? -1) - (a.health.score ?? -1) || a.name.localeCompare(b.name));
}
