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

/**
 * The short public form: only what an editor can't work out alone. The rest
 * of a submission (licence, longer description, website) is detected from
 * GitHub or filled in by the editor on the review screen before approving.
 */
const SubmissionSchema = z.object({
  repoUrl: z.url({ protocol: /^https?$/, message: "Enter the full address of the source code repository" }),
  name: z.string().trim().min(2, "Enter the app's name").max(60),
  tagline: z.string().trim().min(10, "Write a short sentence (10+ characters)").max(90, "Keep it under 90 characters"),
  category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]], { message: "Choose a category" }),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "Choose at least one platform"),
  submitterEmail: z.email("Enter a valid email address"),
  developerName: z.string().trim().max(80, "Keep it under 80 characters").optional(),
});

async function runAutoCheck(repoUrl: string): Promise<AutoCheck> {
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
      repoUrl: (text("repoUrl") ?? "").trim(),
      name: text("name"),
      tagline: text("tagline"),
      // An untouched <select> sends nothing; "" gets the friendly "Choose a category" message.
      category: text("category") ?? "",
      platforms: formData.getAll("platforms").filter((v): v is string => typeof v === "string"),
      submitterEmail: text("submitterEmail"),
      developerName: text("developerName"),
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

    const autoCheck = await runAutoCheck(data.repoUrl);
    const viewer = await getViewer();
    const { developerName, ...fields } = data;
    await db.insert(schema.submissions).values({
      ...fields,
      // Filled in for the editor, who checks and edits them before approving.
      description: data.tagline,
      license: autoCheck.license ?? "",
      submitterName: viewer?.name || data.submitterEmail.split("@")[0],
      homepageUrl: null,
      isMaintainer: false,
      // No developer column yet: the review screen shows notes, so it goes there.
      notes: developerName ? `Developer: ${developerName}` : null,
      // Signed-in submitters can follow the review on their "My apps" page.
      userId: viewer?.id ?? null,
      autoCheck,
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    return { status: "success", name: data.name, notes: autoCheck.notes };
  });
