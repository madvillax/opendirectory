import { createFileRoute } from "@tanstack/react-router";
import { AppIcon } from "@/components/app-icon";
import { LandingMenu, LandingSidebar } from "@/components/landing/landing-menu";
import { MascotFooter } from "@/components/landing/mascot-footer";
import { Pipeline } from "@/components/landing/pipeline";
import { Link } from "@/components/link";
import { LogoMark } from "@/components/logo";
import { seo } from "@/lib/seo";
import { fetchLanding } from "@/server/catalog";

export const Route = createFileRoute("/")({
  loader: () => fetchLanding(),
  head: () => ({
    meta: seo({
      description:
        "opendirectory finds open-source apps on GitHub, checks each one with AI and an editor, and lists only the ones that are free, maintained and installable.",
    }),
  }),
  component: LandingPage,
});

const STEPS = [
  { title: "Found on GitHub", body: "A discovery agent watches GitHub for new projects people can actually install." },
  {
    title: "Checked by AI",
    body: "Each one is checked for an open licence, recent releases and a real way to install it. An editor signs off.",
  },
  { title: "Listed on opendirectory", body: "What passes gets a page, a health score from 0 to 100 and install steps." },
];

function TryButton({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <Link
      href="/discover"
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-ink text-canvas transition-transform hover:scale-[1.03] active:scale-[0.98] ${
        size === "sm" ? "h-9 px-4 text-[0.92rem]" : "h-12 px-6 text-[1.05rem]"
      }`}
    >
      Try opendirectory
    </Link>
  );
}

function LandingPage() {
  const { pipeline, appCount, swaps, stickers } = Route.useLoaderData();

  return (
    <div className="min-h-dvh overflow-x-clip lg:pl-[200px]">
      <LandingSidebar />
      <header className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-5 sm:h-20 sm:px-10">
        <LandingMenu />
        <Link href="/" aria-label="opendirectory" className="flex items-center gap-2.5 lg:hidden">
          <LogoMark size={34} />
          <span className="text-[1.05rem] tracking-[-0.01em]">opendirectory</span>
        </Link>
        <div className="ml-auto">
          <TryButton size="sm" />
        </div>
      </header>

      <main id="main">
        <section className="mx-auto max-w-[1200px] px-5 pt-12 sm:px-10 sm:pt-16">
          <h1 className="od-hero-title font-display text-balance md:whitespace-nowrap">Open-source apps, checked for you.</h1>
          <div className="mt-8 flex flex-col gap-8 sm:mt-10 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[46ch] text-[1.12rem] leading-relaxed text-muted">
              {appCount} free apps for Mac, Windows, Linux and Android. Every one is open source, maintained and ready to
              install.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <TryButton />
              <Link href="/about" className="whitespace-nowrap text-[1rem] text-muted underline-offset-4 hover:text-ink hover:underline">
                How we choose apps
              </Link>
            </div>
          </div>

          <div className="mt-16 sm:mt-20">
            <Pipeline apps={pipeline} appCount={appCount} />
            <ol className="mt-6 grid gap-6 md:mt-4 md:grid-cols-[28%_1fr_30%] md:gap-[4%]">
              {STEPS.map((s) => (
                <li key={s.title}>
                  <h2 className="text-[1.02rem]">{s.title}</h2>
                  <p className="mt-1.5 max-w-[36ch] text-[0.93rem] text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {swaps.length > 0 && (
          <section className="mx-auto mt-32 grid max-w-[1200px] gap-10 px-5 sm:mt-40 sm:px-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.05] tracking-[-0.035em]">
                Stop paying for software you can replace.
              </h2>
              <p className="mt-4 max-w-[38ch] text-muted">
                Tell us what you use today and we&apos;ll show you the open-source apps that do the same job.
              </p>
              <Link href="/alternatives" className="prose-link mt-5 inline-block">
                See all alternatives
              </Link>
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {swaps.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/alternatives/${s.slug}`}
                    className="group flex items-center gap-4 py-4 sm:gap-6 sm:py-5"
                  >
                    <span className="struck w-[38%] shrink-0 truncate text-[1.05rem] sm:text-[1.15rem]">{s.name}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex shrink-0 -space-x-2">
                        {s.apps.map((a) => (
                          <span key={a.slug} className="rounded-[23%] ring-2 ring-canvas">
                            <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={34} />
                          </span>
                        ))}
                      </span>
                      <span className="truncate text-[1.02rem] group-hover:underline group-hover:underline-offset-4">
                        {s.apps.map((a) => a.name).join(", ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <MascotFooter stickers={stickers} />
    </div>
  );
}
