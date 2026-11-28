import { useLocation, useNavigate } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Platform } from "@/lib/types";
import type { fetchViewerState } from "@/server/me";
import { setFavorite, setInstalled } from "@/server/me";

type ViewerState = Awaited<ReturnType<typeof fetchViewerState>>;

interface ViewerContext {
  viewer: ViewerState["viewer"];
  googleEnabled: boolean;
  favorites: ReadonlySet<string>;
  installed: ReadonlySet<string>;
  toggleFavorite: (slug: string) => void;
  markInstalled: (slug: string, on: boolean, platform?: Platform) => void;
  /** Sends a signed-out visitor to /sign-in, returning here afterwards. */
  requireSignIn: () => void;
}

const Ctx = createContext<ViewerContext | null>(null);

/**
 * Holds the signed-in user and their hearts/installs for the whole page.
 * Changes apply instantly (optimistic) and are saved in the background; a
 * failed save puts the old value back. Keyed by user id in the root route, so
 * signing in or out starts from fresh server data.
 */
export function ViewerProvider({ state, children }: { state: ViewerState; children: ReactNode }) {
  const navigate = useNavigate();
  const href = useLocation({ select: (l) => l.href });
  const [favorites, setFavorites] = useState(() => new Set(state.favorites));
  const [installed, setInstalledSet] = useState(() => new Set(state.installed));

  const requireSignIn = useCallback(() => {
    void navigate({ to: "/sign-in", search: { redirect: href } });
  }, [navigate, href]);

  const flip = useCallback((set: (fn: (prev: Set<string>) => Set<string>) => void, slug: string, on: boolean) => {
    set((prev) => {
      const next = new Set(prev);
      if (on) next.add(slug);
      else next.delete(slug);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback(
    (slug: string) => {
      if (!state.viewer) return requireSignIn();
      const on = !favorites.has(slug);
      flip(setFavorites, slug, on);
      setFavorite({ data: { slug, on } }).catch((e: Error) => {
        flip(setFavorites, slug, !on);
        if (e.message.includes("SIGN_IN_REQUIRED")) requireSignIn();
        else console.error("Couldn't save favourite", e);
      });
    },
    [state.viewer, favorites, flip, requireSignIn],
  );

  const markInstalled = useCallback(
    (slug: string, on: boolean, platform?: Platform) => {
      if (!state.viewer) return;
      flip(setInstalledSet, slug, on);
      setInstalled({ data: { slug, on, platform } }).catch((e: Error) => {
        flip(setInstalledSet, slug, !on);
        console.error("Couldn't save install", e);
      });
    },
    [state.viewer, flip],
  );

  const value = useMemo<ViewerContext>(
    () => ({
      viewer: state.viewer,
      googleEnabled: state.googleEnabled,
      favorites,
      installed,
      toggleFavorite,
      markInstalled,
      requireSignIn,
    }),
    [state.viewer, state.googleEnabled, favorites, installed, toggleFavorite, markInstalled, requireSignIn],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useViewer(): ViewerContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useViewer must be used inside <ViewerProvider>");
  return ctx;
}
