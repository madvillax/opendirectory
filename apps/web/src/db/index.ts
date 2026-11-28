import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * One database handle per process.
 *
 * Locally this is a SQLite file under `apps/web/data/`. In production, set
 * DATABASE_URL to a libsql:// URL (e.g. Turso) and DATABASE_AUTH_TOKEN — the
 * same code path works for both, which is why we use libSQL over a
 * runtime-specific driver like `bun:sqlite`.
 */

const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS apps (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    tags TEXT NOT NULL,
    platforms TEXT NOT NULL,
    license TEXT NOT NULL,
    repo_url TEXT NOT NULL,
    github_repo TEXT,
    homepage_url TEXT,
    icon_owner TEXT,
    screenshot_url TEXT,
    screenshot_width INTEGER,
    screenshot_height INTEGER,
    install TEXT NOT NULL,
    alternative_to TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published',
    added_at TEXT NOT NULL,
    stars INTEGER,
    forks INTEGER,
    open_issues INTEGER,
    contributors INTEGER,
    last_push_at TEXT,
    last_release_at TEXT,
    latest_version TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    synced_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    repo_url TEXT NOT NULL,
    homepage_url TEXT,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    platforms TEXT NOT NULL,
    license TEXT NOT NULL,
    submitter_name TEXT NOT NULL,
    submitter_email TEXT NOT NULL,
    is_maintainer INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    auto_check TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    review_note TEXT,
    created_at TEXT NOT NULL,
    reviewed_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS discovery_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    scanned INTEGER NOT NULL DEFAULT 0,
    queued INTEGER NOT NULL DEFAULT 0,
    used_ai INTEGER NOT NULL DEFAULT 0,
    log TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS discoveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id INTEGER NOT NULL,
    github_repo TEXT NOT NULL UNIQUE,
    repo_url TEXT NOT NULL,
    homepage_url TEXT,
    description TEXT,
    license TEXT,
    stars INTEGER,
    forks INTEGER,
    contributors INTEGER,
    last_push_at TEXT,
    last_release_at TEXT,
    latest_version TEXT,
    topics TEXT NOT NULL,
    health_score REAL NOT NULL,
    verdict TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    discovered_at TEXT NOT NULL,
    reviewed_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS apps_category_idx ON apps (category)`,
  `CREATE INDEX IF NOT EXISTS submissions_status_idx ON submissions (status)`,
  `CREATE INDEX IF NOT EXISTS discoveries_status_idx ON discoveries (status)`,
];

export type Db = LibSQLDatabase<typeof schema>;

function resolveUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "opendirectory.db")}`;
}

const globalForDb = globalThis as unknown as {
  __odClient?: Client;
  __odDb?: Db;
  __odReady?: Promise<void>;
};

function client(): Client {
  if (!globalForDb.__odClient) {
    globalForDb.__odClient = createClient({
      url: resolveUrl(),
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
  }
  return globalForDb.__odClient;
}

const TABLES = ["apps", "submissions", "discovery_runs", "discoveries"];

/**
 * Creates tables on first use. Many processes open the database at once
 * (e.g. parallel build workers), so: wait on locks instead of failing, check
 * with a read before writing, and use WAL so readers never block each other.
 */
async function prepare(): Promise<void> {
  const c = client();
  const isFile = resolveUrl().startsWith("file:");
  if (isFile) await c.execute("PRAGMA busy_timeout = 5000");
  const r = await c.execute(
    `SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN (${TABLES.map((t) => `'${t}'`).join(",")})`,
  );
  if (Number(r.rows[0]?.n ?? 0) < TABLES.length) {
    if (isFile) await c.execute("PRAGMA journal_mode = WAL");
    await c.batch(SCHEMA_SQL, "write");
  }
  await migrate(c);
}

/** Additive column migrations for databases created by earlier versions. */
const COLUMN_MIGRATIONS: { table: string; column: string; ddl: string }[] = [
  { table: "apps", column: "screenshot_url", ddl: "ALTER TABLE apps ADD COLUMN screenshot_url TEXT" },
  { table: "apps", column: "screenshot_width", ddl: "ALTER TABLE apps ADD COLUMN screenshot_width INTEGER" },
  { table: "apps", column: "screenshot_height", ddl: "ALTER TABLE apps ADD COLUMN screenshot_height INTEGER" },
];

async function migrate(c: Client): Promise<void> {
  for (const m of COLUMN_MIGRATIONS) {
    const cols = await c.execute(`PRAGMA table_info(${m.table})`);
    if (cols.rows.some((row) => row.name === m.column)) continue;
    try {
      await c.execute(m.ddl);
    } catch (e) {
      // Another process may have added it a moment ago.
      if (!/duplicate column/i.test(String(e))) throw e;
    }
  }
}

export async function ensureSchema(): Promise<void> {
  globalForDb.__odReady ??= prepare().catch((e) => {
    globalForDb.__odReady = undefined; // allow a retry on the next call
    throw e;
  });
  return globalForDb.__odReady;
}

/** Returns a ready-to-query database (schema created on first use). */
export async function getDb(): Promise<Db> {
  await ensureSchema();
  if (!globalForDb.__odDb) {
    globalForDb.__odDb = drizzle(client(), { schema });
  }
  return globalForDb.__odDb;
}

export { schema };
