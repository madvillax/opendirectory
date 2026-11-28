# OpenDirectory

An app store for open-source software. OpenDirectory is a curated catalog of high-quality open-source apps for macOS, Windows, Linux and Android. It has search that understands plain language, health scores built from public data, alternatives to proprietary apps, and an AI discovery agent that proposes new apps every week.

## Roadmap

| Phase | What | Status |
|---|---|---|
| 1 | **Web platform** catalog, search, collections, alternatives, AI recommendations, submissions, discovery agent | Built |
| 2 | Desktop app (Rust + GPUI): installs, updates and installed-app tracking | Planned, will use `/api/v1` |
| 3 | Android app: browse and install Android apps | Planned, will use `/api/v1` |

## Quick start

Requires [Bun](https://bun.sh) 1.4+.

Requires the [Turso CLI](https://docs.turso.tech/cli/installation) for the database.

```bash
bun install
cp .env.example .env.local        # points at a local Turso server by default
bun run db:local                  # terminal 1: local Turso (libSQL) server on :8080
bun run db:migrate                # terminal 2: create tables
bun run db:seed                   # load the curated catalog
GITHUB_TOKEN=$(gh auth token) bun run sync   # fetch live stars, releases, contributors
bun run dev                       # http://localhost:3000
```

To use Turso cloud instead, create a database and put its URL and token in `.env.local`:

```bash
turso auth login
turso db create opendirectory
turso db show opendirectory --url     # → DATABASE_URL
turso db tokens create opendirectory  # → DATABASE_AUTH_TOKEN
```

Only the database is required. Without any other keys the site still works. Health scores show "Not measured" until `sync` runs, "Ask AI" falls back to keyword search, and the discovery agent queues candidates on health alone.

| Variable | Turns on |
|---|---|
| `GITHUB_TOKEN` | Metric sync, discovery and submission checks at 5,000 requests/hour (60 without) |
| `ANTHROPIC_API_KEY` | Ask AI answers and Claude's README review in the discovery agent |
| `ADMIN_TOKEN` | The editor review queue at `/admin` |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | **Required.** Your Turso database (or `http://127.0.0.1:8080` for `turso dev`) |

## How it works

```
seed-apps.ts ──db:seed──▶     Turso      ◀── sync (GitHub metrics)
                               ▲   ▲
     /submit (server action) ──┘   └── discovery agent (GitHub search → health → Claude review)
                               │
                 /admin: an editor approves → updateTag("apps")
                               │
           getCatalog() ('use cache', tag "apps") → every page + /api/v1
```

- **Database** (`src/db/schema.ts`). Drizzle ORM on Turso. The schema file is the source of truth: change it, then `bun run db:generate` writes a SQL migration to `drizzle/` and `bun run db:migrate` applies it.
- **Catalog.** `src/data/seed-apps.ts` holds the 83 hand-curated apps. Categories, collections and the list of proprietary products live in `src/data/taxonomy.ts`, so editorial changes go through code review.
- **Health score** (`src/lib/health.ts`). 0–100 from recent activity (30), releases (20), stars (20), contributors (15) and an OSI-approved licence (15). Projects that haven't been synced are shown as "Not measured", never estimated.
- **Search** (`src/lib/search.ts`). In-memory ranking that reads "photoshop" as "apps that replace Photoshop", treats "for linux" as a filter, expands synonyms and tolerates one typo.
- **Recommendations** (`src/lib/recommend.ts`). Similar apps by category, tags, shared replacements and platforms. No tracking.
- **Ask AI** (`src/lib/ai.ts`, `/api/ask`). Claude picks from the catalog only, using structured output, and invalid picks are dropped.
- **Discovery agent** (`src/lib/discovery.ts`). A weekly pipeline: GitHub topic search (rotating weekly), licence and health filters, then Claude reviews the README against the published criteria. The results go to `/admin`. Nothing is published automatically.
- **Public API.** `GET /api/v1/apps`, `/api/v1/apps/:slug` and `/api/v1/taxonomy`, with CORS enabled. The desktop and Android apps will use this API.

## Commands

| Command | Does |
|---|---|
| `bun run dev` / `build` / `start` | Next.js dev server, production build, production server |
| `bun test` | Unit tests for health, search, recommendations and seed integrity |
| `bun run typecheck` / `lint` | TypeScript and ESLint |
| `bun run db:local` | Local Turso server on `data/opendirectory.db` (port 8080) |
| `bun run db:generate` / `db:migrate` | Write a migration from `schema.ts` / apply pending migrations |
| `bun run db:studio` | Browse the database in Drizzle Studio |
| `bun run db:seed` | Insert or update curated apps (keeps synced metrics) |
| `bun run sync [slug…]` | Refresh GitHub metrics |
| `bun run discover [--max N]` | Run the discovery agent |

`.github/workflows/weekly.yml` runs `sync` and `discover` every Monday against the Turso database.

## Tech

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Bun, Drizzle ORM on Turso (libSQL), Zod, and the Anthropic SDK (`claude-opus-5-5`, with server-side refusal fallbacks).
