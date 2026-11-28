import { cacheLife, cacheTag } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { CATEGORIES, COLLECTIONS, PROPRIETARY } from "@/data/taxonomy";
import type { CatalogApp } from "./catalog-types";
import { rowToApp, withHealth } from "./mappers";
import { rankHotCategories } from "./hot";
import { alternativesFor } from "./recommend";

/**
 * Read side of the catalog.
 *
 * The whole published catalog is loaded through one cached function tagged
 * "apps". Every page derives what it needs from it, and admin actions call
 * `updateTag("apps")` after approving something so the change shows at once.
 */

export const CATALOG_TAG = "apps";

export async function getCatalog(): Promise<CatalogApp[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const db = await getDb();
  const rows = await db.select().from(schema.apps).where(eq(schema.apps.status, "published"));
  const now = new Date();
  return rows.map((row) => withHealth(rowToApp(row), now)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getApp(slug: string): Promise<CatalogApp | undefined> {
  const all = await getCatalog();
  return all.find((a) => a.slug === slug);
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const all = await getCatalog();
  const counts: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, 0]));
  for (const app of all) counts[app.category] = (counts[app.category] ?? 0) + 1;
  return counts;
}

export async function getCollectionsWithApps() {
  const all = await getCatalog();
  const bySlug = new Map(all.map((a) => [a.slug, a]));
  return COLLECTIONS.map((c) => ({
    ...c,
    resolved: c.apps.map((s) => bySlug.get(s)).filter((a): a is CatalogApp => Boolean(a)),
  }));
}

/** Proprietary products that have at least one listed replacement. */
export async function getAlternativeIndex() {
  const all = await getCatalog();
  return PROPRIETARY.map((p) => ({ ...p, apps: alternativesFor(p.slug, all) })).filter((p) => p.apps.length > 0);
}

/** Apps added through the discovery agent or submissions, newest first. */
export async function getRecentAdditions(limit = 8): Promise<CatalogApp[]> {
  const all = await getCatalog();
  return all
    .filter((a) => a.source !== "curated")
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, limit);
}

export async function getLatestRun() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const db = await getDb();
  const [run] = await db.select().from(schema.discoveryRuns).orderBy(desc(schema.discoveryRuns.id)).limit(1);
  return run ?? null;
}

/** Categories ranked by current activity (see rankHotCategories). */
export async function getHotCategories() {
  return rankHotCategories(await getCatalog());
}
