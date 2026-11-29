import type { ReactNode } from "react";
import { Link } from "../link";
import { LogoMark } from "../logo";
import type { FolderApp } from "./blue-folder";
import { LandingMenu, LandingSidebar } from "./landing-menu";
import { MascotFooter } from "./mascot-footer";

/**
 * The main call to action while opendirectory is in pre-release: developers
 * submit their apps for review ahead of the public launch.
 */
export function SubmitAppButton({ size = "md", children = "Submit your app" }: { size?: "sm" | "md"; children?: ReactNode }) {
  return (
    <Link
      href="/submit"
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-ink text-canvas transition-transform hover:scale-[1.03] active:scale-[0.98] ${
        size === "sm" ? "h-9 px-4 text-[0.92rem]" : "h-12 px-6 text-[1.05rem]"
      }`}
    >
      {children}
    </Link>
  );
}

/**
 * The marketing frame shared by the landing page and the pages it links to
 * directly (Submit): the spine sidebar, a slim header and the mascot footer,
 * instead of the catalog's app shell.
 */
export function LandingShell({
  appCount,
  apps,
  stickers,
  showCta = true,
  children,
}: {
  appCount: number;
  apps: FolderApp[];
  stickers: { slug: string; name: string }[];
  /** The header's Submit button; off on the Submit page itself. */
  showCta?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh overflow-x-clip lg:pl-[200px]">
      <LandingSidebar appCount={appCount} apps={apps} />
      <header className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-5 sm:h-20 sm:px-10">
        <LandingMenu />
        <Link href="/" aria-label="opendirectory" className="flex items-center gap-2.5 lg:hidden">
          <LogoMark size={34} />
          <span className="text-[1.05rem] tracking-[-0.01em]">opendirectory</span>
        </Link>
        {/* In the header, not the hero, so the hero (and the ribbon that
            delivers into the sidebar folder) keeps its height. */}
        <p className="ml-2 hidden items-center gap-2 whitespace-nowrap rounded-full bg-tint-pink px-3 py-1 text-[0.85rem] text-on-tint sm:inline-flex lg:ml-0">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-on-tint" />
          Pre-release: now accepting apps
        </p>
        {showCta && (
          <div className="ml-auto">
            <SubmitAppButton size="sm" />
          </div>
        )}
      </header>

      <main id="main">{children}</main>

      <MascotFooter stickers={stickers} />
    </div>
  );
}
