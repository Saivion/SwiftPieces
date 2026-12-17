import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Statement, statementGap, statementSection } from "@/components/ui/statement";
import { Reveal } from "@/components/effects/reveal";
import { JsonLd } from "@/components/seo/json-ld";
import { AppGrid, type AppCard } from "@/components/apps/app-grid";
import { ScreenDirectory } from "@/components/apps/screen-directory";
import { RemixNotice } from "@/components/apps/remix-notice";
import { APPS_PATH, appCategories, appPath, apps, cdn, categoryId, isProApp } from "@/lib/apps";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

export const metadata: Metadata = pageMetadata({
  title: "Playground: iOS App Screens, Remixed in SwiftUI",
  description: `${apps.length} App Store apps and the interaction each one is known for, remixed as original SwiftUI designs you can try in the browser and make your own. Remix ${apps.filter((a) => !isProApp(a)).length} of them free, or all ${apps.length} with Pro.`,
  path: APPS_PATH,
});

/**
 * The library: the site's two-tone page header, App Store apps
 * as the App Store shows them, each with the screens we recreated and marked Free or Pro, then every
 * remixed screen browsed by kind and what these remixes are. Static: built from reviewed data at
 * build time.
 */
export default function AppsPage() {
  const cards: AppCard[] = apps.map((a) => ({
    slug: a.slug,
    href: appPath(a),
    name: a.name,
    developer: a.store.developer,
    category: a.store.category,
    categoryId: categoryId(a.store.category),
    icon: cdn(a.store.icon, 120),
    shots: a.store.screenshots.map((s) => cdn(s.url, 300)),
    aspect: `${a.store.screenshots[0].width} / ${a.store.screenshots[0].height}`,
    pattern: a.pattern.title,
    patternSummary: a.pattern.summary,
    pro: isProApp(a),
  }));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              url: `${site.url}${APPS_PATH}`,
              name: "SwiftPieces Playground",
              isPartOf: { "@id": WEBSITE_ID },
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: apps.length,
                itemListElement: apps.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: `${a.pattern.title}, a remix inspired by ${a.name}`, url: `${site.url}${appPath(a)}` })),
              },
            },
            breadcrumbJsonLd([["SwiftPieces", "/"], ["Apps", APPS_PATH]]),
          ],
        }}
      />
      <section className={cn("relative pb-24 md:pb-32", statementSection)}>
        <Container>
          {/* The site's page header (Statement, as on /components and /patterns, 2026-12-17): one h1 in two
              tones, what is here in ink and the promise in grey, the filters right under it. */}
          <Reveal priority>
            <Statement
              quiet={
                <>
                  The screens each one does well, rebuilt to try in your browser and make your own, or{" "}
                  <Link href="#screens-title" className="link-underline text-accent">
                    browse by screen.
                  </Link>
                </>
              }
            >
              {`${apps.length} apps you love, remixed in SwiftUI.`}
            </Statement>
          </Reveal>
          <div id="apps" className={cn("scroll-mt-24", statementGap)}>
            <AppGrid cards={cards} categories={appCategories} />
          </div>
          <ScreenDirectory />
          <RemixNotice className="mt-24 sm:mt-[136px]" />
          <p className="mt-8 max-w-2xl text-[12.5px] leading-[20px] text-subtle">
            App names, icons and screenshots come from the App Store and belong to their developers, who aren&apos;t affiliated with or endorsing SwiftPieces. They&apos;re shown for reference only. Every remix is an original SwiftPieces design in our own colours, type and artwork, and what you build from it is yours to clear.{" "}
            <a href="/terms#third-party-apps" className="text-foreground underline underline-offset-2">Terms</a> ·{" "}
            <a href="/terms#removal" className="text-foreground underline underline-offset-2">Ask for an app to be removed</a>
          </p>
        </Container>
      </section>
    </>
  );
}
