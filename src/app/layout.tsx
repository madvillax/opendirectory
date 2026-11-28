import type { Metadata, Viewport } from "next";
import { Geist_Mono, Questrial } from "next/font/google";
import { SidebarShortcut } from "@/components/preferences";
import { Sidebar, type SidebarApp, type SidebarData } from "@/components/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { Topbar } from "@/components/topbar";
import { getCatalog, getHotCategories } from "@/lib/catalog";
import { PREFS_SCRIPT } from "@/lib/prefs";
import "./globals.css";

// Questrial ships one weight (400), which keeps the whole interface light.
const questrial = Questrial({
  variable: "--font-questrial",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "opendirectory",
    template: "%s · opendirectory",
  },
  description:
    "A curated catalog of open-source apps for Mac, Windows, Linux and Android, with health scores, alternatives to proprietary software and AI-powered discovery.",
  openGraph: { siteName: "opendirectory", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "light dark",
};

const pick = (a: SidebarApp): SidebarApp => ({ slug: a.slug, name: a.name, tagline: a.tagline, iconOwner: a.iconOwner });
const FACES = ["firefox", "signal", "localsend", "vlc", "bitwarden"];

async function sidebarData(): Promise<SidebarData> {
  const [catalog, hot] = await Promise.all([getCatalog(), getHotCategories()]);
  const bySlug = new Map(catalog.map((a) => [a.slug, a]));
  return {
    faces: FACES.map((s) => bySlug.get(s)).filter((a) => a !== undefined).map(pick),
    appCount: catalog.length,
    categories: hot.map((c) => ({ slug: c.slug, name: c.name, hot: c.hot })),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const sidebar = await sidebarData();
  return (
    // The inline script sets data-theme / data-sidebar before hydration, so <html> attributes differ by design.
    <html lang="en" className={`${questrial.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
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
            {children}
          </main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
