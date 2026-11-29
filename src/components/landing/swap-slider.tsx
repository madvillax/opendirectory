import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppIcon } from "../app-icon";
import { Link } from "../link";

export interface Swap {
  slug: string;
  name: string;
  useCase: string;
  total: number;
  apps: { slug: string; name: string; tagline: string; iconOwner: string | null; score: number | null }[];
  /** An app the card leads with, plus a button to try it on its own site. */
  featured: { name: string; url: string; iconOwner: string } | null;
}

/** "GIMP", "GIMP and Krita", "Joplin, Trilium Notes and AppFlowy". */
const listNames = (names: string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * "Stop paying for…" as a horizontal slider: one tall card per paid app.
 * The card's panel shows the paid app's name struck through, with a small
 * app-like window listing what replaces it; below it, a title, one line and a
 * button. Cards snap into place; the arrow buttons page through them and go
 * quiet at either end. The track scrolls natively, so trackpads, touch and
 * the keyboard all work.
 */
export function SwapSlider({ swaps }: { swaps: Swap[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 24), behavior: reduce ? "auto" : "smooth" });
  };

  const arrow =
    "flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-hover disabled:pointer-events-none disabled:opacity-30";

  return (
    <div>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.05] tracking-[-0.035em]">
            Stop paying for software you can replace.
          </h2>
          <p className="mt-4 max-w-[46ch] text-muted">
            Free, open-source apps that do the same job as the ones you pay for.{" "}
            <Link href="/alternatives" className="prose-link">
              See all alternatives
            </Link>
          </p>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" className={arrow} onClick={() => page(-1)} disabled={edges.start} aria-label="Previous">
            <ChevronLeft size={20} strokeWidth={1.6} />
          </button>
          <button type="button" className={arrow} onClick={() => page(1)} disabled={edges.end} aria-label="Next">
            <ChevronRight size={20} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <ul
        ref={track}
        tabIndex={0}
        aria-label="Paid apps and their open-source replacements"
        className="od-slider scrollbar-none mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2"
      >
        {swaps.map((s) => (
          // The panel has a fixed height, so the titles line up across every card.
          <li key={s.slug} className="od-slide flex shrink-0 snap-start flex-col">
            <div className="flex h-[320px] flex-col items-center justify-center bg-surface px-6 sm:h-[360px]">
              <p className="od-slide-name font-display text-faint">{s.name}</p>

              {/* a small app-like window listing the replacements; room for three rows in every card */}
              <div className="mt-6 flex min-h-[152px] w-full max-w-[320px] flex-col bg-paper p-1 shadow-[0_0_0_1px_var(--line),0_18px_40px_-24px_rgb(0_0_0/0.35)]">
                <ul>
                  {s.apps.map((a) => (
                    <li key={a.slug} className="flex h-12 items-center gap-3 px-2.5">
                      <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={32} />
                      <span className="min-w-0 flex-1 truncate text-[0.95rem]">{a.name}</span>
                      {s.featured?.name === a.name ? (
                        <span className="shrink-0 rounded-full bg-blue-soft px-2 py-0.5 text-[0.72rem] text-blue-ink">Our pick</span>
                      ) : (
                        a.score != null && (
                          <span className="flex shrink-0 items-center gap-1.5 text-[0.8rem] text-muted tabular-nums">
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-green" />
                            {a.score}
                          </span>
                        )
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 text-[0.85rem] text-muted">
                {s.total} free {s.total === 1 ? "alternative" : "alternatives"} for {s.useCase}
              </p>
            </div>

            <h3 className="font-display mt-6 truncate text-[1.5rem] leading-tight tracking-[-0.02em]">
              <Link href={`/alternatives/${s.slug}`} className="hover:underline hover:underline-offset-4">
                Instead of {s.name}
              </Link>
            </h3>
            <p className="mt-2 text-[1.02rem] text-muted">
              {listNames(s.apps.map((a) => a.name))} {s.apps.length === 1 ? "does" : "do"} {s.useCase}, free and open source.
            </p>
            {s.featured && (
              <div className="mt-5">
                <a
                  href={s.featured.url}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-blue pl-1.5 pr-5 text-[0.95rem] text-white transition-transform hover:scale-[1.03] active:scale-[0.98]"
                >
                  <img
                    src={`https://github.com/${s.featured.iconOwner}.png?size=64`}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 rounded-full bg-white"
                  />
                  Try {s.featured.name}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
