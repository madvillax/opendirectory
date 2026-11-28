import { createFileRoute } from "@tanstack/react-router";
import { tokenMatches } from "@/lib/admin-auth";
import { invalidateCatalog } from "@/lib/catalog";

/**
 * POST /api/revalidate  (Authorization: Bearer <ADMIN_TOKEN>)
 *
 * Called by `bun run sync` and `bun run discover` after they write to the
 * database, so the live site shows fresh metrics and screenshots right away
 * instead of when the cached catalog expires.
 */
export const Route = createFileRoute("/api/revalidate")({
  server: {
    handlers: {
      POST: ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
        if (!tokenMatches(token)) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        invalidateCatalog();
        return Response.json({ revalidated: true });
      },
    },
  },
});
