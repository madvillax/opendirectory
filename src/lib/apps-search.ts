import { categoryBySlug } from "@/data/taxonomy";
import { isPlatform, type SortKey } from "./search";
import type { Platform } from "./types";

/** Search params for /apps, as the page and GET /api/v1/apps accept them. */
export interface AppsSearch {
  q?: string;
  platform?: Platform;
  category?: string;
  license?: "permissive" | "copyleft";
  sort?: SortKey;
}

const SORT_KEYS: SortKey[] = ["relevance", "health", "stars", "name", "new"];

/** Keeps only search values the catalog understands (shared by the page and its loader). */
export function cleanAppsSearch(raw: Record<string, unknown>): AppsSearch {
  const str = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v : undefined);
  const category = str(raw.category);
  const license = str(raw.license);
  const sort = str(raw.sort);
  return {
    q: str(raw.q)?.slice(0, 200),
    platform: isPlatform(str(raw.platform) ?? null) ? (raw.platform as Platform) : undefined,
    category: category && categoryBySlug(category) ? category : undefined,
    license: license === "permissive" || license === "copyleft" ? license : undefined,
    sort: SORT_KEYS.includes(sort as SortKey) ? (sort as SortKey) : undefined,
  };
}
