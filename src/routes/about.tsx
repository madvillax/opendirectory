import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/components/link";
import { Container, PageHeader } from "@/components/page-header";
import { MIN_HEALTH, MIN_STARS } from "@/lib/discovery-config";
import { HEALTH_WEIGHTS } from "@/lib/health";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: seo({
      title: "How we choose apps",
      description: "opendirectory's quality criteria, how health scores are calculated, and how the discovery agent works.",
    }),
  }),
  component: AboutPage,
});

const SIGNALS = [
  { name: "Recent activity", weight: HEALTH_WEIGHTS.activity, how: "Full points for code pushed in the last 30 days, tapering to zero after a year." },
  { name: "Releases", weight: HEALTH_WEIGHTS.releases, how: "Full points for a release in the last 60 days, tapering after that. Projects that don't use GitHub releases get a small baseline." },
  { name: "Community size", weight: HEALTH_WEIGHTS.popularity, how: "GitHub stars on a logarithmic scale, reaching full points at 50,000." },
  { name: "Contributors", weight: HEALTH_WEIGHTS.contributors, how: "People who have contributed code, on a logarithmic scale reaching full points at 500." },
  { name: "Licence", weight: HEALTH_WEIGHTS.license, how: "Full points for an OSI-approved open-source licence." },
];

const CRITERIA = [
  ["Truly open source", "The code is public under an OSI-approved licence. Source-available or “open core” apps with key features locked away are not listed."],
  ["Made for people", "It's an app someone installs and uses: not a library, framework, template or list of links."],
  ["Maintained", "It has had recent activity and a release people can install. Archived projects are removed."],
  ["Installable", "There's a clear way to install it on at least one of Mac, Windows, Linux or Android."],
  ["Trustworthy", "No malware, hidden crypto-mining, deceptive behaviour or unexpected tracking."],
  ["Genuinely useful", "It solves a real need well. We list fewer apps on purpose."],
];

function AboutPage() {
  return (
    <>
      <PageHeader
        title="How we choose apps"
        intro="opendirectory exists to make great open-source software easy to find for everyone. Here is exactly how an app gets listed and how we score it."
      />
      <Container className="mt-12 max-w-3xl space-y-16">
        <section id="criteria" className="scroll-mt-24">
          <h2 className="font-display text-3xl tracking-tight">Quality criteria</h2>
          <p className="mt-3 text-muted">Every app meets all of these, whether it was hand-picked, submitted or found by the agent.</p>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {CRITERIA.map(([t, d]) => (
              <div key={t} className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                <dt className="font-display text-lg">{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="health" className="scroll-mt-24">
          <h2 className="font-display text-3xl tracking-tight">Health scores</h2>
          <p className="mt-3">
            The score from 0 to 100 tells you how well-maintained a project is right now. It&apos;s calculated from public
            repository data, refreshed regularly, so anyone can check it. It doesn&apos;t measure how good the app is to use;
            that&apos;s what editors are for.
          </p>
          <table className="mt-6 w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th scope="col" className="py-2 pr-4 font-display">Signal</th>
                <th scope="col" className="py-2 pr-4 font-display tabular-nums">Points</th>
                <th scope="col" className="py-2 font-display">How it&apos;s measured</th>
              </tr>
            </thead>
            <tbody>
              {SIGNALS.map((s) => (
                <tr key={s.name} className="border-b border-line align-top">
                  <th scope="row" className="py-3 pr-4 font-medium">{s.name}</th>
                  <td className="py-3 pr-4 tabular-nums">{s.weight}</td>
                  <td className="py-3 text-[0.97rem]">{s.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[0.97rem] text-muted">
            80 and above is Excellent, 65 Healthy, 45 Fair, and anything lower is At risk. Archived projects are capped at 20.
            Apps hosted outside GitHub show “Not measured” until we support their platform. We never estimate.
          </p>
        </section>

        <section id="discovery" className="scroll-mt-24">
          <h2 className="font-display text-3xl tracking-tight">The discovery agent</h2>
          <p className="mt-3">
            Every week an automated agent searches GitHub for application projects with at least {MIN_STARS} stars and recent
            activity. It removes anything without an open-source licence or with a health score under {MIN_HEALTH}, then asks
            Claude to read each project&apos;s README against the criteria above. The best candidates go to a human editor,
            who makes the final decision. Nothing is published automatically.
          </p>
          <p className="mt-3">
            See what it found recently on{" "}
            <Link href="/new" className="prose-link">
              New this week
            </Link>
            .
          </p>
        </section>

        <section id="api" className="scroll-mt-24">
          <h2 className="font-display text-3xl tracking-tight">Public API</h2>
          <p className="mt-3">The catalog is available as JSON, free to use, with CORS enabled.</p>
          <ul className="mt-4 space-y-3 font-mono text-sm">
            <li className="rounded-xl bg-blue-soft p-3">GET /api/v1/apps?q=photoshop&amp;platform=linux&amp;sort=health</li>
            <li className="rounded-xl bg-blue-soft p-3">GET /api/v1/apps/blender</li>
            <li className="rounded-xl bg-blue-soft p-3">GET /api/v1/taxonomy</li>
          </ul>
        </section>
      </Container>
    </>
  );
}
