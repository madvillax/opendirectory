import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { googleConfigured } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import type { CatalogApp } from "@/lib/catalog-types";
import { getViewer, requireViewer } from "@/lib/session";
import { PLATFORMS } from "@/lib/types";

/**
 * Per-user server functions: who's signed in, their favourites (hearts),
 * the apps they installed, and the apps they submitted.
 */

/** Loaded by the root route: drives the user menu and every heart on the page. */
export const fetchViewerState = createServerFn().handler(async () => {
  const viewer = await getViewer();
  if (!viewer) return { viewer: null, favorites: [] as string[], installed: [] as string[], googleEnabled: googleConfigured() };
  const db = await getDb();
  const [favs, inst] = await Promise.all([
    db.select({ slug: schema.favorites.appSlug }).from(schema.favorites).where(eq(schema.favorites.userId, viewer.id)),
    db.select({ slug: schema.installs.appSlug }).from(schema.installs).where(eq(schema.installs.userId, viewer.id)),
  ]);
  return {
    viewer,
    favorites: favs.map((f) => f.slug),
    installed: inst.map((i) => i.slug),
    googleEnabled: googleConfigured(),
  };
});

const ToggleInput = z.object({ slug: z.string().min(1).max(100), on: z.boolean() });

async function assertAppExists(slug: string) {
  const db = await getDb();
  const [app] = await db.select({ slug: schema.apps.slug }).from(schema.apps).where(eq(schema.apps.slug, slug));
  if (!app) throw new Error(`No app with slug "${slug}"`);
}

/** Hearts or un-hearts an app. Idempotent, so double clicks and retries are safe. */
export const setFavorite = createServerFn({ method: "POST" })
  .validator((d: z.input<typeof ToggleInput>) => ToggleInput.parse(d))
  .handler(async ({ data }) => {
    const viewer = await requireViewer();
    const db = await getDb();
    const key = and(eq(schema.favorites.userId, viewer.id), eq(schema.favorites.appSlug, data.slug));
    if (data.on) {
      await assertAppExists(data.slug);
      await db
        .insert(schema.favorites)
        .values({ userId: viewer.id, appSlug: data.slug, createdAt: new Date().toISOString() })
        .onConflictDoNothing();
    } else {
      await db.delete(schema.favorites).where(key);
    }
    return { slug: data.slug, on: data.on };
  });

const InstallInput = z.object({
  slug: z.string().min(1).max(100),
  on: z.boolean(),
  platform: z.enum(PLATFORMS).optional(),
});

/**
 * Marks an app as installed (or not). The install panel calls this when a
 * signed-in user follows a download link; people can also toggle it by hand.
 */
export const setInstalled = createServerFn({ method: "POST" })
  .validator((d: z.input<typeof InstallInput>) => InstallInput.parse(d))
  .handler(async ({ data }) => {
    const viewer = await requireViewer();
    const db = await getDb();
    if (data.on) {
      await assertAppExists(data.slug);
      await db
        .insert(schema.installs)
        .values({ userId: viewer.id, appSlug: data.slug, platform: data.platform ?? null, createdAt: new Date().toISOString() })
        .onConflictDoUpdate({
          target: [schema.installs.userId, schema.installs.appSlug],
          set: { platform: data.platform ?? null },
        });
    } else {
      await db
        .delete(schema.installs)
        .where(and(eq(schema.installs.userId, viewer.id), eq(schema.installs.appSlug, data.slug)));
    }
    return { slug: data.slug, on: data.on };
  });

/** Everything on the "My apps" page, newest first in each list. */
export const fetchMyApps = createServerFn().handler(async () => {
  const viewer = await getViewer();
  if (!viewer) throw redirect({ to: "/sign-in", search: { redirect: "/me" } });
  const db = await getDb();
  const [catalog, favs, inst, subs] = await Promise.all([
    getCatalog(),
    db.select().from(schema.favorites).where(eq(schema.favorites.userId, viewer.id)).orderBy(desc(schema.favorites.createdAt)),
    db.select().from(schema.installs).where(eq(schema.installs.userId, viewer.id)).orderBy(desc(schema.installs.createdAt)),
    db
      .select({
        id: schema.submissions.id,
        name: schema.submissions.name,
        repoUrl: schema.submissions.repoUrl,
        status: schema.submissions.status,
        reviewNote: schema.submissions.reviewNote,
        createdAt: schema.submissions.createdAt,
        reviewedAt: schema.submissions.reviewedAt,
      })
      .from(schema.submissions)
      .where(eq(schema.submissions.userId, viewer.id))
      .orderBy(desc(schema.submissions.id)),
  ]);
  const bySlug = new Map(catalog.map((a) => [a.slug, a]));
  const resolve = (slug: string) => bySlug.get(slug);
  return {
    viewer,
    favorites: favs.map((f) => resolve(f.appSlug)).filter((a): a is CatalogApp => a !== undefined),
    installed: inst
      .map((i) => {
        const app = resolve(i.appSlug);
        return app ? { app, platform: i.platform, at: i.createdAt } : null;
      })
      .filter((x) => x !== null),
    submissions: subs.map((s) => ({
      ...s,
      // "Published as /apps/<slug>" is written by the editor action on approval.
      publishedSlug: s.status === "approved" ? (s.reviewNote?.match(/\/apps\/([\w-]+)/)?.[1] ?? null) : null,
    })),
  };
});
