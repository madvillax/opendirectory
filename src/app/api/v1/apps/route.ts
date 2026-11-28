import { getCatalog } from "@/lib/catalog";
import { isPlatform, searchApps, type SortKey } from "@/lib/search";

/**
 * GET /api/v1/apps?q=&platform=&category=&license=&sort=&limit=&offset=
 *
 * The same search the website uses, as JSON. This is the contract the
 * desktop (Phase 2) and Android (Phase 3) clients will consume.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const p = url.searchParams;
  const limit = Math.min(Math.max(Number(p.get("limit") ?? 50) || 50, 1), 200);
  const offset = Math.max(Number(p.get("offset") ?? 0) || 0, 0);
  const license = p.get("license");
  const sort = p.get("sort");

  const { hits, inferred } = searchApps(await getCatalog(), {
    q: p.get("q") ?? undefined,
    platform: isPlatform(p.get("platform")) ? (p.get("platform") as never) : undefined,
    category: p.get("category") ?? undefined,
    license: license === "permissive" || license === "copyleft" ? license : undefined,
    sort: ["relevance", "health", "stars", "name", "new"].includes(sort ?? "") ? (sort as SortKey) : undefined,
  });

  return Response.json(
    { total: hits.length, limit, offset, inferred, items: hits.slice(offset, offset + limit).map((h) => h.app) },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
  );
}
