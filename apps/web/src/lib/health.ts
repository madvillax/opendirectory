import type { RepoMetrics } from "./types";

/**
 * Project health: a transparent 0–100 score built from five signals.
 *
 * The weights are published on the /about page. Every signal is derived from
 * public repository data, so anyone can re-compute a score and dispute it.
 */

export type HealthGrade = "excellent" | "healthy" | "fair" | "at-risk" | "unknown";
export type SignalTone = "good" | "ok" | "bad" | "unknown";

export interface HealthSignal {
  key: "activity" | "releases" | "popularity" | "contributors" | "license";
  label: string;
  detail: string;
  points: number;
  max: number;
  tone: SignalTone;
}

export interface Health {
  score: number | null;
  grade: HealthGrade;
  signals: HealthSignal[];
  measured: boolean;
}

export const HEALTH_WEIGHTS = {
  activity: 30,
  releases: 20,
  popularity: 20,
  contributors: 15,
  license: 15,
} as const;

const OSI_PREFIXES = [
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "Zlib",
  "MPL-2.0",
  "GPL-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "LGPL-2.0",
  "LGPL-2.1",
  "LGPL-3.0",
  "EPL-2.0",
  "Unlicense",
  "0BSD",
];

export function isOsiLicense(license: string | null | undefined): boolean {
  if (!license) return false;
  return OSI_PREFIXES.some((p) => license === p || license.startsWith(`${p}-`) || license.startsWith(`${p}+`));
}

export type LicenseFamily = "permissive" | "copyleft" | "other";

export function licenseFamily(license: string): LicenseFamily {
  if (/^(MIT|Apache|BSD|ISC|Zlib|Unlicense|0BSD)/i.test(license)) return "permissive";
  if (/^(A?GPL|LGPL|MPL|EPL)/i.test(license)) return "copyleft";
  return "other";
}

const DAY = 86_400_000;

export function daysSince(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((now.getTime() - t) / DAY));
}

function humanAge(days: number): string {
  if (days < 1) return "today";
  if (days < 14) return `${days} day${days === 1 ? "" : "s"} ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `${Math.round(days / 30)} months ago`;
  const years = Math.round(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

const scaleLog = (value: number, full: number, max: number) =>
  value <= 0 ? 0 : Math.min(max, (Math.log10(value + 1) / Math.log10(full + 1)) * max);

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export function computeHealth(
  metrics: RepoMetrics,
  license: string,
  now: Date = new Date(),
): Health {
  const licenseOk = isOsiLicense(license);
  const licenseSignal: HealthSignal = {
    key: "license",
    label: "Licence",
    detail: licenseOk ? `${license}, OSI-approved` : `${license}, not OSI-approved`,
    points: licenseOk ? HEALTH_WEIGHTS.license : 0,
    max: HEALTH_WEIGHTS.license,
    tone: licenseOk ? "good" : "bad",
  };

  if (!metrics.syncedAt) {
    return {
      score: null,
      grade: "unknown",
      measured: false,
      signals: [
        { key: "activity", label: "Recent activity", detail: "Not measured yet", points: 0, max: HEALTH_WEIGHTS.activity, tone: "unknown" },
        { key: "releases", label: "Releases", detail: "Not measured yet", points: 0, max: HEALTH_WEIGHTS.releases, tone: "unknown" },
        { key: "popularity", label: "Community size", detail: "Not measured yet", points: 0, max: HEALTH_WEIGHTS.popularity, tone: "unknown" },
        { key: "contributors", label: "Contributors", detail: "Not measured yet", points: 0, max: HEALTH_WEIGHTS.contributors, tone: "unknown" },
        licenseSignal,
      ],
    };
  }

  // Activity — how recently code was pushed.
  const pushDays = daysSince(metrics.lastPushAt, now);
  let activityPts = 0;
  if (pushDays !== null) {
    if (pushDays <= 30) activityPts = 30;
    else if (pushDays <= 90) activityPts = 24;
    else if (pushDays <= 180) activityPts = 16;
    else if (pushDays <= 365) activityPts = 8;
  }
  const activity: HealthSignal = {
    key: "activity",
    label: "Recent activity",
    detail: pushDays === null ? "No activity data" : `Code pushed ${humanAge(pushDays)}`,
    points: activityPts,
    max: HEALTH_WEIGHTS.activity,
    tone: activityPts >= 24 ? "good" : activityPts >= 8 ? "ok" : "bad",
  };

  // Releases — some healthy projects ship from tags without GitHub releases,
  // so "no releases" earns a small baseline rather than zero.
  const releaseDays = daysSince(metrics.lastReleaseAt, now);
  let releasePts = 6;
  let releaseDetail = "No GitHub releases published";
  if (releaseDays !== null) {
    if (releaseDays <= 60) releasePts = 20;
    else if (releaseDays <= 180) releasePts = 15;
    else if (releaseDays <= 365) releasePts = 10;
    else if (releaseDays <= 730) releasePts = 4;
    else releasePts = 0;
    releaseDetail = `${metrics.latestVersion ? `${metrics.latestVersion} released` : "Last release"} ${humanAge(releaseDays)}`;
  }
  const releases: HealthSignal = {
    key: "releases",
    label: "Releases",
    detail: releaseDetail,
    points: releasePts,
    max: HEALTH_WEIGHTS.releases,
    tone: releasePts >= 15 ? "good" : releasePts >= 6 ? "ok" : "bad",
  };

  const stars = metrics.stars ?? 0;
  const popularityPts = scaleLog(stars, 50_000, HEALTH_WEIGHTS.popularity);
  const popularity: HealthSignal = {
    key: "popularity",
    label: "Community size",
    detail: metrics.stars === null ? "No star data" : `${compact.format(stars)} GitHub stars`,
    points: popularityPts,
    max: HEALTH_WEIGHTS.popularity,
    tone: popularityPts >= 14 ? "good" : popularityPts >= 8 ? "ok" : "bad",
  };

  const people = metrics.contributors ?? 0;
  const contributorPts = scaleLog(people, 500, HEALTH_WEIGHTS.contributors);
  const contributors: HealthSignal = {
    key: "contributors",
    label: "Contributors",
    detail: metrics.contributors === null ? "No contributor data" : `${compact.format(people)} people have contributed`,
    points: contributorPts,
    max: HEALTH_WEIGHTS.contributors,
    tone: contributorPts >= 10 ? "good" : contributorPts >= 5 ? "ok" : "bad",
  };

  let score = activity.points + releases.points + popularity.points + contributors.points + licenseSignal.points;
  if (metrics.archived) score = Math.min(score, 20);
  score = Math.round(score);

  return {
    score,
    grade: metrics.archived ? "at-risk" : gradeFor(score),
    measured: true,
    signals: [activity, releases, popularity, contributors, licenseSignal],
  };
}

export function gradeFor(score: number): HealthGrade {
  if (score >= 80) return "excellent";
  if (score >= 65) return "healthy";
  if (score >= 45) return "fair";
  return "at-risk";
}

export const GRADE_LABELS: Record<HealthGrade, string> = {
  excellent: "Excellent",
  healthy: "Healthy",
  fair: "Fair",
  "at-risk": "At risk",
  unknown: "Not measured",
};
