import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Same .env / .env.local loading as Next.js (drizzle-kit doesn't read them).
loadEnvConfig(process.cwd());

/**
 * drizzle-kit reads the schema from src/db/schema.ts and writes SQL migrations
 * to ./drizzle. `bun run db:migrate` applies them to the database in
 * DATABASE_URL — your Turso database, or a local `turso dev` server.
 */
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

export default defineConfig({
  dialect: "turso",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url, authToken: process.env.DATABASE_AUTH_TOKEN },
});
