import { Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "../link";
import { FolderButton, type FolderApp } from "./blue-folder";
import { LogoMark } from "../logo";
import { ThemeToggle } from "../preferences";

/**
 * The landing page's navigation. Each link owns one of the tertiary pastels:
 * a small dot at rest, the whole row on hover. Class names are written out in
 * full so Tailwind sees them. The current page's row stays filled.
 */
const LINKS = [
  // Pre-release: Submit is the only destination. Apps and How we choose come back at launch.
  { href: "/submit", label: "Submit", dot: "bg-tint-green", hover: "hover:bg-tint-green aria-[current=page]:bg-tint-green" },
];

function NavList({ onPick, size = "sm" }: { onPick?: () => void; size?: "sm" | "lg" }) {
  return (
    <ul className="space-y-1">
      {LINKS.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            onClick={onPick}
            className={`group flex items-center gap-3 whitespace-nowrap rounded-xl transition-colors hover:text-on-tint aria-[current=page]:text-on-tint ${l.hover} ${
              size === "lg" ? "px-3 py-2 text-[1.5rem] tracking-[-0.02em]" : "-mx-2.5 px-2.5 py-2 text-[1rem] text-muted"
            }`}
          >
            <span
              aria-hidden="true"
              className={`shrink-0 rounded-full ring-1 ring-ink/15 transition-transform group-hover:scale-125 group-hover:ring-on-tint/30 ${l.dot} ${
                size === "lg" ? "size-3" : "size-2.5"
              }`}
            />
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Wide screens: a slim column fixed to the left edge, like a book's spine. */
export function LandingSidebar({ appCount, apps }: { appCount: number; apps: FolderApp[] }) {
  // Lifted above the hero's ribbon while the folder is open, so its panel isn't covered.
  const [folderOpen, setFolderOpen] = useState(false);
  return (
    <aside
      className={`fixed inset-y-0 left-0 hidden w-[200px] flex-col border-r border-line bg-canvas px-6 pb-5 pt-7 lg:flex ${
        folderOpen ? "z-40" : "z-30"
      }`}
    >
      <Link href="/" aria-label="opendirectory home" className="flex w-fit items-center gap-2.5">
        <LogoMark size={34} />
        <span className="text-[1rem] tracking-[-0.01em]">opendirectory</span>
      </Link>

      <nav aria-label="Main" className="mt-10">
        <NavList />
      </nav>

      {/* Where the hero's ribbon delivers apps. Click to look inside. */}
      <div className="mt-auto">
        <FolderButton apps={apps} appCount={appCount} onOpenChange={setFolderOpen}>
          <span className="mt-3 block text-[1.05rem] leading-tight group-hover:underline group-hover:underline-offset-4">
            {appCount} apps
          </span>
          <span className="mt-0.5 block text-[0.85rem] leading-snug text-muted">Checked and ready to install</span>
        </FolderButton>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span className="text-[0.85rem] text-muted">Theme</span>
        <div className="-mr-2">
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}

/**
 * Narrow screens: the same links in a drawer that slides in from the left.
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
            href="/submit"
            onClick={close}
            className="mt-auto flex h-12 items-center justify-center rounded-full bg-ink text-[1.02rem] text-canvas transition-transform active:scale-[0.98]"
          >
            Submit your app
          </Link>
        </div>
      </dialog>
    </>
  );
}
