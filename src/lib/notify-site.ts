/**
 * Tells the running site that catalog data changed (see /api/revalidate).
 * Best effort: if the site isn't running or ADMIN_TOKEN isn't set, the
 * cached catalog simply refreshes on its normal schedule (within an hour).
 */
export async function notifySiteOfCatalogChange(log: (line: string) => void = console.log): Promise<void> {
  const token = process.env.ADMIN_TOKEN;
  const base = process.env.REVALIDATE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  if (!token) {
    log("Site refresh skipped: set ADMIN_TOKEN so the live site picks up changes immediately.");
    return;
  }
  try {
    const res = await fetch(new URL("/api/revalidate", base), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5_000),
    });
    log(res.ok ? `Site refreshed (${base}).` : `Site refresh failed: HTTP ${res.status} from ${base}.`);
  } catch {
    log(`Site refresh skipped: ${base} isn't reachable. It will update within the hour.`);
  }
}
