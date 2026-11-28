import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, setCookie } from "@tanstack/react-start/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { NewAppRow } from "@/db/schema";
import { CATEGORIES } from "@/data/taxonomy";
import { ADMIN_COOKIE, adminConfigured, isAdmin, requireAdmin, sessionValue, tokenMatches } from "@/lib/admin-auth";
import { isAiEnabled } from "@/lib/ai";
import { invalidateCatalog } from "@/lib/catalog";
import { runDiscovery } from "@/lib/discovery";
import { getFullMetrics, getReadme } from "@/lib/github";
import { pickScreenshot } from "@/lib/readme-images";
import { probeImageSize } from "@/lib/image-size";
import { parseGithubRepo, slugify } from "@/lib/mappers";
import { rateLimit } from "@/lib/rate-limit";
import { PLATFORMS, type InstallOption } from "@/lib/types";

/**
 * Editor server functions. Every mutation checks the session first
 * (requireAdmin throws a redirect to /admin/login) and returns where the
 * browser should go next; the client navigates and refreshes loader data.
 */

const formInput = (d: unknown) => {
  if (!(d instanceof FormData)) throw new Error("Expected form data");
  return d;
};

const idFrom = (formData: FormData) => {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw notFound();
  return id;
};

type Next = { to: string };

// ── Session ──────────────────────────────────────────────────────────────────

export const fetchLoginStatus = createServerFn().handler(() => ({
  configured: adminConfigured(),
  signedIn: isAdmin(),
}));

export const login = createServerFn({ method: "POST" })
  .validator(formInput)
  .handler(async ({ data: formData }): Promise<{ error?: string }> => {
    if (!rateLimit("admin-login", 10, 15 * 60_000).ok) return { error: "Too many attempts. Wait 15 minutes." };
    const token = String(formData.get("token") ?? "");
    if (!tokenMatches(token)) return { error: "That token isn't right." };
    setCookie(ADMIN_COOKIE, sessionValue(), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return {};
  });

export const logout = createServerFn({ method: "POST" }).handler(async (): Promise<Next> => {
  deleteCookie(ADMIN_COOKIE, { path: "/" });
  return { to: "/admin/login" };
});

// ── Dashboard ────────────────────────────────────────────────────────────────

export const fetchDashboard = createServerFn().handler(async () => {
  requireAdmin();
  const db = await getDb();
  const [subs, discs, runs] = await Promise.all([
    db.select().from(schema.submissions).where(eq(schema.submissions.status, "pending")).orderBy(desc(schema.submissions.id)),
    db.select().from(schema.discoveries).where(eq(schema.discoveries.status, "pending")).orderBy(desc(schema.discoveries.healthScore)),
    db.select().from(schema.discoveryRuns).orderBy(desc(schema.discoveryRuns.id)).limit(10),
  ]);
  return { subs, discs, runs, aiEnabled: isAiEnabled() };
});

// ── Publishing ───────────────────────────────────────────────────────────────

const PublishSchema = z.object({
  name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(2000),
  category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]]),
  platforms: z.array(z.enum(PLATFORMS)).min(1),
  license: z.string().trim().min(2).max(40),
  tags: z.string().trim().max(200),
  alternativeTo: z.string().trim().max(200),
});

function readPublishForm(formData: FormData) {
  return PublishSchema.parse({
    name: formData.get("name"),
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    category: formData.get("category"),
    platforms: formData.getAll("platforms"),
    license: formData.get("license"),
    tags: formData.get("tags") ?? "",
    alternativeTo: formData.get("alternativeTo") ?? "",
  });
}

const csv = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

async function uniqueSlug(name: string): Promise<string> {
  const db = await getDb();
  const base = slugify(name) || "app";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const [hit] = await db.select({ s: schema.apps.slug }).from(schema.apps).where(eq(schema.apps.slug, candidate));
    if (!hit) return candidate;
  }
  throw new Error("Could not find a free slug");
}

async function publish(input: {
  form: ReturnType<typeof readPublishForm>;
  repoUrl: string;
  homepageUrl: string | null;
  source: "submission" | "discovery";
}): Promise<string> {
  const githubRepo = parseGithubRepo(input.repoUrl);
  const slug = await uniqueSlug(input.form.name);
  const install: InstallOption[] = input.form.platforms.map((p) =>
    p === "web" && input.homepageUrl
      ? { platform: p, kind: "web", label: "Open in browser", url: input.homepageUrl }
      : {
          platform: p,
          kind: "download",
          label: githubRepo ? "GitHub releases" : "Official download",
          url: githubRepo ? `https://github.com/${githubRepo}/releases/latest` : input.homepageUrl ?? input.repoUrl,
        },
  );

  const row: NewAppRow = {
    slug,
    name: input.form.name,
    tagline: input.form.tagline,
    description: input.form.description,
    category: input.form.category,
    tags: csv(input.form.tags),
    platforms: input.form.platforms,
    license: input.form.license,
    repoUrl: githubRepo ? `https://github.com/${githubRepo}` : input.repoUrl,
    githubRepo,
    homepageUrl: input.homepageUrl,
    iconOwner: null,
    install,
    alternativeTo: csv(input.form.alternativeTo),
    featured: false,
    source: input.source,
    status: "published",
    addedAt: new Date().toISOString(),
  };

  if (githubRepo) {
    try {
      const [m, readme] = await Promise.all([getFullMetrics(githubRepo), getReadme(githubRepo)]);
      const screenshotUrl = readme ? pickScreenshot(readme, githubRepo) : null;
      const size = screenshotUrl ? await probeImageSize(screenshotUrl) : null;
      Object.assign(row, {
        screenshotUrl,
        screenshotWidth: size?.width ?? null,
        screenshotHeight: size?.height ?? null,
        stars: m.repo.stars,
        forks: m.repo.forks,
        openIssues: m.repo.openIssues,
        contributors: m.contributors,
        lastPushAt: m.repo.pushedAt,
        lastReleaseAt: m.release?.publishedAt ?? null,
        latestVersion: m.release?.tag ?? null,
        archived: m.repo.archived,
        syncedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn(`Metrics fetch failed for ${githubRepo}: ${(e as Error).message}`);
    }
  }

  const db = await getDb();
  await db.insert(schema.apps).values(row);
  invalidateCatalog();
  return slug;
}

export const approveSubmission = createServerFn({ method: "POST" })
  .validator(formInput)
  .handler(async ({ data: formData }): Promise<Next> => {
    requireAdmin();
    const id = idFrom(formData);
    const db = await getDb();
    const [sub] = await db.select().from(schema.submissions).where(eq(schema.submissions.id, id));
    if (!sub || sub.status !== "pending") return { to: "/admin" };
    const slug = await publish({
      form: readPublishForm(formData),
      repoUrl: sub.repoUrl,
      homepageUrl: sub.homepageUrl,
      source: "submission",
    });
    await db
      .update(schema.submissions)
      .set({ status: "approved", reviewedAt: new Date().toISOString(), reviewNote: `Published as /apps/${slug}` })
      .where(eq(schema.submissions.id, id));
    return { to: `/admin?published=${slug}` };
  });

export const rejectSubmission = createServerFn({ method: "POST" })
  .validator(formInput)
  .handler(async ({ data: formData }): Promise<Next> => {
    requireAdmin();
    const id = idFrom(formData);
    const db = await getDb();
    await db
      .update(schema.submissions)
      .set({ status: "rejected", reviewedAt: new Date().toISOString(), reviewNote: String(formData.get("reviewNote") ?? "") || null })
      .where(eq(schema.submissions.id, id));
    return { to: "/admin" };
  });

export const approveDiscovery = createServerFn({ method: "POST" })
  .validator(formInput)
  .handler(async ({ data: formData }): Promise<Next> => {
    requireAdmin();
    const id = idFrom(formData);
    const db = await getDb();
    const [d] = await db.select().from(schema.discoveries).where(eq(schema.discoveries.id, id));
    if (!d || d.status !== "pending") return { to: "/admin?tab=discoveries" };
    const slug = await publish({
      form: readPublishForm(formData),
      repoUrl: d.repoUrl,
      homepageUrl: d.homepageUrl,
      source: "discovery",
    });
    await db
      .update(schema.discoveries)
      .set({ status: "approved", reviewedAt: new Date().toISOString() })
      .where(eq(schema.discoveries.id, id));
    return { to: `/admin?tab=discoveries&published=${slug}` };
  });

export const rejectDiscovery = createServerFn({ method: "POST" })
  .validator(formInput)
  .handler(async ({ data: formData }): Promise<Next> => {
    requireAdmin();
    const id = idFrom(formData);
    const db = await getDb();
    await db
      .update(schema.discoveries)
      .set({ status: "rejected", reviewedAt: new Date().toISOString() })
      .where(eq(schema.discoveries.id, id));
    return { to: "/admin?tab=discoveries" };
  });

export const runDiscoveryNow = createServerFn({ method: "POST" }).handler(async (): Promise<Next> => {
  requireAdmin();
  // Kept small so it finishes within a request; the weekly job reviews more.
  await runDiscovery({ maxCandidates: 5, topicsPerRun: 2 });
  invalidateCatalog();
  return { to: "/admin?tab=discoveries" };
});
