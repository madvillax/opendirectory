import { getApp, getCatalog } from "@/lib/catalog";
import { similarApps } from "@/lib/recommend";

/** GET /api/v1/apps/:slug — one app with health breakdown and similar apps. */
export async function GET(_req: Request, ctx: RouteContext<"/api/v1/apps/[slug]">) {
  const { slug } = await ctx.params;
  const app = await getApp(slug);
  if (!app) {
    return Response.json({ error: `No app with slug "${slug}"` }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  const similar = similarApps(app, await getCatalog()).map((a) => a.slug);
  return Response.json(
    { ...app, similar },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
  );
}
