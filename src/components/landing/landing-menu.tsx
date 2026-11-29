import { useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "../link";
import { BlueFolder } from "./blue-folder";
import { LogoMark } from "../logo";
import { ThemeToggle } from "../preferences";

/** The landing page's navigation. The numbers are keyboard shortcuts. */
const LINKS = [
  { href: "/apps", label: "Apps" },
  { href: "/about", label: "How we choose" },
  { href: "/submit", label: "Submit" },
];

/** Pressing 1, 2 or 3 (while not typing) opens the matching link. */
function useNumberShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      const link = LINKS[Number(e.key) - 1];
      if (link) navigate({ to: link.href });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
}

function NavList({ onPick, size = "sm" }: { onPick?: () => void; size?: "sm" | "lg" }) {
  return (
    <ul className={size === "lg" ? "space-y-1" : "space-y-0.5"}>
      {LINKS.map((l, i) => (
        <li key={l.href}>
          <Link
            href={l.href}
            onClick={onPick}
            aria-keyshortcuts={String(i + 1)}
            className={`group flex items-baseline gap-2.5 whitespace-nowrap rounded-lg py-1.5 transition-colors ${
              size === "lg" ? "px-3 text-[1.5rem] tracking-[-0.02em] hover:bg-hover" : "text-[1rem] text-muted hover:text-ink"
            }`}
          >
            <span aria-hidden="true" className={`font-mono text-faint group-hover:text-muted ${size === "lg" ? "text-[1rem]" : "text-[0.85rem]"}`}>
              [{i + 1}]
            </span>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Wide screens: a slim column fixed to the left edge, like a book's spine. */
export function LandingSidebar({ appCount }: { appCount: number }) {
  useNumberShortcuts();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[200px] flex-col border-r border-line bg-canvas px-6 pb-6 pt-7 lg:flex">
      <Link href="/" aria-label="opendirectory home" className="w-fit">
        <LogoMark size={38} />
      </Link>
      <nav aria-label="Main" className="mt-10">
        <NavList />
      </nav>
      {/* Where the hero's ribbon delivers apps. */}
      <div className="mt-auto">
        <BlueFolder width={62} />
        <p className="mt-2 text-[0.92rem]">opendirectory</p>
        <p className="text-[0.85rem] text-muted">{appCount} apps</p>
      </div>
      <div className="mt-6 -ml-2.5">
        <ThemeToggle />
      </div>
    </aside>
  );
}

/**
 * Narrow screens: the same links in a drawer that slides in from the right.
 * A native <dialog>, so Esc closes it and focus stays inside while it's open.
 */
export function LandingMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-controls="landing-menu"
        className="-ml-2 flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-hover hover:text-ink lg:hidden"
      >
        <Menu size={18} strokeWidth={1.7} />
      </button>

      <dialog
        id="landing-menu"
        ref={dialog}
        aria-label="Menu"
        className="od-menu"
        // A click on the backdrop lands on the <dialog> itself, outside the panel.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="flex h-full flex-col p-5">
          <div className="flex items-center justify-between">
            <ThemeToggle />
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-hover hover:text-ink"
            >
              <X size={18} strokeWidth={1.7} />
            </button>
          </div>
          <nav aria-label="Main" className="mt-8">
            <NavList onPick={close} size="lg" />
          </nav>
          <Link
            href="/discover"
            onClick={close}
            className="mt-auto flex h-12 items-center justify-center rounded-full bg-ink text-[1.02rem] text-canvas transition-transform active:scale-[0.98]"
          >
            Try opendirectory
          </Link>
        </div>
      </dialog>
    </>
  );
}
