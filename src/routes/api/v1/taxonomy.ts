import { createFileRoute } from "@tanstack/react-router";
import { CATEGORIES, COLLECTIONS, PROPRIETARY } from "@/data/taxonomy";
import { HEALTH_WEIGHTS } from "@/lib/health";
import { PLATFORMS } from "@/lib/types";

/** GET /api/v1/taxonomy — categories, collections, proprietary products and scoring weights. */
export const Route = createFileRoute("/api/v1/taxonomy")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { platforms: PLATFORMS, categories: CATEGORIES, collections: COLLECTIONS, proprietary: PROPRIETARY, healthWeights: HEALTH_WEIGHTS },
          { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } },
        ),
    },
  },
});
