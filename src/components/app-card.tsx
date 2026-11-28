import { ArrowUpRight } from "lucide-react";
import { Link } from "./link";
import type { ReactNode } from "react";
import type { CatalogApp } from "@/lib/catalog-types";
import { AppIcon } from "./app-icon";
import { HeartButton } from "./heart-button";
import { Screenshot } from "./screenshot";

/** Solid tile colours by category family, used when there is no screenshot. */
const TILE: Record<string, string> = {
  design: "bg-red-soft",
  video: "bg-red-soft",
  audio: "bg-red-soft",
  media: "bg-red-soft",
  browsers: "bg-blue-soft",
  development: "bg-blue-soft",
  utilities: "bg-blue-soft",
  maps: "bg-blue-soft",
  security: "bg-green-soft",
  files: "bg-green-soft",
  communication: "bg-green-soft",
};

const TALLEST = 0.62; // phone screenshots are trimmed from the bottom past ~5:8
const WIDEST = 2.2; // wider strips are shown whole on a neutral tile

/** How a screenshot should sit in its tile, decided from its real proportions. */
function frame(app: CatalogApp): { ratio: number; fit: "cover" | "contain" } {
  const w = app.screenshotWidth;
  const h = app.screenshotHeight;
  if (!w || !h) return { ratio: 16 / 10, fit: "cover" };
  const r = w / h;
  if (r > WIDEST) return { ratio: 16 / 10, fit: "contain" };
  return { ratio: Math.max(r, TALLEST), fit: "cover" };
}

/**
 * A masonry tile: the screenshot is the card. The app's logo sits bottom-left,
 * a round arrow bottom-right; the name appears on hover (always on touch).
 * The heart sits top-right, outside the link so tapping it doesn't navigate.
 */
export function AppTile({ app }: { app: CatalogApp }) {
  const { ratio, fit } = frame(app);
  return (
    <div className="group/tile relative">
      <Link
        href={`/apps/${app.slug}`}
        aria-label={`${app.name}: ${app.tagline}`}
        className="group relative block overflow-hidden rounded-2xl border border-line bg-surface"
      >
        <Screenshot
          src={app.screenshotUrl}
          ratio={ratio}
          fit={fit}
          fallback={
            <div className={`flex aspect-[4/3] flex-col items-center justify-center gap-3 ${TILE[app.category] ?? "bg-surface"}`}>
              <AppIcon name={app.name} slug={app.slug} iconOwner={app.iconOwner} size={60} />
              <span className="text-[0.95rem]">{app.name}</span>
            </div>
          }
        />
        <span className="absolute bottom-3 left-3 flex max-w-[calc(100%-4.5rem)] items-center gap-2">
          <span className="shrink-0 rounded-[23%] shadow-[0_2px_10px_rgb(0_0_0/0.25)]">
            <AppIcon name={app.name} slug={app.slug} iconOwner={app.iconOwner} size={34} />
          </span>
          <span className="truncate rounded-full bg-paper/90 px-2.5 py-1 text-[0.82rem] text-ink opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
            {app.name}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors group-hover:bg-black/70"
        >
          <ArrowUpRight size={17} strokeWidth={1.8} />
        </span>
      </Link>
      <HeartButton
        slug={app.slug}
        name={app.name}
        variant="overlay"
        size={17}
        className="absolute right-3 top-3 opacity-0 focus-visible:opacity-100 group-hover/tile:opacity-100 aria-pressed:opacity-100 [@media(hover:none)]:opacity-100"
      />
    </div>
  );
}

/** CSS-columns masonry; each child keeps its own height. */
export function Masonry({ children }: { children: ReactNode[] }) {
  return (
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
      {children.map((child, i) => (
        <div key={i} className="mb-4 break-inside-avoid">
          {child}
        </div>
      ))}
    </div>
  );
}

export function AppGrid({ apps }: { apps: CatalogApp[] }) {
  return <Masonry>{apps.map((a) => <AppTile key={a.slug} app={a} />)}</Masonry>;
}
