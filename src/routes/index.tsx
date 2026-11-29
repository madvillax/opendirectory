import { createFileRoute } from "@tanstack/react-router";
import { LandingMenu, LandingSidebar } from "@/components/landing/landing-menu";
import { MascotFooter } from "@/components/landing/mascot-footer";
import { SwapSlider } from "@/components/landing/swap-slider";
import { Train } from "@/components/landing/train";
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
      <LandingSidebar appCount={appCount} apps={pipeline} />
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
          <div className="mt-6 flex flex-col items-start gap-7 sm:mt-8">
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

          <div className="mt-6 sm:mt-4">
            <Train apps={pipeline} appCount={appCount} />
          </div>
        </section>

        {swaps.length > 0 && (
          <section className="mx-auto mt-32 max-w-[1200px] px-5 sm:mt-40 sm:px-10">
            <SwapSlider swaps={swaps} />
          </section>
        )}
      </main>

      <MascotFooter stickers={stickers} />
    </div>
  );
}
