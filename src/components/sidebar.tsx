import { Menu, PanelLeft, X } from "lucide-react";
import { Link } from "./link";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { AppIcon } from "./app-icon";
import { LogoMark } from "./logo";
import { toggleSidebar } from "./preferences";
import { useViewer } from "./viewer";

export interface SidebarApp {
  slug: string;
  name: string;
  tagline: string;
  iconOwner: string | null;
}

export interface SidebarCategory {
  slug: string;
  name: string;
  hot: boolean;
}

export interface SidebarData {
  faces: SidebarApp[];
  /** All categories, hottest first (see rankHotCategories). */
  categories: SidebarCategory[];
  appCount: number;
}

const BROWSE = [
  { href: "/", label: "Discover" },
  { href: "/apps", label: "All apps" },
  { href: "/collections", label: "Collections" },
  { href: "/alternatives", label: "Alternatives" },
  { href: "/new", label: "New this week", badge: "new" },
  { href: "/ask", label: "Ask AI" },
];

/** How many of the hottest categories are always listed; the rest fold away. */
const HOT_SHOWN = 6;

/** Plain text link; the current page gets a small dot instead of a highlight. */
function Item({ href, label, active, badge }: { href: string; label: string; active: boolean; badge?: string }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-2 py-[5px] text-[1rem] transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
      >
        {label}
        {active && <span aria-hidden="true" className="size-[7px] rounded-full bg-ink" />}
        {badge && <span className="text-[0.8rem] text-red">{badge}</span>}
      </Link>
    </li>
  );
}

function SidebarContent({ pathname, data }: { pathname: string; data: SidebarData }) {
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const hot = data.categories.slice(0, HOT_SHOWN);
  const rest = data.categories.slice(HOT_SHOWN);
  const [showAll, setShowAll] = useState(false);
  const { viewer } = useViewer();
  const browse = viewer ? [...BROWSE, { href: "/me", label: "My apps" }] : BROWSE;
  const restOpen = showAll || rest.some((c) => isActive(`/categories/${c.slug}`));
  return (
    <div className="flex h-full flex-col px-6">
      <div className="flex h-[76px] shrink-0 items-center justify-between">
        <Link href="/" aria-label="opendirectory home" className="flex items-center gap-2.5 rounded-md">
          <LogoMark size={50} />
          <span className="text-[1.08rem]">opendirectory</span>
        </Link>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Hide sidebar"
          title="Hide sidebar (⌘\)"
          className="hidden size-8 items-center justify-center rounded-full text-faint hover:bg-hover hover:text-ink lg:flex"
        >
          <PanelLeft size={16} strokeWidth={1.7} />
        </button>
      </div>

      <nav aria-label="Main" className="sidebar-scroll -mx-1 mt-4 min-h-0 flex-1 overflow-y-auto px-1 pb-6">
        <p className="mb-1.5 text-[1rem] text-faint">Browse</p>
        <ul>
          {browse.map((l) => (
            <Item key={l.href} {...l} active={isActive(l.href)} />
          ))}
        </ul>
        <p className="mb-1.5 mt-7 text-[1rem] text-faint">Hot categories</p>
        <ul>
          {hot.map((c) => (
            <Item
              key={c.slug}
              href={`/categories/${c.slug}`}
              label={c.name}
              badge={c.hot ? "hot" : undefined}
              active={isActive(`/categories/${c.slug}`)}
            />
          ))}
          {restOpen &&
            rest.map((c) => (
              <Item key={c.slug} href={`/categories/${c.slug}`} label={c.name} active={isActive(`/categories/${c.slug}`)} />
            ))}
        </ul>
        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={restOpen}
            className="mt-1 py-[5px] text-[1rem] text-faint hover:text-ink"
          >
            {restOpen ? "Fewer categories" : `All categories (${data.categories.length})`}
          </button>
        )}
      </nav>

      <div className="shrink-0 pb-6 pt-4">
        <div className="border-t border-line-soft pt-5">
          <p className="text-[0.98rem] leading-snug">A hand-picked catalog of exceptional open-source apps.</p>
          <div className="mt-3.5 flex items-center gap-3">
            <Link href="/submit" className="shrink-0 whitespace-nowrap rounded-full bg-ink px-4 py-2 text-[0.92rem] text-paper hover:opacity-85">
              Submit an app
            </Link>
            <span className="flex -space-x-2" aria-hidden="true">
              {data.faces.slice(0, 4).map((a) => (
                <span key={a.slug} className="rounded-full ring-2 ring-paper">
                  <span className="block overflow-hidden rounded-full">
                    <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={24} />
                  </span>
                </span>
              ))}
            </span>
          </div>
          <p className="mt-3 text-[0.88rem] text-muted">
            {data.appCount} apps for Mac, Windows, Linux and Android, each checked by people.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Fixed left column on large screens. */
export function Sidebar({ data }: { data: SidebarData }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <>
      <aside
        aria-label="Sidebar"
        className="app-sidebar fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-line-soft bg-paper lg:block"
      >
        <SidebarContent pathname={pathname} data={data} />
      </aside>
      {/* Shown only while the sidebar is hidden (see .sidebar-reopen). */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label="Show sidebar"
        title="Show sidebar (⌘\)"
        className="sidebar-reopen fixed left-3 top-[22px] z-30 size-9 items-center justify-center rounded-full text-muted hover:bg-hover hover:text-ink"
      >
        <PanelLeft size={17} strokeWidth={1.7} />
      </button>
    </>
  );
}

/** Menu button plus slide-over drawer for small screens. */
export function MobileNav({ data }: { data: SidebarData }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  // The drawer is "open for this route": navigating anywhere closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenOn(pathname)}
        aria-label="Open menu"
        aria-expanded={open}
        className="rounded-full p-2 text-ink hover:bg-hover lg:hidden"
      >
        <Menu size={19} strokeWidth={1.7} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/30" onClick={() => setOpenOn(null)} />
          <aside className="fade-in absolute inset-y-0 left-0 w-[288px] max-w-[86vw] bg-paper shadow-xl">
            <button
              type="button"
              onClick={() => setOpenOn(null)}
              aria-label="Close menu"
              className="absolute right-3 top-5 z-10 rounded-full p-2 text-muted hover:bg-hover hover:text-ink"
            >
              <X size={17} strokeWidth={1.8} />
            </button>
            <SidebarContent pathname={pathname} data={data} />
          </aside>
        </div>
      )}
    </>
  );
}
