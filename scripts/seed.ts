/**
 * Seeds (or re-seeds) the curated catalog.
 *
 *   bun run db:seed
 *
 * Re-running is safe: editorial fields are updated from `seed-apps.ts`, while
 * synced metrics and apps added by submissions or discovery are left alone.
 */
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { SEED_APPS } from "@/data/seed-apps";
import { CATEGORIES, COLLECTIONS, PROPRIETARY } from "@/data/taxonomy";
import { seedToRow } from "@/lib/mappers";

function validate() {
  const slugs = new Set<string>();
  const categories = new Set(CATEGORIES.map((c) => c.slug));
  const proprietary = new Set(PROPRIETARY.map((p) => p.slug));
  const problems: string[] = [];
  for (const app of SEED_APPS) {
    if (slugs.has(app.slug)) problems.push(`duplicate slug ${app.slug}`);
    slugs.add(app.slug);
    if (!categories.has(app.category)) problems.push(`${app.slug}: unknown category ${app.category}`);
    for (const alt of app.alternativeTo ?? []) if (!proprietary.has(alt)) problems.push(`${app.slug}: unknown alternative ${alt}`);
  }
  for (const c of COLLECTIONS) for (const s of c.apps) if (!slugs.has(s)) problems.push(`collection ${c.slug}: unknown app ${s}`);
  if (problems.length) throw new Error(`Seed data is invalid:\n  ${problems.join("\n  ")}`);
}

validate();
const db = await getDb();
const now = new Date().toISOString();

for (const seed of SEED_APPS) {
  const row = seedToRow(seed, now);
  await db
    .insert(schema.apps)
    .values(row)
    .onConflictDoUpdate({
      target: schema.apps.slug,
      set: {
        name: row.name,
        tagline: row.tagline,
        description: row.description,
        category: row.category,
        tags: row.tags,
        platforms: row.platforms,
        license: row.license,
        repoUrl: row.repoUrl,
        githubRepo: row.githubRepo,
        homepageUrl: row.homepageUrl,
        iconOwner: row.iconOwner,
        install: row.install,
        alternativeTo: row.alternativeTo,
        featured: row.featured,
      },
    });
}

const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(schema.apps);
console.log(`Seeded ${SEED_APPS.length} curated apps (${count} apps in catalog).`);
