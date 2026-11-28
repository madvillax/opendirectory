import { createClient, type Client } from "@libsql/client";
import "@tanstack/react-start/server-only";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Drizzle on Turso. One client per process.
 *
 * DATABASE_URL is your Turso database (libsql://…) with DATABASE_AUTH_TOKEN.
 * For offline work, run `turso dev` and point DATABASE_URL at
 * http://127.0.0.1:8080. CI uses a throwaway file: URL.
 *
 * The schema lives in ./schema.ts. Change it there, then run
 * `bun run db:generate` and `bun run db:migrate`.
 */

export type Db = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __odClient?: Client;
  __odDb?: Db;
};

function client(): Client {
  if (!globalForDb.__odClient) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not set. Point it at your Turso database (see .env.example).",
      );
    }
    globalForDb.__odClient = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
  }
  return globalForDb.__odClient;
}

/** The Drizzle database. Run `bun run db:migrate` first to create the tables. */
export function db(): Db {
  globalForDb.__odDb ??= drizzle(client(), { schema });
  return globalForDb.__odDb;
}

/** Async form used across the codebase (kept so call sites read the same). */
export async function getDb(): Promise<Db> {
  return db();
}

export { schema };
