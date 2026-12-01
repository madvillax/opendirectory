import { describe, expect, test } from "bun:test";
import { SEED_APPS } from "@/data/seed-apps";
import { CATEGORIES, COLLECTIONS, PROPRIETARY } from "@/data/taxonomy";
import type { CatalogApp } from "../catalog-types";
import { computeHealth, gradeFor, isOsiLicense, licenseFamily } from "../health";
import { parseGithubRepo, seedToRow, slugify, withHealth } from "../mappers";
import { alternativesFor, similarApps } from "../recommend";
import { detectProprietary, searchApps, withinOneEdit } from "../search";
import { topicsForWeek } from "../discovery";
import { pickScreenshot, resolveImageUrl } from "../readme-images";
import { parseImageSize } from "../image-size";
import { CATEGORY_SHORT, rankHotCategories } from "../hot";
import type { App, RepoMetrics } from "../types";
import { clientKey, rateLimit } from "../rate-limit";
import { resolveAuthSecret } from "../auth-secret";

const NOW = new Date("2026-11-28T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();

const metrics = (over: Partial<RepoMetrics> = {}): RepoMetrics => ({
  stars: 20_000,
  forks: 1_000,
  openIssues: 100,
  contributors: 300,
  lastPushAt: daysAgo(3),
  lastReleaseAt: daysAgo(20),
  latestVersion: "v1.2.3",
  archived: false,
  syncedAt: daysAgo(0),
  ...over,
});

/** Build the catalog from seed data with deterministic, healthy metrics. */
function catalog(): CatalogApp[] {
  return SEED_APPS.map((s) => {
    const row = seedToRow(s, daysAgo(10));
    const app: App = {
      slug: row.slug,
      name: row.name,
      tagline: row.tagline,
      description: row.description,
      category: row.category,
      tags: row.tags,
      platforms: row.platforms,
      license: row.license,
      repoUrl: row.repoUrl,
      githubRepo: row.githubRepo ?? null,
      homepageUrl: row.homepageUrl ?? null,
      iconOwner: row.iconOwner ?? null,
      screenshotUrl: null,
      screenshotWidth: null,
      screenshotHeight: null,
      install: row.install,
      alternativeTo: row.alternativeTo,
      featured: row.featured ?? false,
      source: "curated",
      addedAt: row.addedAt,
      metrics: metrics(),
    };
    return withHealth(app, NOW);
  });
}

describe("health score", () => {
  test("a very active, popular project scores excellent", () => {
    const h = computeHealth(metrics({ stars: 60_000, contributors: 900 }), "MIT", NOW);
    expect(h.score).toBe(100);
    expect(h.grade).toBe("excellent");
    expect(h.measured).toBe(true);
  });

  test("weights add up to 100", () => {
    const h = computeHealth(metrics({ stars: 1_000_000, contributors: 10_000 }), "GPL-3.0", NOW);
    expect(h.signals.reduce((s, x) => s + x.max, 0)).toBe(100);
  });

  test("stale projects lose activity and release points", () => {
    const fresh = computeHealth(metrics(), "MIT", NOW).score!;
    const stale = computeHealth(metrics({ lastPushAt: daysAgo(400), lastReleaseAt: daysAgo(900) }), "MIT", NOW).score!;
    expect(stale).toBeLessThan(fresh - 40);
  });

  test("archived projects are capped and flagged at risk", () => {
    const h = computeHealth(metrics({ archived: true }), "MIT", NOW);
    expect(h.score).toBeLessThanOrEqual(20);
    expect(h.grade).toBe("at-risk");
  });

  test("unsynced projects are 'not measured', never guessed", () => {
    const h = computeHealth(metrics({ syncedAt: null }), "MIT", NOW);
    expect(h.score).toBeNull();
    expect(h.grade).toBe("unknown");
  });

  test("missing GitHub releases earn a baseline, not zero", () => {
    const h = computeHealth(metrics({ lastReleaseAt: null, latestVersion: null }), "MPL-2.0", NOW);
    expect(h.signals.find((s) => s.key === "releases")!.points).toBe(6);
  });

  test("grade thresholds", () => {
    expect(gradeFor(80)).toBe("excellent");
    expect(gradeFor(65)).toBe("healthy");
    expect(gradeFor(45)).toBe("fair");
    expect(gradeFor(44)).toBe("at-risk");
  });
});

describe("licences", () => {
  test("recognises OSI licences including -or-later variants", () => {
    expect(isOsiLicense("GPL-3.0-or-later")).toBe(true);
    expect(isOsiLicense("Apache-2.0")).toBe(true);
    expect(isOsiLicense("BUSL-1.1")).toBe(false);
    expect(isOsiLicense(null)).toBe(false);
  });
  test("families", () => {
    expect(licenseFamily("MIT")).toBe("permissive");
    expect(licenseFamily("AGPL-3.0")).toBe("copyleft");
    expect(licenseFamily("MPL-2.0")).toBe("copyleft");
  });
});

describe("seed data integrity", () => {
  const slugs = new Set(SEED_APPS.map((a) => a.slug));
  test("slugs are unique", () => expect(slugs.size).toBe(SEED_APPS.length));
  test("categories, alternatives and collections resolve", () => {
    const cats = new Set(CATEGORIES.map((c) => c.slug));
    const props = new Set(PROPRIETARY.map((p) => p.slug));
    for (const a of SEED_APPS) {
      expect(cats.has(a.category)).toBe(true);
      for (const alt of a.alternativeTo ?? []) expect(props.has(alt)).toBe(true);
    }
    for (const c of COLLECTIONS) for (const s of c.apps) expect(slugs.has(s)).toBe(true);
  });
  test("every app is installable somewhere", () => {
    for (const a of SEED_APPS) expect(a.install?.length ?? 0).toBeGreaterThan(0);
  });
  test("every licence is OSI-approved", () => {
    for (const a of SEED_APPS) expect(isOsiLicense(a.license)).toBe(true);
  });
});

describe("search", () => {
  const apps = catalog();
  const names = (q: string, extra = {}) => searchApps(apps, { q, ...extra }).hits.map((h) => h.app.slug);

  test("exact name ranks first", () => {
    expect(names("blender")[0]).toBe("blender");
  });

  test("a proprietary product name finds its replacements", () => {
    const r = searchApps(apps, { q: "photoshop" });
    expect(r.inferred.replaces).toEqual(["photoshop"]);
    expect(r.hits.map((h) => h.app.slug)).toEqual(expect.arrayContaining(["gimp", "krita"]));
  });

  test("'alternative to notion for linux' infers the platform", () => {
    const r = searchApps(apps, { q: "alternative to notion for linux" });
    expect(r.inferred.platform).toBe("linux");
    expect(r.hits.length).toBeGreaterThan(0);
    for (const h of r.hits) {
      expect(h.app.platforms).toContain("linux");
      expect(h.app.alternativeTo).toContain("notion");
    }
  });

  test("tolerates a typo", () => {
    expect(names("kdenlvie")).toContain("kdenlive");
  });

  test("synonyms widen the net", () => {
    expect(names("picture editor")).toEqual(expect.arrayContaining(["gimp"]));
  });

  test("platform filter excludes other platforms", () => {
    for (const slug of names("", { platform: "android" })) {
      expect(apps.find((a) => a.slug === slug)!.platforms).toContain("android");
    }
  });

  test("detects multi-word and aliased product names", () => {
    expect(detectProprietary("something like ms office")).toContain("microsoft-office");
    expect(detectProprietary("vscode but private")).toContain("vs-code");
  });

  test("withinOneEdit", () => {
    expect(withinOneEdit("signal", "signl")).toBe(true);
    expect(withinOneEdit("signal", "sigal")).toBe(true);
    expect(withinOneEdit("signal", "segnal")).toBe(true);
    expect(withinOneEdit("signal", "sgnl")).toBe(false);
  });
});

describe("recommendations", () => {
  const apps = catalog();
  test("similar apps share a category or purpose", () => {
    const gimp = apps.find((a) => a.slug === "gimp")!;
    const similar = similarApps(gimp, apps);
    expect(similar.map((a) => a.slug)).toContain("krita");
    expect(similar.map((a) => a.slug)).not.toContain("gimp");
  });
  test("alternativesFor lists every replacement", () => {
    expect(alternativesFor("1password", apps).map((a) => a.slug).sort()).toEqual(["bitwarden", "keepassdx", "keepassxc"]);
  });
});

describe("helpers", () => {
  test("parseGithubRepo", () => {
    expect(parseGithubRepo("https://github.com/zed-industries/zed")).toBe("zed-industries/zed");
    expect(parseGithubRepo("https://github.com/a/b.git")).toBe("a/b");
    expect(parseGithubRepo("https://github.com/a/b/tree/main")).toBe("a/b");
    expect(parseGithubRepo("owner/repo")).toBe("owner/repo");
    expect(parseGithubRepo("https://gitlab.com/a/b")).toBeNull();
  });
  test("slugify", () => {
    expect(slugify("Zen Browser!")).toBe("zen-browser");
    expect(slugify("Crème Brûlée")).toBe("creme-brulee");
  });
  test("discovery topics rotate across weeks", () => {
    const a = topicsForWeek(new Date("2026-11-02"), 4);
    const b = topicsForWeek(new Date("2026-11-09"), 4);
    expect(a).toHaveLength(4);
    expect(a).not.toEqual(b);
  });
});

describe("README screenshot picker", () => {
  const repo = "acme/app";
  test("skips badges, logos, store buttons and SVGs", () => {
    const md = [
      "![build](https://github.com/acme/app/actions/workflows/ci.yml/badge.svg)",
      "[![stars](https://img.shields.io/github/stars/acme/app)](x)",
      '<img src="assets/logo.png" width="96">',
      "[<img src=\"https://fdroid.gitlab.io/artwork/badge/get-it-on.png\">](x)",
      "![diagram](docs/architecture.svg)",
      "![Main window](docs/main-window.png)",
    ].join("\n");
    expect(pickScreenshot(md, repo)).toBe("https://raw.githubusercontent.com/acme/app/HEAD/docs/main-window.png");
  });
  test("prefers an image named like a screenshot", () => {
    const md = "![a](https://example.com/banner.jpg)\n![b](https://example.com/screenshot-dark.png)";
    expect(pickScreenshot(md, repo)).toBe("https://example.com/screenshot-dark.png");
  });
  test("accepts GitHub attachment URLs without an extension", () => {
    const md = '<img alt="app" src="https://github.com/user-attachments/assets/1234-abcd" />';
    expect(pickScreenshot(md, repo)).toBe("https://github.com/user-attachments/assets/1234-abcd");
  });
  test("uses alt text to skip logos with neutral file names", () => {
    const md = '![calibre logo](resources/images/lt.png)\n<img alt="Penpot wordmark" src="https://github.com/user-attachments/assets/aa">\n<img alt="Main window" src="https://github.com/user-attachments/assets/bb">';
    expect(pickScreenshot(md, repo)).toBe("https://github.com/user-attachments/assets/bb");
  });
  test("converts blob links to raw files and returns null when nothing fits", () => {
    expect(resolveImageUrl("https://github.com/a/b/blob/main/s.png", repo)).toBe("https://raw.githubusercontent.com/a/b/main/s.png");
    expect(pickScreenshot("![logo](logo.png) no screenshots here", repo)).toBeNull();
  });
});

describe("image size parser", () => {
  const bytes = (...parts: (number[] | string)[]) =>
    new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));
  test("PNG", () => {
    const png = bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13], "IHDR", [0, 0, 5, 0, 0, 0, 3, 32]);
    expect(parseImageSize(png)).toEqual({ width: 1280, height: 800 });
  });
  test("GIF", () => {
    expect(parseImageSize(bytes("GIF89a", [0x80, 0x02, 0xe0, 0x01]))).toEqual({ width: 640, height: 480 });
  });
  test("JPEG skips segments to the frame header", () => {
    const jpeg = bytes([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x02, 0x58, 0x03, 0x20, 3]);
    expect(parseImageSize(jpeg)).toEqual({ width: 800, height: 600 });
  });
  test("WebP VP8X", () => {
    const webp = bytes("RIFF", [0, 0, 0, 0], "WEBP", "VP8X", [10, 0, 0, 0, 0, 0, 0, 0, 0xff, 0x04, 0, 0x37, 0x03, 0]);
    expect(parseImageSize(webp)).toEqual({ width: 1280, height: 824 });
  });
  test("unknown data", () => {
    expect(parseImageSize(bytes("hello world"))).toBeNull();
  });
});

describe("hot categories", () => {
  const apps = catalog();
  test("ranks every category once and tags only the top ones", () => {
    const ranked = rankHotCategories(apps);
    expect(ranked).toHaveLength(CATEGORIES.length);
    expect(new Set(ranked.map((c) => c.slug)).size).toBe(CATEGORIES.length);
    expect(ranked.filter((c) => c.hot).map((c) => c.slug)).toEqual(ranked.slice(0, 3).map((c) => c.slug));
  });
  test("activity drives heat: a stale category drops", () => {
    const staled = apps.map((a) =>
      a.category === "development" ? withHealth({ ...a, metrics: { ...a.metrics, lastPushAt: daysAgo(900), lastReleaseAt: daysAgo(900) } }, NOW) : a,
    );
    const before = rankHotCategories(apps).findIndex((c) => c.slug === "development");
    const after = rankHotCategories(staled).findIndex((c) => c.slug === "development");
    expect(after).toBeGreaterThan(before);
  });
  test("every category has a short pill label", () => {
    for (const c of CATEGORIES) expect(CATEGORY_SHORT[c.slug]).toBeTruthy();
  });
});

describe("rate-limit client key", () => {
  const req = (headers: Record<string, string>) => new Request("https://example.test/api/ask", { headers });

  test("uses Cloudflare's CF-Connecting-IP", () => {
    expect(clientKey(req({ "cf-connecting-ip": "198.51.100.7" }))).toBe("198.51.100.7");
  });

  test("ignores client-controlled X-Forwarded-For and X-Real-IP", () => {
    const spoofed = { "x-forwarded-for": "203.0.113.9, 198.51.100.7", "x-real-ip": "203.0.113.10" };
    expect(clientKey(req({ ...spoofed, "cf-connecting-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(clientKey(req(spoofed))).toBe("local");
  });

  test("a spoofed X-Forwarded-For can't buy fresh buckets", () => {
    const results = Array.from({ length: 11 }, (_, i) =>
      rateLimit(`test-spoof:${clientKey(req({ "x-forwarded-for": `203.0.113.${i}`, "cf-connecting-ip": "198.51.100.8" }))}`, 10, 60_000),
    );
    expect(results.slice(0, 10).every((r) => r.ok)).toBe(true);
    expect(results[10].ok).toBe(false);
  });
});

describe("auth secret", () => {
  const BETTER_AUTH_DEFAULT = "better-auth-secret-12345678901234567890";

  test("uses the configured secret", () => {
    expect(resolveAuthSecret("a".repeat(44))).toEqual({ secret: "a".repeat(44), signInAllowed: true });
  });

  test("without one, signs with a random key and keeps sign-in off", () => {
    const a = resolveAuthSecret(undefined);
    const b = resolveAuthSecret("");
    expect(a.signInAllowed).toBe(false);
    expect(b.signInAllowed).toBe(false);
    expect(a.secret).toMatch(/^[0-9a-f]{64}$/);
    expect(a.secret).not.toBe(b.secret);
    expect(a.secret).not.toBe(BETTER_AUTH_DEFAULT);
  });
});
