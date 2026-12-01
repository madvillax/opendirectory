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
 * The whole published catalog is loaded once and kept in memory for an hour.
 * Every page derives what it needs from it. Admin actions and
 * POST /api/revalidate call `invalidateCatalog()` so changes show at once.
 * The cache lives in each server instance (a Worker isolate on Cloudflare),
 * so other instances pick up changes when their copy expires.
 */

const CACHE_MS = 60 * 60_000;

type Entry<T> = { at: number; value: T };
/** The public summary of the last discovery run. Its log is editor-only (see /admin). */
type LatestRun = { startedAt: string; scanned: number; queued: number; usedAi: boolean } | null;
const store = globalThis as unknown as { __odCatalog?: Entry<CatalogApp[]>; __odLatestRun?: Entry<LatestRun> };

/**
 * Returns the cached value while it's fresh, otherwise loads and stores it.
 * Only finished results are shared, never a pending load: on Cloudflare
 * Workers a promise started by one request is cancelled when that request
 * ends, so another visitor must never wait on it.
 */
async function remember<T>(get: () => Entry<T> | undefined, set: (e: Entry<T> | undefined) => void, load: () => Promise<T>): Promise<T> {
  const hit = get();
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = await load();
  set({ at: Date.now(), value });
  return value;
}

/** Drops cached catalog data; the next request reads the database again. */
export function invalidateCatalog(): void {
  store.__odCatalog = undefined;
  store.__odLatestRun = undefined;
}

export function getCatalog(): Promise<CatalogApp[]> {
  return remember(() => store.__odCatalog, (e) => (store.__odCatalog = e), async () => {
    const db = await getDb();
    const rows = await db.select().from(schema.apps).where(eq(schema.apps.status, "published"));
    const now = new Date();
    return rows.map((row) => withHealth(rowToApp(row), now)).sort((a, b) => a.name.localeCompare(b.name));
  });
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

export function getLatestRun(): Promise<LatestRun> {
  return remember(() => store.__odLatestRun, (e) => (store.__odLatestRun = e), async () => {
    const db = await getDb();
    // Only the columns /new shows. The log names rejected candidates and holds
    // upstream error messages, so it never leaves the editor dashboard.
    const [run] = await db
      .select({
        startedAt: schema.discoveryRuns.startedAt,
        scanned: schema.discoveryRuns.scanned,
        queued: schema.discoveryRuns.queued,
        usedAi: schema.discoveryRuns.usedAi,
      })
      .from(schema.discoveryRuns)
      .orderBy(desc(schema.discoveryRuns.id))
      .limit(1);
    return run ?? null;
  });
}

/** Categories ranked by current activity (see rankHotCategories). */
export async function getHotCategories() {
  return rankHotCategories(await getCatalog());
}
