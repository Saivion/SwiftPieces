import "./fonts.css";
import "./globals.css";
import { MotionGate } from "@/components/motion-gate";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { RootProvider } from "fumadocs-ui/provider/next";
import { SearchDialog } from "@/components/search/search-dialog";
import { site } from "@/lib/site";
import { fontPreloads } from "@/lib/fonts.generated";
import { DocsLink } from "@/components/ui/hover-link";
import { PromoBoot } from "@/components/announce/promo-boot";
import { AdventBoot } from "@/components/advent/advent-boot";
import { promo } from "@/lib/promo";
import { NewVersion } from "@/components/layout/new-version";
import { ThemeBootScript } from "@/components/layout/theme-script";

// Manrope (google/fonts, OFL) is self-hosted from public/fonts, cut down by
// scripts/fonts/subset_fonts.py (rerun it when content needs a new character, weight or OpenType feature).
// app/fonts.css holds the @font-face rules, a metric-matched Arial fallback (next/font's method), and
// --font-manrope; only the core file is preloaded.

const ICON_VERSION = 5;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  // Every icon comes from public/ (favicon.ico and logo.png, the official marks, with the site's 30% corner
  // baked in). apple-touch-icon.png stays square because iOS applies its own mask, and pre-rounded corners
  // would show black. Bump ICON_VERSION when any of them changes: browsers cache tab icons hard, and a new
  // URL forces them to refetch.
  icons: {
    icon: [
      { url: `/favicon.ico?v=${ICON_VERSION}`, sizes: "16x16 32x32 48x48" },
      { url: `/logo.png?v=${ICON_VERSION}`, type: "image/png", sizes: "1024x1024" },
    ],
    apple: [{ url: `/apple-touch-icon.png?v=${ICON_VERSION}`, sizes: "180x180" }],
  },
  openGraph: { siteName: site.name, type: "website" },
  twitter: { card: "summary_large_image" },
};

// Light and dark both ship; next-themes (through Fumadocs' RootProvider) sets the class on <html>,
// first from <head> (ThemeBootScript) so the first frame is never the other theme.
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#121212" }, { media: "(prefers-color-scheme: light)", color: "#ffffff" }],
  colorScheme: "dark light",
};

// Free carries no auth. A signed-in user reaching pro.swiftpieces.com is already
// authenticated because Clerk's session cookie lives on the shared root domain (Rev 3 §6).
export default function RootLayout({ children }: { children: ReactNode }) {
  for (const href of fontPreloads) preload(href, { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* The theme class goes on <html> before the first paint (lib/theme-boot.ts). */}
        <ThemeBootScript />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        {/* Here, not in the site's layout: the root layout is only ever drawn by the server, so this
            blocking script never gets created on the client (where React warns and it wouldn't run),
            as it did when a visitor came to the site's pages from the docs. */}
        {promo && <PromoBoot id={promo.id} startsAt={promo.startsAt} endsAt={promo.endsAt} />}
        {/* Advent doors: pieces that open later stay hidden until their day (lib/advent.ts). */}
        <AdventBoot />
        {/* The first screen's endless loops hold still until the visitor first interacts (components/motion-gate.tsx). */}
        <MotionGate />
        <RootProvider
          // Fumadocs' links (a guide's text links, its footer) skip prefetch-on-view for a visitor who asked to save data (components/ui/hover-link.tsx).
          components={{ Link: DocsLink }}
          // Follows the system until the visitor picks light or dark in the footer; the choice is remembered.
          theme={{ enabled: true, defaultTheme: "system", enableSystem: true, disableTransitionOnChange: true }}
          // Shown before anyone types: the places people search for most. The dialog is Fumadocs' own, loaded so
          // that opening it never waits behind the page's other updates (components/search/search-dialog.tsx).
          search={{ SearchDialog, links: [["Introduction", "/docs/introduction"], ["Choosing a Library", "/docs/choosing"], ["Installation", "/docs/installation"], ["All Components", "/docs/components"], ["Playground", "/apps"], ["Styles", "/styles"], ["Liquid Glass guide", "/docs/liquid-glass"], ["MCP Server", "/docs/mcp"], ["SwiftPieces Pro", "/pro"]] }}
        >
          {children}
        </RootProvider>
        {/* Offers a reload when a release has gone out since this page was opened. */}
        <NewVersion release={Number(process.env.RELEASE_TIME)} quiet={["/create/", "/playground", "/styles"]} />
      </body>
    </html>
  );
}
