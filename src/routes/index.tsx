import { createFileRoute } from "@tanstack/react-router";
import { LandingShell, SubmitAppButton } from "@/components/landing/landing-shell";
import { SwapSlider } from "@/components/landing/swap-slider";
import { Train } from "@/components/landing/train";
import { Link } from "@/components/link";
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

function LandingPage() {
  const { pipeline, appCount, swaps, stickers } = Route.useLoaderData();

  return (
    <LandingShell appCount={appCount} apps={pipeline} stickers={stickers}>
      <section className="mx-auto max-w-[1200px] px-5 pt-12 sm:px-10 sm:pt-16">
        <h1 className="od-hero-title font-display text-balance md:whitespace-nowrap">Open-source apps, checked for you.</h1>
        <div className="mt-6 flex flex-col items-start gap-7 sm:mt-8">
          <p className="max-w-[46ch] text-[1.12rem] leading-relaxed text-muted">
            Submit your open-source app for review. An editor checks each one before launch.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <SubmitAppButton>Submit your app for review</SubmitAppButton>
            <Link href="/about" className="whitespace-nowrap text-[1rem] text-muted underline-offset-4 hover:text-ink hover:underline">
              How we choose apps
            </Link>
          </div>
        </div>

        <div className="mt-6 sm:mt-4">
          <Train apps={pipeline} appCount={appCount} />
        </div>
      </section>

      {swaps.length > 0 && (
        <section className="mx-auto mt-32 max-w-[1200px] px-5 sm:mt-40 sm:px-10">
          <SwapSlider swaps={swaps} />
        </section>
      )}
    </LandingShell>
  );
}
