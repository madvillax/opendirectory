-- Baseline. IF NOT EXISTS (added by hand) lets databases created before
-- drizzle-kit migrations adopt this file without errors.

CREATE TABLE IF NOT EXISTS `apps` (
	`slug` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`tagline` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`tags` text NOT NULL,
	`platforms` text NOT NULL,
	`license` text NOT NULL,
	`repo_url` text NOT NULL,
	`github_repo` text,
	`homepage_url` text,
	`icon_owner` text,
	`screenshot_url` text,
	`screenshot_width` integer,
	`screenshot_height` integer,
	`install` text NOT NULL,
	`alternative_to` text NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`source` text NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`added_at` text NOT NULL,
	`stars` integer,
	`forks` integer,
	`open_issues` integer,
	`contributors` integer,
	`last_push_at` text,
	`last_release_at` text,
	`latest_version` text,
	`archived` integer DEFAULT false NOT NULL,
	`synced_at` text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `apps_category_idx` ON `apps` (`category`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `discoveries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`run_id` integer NOT NULL,
	`github_repo` text NOT NULL,
	`repo_url` text NOT NULL,
	`homepage_url` text,
	`description` text,
	`license` text,
	`stars` integer,
	`forks` integer,
	`contributors` integer,
	`last_push_at` text,
	`last_release_at` text,
	`latest_version` text,
	`topics` text NOT NULL,
	`health_score` real NOT NULL,
	`verdict` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`discovered_at` text NOT NULL,
	`reviewed_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `discoveries_github_repo_unique` ON `discoveries` (`github_repo`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `discoveries_status_idx` ON `discoveries` (`status`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `discovery_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`scanned` integer DEFAULT 0 NOT NULL,
	`queued` integer DEFAULT 0 NOT NULL,
	`used_ai` integer DEFAULT false NOT NULL,
	`log` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `submissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`repo_url` text NOT NULL,
	`homepage_url` text,
	`tagline` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`platforms` text NOT NULL,
	`license` text NOT NULL,
	`submitter_name` text NOT NULL,
	`submitter_email` text NOT NULL,
	`is_maintainer` integer DEFAULT false NOT NULL,
	`notes` text,
	`auto_check` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`review_note` text,
	`created_at` text NOT NULL,
	`reviewed_at` text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `submissions_status_idx` ON `submissions` (`status`);