/**
 * Minimal GitHub REST client used by metric sync, submission checks and the
 * discovery agent. Set GITHUB_TOKEN to raise the rate limit from 60 to 5,000
 * requests per hour.
 */

const API = "https://api.github.com";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const h: Record<string, string> = {
    Accept: accept,
    "User-Agent": "opendirectory-bot",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(path: string, init?: { accept?: string; timeoutMs?: number }): Promise<{ data: T; res: Response }> {
  const res = await fetch(`${API}${path}`, {
    headers: headers(init?.accept),
    signal: AbortSignal.timeout(init?.timeoutMs ?? 15_000),
  });
  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const hint = remaining === "0" ? " (rate limit reached — set GITHUB_TOKEN)" : "";
    throw new GitHubError(`GitHub ${res.status} for ${path}${hint}`, res.status);
  }
  const data = (init?.accept?.includes("raw") ? await res.text() : await res.json()) as T;
  return { data, res };
}

export interface RepoInfo {
  fullName: string;
  htmlUrl: string;
  homepage: string | null;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  pushedAt: string;
  createdAt: string;
  archived: boolean;
  fork: boolean;
  license: string | null;
  topics: string[];
  language: string | null;
}

interface RawRepo {
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  pushed_at: string;
  created_at: string;
  archived: boolean;
  fork: boolean;
  license: { spdx_id: string | null } | null;
  topics?: string[];
  language: string | null;
}

const toRepoInfo = (r: RawRepo): RepoInfo => ({
  fullName: r.full_name,
  htmlUrl: r.html_url,
  homepage: r.homepage || null,
  description: r.description,
  stars: r.stargazers_count,
  forks: r.forks_count,
  openIssues: r.open_issues_count,
  pushedAt: r.pushed_at,
  createdAt: r.created_at,
  archived: r.archived,
  fork: r.fork,
  license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
  topics: r.topics ?? [],
  language: r.language,
});

export async function getRepo(fullName: string): Promise<RepoInfo> {
  const { data } = await gh<RawRepo>(`/repos/${fullName}`);
  return toRepoInfo(data);
}

export async function getLatestRelease(fullName: string): Promise<{ tag: string; publishedAt: string } | null> {
  try {
    const { data } = await gh<{ tag_name: string; published_at: string }>(`/repos/${fullName}/releases/latest`);
    return { tag: data.tag_name, publishedAt: data.published_at };
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

/** Counts contributors cheaply: request one per page and read the last page number. */
export async function countContributors(fullName: string): Promise<number | null> {
  try {
    const { data, res } = await gh<unknown[]>(`/repos/${fullName}/contributors?per_page=1&anon=1`);
    const link = res.headers.get("link");
    const last = link?.match(/[?&]page=(\d+)>;\s*rel="last"/);
    return last ? Number(last[1]) : data.length;
  } catch (e) {
    // GitHub returns 403 for repos with too many contributors to list.
    if (e instanceof GitHubError && (e.status === 403 || e.status === 204)) return null;
    throw e;
  }
}

export async function getReadme(fullName: string): Promise<string | null> {
  try {
    const { data } = await gh<string>(`/repos/${fullName}/readme`, { accept: "application/vnd.github.raw+json" });
    return data;
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

export async function searchRepositories(query: string, perPage = 30): Promise<RepoInfo[]> {
  const q = encodeURIComponent(query);
  const { data } = await gh<{ items: RawRepo[] }>(`/search/repositories?q=${q}&sort=stars&order=desc&per_page=${perPage}`);
  return data.items.map(toRepoInfo);
}

export interface FullMetrics {
  repo: RepoInfo;
  contributors: number | null;
  release: { tag: string; publishedAt: string } | null;
}

export async function getFullMetrics(fullName: string): Promise<FullMetrics> {
  const [repo, contributors, release] = await Promise.all([
    getRepo(fullName),
    countContributors(fullName),
    getLatestRelease(fullName),
  ]);
  return { repo, contributors, release };
}
