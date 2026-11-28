import { revalidateTag } from "next/cache";
import { tokenMatches } from "@/lib/admin-auth";
import { CATALOG_TAG } from "@/lib/catalog";

/**
 * POST /api/revalidate  (Authorization: Bearer <ADMIN_TOKEN>)
 *
 * Called by `bun run sync` and `bun run discover` after they write to the
 * database, so the live site shows fresh metrics and screenshots right away
 * instead of when the cached catalog expires.
 */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!tokenMatches(token)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Called from outside a Server Action, so expire immediately rather than serve stale.
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ revalidated: true });
}
