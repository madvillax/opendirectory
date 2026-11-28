/**
 * Refreshes repository metrics (stars, releases, contributors, activity)
 * from GitHub for every app that lives there.
 *
 *   GITHUB_TOKEN=... bun run sync          # all apps
 *   bun run sync -- firefox zed            # only these slugs
 */
import { eq, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getFullMetrics, getReadme } from "@/lib/github";
import { pickScreenshot } from "@/lib/readme-images";
import { SCREENSHOT_OVERRIDES } from "@/data/screenshot-overrides";
import { notifySiteOfCatalogChange } from "@/lib/notify-site";
import { probeImageSize } from "@/lib/image-size";

const only = new Set(process.argv.slice(2));
const db = await getDb();
const rows = (await db.select().from(schema.apps).where(isNotNull(schema.apps.githubRepo))).filter(
  (r) => only.size === 0 || only.has(r.slug),
);

if (!process.env.GITHUB_TOKEN) {
  console.warn("GITHUB_TOKEN is not set: GitHub allows 60 requests/hour unauthenticated (3 per app).");
}

let ok = 0;
const failures: string[] = [];
const CONCURRENCY = 6;
const queue = [...rows];

async function worker() {
  for (let row = queue.shift(); row; row = queue.shift()) {
    try {
      const [m, readme] = await Promise.all([getFullMetrics(row.githubRepo!), getReadme(row.githubRepo!)]);
      const screenshotUrl =
        row.slug in SCREENSHOT_OVERRIDES
          ? SCREENSHOT_OVERRIDES[row.slug]
          : readme
            ? pickScreenshot(readme, row.githubRepo!)
            : null;
      const size = screenshotUrl ? await probeImageSize(screenshotUrl) : null;
      await db
        .update(schema.apps)
        .set({
          stars: m.repo.stars,
          forks: m.repo.forks,
          openIssues: m.repo.openIssues,
          contributors: m.contributors,
          lastPushAt: m.repo.pushedAt,
          lastReleaseAt: m.release?.publishedAt ?? null,
          latestVersion: m.release?.tag ?? null,
          archived: m.repo.archived,
          syncedAt: new Date().toISOString(),
          screenshotUrl,
          screenshotWidth: size?.width ?? null,
          screenshotHeight: size?.height ?? null,
        })
        .where(eq(schema.apps.slug, row.slug));
      ok++;
      console.log(`✓ ${row.slug.padEnd(22)} ${String(m.repo.stars).padStart(7)}★  ${screenshotUrl ? `screenshot ${size ? `${size.width}×${size.height}` : "(size unknown)"}` : "no screenshot"}`);
    } catch (e) {
      failures.push(`${row.slug}: ${(e as Error).message}`);
      console.log(`✗ ${row.slug}: ${(e as Error).message}`);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`\nSynced ${ok}/${rows.length} apps.${failures.length ? ` ${failures.length} failed.` : ""}`);
if (ok > 0) await notifySiteOfCatalogChange();
if (failures.length && ok === 0) process.exit(1);
