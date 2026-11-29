import { Search } from "lucide-react";
import { SearchForm } from "./search-form";
import { Link } from "./link";
import { LogoMark } from "./logo";
import { ThemeToggle } from "./preferences";
import { MobileNav, type SidebarData } from "./sidebar";
import { UserMenu } from "./user-menu";

function SearchField({ id, className = "" }: { id: string; className?: string }) {
  return (
    <SearchForm role="search" className={className}>
      <label htmlFor={id} className="sr-only">
        Search apps
      </label>
      <div className="flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 focus-within:bg-paper focus-within:ring-2 focus-within:ring-blue/30">
        <Search size={15} strokeWidth={1.8} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          id={id}
          name="q"
          type="search"
          placeholder="Search apps"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[0.92rem] outline-none placeholder:text-muted"
        />
      </div>
    </SearchForm>
  );
}

/**
 * Desktop: no toolbar at all, just search and the theme switch floating at the
 * top right, level with each page's title. Mobile: a slim bar with the menu.
 */
export function Topbar({ sidebar }: { sidebar: SidebarData }) {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 bg-paper/90 px-3 backdrop-blur lg:hidden">
        <MobileNav data={sidebar} />
        <Link href="/discover" aria-label="opendirectory home" className="flex items-center gap-2">
          <LogoMark size={32} />
          <span className="text-[1rem]">opendirectory</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>
      <div className="absolute right-6 top-[22px] z-20 hidden items-center gap-1.5 lg:flex">
        <SearchField id="top-q" className="w-60" />
        <ThemeToggle />
        <UserMenu />
      </div>
    </>
  );
}
