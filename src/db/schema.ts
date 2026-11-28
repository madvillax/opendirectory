import { index, integer, sqliteTable, text, real } from "drizzle-orm/sqlite-core";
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
  isMaintainer: integer("is_maintainer", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
  autoCheck: text("auto_check", { mode: "json" }).$type<AutoCheck>(),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  reviewNote: text("review_note"),
  createdAt: text("created_at").notNull(),
  reviewedAt: text("reviewed_at"),
}, (t) => [index("submissions_status_idx").on(t.status)]);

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

export type AppRow = typeof apps.$inferSelect;
export type NewAppRow = typeof apps.$inferInsert;
export type SubmissionRow = typeof submissions.$inferSelect;
export type DiscoveryRow = typeof discoveries.$inferSelect;
export type DiscoveryRunRow = typeof discoveryRuns.$inferSelect;
