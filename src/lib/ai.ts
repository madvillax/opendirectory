import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORIES, PROPRIETARY } from "@/data/taxonomy";
import type { CatalogApp } from "./catalog-types";
import { PLATFORMS } from "./types";

/**
 * Claude integration for OpenDirectory.
 *
 * Two single-call uses, both with structured outputs so the app never has to
 * parse free text:
 *  - `askCatalog`: answers "what should I use for…" by picking from the
 *    catalog only (it can't recommend something we haven't vetted).
 *  - `evaluateCandidate`: the discovery agent's quality reviewer.
 *
 * Everything degrades gracefully: with no API key, search falls back to the
 * keyword engine and discovery runs on heuristics alone.
 */

export const AI_MODEL = "claude-opus-5-5";
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function isAiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

export class AiUnavailableError extends Error {}

// ── Ask the catalog ───────────────────────────────────────────────────────────

const AskSchema = z.object({
  answer: z.string().describe("Two or three plain-language sentences answering the person's question."),
  picks: z
    .array(
      z.object({
        slug: z.string().describe("Slug of an app from the catalog list. Never invent one."),
        reason: z.string().describe("One sentence on why this app fits what they asked for."),
      }),
    )
    .describe("Up to five apps from the catalog, best fit first. Empty if nothing fits."),
  followUp: z.string().describe("A short clarifying question that would sharpen the answer, or an empty string."),
});

export type AskResult = z.infer<typeof AskSchema>;

function catalogDigest(apps: CatalogApp[]): string {
  // Deterministic order + no timestamps keeps this prefix byte-stable, so it
  // can be served from the prompt cache across requests.
  return [...apps]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map(
      (a) =>
        `- ${a.slug} | ${a.name} | ${a.category} | ${a.platforms.join(",")} | ${a.license} | replaces: ${
          a.alternativeTo.join(",") || "-"
        } | ${a.tagline}`,
    )
    .join("\n");
}

const ASK_SYSTEM = `You are the recommendation guide for OpenDirectory, a curated catalog of open-source applications for Mac, Windows, Linux and Android.

People asking you are often not technical. Answer in plain, friendly language without jargon. Recommend only apps from the catalog below, referring to them by slug in "picks". If nothing in the catalog fits, say so honestly and return no picks. Respect platform constraints the person mentions: never pick an app that doesn't run on the platform they named. When several apps fit, prefer ones that are easier for beginners unless the person signals expertise.

Catalog format: slug | name | category | platforms | licence | proprietary apps it replaces | tagline`;

export async function askCatalog(question: string, apps: CatalogApp[]): Promise<AskResult> {
  if (!isAiEnabled()) throw new AiUnavailableError("AI search is not configured.");

  const response = await getClient().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 4000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(AskSchema) },
    system: [
      { type: "text", text: ASK_SYSTEM },
      { type: "text", text: `<catalog>\n${catalogDigest(apps)}\n</catalog>`, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: question }],
  });

  if (response.stop_reason === "refusal") {
    return { answer: "I can't help with that request. Try describing the kind of app you're looking for.", picks: [], followUp: "" };
  }
  const parsed = response.parsed_output;
  if (!parsed) throw new Error("The AI response could not be read.");

  const known = new Set(apps.map((a) => a.slug));
  return { ...parsed, picks: parsed.picks.filter((p) => known.has(p.slug)).slice(0, 5) };
}

// ── Discovery reviewer ────────────────────────────────────────────────────────

const categorySlugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
const proprietarySlugs = PROPRIETARY.map((p) => p.slug);

export const VerdictSchema = z.object({
  isEndUserApp: z
    .boolean()
    .describe("True only for software a person installs and uses directly (desktop, mobile or web app). False for libraries, frameworks, CLIs aimed only at developers, dotfiles, lists, or tutorials."),
  recommend: z.enum(["accept", "reject"]),
  qualityScore: z.number().describe("0–100: overall fit for a curated catalog of trustworthy, polished apps."),
  name: z.string().describe("The product's display name."),
  tagline: z.string().describe("Under 80 characters, plain language, says what it does for the user. No marketing words."),
  summary: z.string().describe("Two or three sentences for the app's page, written for non-technical readers."),
  category: z.enum(categorySlugs),
  platforms: z.array(z.enum(PLATFORMS)),
  tags: z.array(z.string()).describe("Three to six lowercase search tags."),
  alternativeTo: z.array(z.string()).describe(`Proprietary products this replaces, chosen only from: ${proprietarySlugs.join(", ")}`),
  reasons: z.array(z.string()).describe("Short bullet reasons behind the recommendation, including any concerns."),
});

export type Verdict = z.infer<typeof VerdictSchema>;

const REVIEW_SYSTEM = `You review open-source projects for OpenDirectory, a curated catalog that helps everyday people find trustworthy open-source applications.

Quality criteria — recommend "accept" only when all hold:
1. It is an end-user application, not a library, SDK, framework, template, awesome-list or developer-only CLI.
2. It is usable today: has releases or clear install instructions, and is not marked deprecated or unmaintained.
3. It solves a real everyday or professional need and the README shows care (screenshots, docs, clear purpose).
4. It runs on at least one of: macOS, Windows, Linux, Android (iOS and web are a bonus).
5. Nothing suggests malware, crypto-mining, piracy tooling, or deceptive behaviour.

Be strict: the catalog's value comes from what it leaves out. Base platforms only on evidence in the material.`;

export interface CandidateInput {
  fullName: string;
  description: string | null;
  topics: string[];
  license: string | null;
  stars: number;
  contributors: number | null;
  lastPushAt: string;
  latestRelease: string | null;
  readme: string | null;
}

const README_LIMIT = 30_000;

export async function evaluateCandidate(c: CandidateInput): Promise<Verdict | null> {
  if (!isAiEnabled()) throw new AiUnavailableError("AI review is not configured.");

  const readme = c.readme ?? "(no README)";
  const truncated = readme.length > README_LIMIT;
  const material = [
    `Repository: ${c.fullName}`,
    `Description: ${c.description ?? "(none)"}`,
    `Topics: ${c.topics.join(", ") || "(none)"}`,
    `License: ${c.license ?? "unknown"}`,
    `Stars: ${c.stars} · Contributors: ${c.contributors ?? "unknown"}`,
    `Last push: ${c.lastPushAt} · Latest release: ${c.latestRelease ?? "none"}`,
    "",
    truncated
      ? `README (first ${README_LIMIT} characters of ${readme.length}; the rest was cut for length):`
      : "README:",
    readme.slice(0, README_LIMIT),
  ].join("\n");

  const response = await getClient().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(VerdictSchema) },
    system: REVIEW_SYSTEM,
    messages: [{ role: "user", content: `Review this project for the catalog.\n\n<project>\n${material}\n</project>` }],
  });

  if (response.stop_reason === "refusal") return null;
  const parsed = response.parsed_output;
  if (!parsed) return null;
  return {
    ...parsed,
    qualityScore: Math.max(0, Math.min(100, Math.round(parsed.qualityScore))),
    alternativeTo: parsed.alternativeTo.filter((s) => proprietarySlugs.includes(s)),
  };
}
