import type { Metadata } from "next";
import Link from "next/link";
import { AppList } from "@/components/app-row";
import { Container, PageHeader, SectionHeading } from "@/components/page-header";
import { getLatestRun, getRecentAdditions } from "@/lib/catalog";
import { MIN_HEALTH, MIN_STARS } from "@/lib/discovery-config";

export const metadata: Metadata = {
  title: "New this week",
  description: "The latest open-source apps added to opendirectory by our discovery agent and developer submissions.",
};

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function NewPage() {
  const [recent, run] = await Promise.all([getRecentAdditions(30), getLatestRun()]);
  return (
    <>
      <PageHeader
        title="New this week"
        intro="Apps found by our discovery agent or submitted by their developers, and approved by an editor."
      />
      <Container className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px]">
        <div>
          {recent.length > 0 ? (
            <AppList apps={recent} />
          ) : (
            <div className="rounded-3xl border border-dashed border-line p-8">
              <h2 className="font-display text-xl">Nothing new has been approved yet</h2>
              <p className="mt-2 text-muted">
                Every week the agent sends promising projects to an editor. Approved apps show up here with the date they were
                added.
              </p>
              <Link href="/submit" className="prose-link mt-4 inline-block">
                Submit an app for review
              </Link>
            </div>
          )}
        </div>

        <aside>
          <SectionHeading title="How apps are found" />
          <ol className="space-y-3 text-[0.97rem]">
            <li>
              <span className="font-medium">1. Search.</span> Each week the agent searches GitHub for application projects
              with {MIN_STARS}+ stars and activity in the last six months.
            </li>
            <li>
              <span className="font-medium">2. Measure.</span> It drops anything without an OSI-approved licence or with a
              health score under {MIN_HEALTH}.
            </li>
            <li>
              <span className="font-medium">3. Review.</span> Claude reads each README against our{" "}
              <Link href="/about#criteria" className="prose-link">
                quality criteria
              </Link>{" "}
              and writes a recommendation.
            </li>
            <li>
              <span className="font-medium">4. Approve.</span> An editor makes the final call. Nothing is published
              automatically.
            </li>
          </ol>
          {run && (
            <p className="mt-6 rounded-2xl bg-blue-soft p-4 text-sm">
              Last run on {dateFmt(run.startedAt)}: reviewed {run.scanned} projects, sent {run.queued} to editors
              {run.usedAi ? "" : " (Claude review was off)"}.
            </p>
          )}
        </aside>
      </Container>
    </>
  );
}
