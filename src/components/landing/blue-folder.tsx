import { useEffect, useId, useRef, useState } from "react";
import { AppIcon } from "../app-icon";
import { Link } from "../link";

/** Fired on window each time an app lands in the folder; `detail` is the app. */
export const FOLDER_DROP_EVENT = "od-folder-drop";

export interface FolderApp {
  slug: string;
  name: string;
  iconOwner: string | null;
}

export type FolderDropEvent = CustomEvent<FolderApp>;

/**
 * A macOS-style blue folder: the place the hero's ribbon delivers apps to.
 * Marked with data-od-folder so the hero can find whichever copy is visible
 * (the sidebar's on wide screens, an inline one on phones) and aim at it.
 * Its front flap dips each time an app drops in, and stays open while `open`.
 */
export function BlueFolder({ width = 64, open = false, className = "" }: { width?: number; open?: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onDrop = () => {
      el.classList.remove("od-folder-open");
      void el.getBoundingClientRect(); // restart the animation
      el.classList.add("od-folder-open");
    };
    window.addEventListener(FOLDER_DROP_EVENT, onDrop);
    return () => window.removeEventListener(FOLDER_DROP_EVENT, onDrop);
  }, []);

  return (
    <span ref={ref} data-od-folder="" data-open={open || undefined} className={`od-folder block ${className}`} style={{ width }}>
      <svg viewBox="0 0 64 52" width={width} height={(width * 52) / 64} aria-hidden="true" className="block overflow-visible">
        <defs>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc2fa" />
            <stop offset="1" stopColor="#3f97ee" />
          </linearGradient>
          <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4f9fec" />
            <stop offset="1" stopColor="#2f7fd8" />
          </linearGradient>
        </defs>
        {/* back plate with the tab */}
        <path d="M4 9a4 4 0 0 1 4-4h15.5a4 4 0 0 1 2.9 1.2L30 10h26a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill={`url(#${id}-back)`} />
        {/* sheets of paper peeking out; they rise when the folder is opened */}
        <g className="od-folder-papers">
          <rect x="12" y="10" width="40" height="14" rx="2" fill="#fff" opacity="0.7" />
          <rect x="9" y="13" width="46" height="14" rx="2" fill="#fff" opacity="0.92" />
        </g>
        {/* front flap */}
        <g className="od-folder-flap">
          <rect x="4" y="17" width="56" height="31" rx="4" fill={`url(#${id}-front)`} />
          <path d="M8 17.6h48" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  );
}

const SHOWN = 9;

/**
 * The folder as a button. Click it to open: the flap swings open and a panel
 * shows the apps that just arrived on the ribbon, newest first, with a way
 * into the full directory. A small badge counts arrivals since it was last
 * opened. Esc or a click outside closes it.
 */
export function FolderButton({
  apps,
  appCount,
  width = 60,
  placement = "right",
  onOpenChange,
  children,
}: {
  /** What's in the folder before anything arrives. */
  apps: FolderApp[];
  appCount: number;
  width?: number;
  /** Where the panel opens: beside the folder (sidebar) or above it (phones). */
  placement?: "right" | "top";
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState(() => apps.slice(0, SHOWN));
  const [fresh, setFresh] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const set = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
    if (next) setFresh(0);
  };

  // Each delivered app goes to the front of the folder.
  useEffect(() => {
    const onDrop = (e: Event) => {
      const app = (e as FolderDropEvent).detail;
      if (!app) return;
      setRecent((list) => [app, ...list.filter((a) => a.slug !== app.slug)].slice(0, SHOWN));
      setFresh((n) => n + 1);
    };
    window.addEventListener(FOLDER_DROP_EVENT, onDrop);
    return () => window.removeEventListener(FOLDER_DROP_EVENT, onDrop);
  }, []);

  // Close on Esc or a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && set(false);
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && set(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => set(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close the opendirectory folder" : "Open the opendirectory folder"}
        className="od-folder-button group relative block w-fit rounded-lg text-left"
      >
        <BlueFolder width={width} open={open} />
        {fresh > 0 && !open && (
          <span className="absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-tint-pink px-1.5 text-[0.72rem] text-on-tint ring-2 ring-canvas tabular-nums">
            {fresh > 9 ? "9+" : fresh}
          </span>
        )}
        {children}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Just arrived in the folder"
          className={`od-folder-panel absolute z-50 w-[272px] rounded-2xl bg-paper p-4 shadow-[0_0_0_1px_var(--line),0_24px_60px_-20px_rgb(0_0_0/0.45)] ${
            placement === "right" ? "bottom-0 left-[calc(100%+18px)] origin-bottom-left" : "bottom-[calc(100%+12px)] left-0 origin-bottom-left"
          }`}
        >
          <p className="text-[0.95rem]">Just arrived</p>
          <p className="text-[0.82rem] text-muted">Reviewed and listed, newest first.</p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {recent.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/apps/${a.slug}`}
                  title={a.name}
                  aria-label={a.name}
                  className="flex items-center justify-center rounded-xl p-2 transition-colors hover:bg-hover"
                >
                  <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={44} />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/discover"
            className="mt-3 flex h-10 items-center justify-center rounded-full bg-ink text-[0.9rem] text-canvas transition-transform active:scale-[0.98]"
          >
            Browse all {appCount} apps
          </Link>
        </div>
      )}
    </div>
  );
}
