import { loadEnv } from "vite";

/**
 * Loads .env, .env.local and .env.[mode] into process.env for server code
 * (Vite only exposes VITE_* variables to the browser). Values already set in
 * the real environment win, so CI secrets and hosting settings take priority.
 */
export function loadServerEnv(mode = process.env.NODE_ENV ?? "development"): void {
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
    process.env[key] ??= value;
  }
}
