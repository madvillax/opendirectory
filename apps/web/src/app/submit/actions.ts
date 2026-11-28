"use server";

import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { AutoCheck } from "@/db/schema";
import { CATEGORIES } from "@/data/taxonomy";
import { getRepo, GitHubError } from "@/lib/github";
import { isOsiLicense } from "@/lib/health";
import { parseGithubRepo, slugify } from "@/lib/mappers";
import { rateLimit } from "@/lib/rate-limit";
import { PLATFORMS } from "@/lib/types";

export type SubmitState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string>; values?: Record<string, unknown> }
  | { status: "success"; name: string; notes: string[] };

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .pipe(z.url({ protocol: /^https?$/, message: "Enter a full web address starting with https://" }).optional());

const SubmissionSchema = z.object({
  name: z.string().trim().min(2, "Enter the app's name").max(60),
  repoUrl: z.url({ protocol: /^https?$/, message: "Enter the full address of the source code repository" }),
  homepageUrl: optionalUrl,
  tagline: z.string().trim().min(10, "Write a short sentence (10+ characters)").max(90, "Keep it under 90 characters"),
  description: z.string().trim().min(40, "Tell us a little more (40+ characters)").max(1200),
  category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]], { message: "Choose a category" }),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "Choose at least one platform"),
  license: z.string().trim().min(2, "Choose a licence").max(40),
  submitterName: z.string().trim().min(2, "Enter your name").max(80),
  submitterEmail: z.email("Enter a valid email address"),
  isMaintainer: z.boolean(),
  notes: z.string().trim().max(1000).optional(),
});

async function runAutoCheck(repoUrl: string, declaredLicense: string): Promise<AutoCheck> {
  const notes: string[] = [];
  const githubRepo = parseGithubRepo(repoUrl);
  if (!githubRepo) {
    notes.push("Not on GitHub, so an editor will check the repository by hand.");
    return { ok: true, repoFound: false, stars: null, license: null, lastPushAt: null, archived: false, notes };
  }
  try {
    const repo = await getRepo(githubRepo);
    const daysSincePush = (Date.now() - Date.parse(repo.pushedAt)) / 86_400_000;
    if (repo.archived) notes.push("The repository is archived. We only list maintained projects.");
    if (!repo.license) notes.push("GitHub couldn't detect a licence file. Add a LICENSE file to the repository.");
    else if (!isOsiLicense(repo.license)) notes.push(`${repo.license} isn't an OSI-approved open-source licence.`);
    else if (repo.license !== declaredLicense) notes.push(`GitHub reports ${repo.license}; you entered ${declaredLicense}.`);
    if (daysSincePush > 365) notes.push("There's been no code activity for over a year.");
    if (repo.fork) notes.push("This repository is a fork. Link the original project if you can.");
    return {
      ok: !repo.archived && isOsiLicense(repo.license),
      repoFound: true,
      stars: repo.stars,
      license: repo.license,
      lastPushAt: repo.pushedAt,
      archived: repo.archived,
      notes,
    };
  } catch (e) {
    notes.push(
      e instanceof GitHubError && e.status === 404
        ? "We couldn't find that repository. Check that it's public."
        : "We couldn't reach GitHub to check the repository; an editor will check it.",
    );
    return { ok: false, repoFound: false, stars: null, license: null, lastPushAt: null, archived: false, notes };
  }
}

export async function submitApp(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  // Honeypot: real people never see or fill this field.
  if (formData.get("company")) return { status: "success", name: String(formData.get("name") ?? ""), notes: [] };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`submit:${ip}`, 5, 60 * 60_000).ok) {
    return { status: "error", message: "You've sent several submissions in the last hour. Try again later." };
  }

  const values = {
    name: formData.get("name"),
    repoUrl: String(formData.get("repoUrl") ?? "").trim(),
    homepageUrl: formData.get("homepageUrl") ?? "",
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    category: formData.get("category"),
    platforms: formData.getAll("platforms"),
    license: formData.get("license") === "other" ? formData.get("licenseOther") : formData.get("license"),
    submitterName: formData.get("submitterName"),
    submitterEmail: formData.get("submitterEmail"),
    isMaintainer: formData.get("isMaintainer") === "on",
    notes: formData.get("notes") ?? undefined,
  };

  const parsed = SubmissionSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Check the highlighted fields.", fieldErrors, values };
  }
  const data = parsed.data;

  const db = await getDb();
  const githubRepo = parseGithubRepo(data.repoUrl);
  const [existing] = await db
    .select({ slug: schema.apps.slug, name: schema.apps.name })
    .from(schema.apps)
    .where(
      githubRepo
        ? or(eq(schema.apps.githubRepo, githubRepo), eq(schema.apps.slug, slugify(data.name)))
        : eq(schema.apps.slug, slugify(data.name)),
    )
    .limit(1);
  if (existing) {
    return {
      status: "error",
      message: `${existing.name} is already listed on OpenDirectory at /apps/${existing.slug}.`,
      values,
    };
  }

  const autoCheck = await runAutoCheck(data.repoUrl, data.license);
  await db.insert(schema.submissions).values({
    ...data,
    homepageUrl: data.homepageUrl ?? null,
    notes: data.notes || null,
    autoCheck,
    status: "pending",
    createdAt: new Date().toISOString(),
  });

  return { status: "success", name: data.name, notes: autoCheck.notes };
}
