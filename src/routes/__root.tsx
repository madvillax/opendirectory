/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SidebarShortcut } from "@/components/preferences";
import { Sidebar, type SidebarData } from "@/components/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { Topbar } from "@/components/topbar";
import { ViewerProvider } from "@/components/viewer";
import { PREFS_SCRIPT } from "@/lib/prefs";
import { SITE_NAME, seo, shareMedia } from "@/lib/seo";
import { fetchSidebar } from "@/server/catalog";
import { fetchViewerState } from "@/server/me";
import appCss from "@/styles/app.css?url";

export const Route = createRootRoute({
  loader: async () => {
    const [sidebar, viewerState] = await Promise.all([fetchSidebar(), fetchViewerState()]);
    return { sidebar, viewerState };
  },
  // Neither changes often; hearts update locally and sign-in/out reloads this.
  staleTime: 5 * 60_000,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "color-scheme", content: "light dark" },
      { name: "theme-color", media: "(prefers-color-scheme: light)", content: "#ffffff" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#000000" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      ...shareMedia(),
      ...seo({
        description:
          "A curated catalog of open-source apps for Mac, Windows, Linux and Android, with health scores, alternatives to proprietary software and AI-powered discovery.",
      }),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    // The inline script sets data-theme / data-sidebar before hydration, so <html> attributes differ by design.
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="min-h-dvh">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Pages that render their own layout instead of the catalog's sidebar and top bar. */
const OWN_FRAME = new Set(["/", "/submit"]);

function RootLayout() {
  const { sidebar, viewerState } = Route.useLoaderData();
  // The landing page and Submit bring their own frame (LandingShell), and
  // /embed pages are bare players for iframes; everything else lives in the app shell.
  const bare = useRouterState({
    select: (s) => OWN_FRAME.has(s.location.pathname) || s.location.pathname.startsWith("/embed/"),
  });
  return (
    <ViewerProvider key={viewerState.viewer?.id ?? "signed-out"} state={viewerState}>
      {bare ? <Outlet /> : <AppShell sidebar={sidebar} />}
    </ViewerProvider>
  );
}

function AppShell({ sidebar }: { sidebar: SidebarData }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <SidebarShortcut />
      <Sidebar data={sidebar} />
      <div className="app-main relative flex flex-col">
        <Topbar sidebar={sidebar} />
        <main id="main" className="flex-1">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
