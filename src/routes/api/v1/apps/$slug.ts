import { createFileRoute } from "@tanstack/react-router";
import { getApp, getCatalog } from "@/lib/catalog";
import { similarApps } from "@/lib/recommend";

/** GET /api/v1/apps/:slug — one app with health breakdown and similar apps. */
export const Route = createFileRoute("/api/v1/apps/$slug")({
  server: {
    handlers: {
      GET: async ({ params: { slug } }) => {
        const app = await getApp(slug);
        if (!app) {
          return Response.json({ error: `No app with slug "${slug}"` }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
        }
        const similar = similarApps(app, await getCatalog()).map((a) => a.slug);
        return Response.json(
          { ...app, similar },
          { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
        );
      },
    },
  },
});
