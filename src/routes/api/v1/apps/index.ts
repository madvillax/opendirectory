import { createFileRoute } from "@tanstack/react-router";
import { cleanAppsSearch } from "@/lib/apps-search";
import { getCatalog } from "@/lib/catalog";
import { searchApps } from "@/lib/search";

/**
 * GET /api/v1/apps?q=&platform=&category=&license=&sort=&limit=&offset=
 *
 * The same search the website uses, as JSON. This is the contract the
 * desktop (Phase 2) and Android (Phase 3) clients will consume.
 */
export const Route = createFileRoute("/api/v1/apps/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const p = new URL(request.url).searchParams;
        const limit = Math.min(Math.max(Number(p.get("limit") ?? 50) || 50, 1), 200);
        const offset = Math.max(Number(p.get("offset") ?? 0) || 0, 0);
        const { hits, inferred } = searchApps(await getCatalog(), cleanAppsSearch(Object.fromEntries(p)));
        return Response.json(
          { total: hits.length, limit, offset, inferred, items: hits.slice(offset, offset + limit).map((h) => h.app) },
          { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
        );
      },
    },
  },
});
