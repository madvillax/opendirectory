import { CATEGORIES } from "@/data/taxonomy";
import type { CatalogApp } from "./catalog-types";

export interface HotCategory {
  slug: string;
  name: string;
  count: number;
  heat: number;
  hot: boolean;
}

/** How many of the top categories get the "hot" tag. */
export const HOT_TAGGED = 3;

/**
 * Ranks categories by how much is happening in them right now: each app adds
 * its recent-activity and release points (from its health score), weighted by
 * community size, so a busy category of popular projects ranks highest.
 * Unmeasured apps count toward the size of a category but add no heat.
 */
export function rankHotCategories(apps: CatalogApp[]): HotCategory[] {
  const heat = new Map<string, number>();
  const count = new Map<string, number>();
  for (const app of apps) {
    count.set(app.category, (count.get(app.category) ?? 0) + 1);
    if (!app.health.measured) continue;
    const signal = (key: string) => app.health.signals.find((s) => s.key === key);
    const activity = signal("activity");
    const releases = signal("releases");
    const momentum = (activity ? activity.points / activity.max : 0) + (releases ? releases.points / releases.max : 0);
    heat.set(app.category, (heat.get(app.category) ?? 0) + momentum * Math.log10((app.metrics.stars ?? 0) + 10));
  }
  return CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, count: count.get(c.slug) ?? 0, heat: heat.get(c.slug) ?? 0 }))
    .sort((a, b) => b.heat - a.heat || a.name.localeCompare(b.name))
    .map((c, i) => ({ ...c, heat: Math.round(c.heat * 10) / 10, hot: i < HOT_TAGGED && c.heat > 0 }));
}

/** Short labels for filter pills. */
export const CATEGORY_SHORT: Record<string, string> = {
  browsers: "Browsers",
  productivity: "Notes",
  office: "Office",
  design: "Design",
  video: "Video",
  media: "Media",
  audio: "Music",
  development: "Developers",
  security: "Security",
  communication: "Chat",
  files: "Files",
  utilities: "Utilities",
  reading: "Reading",
  maps: "Maps",
};
