import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { Link } from "./link";

/**
 * An outlined pill that opens a small menu of links. Built on <details>, so it
 * works without JavaScript and every option is a shareable URL.
 */
export function FilterMenu({
  label,
  options,
  align = "right",
  variant = "outline",
}: {
  label: string;
  options: { href: string; label: string; active?: boolean; className?: string }[];
  align?: "left" | "right";
  variant?: "outline" | "soft";
}) {
  const pill =
    variant === "soft"
      ? "bg-surface text-ink/80 hover:bg-surface-2 hover:text-ink"
      : "border border-line text-ink hover:bg-hover";
  return (
    <details className="group relative shrink-0">
      <summary
        className={`flex cursor-pointer list-none items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-[7px] text-[0.95rem] [&::-webkit-details-marker]:hidden ${pill}`}
      >
        {label}
        <ChevronDown size={15} strokeWidth={1.8} className="transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul
        className={`absolute z-30 mt-2 max-h-80 min-w-52 overflow-y-auto rounded-2xl border border-line bg-paper p-1.5 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)] ${
          align === "right" ? "right-0" : "left-0"
        }`}
      >
        {options.map((o) => (
          <li key={o.href} className={o.className}>
            <Link
              href={o.href}
              aria-current={o.active ? "true" : undefined}
              className={`block rounded-xl px-3 py-2 text-[0.92rem] ${o.active ? "bg-hover text-ink" : "text-muted hover:bg-hover hover:text-ink"}`}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** A filter pill: solid black when active, soft grey otherwise. */
export function Chip({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-[7px] text-[0.95rem] transition-colors ${
        active ? "bg-ink text-paper" : "bg-surface text-ink/80 hover:bg-surface-2 hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

/** Page title and a grey one-line description, side by side. */
export function TitleRow({ title, subtitle }: { title: React.ReactNode; subtitle?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 lg:pr-[320px]">
      <h1 className="font-display text-[1.75rem] leading-tight">{title}</h1>
      {subtitle && <p className="text-[1.05rem] text-muted">{subtitle}</p>}
    </div>
  );
}

export interface FilterGroup {
  title: string;
  options: { href: string; label: string; active?: boolean }[];
}

/**
 * One "Filter" pill that opens a single panel holding every filter group
 * (platform, sort, licence…). Like FilterMenu it is built on <details>, so
 * each choice is a plain link and works without JavaScript.
 */
export function FilterPanel({
  groups,
  summary,
  clearHref,
}: {
  groups: FilterGroup[];
  /** Short description of what's active, shown on the button (e.g. "Linux"). */
  summary?: string;
  clearHref?: string;
}) {
  return (
    <details className="group relative shrink-0">
      <summary className="flex cursor-pointer list-none items-center gap-2 whitespace-nowrap rounded-full border border-line px-4 py-[7px] text-[0.95rem] text-ink hover:bg-hover group-open:bg-hover [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />
        Filter
        {summary && <span className="max-w-40 truncate text-muted">· {summary}</span>}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-[min(320px,calc(100vw-2.5rem))] rounded-2xl border border-line bg-paper p-2 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)]">
        {groups.map((g, i) => (
          <div key={g.title} className={i > 0 ? "mt-1 border-t border-line-soft pt-1" : ""}>
            <p className="px-3 pb-1 pt-2 text-[0.82rem] text-faint">{g.title}</p>
            <ul className="flex flex-wrap gap-1.5 px-2 pb-2">
              {g.options.map((o) => (
                <li key={o.href + o.label}>
                  <Link
                    href={o.href}
                    aria-current={o.active ? "true" : undefined}
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-[0.88rem] ${
                      o.active ? "bg-ink text-paper" : "bg-surface text-ink/80 hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    {o.active && <Check size={13} strokeWidth={2.2} aria-hidden="true" />}
                    {o.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {clearHref && summary && (
          <Link href={clearHref} className="mt-1 block border-t border-line-soft px-3 pb-1 pt-2.5 text-[0.88rem] text-muted hover:text-ink">
            Clear filters
          </Link>
        )}
      </div>
    </details>
  );
}

export interface CategoryTab {
  href: string;
  label: string;
  active?: boolean;
}

/**
 * Pill visibility by position: two always, then one more per breakpoint.
 * The "More" menu shows exactly the complement, so nothing is hidden twice
 * or lost, and the row never scrolls sideways.
 */
const PILL_SHOW = ["", "", "hidden md:block", "hidden lg:block", "hidden xl:block"];
const MENU_SHOW = ["hidden", "hidden", "md:hidden", "lg:hidden", "xl:hidden"];

export function CategoryTabs({ all, tabs }: { all: CategoryTab; tabs: CategoryTab[] }) {
  const pills = tabs.slice(0, PILL_SHOW.length);
  const activeOverflow = tabs.find((t, i) => t.active && i >= 2);
  return (
    <nav aria-label="Categories" className="flex min-w-0 flex-1 items-center gap-2">
      <Chip href={all.href} active={all.active}>
        {all.label}
      </Chip>
      {pills.map((t, i) => (
        <span key={t.href} className={PILL_SHOW[i]}>
          <Chip href={t.href} active={t.active}>
            {t.label}
          </Chip>
        </span>
      ))}
      <FilterMenu
        variant={activeOverflow ? "outline" : "soft"}
        align="left"
        label={activeOverflow ? activeOverflow.label : "More"}
        options={tabs
          .map((t, i) => ({ ...t, className: MENU_SHOW[i] }))
          .filter((t) => t.className !== "hidden")}
      />
    </nav>
  );
}
