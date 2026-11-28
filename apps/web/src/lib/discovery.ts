import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { evaluateCandidate, isAiEnabled } from "./ai";
import { getFullMetrics, getReadme, searchRepositories, type RepoInfo } from "./github";
import { MIN_HEALTH, MIN_STARS } from "./discovery-config";
import { computeHealth, isOsiLicense } from "./health";

/**
 * The OSS discovery agent.
 *
 * A fixed, code-driven pipeline (not an open-ended agent loop), because every
 * step is known in advance and each candidate is judged independently:
 *
 *   1. search GitHub for application-shaped repos (topics rotate weekly)
 *   2. drop anything already known, forked, archived or without an OSI licence
 *   3. measure health from live metrics and drop weak projects
 *   4. have Claude review the README against the published quality criteria
 *   5. queue accepted candidates for a human editor in /admin
 *
 * Nothing is published automatically — the agent proposes, people decide.
 */

const TOPIC_POOL = [
  "desktop-app",
  "tauri-app",
  "android-app",
  "linux-app",
  "macos-app",
  "windows-app",
  "gtk4",
  "qt6",
  "electron-app",
  "fdroid",
  "flutter-app",
  "kde",
  "gnome",
  "privacy-tools",
];


export { MIN_HEALTH, MIN_STARS };

export interface DiscoveryOptions {
  maxCandidates?: number;
  topicsPerRun?: number;
  now?: Date;
  log?: (line: string) => void;
}

export interface DiscoverySummary {
  runId: number;
  scanned: number;
  queued: number;
  usedAi: boolean;
  log: string[];
}

function isoWeek(d: Date): number {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Rotates through the topic pool so consecutive weeks explore different corners of GitHub. */
export function topicsForWeek(now: Date, count: number): string[] {
  const start = (isoWeek(now) * count) % TOPIC_POOL.length;
  return Array.from({ length: count }, (_, i) => TOPIC_POOL[(start + i) % TOPIC_POOL.length]);
}

export async function runDiscovery(opts: DiscoveryOptions = {}): Promise<DiscoverySummary> {
  const now = opts.now ?? new Date();
  const maxCandidates = opts.maxCandidates ?? 12;
  const usedAi = isAiEnabled();
  const lines: string[] = [];
  const log = (line: string) => {
    lines.push(line);
    opts.log?.(line);
  };

  const db = await getDb();
  const [run] = await db
    .insert(schema.discoveryRuns)
    .values({ startedAt: now.toISOString(), usedAi, log: [] })
    .returning({ id: schema.discoveryRuns.id });

  const known = new Set<string>();
  for (const a of await db.select({ r: schema.apps.githubRepo }).from(schema.apps)) if (a.r) known.add(a.r.toLowerCase());
  for (const d of await db.select({ r: schema.discoveries.githubRepo }).from(schema.discoveries)) known.add(d.r.toLowerCase());

  const since = new Date(now.getTime() - 180 * 86_400_000).toISOString().slice(0, 10);
  const topics = topicsForWeek(now, opts.topicsPerRun ?? 4);
  log(`Searching topics: ${topics.join(", ")} (pushed since ${since}, ${MIN_STARS}+ stars)`);
  log(usedAi ? "Claude review: on" : "Claude review: off (no ANTHROPIC_API_KEY) — candidates are queued on health alone");

  const pool = new Map<string, RepoInfo>();
  for (const topic of topics) {
    try {
      const results = await searchRepositories(
        `topic:${topic} stars:>=${MIN_STARS} pushed:>=${since} archived:false fork:false`,
        30,
      );
      let fresh = 0;
      for (const r of results) {
        const key = r.fullName.toLowerCase();
        if (known.has(key) || pool.has(key)) continue;
        if (!isOsiLicense(r.license)) continue;
        pool.set(key, r);
        fresh++;
      }
      log(`topic:${topic} → ${results.length} results, ${fresh} new with an OSI licence`);
    } catch (e) {
      log(`topic:${topic} failed: ${(e as Error).message}`);
    }
  }

  const candidates = [...pool.values()].sort((a, b) => b.stars - a.stars).slice(0, maxCandidates);
  let queued = 0;

  for (const cand of candidates) {
    try {
      const m = await getFullMetrics(cand.fullName);
      const health = computeHealth(
        {
          stars: m.repo.stars,
          forks: m.repo.forks,
          openIssues: m.repo.openIssues,
          contributors: m.contributors,
          lastPushAt: m.repo.pushedAt,
          lastReleaseAt: m.release?.publishedAt ?? null,
          latestVersion: m.release?.tag ?? null,
          archived: m.repo.archived,
          syncedAt: now.toISOString(),
        },
        m.repo.license ?? "",
        now,
      );
      const score = health.score ?? 0;
      if (score < MIN_HEALTH) {
        log(`skip ${cand.fullName}: health ${score} < ${MIN_HEALTH}`);
        continue;
      }

      let verdict = null;
      if (usedAi) {
        const readme = await getReadme(cand.fullName);
        verdict = await evaluateCandidate({
          fullName: cand.fullName,
          description: m.repo.description,
          topics: m.repo.topics,
          license: m.repo.license,
          stars: m.repo.stars,
          contributors: m.contributors,
          lastPushAt: m.repo.pushedAt,
          latestRelease: m.release ? `${m.release.tag} (${m.release.publishedAt})` : null,
          readme,
        });
      }

      const accepted = !verdict || (verdict.recommend === "accept" && verdict.isEndUserApp);
      await db
        .insert(schema.discoveries)
        .values({
          runId: run.id,
          githubRepo: m.repo.fullName,
          repoUrl: m.repo.htmlUrl,
          homepageUrl: m.repo.homepage,
          description: m.repo.description,
          license: m.repo.license,
          stars: m.repo.stars,
          forks: m.repo.forks,
          contributors: m.contributors,
          lastPushAt: m.repo.pushedAt,
          lastReleaseAt: m.release?.publishedAt ?? null,
          latestVersion: m.release?.tag ?? null,
          topics: m.repo.topics,
          healthScore: score,
          verdict,
          // Rejections are stored too, so the agent never re-reviews them.
          status: accepted ? "pending" : "rejected",
          discoveredAt: now.toISOString(),
        })
        .onConflictDoNothing();

      if (accepted) queued++;
      log(
        `${accepted ? "queue" : "reject"} ${cand.fullName}: health ${score}` +
          (verdict ? `, quality ${verdict.qualityScore} — ${verdict.reasons[0] ?? ""}` : ""),
      );
    } catch (e) {
      log(`error ${cand.fullName}: ${(e as Error).message}`);
    }
  }

  await db
    .update(schema.discoveryRuns)
    .set({ finishedAt: new Date().toISOString(), scanned: candidates.length, queued, log: lines })
    .where(eq(schema.discoveryRuns.id, run.id));

  log(`Done: reviewed ${candidates.length}, queued ${queued} for editors.`);
  return { runId: run.id, scanned: candidates.length, queued, usedAi, log: lines };
}
