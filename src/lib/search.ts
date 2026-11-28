import { CATEGORIES, PROPRIETARY } from "@/data/taxonomy";
import { licenseFamily, type LicenseFamily } from "./health";
import type { CatalogApp } from "./catalog-types";
import { PLATFORMS, type Platform } from "./types";

/**
 * Catalog search.
 *
 * The catalog is small enough (hundreds to low thousands of apps) to rank in
 * memory, which lets us do things a plain full-text index can't:
 *  - treat "photoshop" as "apps that replace Photoshop"
 *  - read platform words ("…for linux") as a filter
 *  - tolerate a typo in longer words
 */

export type SortKey = "relevance" | "health" | "stars" | "name" | "new";

export interface SearchFilters {
  q?: string;
  platform?: Platform;
  category?: string;
  license?: LicenseFamily;
  sort?: SortKey;
}

export interface SearchHit {
  app: CatalogApp;
  score: number;
}

export interface SearchResult {
  hits: SearchHit[];
  /** Filters understood from the query text, e.g. "for linux". */
  inferred: { platform?: Platform; replaces?: string[]; category?: string };
  terms: string[];
}

const STOPWORDS = new Set([
  "a", "an", "and", "app", "apps", "application", "applications", "best", "for", "free", "good",
  "i", "in", "is", "like", "me", "my", "need", "of", "on", "open", "opensource", "oss", "program",
  "replace", "replacement", "software", "source", "something", "that", "the", "to", "tool", "tools",
  "want", "with", "alternative", "alternatives", "instead", "works", "work",
]);

const PLATFORM_WORDS: Record<string, Platform> = {
  mac: "macos", macos: "macos", osx: "macos", macbook: "macos", apple: "macos",
  windows: "windows", win: "windows", pc: "windows",
  linux: "linux", ubuntu: "linux", fedora: "linux", debian: "linux",
  android: "android", phone: "android",
  ios: "ios", iphone: "ios", ipad: "ios",
  web: "web", browser: "web", online: "web",
};

const SYNONYMS: Record<string, string[]> = {
  photo: ["image", "picture", "photos", "gallery"],
  image: ["photo", "picture"],
  picture: ["photo", "image"],
  music: ["audio", "song"],
  audio: ["music", "sound"],
  podcast: ["podcasts"],
  note: ["notes", "notebook", "writing"],
  notes: ["note", "notebook"],
  chat: ["messaging", "messenger"],
  messaging: ["chat", "messenger"],
  message: ["messaging", "chat"],
  password: ["passwords", "vault"],
  movie: ["video", "film"],
  film: ["video", "movie"],
  video: ["movie", "film"],
  code: ["code editor", "ide", "programming"],
  ide: ["code editor", "code"],
  draw: ["painting", "illustration", "drawing"],
  drawing: ["painting", "illustration"],
  paint: ["painting"],
  ebook: ["e-books", "epub", "books"],
  book: ["e-books", "reader"],
  map: ["maps", "navigation"],
  backup: ["sync", "backup"],
  cloud: ["sync", "self-hosted"],
  screenshot: ["screenshots"],
  record: ["recording", "screen recording"],
  stream: ["streaming"],
  "2fa": ["totp", "authenticator"],
  vpn: ["privacy"],
  office: ["documents", "spreadsheets"],
  word: ["documents", "docx"],
  excel: ["spreadsheets"],
  spreadsheet: ["spreadsheets"],
  email: ["mail"],
  mail: ["email"],
};

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(Boolean);
}

const stem = (t: string) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t);

/**
 * Bounded edit distance: true when a and b differ by at most one insertion,
 * deletion, substitution, or swap of two adjacent letters ("kdenlvie").
 */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const diffs: number[] = [];
    for (let k = 0; k < a.length && diffs.length <= 2; k++) if (a[k] !== b[k]) diffs.push(k);
    if (diffs.length === 2 && diffs[1] === diffs[0] + 1 && a[diffs[0]] === b[diffs[1]] && a[diffs[1]] === b[diffs[0]]) {
      return true;
    }
  }
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

interface Indexed {
  name: string;
  nameTokens: string[];
  tags: string[];
  tagTokens: Set<string>;
  text: string;
  category: string;
}

const indexCache = new WeakMap<CatalogApp, Indexed>();
function indexOf(app: CatalogApp): Indexed {
  let idx = indexCache.get(app);
  if (!idx) {
    const tags = app.tags.map((t) => t.toLowerCase());
    idx = {
      name: app.name.toLowerCase(),
      nameTokens: tokenize(app.name),
      tags,
      tagTokens: new Set(tags.flatMap(tokenize).map(stem)),
      text: `${app.tagline} ${app.description}`.toLowerCase(),
      category: app.category,
    };
    indexCache.set(app, idx);
  }
  return idx;
}

/** Find proprietary products named in the query ("ms office", "photoshop"). */
export function detectProprietary(q: string): string[] {
  const lower = ` ${q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ")} `;
  const found: string[] = [];
  for (const p of PROPRIETARY) {
    const variants = [p.name.toLowerCase(), p.slug.replace(/-/g, " ")];
    if (p.slug === "google-chrome") variants.push("chrome");
    if (p.slug === "microsoft-office") variants.push("ms office", "office 365", "microsoft 365", "word", "excel", "powerpoint");
    if (p.slug === "vs-code") variants.push("vscode", "vs code");
    if (p.slug === "premiere-pro") variants.push("premiere");
    if (p.slug === "adobe-audition") variants.push("audition");
    if (p.slug === "whatsapp") variants.push("whats app");
    if (variants.some((v) => lower.includes(` ${v.replace(/[^a-z0-9\s]/g, " ")} `))) found.push(p.slug);
  }
  return found;
}

function scoreToken(token: string, idx: Indexed): number {
  const t = stem(token);
  if (idx.name === token) return 100;
  if (idx.nameTokens.includes(token) || idx.nameTokens.includes(t)) return 70;
  if (idx.name.startsWith(token)) return 55;
  if (idx.tags.includes(token) || idx.tagTokens.has(t)) return 30;
  if (idx.category === token || idx.category.startsWith(t)) return 18;
  if (token.length >= 3 && idx.text.includes(t)) return 10;
  if (token.length >= 5) {
    if (idx.nameTokens.some((n) => withinOneEdit(n, token))) return 45;
    for (const tag of idx.tagTokens) if (withinOneEdit(tag, t)) return 18;
  }
  return 0;
}

function scoreTerm(term: string, idx: Indexed): number {
  const direct = scoreToken(term, idx);
  if (direct > 0) return direct;
  const alts = SYNONYMS[term] ?? SYNONYMS[stem(term)];
  if (!alts) return 0;
  let best = 0;
  for (const alt of alts) {
    const s = alt.includes(" ")
      ? idx.tags.includes(alt) || idx.text.includes(alt) ? 20 : 0
      : scoreToken(alt, idx) * 0.7;
    if (s > best) best = s;
  }
  return best;
}

export function searchApps(apps: CatalogApp[], filters: SearchFilters): SearchResult {
  const raw = (filters.q ?? "").trim();
  const replaces = raw ? detectProprietary(raw) : [];
  const replaceWords = new Set(
    replaces.flatMap((slug) => {
      const p = PROPRIETARY.find((x) => x.slug === slug)!;
      return [...tokenize(p.name), ...slug.split("-")];
    }),
  );

  let platform = filters.platform;
  let inferredPlatform: Platform | undefined;
  const terms: string[] = [];
  for (const token of tokenize(raw)) {
    const plat = PLATFORM_WORDS[token];
    if (plat && !platform) {
      platform = plat;
      inferredPlatform = plat;
      continue;
    }
    if (plat) continue;
    if (STOPWORDS.has(token) || replaceWords.has(token)) continue;
    terms.push(token);
  }

  let category = filters.category;
  let inferredCategory: string | undefined;
  if (!category && terms.length > 0) {
    const joined = terms.join(" ");
    const match = CATEGORIES.find((c) => c.slug === joined || c.name.toLowerCase() === joined);
    if (match) {
      category = match.slug;
      inferredCategory = match.slug;
    }
  }

  const hits: SearchHit[] = [];
  for (const app of apps) {
    if (platform && !app.platforms.includes(platform)) continue;
    if (category && app.category !== category) continue;
    if (filters.license && licenseFamily(app.license) !== filters.license) continue;

    const idx = indexOf(app);
    let score = 0;
    let replacesMatch = false;
    if (replaces.length > 0) {
      replacesMatch = app.alternativeTo.some((a) => replaces.includes(a));
      if (replacesMatch) score += 80;
    }

    if (terms.length > 0 && !inferredCategory) {
      let matched = 0;
      let termScore = 0;
      for (const term of terms) {
        const s = scoreTerm(term, idx);
        if (s > 0) matched++;
        termScore += s;
      }
      const coverage = matched / terms.length;
      // Require at least half the meaningful words to match, unless the app
      // is a direct replacement for a product named in the query.
      if (coverage < 0.5 && !replacesMatch) continue;
      score += termScore * coverage * coverage;
    } else if (replaces.length > 0 && !replacesMatch) {
      continue;
    }

    // Small nudge so healthier projects win ties.
    score += (app.health.score ?? 40) / 25;
    hits.push({ app, score });
  }

  const hasQuery = terms.length > 0 || replaces.length > 0;
  const sort = filters.sort ?? (hasQuery ? "relevance" : "health");
  hits.sort(comparator(sort));

  return {
    hits,
    inferred: { platform: inferredPlatform, replaces: replaces.length ? replaces : undefined, category: inferredCategory },
    terms,
  };
}

function comparator(sort: SortKey) {
  switch (sort) {
    case "name":
      return (a: SearchHit, b: SearchHit) => a.app.name.localeCompare(b.app.name);
    case "stars":
      return (a: SearchHit, b: SearchHit) => (b.app.metrics.stars ?? -1) - (a.app.metrics.stars ?? -1);
    case "new":
      return (a: SearchHit, b: SearchHit) => b.app.addedAt.localeCompare(a.app.addedAt);
    case "health":
      return (a: SearchHit, b: SearchHit) =>
        (b.app.health.score ?? -1) - (a.app.health.score ?? -1) || a.app.name.localeCompare(b.app.name);
    default:
      return (a: SearchHit, b: SearchHit) => b.score - a.score || a.app.name.localeCompare(b.app.name);
  }
}

export const isPlatform = (v: unknown): v is Platform =>
  typeof v === "string" && (PLATFORMS as readonly string[]).includes(v);
