/**
 * Shared domain types for the OpenDirectory catalog.
 *
 * These shapes are deliberately plain JSON so the same contract can be served
 * from `/api/v1/*` to the future desktop (Rust/GPUI) and Android clients.
 */

export const PLATFORMS = ["macos", "windows", "linux", "android", "ios", "web"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  macos: "Mac",
  windows: "Windows",
  linux: "Linux",
  android: "Android",
  ios: "iPhone",
  web: "Web",
};

export type InstallKind =
  | "download"
  | "homebrew"
  | "winget"
  | "flathub"
  | "fdroid"
  | "play"
  | "appstore"
  | "web"
  | "package";

export interface InstallOption {
  platform: Platform;
  kind: InstallKind;
  label: string;
  url?: string;
  /** A copy-pasteable shell command, when the channel has one. */
  command?: string;
}

/** Repository metrics. `null` means "not measured yet" — never a guess. */
export interface RepoMetrics {
  stars: number | null;
  forks: number | null;
  openIssues: number | null;
  contributors: number | null;
  lastPushAt: string | null;
  lastReleaseAt: string | null;
  latestVersion: string | null;
  archived: boolean;
  syncedAt: string | null;
}

export type AppSource = "curated" | "submission" | "discovery";

export interface App {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  tags: string[];
  platforms: Platform[];
  license: string;
  repoUrl: string;
  /** `owner/name` when the project lives on GitHub; enables metric sync. */
  githubRepo: string | null;
  homepageUrl: string | null;
  /** GitHub owner whose avatar doubles as the project logo, if it does. */
  iconOwner: string | null;
  /** A screenshot taken from the project README, when one could be found. */
  screenshotUrl: string | null;
  /** Pixel size of the screenshot, so layouts can reserve its shape before it loads. */
  screenshotWidth: number | null;
  screenshotHeight: number | null;
  install: InstallOption[];
  /** Slugs from the proprietary-software list this app replaces. */
  alternativeTo: string[];
  featured: boolean;
  source: AppSource;
  addedAt: string;
  metrics: RepoMetrics;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
}

export interface ProprietaryApp {
  slug: string;
  name: string;
  /** What people use it for, phrased the way they'd search. */
  useCase: string;
}

export interface Collection {
  slug: string;
  title: string;
  description: string;
  apps: string[];
  /** Visual treatment for the collection tile. */
  tone: "blue" | "black" | "white";
}

export type SubmissionStatus = "pending" | "approved" | "rejected";
