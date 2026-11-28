import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { AutoCheck } from "@/db/schema";
import { CATEGORIES } from "@/data/taxonomy";
import { getRepo, GitHubError } from "@/lib/github";
import { isOsiLicense } from "@/lib/health";
import { parseGithubRepo, slugify } from "@/lib/mappers";
import { rateLimit } from "@/lib/rate-limit";
import { getViewer } from "@/lib/session";
import { PLATFORMS } from "@/lib/types";

/** What the person typed, sent back so the form keeps it after an error. Text only: files are ignored. */
export type SubmitValues = Record<string, string | string[] | boolean | undefined>;

export type SubmitState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string>; values?: SubmitValues }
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

export const submitApp = createServerFn({ method: "POST" })
  .validator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("Expected form data");
    return d;
  })
  .handler(async ({ data: formData }): Promise<SubmitState> => {
    // Honeypot: real people never see or fill this field.
    if (formData.get("company")) return { status: "success", name: String(formData.get("name") ?? ""), notes: [] };

    const ip = getRequestIP({ xForwardedFor: true }) ?? "local";
    if (!rateLimit(`submit:${ip}`, 5, 60 * 60_000).ok) {
      return { status: "error", message: "You've sent several submissions in the last hour. Try again later." };
    }

    const text = (key: string) => {
      const v = formData.get(key);
      return typeof v === "string" ? v : undefined;
    };
    const values: SubmitValues = {
      name: text("name"),
      repoUrl: (text("repoUrl") ?? "").trim(),
      homepageUrl: text("homepageUrl") ?? "",
      tagline: text("tagline"),
      description: text("description"),
      category: text("category"),
      platforms: formData.getAll("platforms").filter((v): v is string => typeof v === "string"),
      // An untouched <select> sends nothing; "" gets the friendly "Choose a licence" message.
      license: (text("license") === "other" ? text("licenseOther") : text("license")) ?? "",
      submitterName: text("submitterName"),
      submitterEmail: text("submitterEmail"),
      isMaintainer: text("isMaintainer") === "on",
      notes: text("notes"),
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
    const viewer = await getViewer();
    await db.insert(schema.submissions).values({
      ...data,
      // Signed-in submitters can follow the review on their "My apps" page.
      userId: viewer?.id ?? null,
      homepageUrl: data.homepageUrl ?? null,
      notes: data.notes || null,
      autoCheck,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    return { status: "success", name: data.name, notes: autoCheck.notes };
  });
