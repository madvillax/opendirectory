"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { PREFS_EVENT, SIDEBAR_KEY, THEME_KEY } from "@/lib/prefs";

/**
 * Appearance and sidebar preferences live on <html> as data attributes
 * (set before first paint) and in localStorage. Components
 * read them through useSyncExternalStore, so the server render and the
 * first client render agree, then update as soon as the real value is known.
 * The pre-paint script lives in @/lib/prefs.
 */

const EVENT = PREFS_EVENT;

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the choice still applies to this page view.
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    mq.removeEventListener("change", callback);
  };
}

function currentTheme(): "light" | "dark" {
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const sidebarOpen = () => document.documentElement.dataset.sidebar !== "closed";

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light" as const);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        save(THEME_KEY, next);
        window.dispatchEvent(new Event(EVENT));
      }}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-hover hover:text-ink"
    >
      {theme === "dark" ? <Sun size={16} strokeWidth={1.7} /> : <Moon size={16} strokeWidth={1.7} />}
    </button>
  );
}

export function toggleSidebar() {
  const open = sidebarOpen();
  if (open) document.documentElement.dataset.sidebar = "closed";
  else delete document.documentElement.dataset.sidebar;
  save(SIDEBAR_KEY, open ? "closed" : "open");
  window.dispatchEvent(new Event(EVENT));
}

/** Binds ⌘\ / Ctrl+\ to show or hide the sidebar, as in macOS apps. Renders nothing. */
export function SidebarShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
