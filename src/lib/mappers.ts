import type { AppRow, NewAppRow } from "@/db/schema";
import type { SeedApp } from "@/data/seed-apps";
import { computeHealth } from "./health";
import type { CatalogApp } from "./catalog-types";
import type { App } from "./types";

export function parseGithubRepo(input: string): string | null {
  const trimmed = input.trim();
  if (/^[\w.-]+\/[\w.-]+$/.test(trimmed)) return trimmed;
  const m = trimmed.match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
  return m ? `${m[1]}/${m[2]}` : null;
}

export function rowToApp(row: AppRow): App {
  return {
    slug: row.slug,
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
    screenshotUrl: row.screenshotUrl ?? null,
    screenshotWidth: row.screenshotWidth ?? null,
    screenshotHeight: row.screenshotHeight ?? null,
    install: row.install,
    alternativeTo: row.alternativeTo,
    featured: row.featured,
    source: row.source,
    addedAt: row.addedAt,
    metrics: {
      stars: row.stars,
      forks: row.forks,
      openIssues: row.openIssues,
      contributors: row.contributors,
      lastPushAt: row.lastPushAt,
      lastReleaseAt: row.lastReleaseAt,
      latestVersion: row.latestVersion,
      archived: row.archived,
      syncedAt: row.syncedAt,
    },
  };
}

export function withHealth(app: App, now: Date): CatalogApp {
  return { ...app, health: computeHealth(app.metrics, app.license, now) };
}

export function seedToRow(seed: SeedApp, addedAt: string): NewAppRow {
  const githubRepo = parseGithubRepo(seed.repo);
  return {
    slug: seed.slug,
    name: seed.name,
    tagline: seed.tagline,
    description: seed.description,
    category: seed.category,
    tags: seed.tags,
    platforms: seed.platforms,
    license: seed.license,
    repoUrl: githubRepo ? `https://github.com/${githubRepo}` : seed.repo,
    githubRepo,
    homepageUrl: seed.homepage ?? null,
    iconOwner: seed.icon ?? null,
    install: seed.install ?? [],
    alternativeTo: seed.alternativeTo ?? [],
    featured: seed.featured ?? false,
    source: "curated",
    status: "published",
    addedAt,
  };
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
