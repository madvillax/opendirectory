import Anthropic from "@anthropic-ai/sdk";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { askCatalog, isAiEnabled } from "@/lib/ai";
import { getCatalog } from "@/lib/catalog";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { searchApps } from "@/lib/search";

const Body = z.object({ question: z.string().trim().min(3).max(500) });

/** POST /api/ask: Claude recommends apps from the catalog (keyword search without an API key). */
export const Route = createFileRoute("/api/ask")({
  server: {
    handlers: {
      POST: async ({ request: req }) => {
        const parsed = Body.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "Describe what you need in 3 to 500 characters." }, { status: 400 });
        }
        const { question } = parsed.data;
        const catalog = await getCatalog();

        // Without an API key, answer with the keyword engine so the page still works.
        if (!isAiEnabled()) {
          const { hits } = searchApps(catalog, { q: question });
          return Response.json({
            mode: "keyword",
            answer: hits.length
              ? "AI answers are switched off on this server, so these are keyword matches for your question."
              : "AI answers are switched off on this server, and no apps matched your words. Try naming a feature or an app you use today.",
            picks: hits.slice(0, 5).map((h) => ({ app: h.app, reason: h.app.tagline })),
            followUp: "",
          });
        }

        const limit = rateLimit(`ask:${clientKey(req)}`, 10, 60_000);
        if (!limit.ok) {
          return Response.json(
            { error: "You're asking quickly. Wait a minute and try again." },
            { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
          );
        }

        try {
          const result = await askCatalog(question, catalog);
          const bySlug = new Map(catalog.map((a) => [a.slug, a]));
          return Response.json({
            mode: "ai",
            answer: result.answer,
            followUp: result.followUp,
            picks: result.picks.map((p) => ({ app: bySlug.get(p.slug)!, reason: p.reason })),
          });
        } catch (error) {
          if (error instanceof Anthropic.RateLimitError) {
            return Response.json({ error: "The AI guide is busy. Try again in a moment." }, { status: 503 });
          }
          if (error instanceof Anthropic.AuthenticationError) {
            console.error("Anthropic authentication failed: check ANTHROPIC_API_KEY");
            return Response.json({ error: "The AI guide isn't configured correctly." }, { status: 503 });
          }
          if (error instanceof Anthropic.APIError) {
            console.error(`Anthropic API error ${error.status}: ${error.message}`);
            return Response.json({ error: "The AI guide couldn't answer right now. Try the regular search." }, { status: 502 });
          }
          console.error(error);
          return Response.json({ error: "Something went wrong. Try the regular search." }, { status: 500 });
        }
      },
    },
  },
});
