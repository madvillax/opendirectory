import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { InstallOption, Platform } from "@/lib/types";

export const apps = sqliteTable("apps", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
  platforms: text("platforms", { mode: "json" }).$type<Platform[]>().notNull(),
  license: text("license").notNull(),
  repoUrl: text("repo_url").notNull(),
  githubRepo: text("github_repo"),
  homepageUrl: text("homepage_url"),
  iconOwner: text("icon_owner"),
  screenshotUrl: text("screenshot_url"),
  screenshotWidth: integer("screenshot_width"),
  screenshotHeight: integer("screenshot_height"),
  install: text("install", { mode: "json" }).$type<InstallOption[]>().notNull(),
  alternativeTo: text("alternative_to", { mode: "json" }).$type<string[]>().notNull(),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  source: text("source", { enum: ["curated", "submission", "discovery"] }).notNull(),
  status: text("status", { enum: ["published", "hidden"] }).notNull().default("published"),
  addedAt: text("added_at").notNull(),
  stars: integer("stars"),
  forks: integer("forks"),
  openIssues: integer("open_issues"),
  contributors: integer("contributors"),
  lastPushAt: text("last_push_at"),
  lastReleaseAt: text("last_release_at"),
  latestVersion: text("latest_version"),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  syncedAt: text("synced_at"),
}, (t) => [index("apps_category_idx").on(t.category)]);

export interface AutoCheck {
  ok: boolean;
  repoFound: boolean;
  stars: number | null;
  license: string | null;
  lastPushAt: string | null;
  archived: boolean;
  notes: string[];
}

export const submissions = sqliteTable("submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  repoUrl: text("repo_url").notNull(),
  homepageUrl: text("homepage_url"),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  platforms: text("platforms", { mode: "json" }).$type<Platform[]>().notNull(),
  license: text("license").notNull(),
  submitterName: text("submitter_name").notNull(),
  submitterEmail: text("submitter_email").notNull(),
  /** The signed-in account that sent it (null for older, anonymous submissions). */
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  isMaintainer: integer("is_maintainer", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
  autoCheck: text("auto_check", { mode: "json" }).$type<AutoCheck>(),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  reviewNote: text("review_note"),
  createdAt: text("created_at").notNull(),
  reviewedAt: text("reviewed_at"),
}, (t) => [index("submissions_status_idx").on(t.status), index("submissions_user_idx").on(t.userId)]);

export interface AiVerdict {
  isEndUserApp: boolean;
  recommend: "accept" | "reject";
  qualityScore: number;
  category: string;
  platforms: Platform[];
  name: string;
  tagline: string;
  summary: string;
  tags: string[];
  alternativeTo: string[];
  reasons: string[];
}

export const discoveryRuns = sqliteTable("discovery_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  scanned: integer("scanned").notNull().default(0),
  queued: integer("queued").notNull().default(0),
  usedAi: integer("used_ai", { mode: "boolean" }).notNull().default(false),
  log: text("log", { mode: "json" }).$type<string[]>().notNull(),
});

export const discoveries = sqliteTable("discoveries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: integer("run_id").notNull(),
  githubRepo: text("github_repo").notNull().unique(),
  repoUrl: text("repo_url").notNull(),
  homepageUrl: text("homepage_url"),
  description: text("description"),
  license: text("license"),
  stars: integer("stars"),
  forks: integer("forks"),
  contributors: integer("contributors"),
  lastPushAt: text("last_push_at"),
  lastReleaseAt: text("last_release_at"),
  latestVersion: text("latest_version"),
  topics: text("topics", { mode: "json" }).$type<string[]>().notNull(),
  healthScore: real("health_score").notNull(),
  verdict: text("verdict", { mode: "json" }).$type<AiVerdict>(),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  discoveredAt: text("discovered_at").notNull(),
  reviewedAt: text("reviewed_at"),
}, (t) => [index("discoveries_status_idx").on(t.status)]);

// ── Accounts (Better Auth) ───────────────────────────────────────────────────
// Field names match Better Auth's core schema; it reads and writes these tables
// through the Drizzle adapter (src/lib/auth.ts).

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ── Per-user lists ───────────────────────────────────────────────────────────

/** Apps a user hearted. One row per (user, app). */
export const favorites = sqliteTable(
  "favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appSlug: text("app_slug")
      .notNull()
      .references(() => apps.slug, { onDelete: "cascade", onUpdate: "cascade" }),
    createdAt: text("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.appSlug] }), index("favorites_app_idx").on(t.appSlug)],
);

/**
 * Apps a user installed: recorded when they follow an install link while
 * signed in, or marked by hand. The website can't see what's on a device;
 * the planned desktop app can keep this in sync later.
 */
export const installs = sqliteTable(
  "installs",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appSlug: text("app_slug")
      .notNull()
      .references(() => apps.slug, { onDelete: "cascade", onUpdate: "cascade" }),
    /** Platform of the install link they used, when known. */
    platform: text("platform"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.appSlug] })],
);

export type AppRow = typeof apps.$inferSelect;
export type NewAppRow = typeof apps.$inferInsert;
export type SubmissionRow = typeof submissions.$inferSelect;
export type DiscoveryRow = typeof discoveries.$inferSelect;
export type DiscoveryRunRow = typeof discoveryRuns.$inferSelect;
