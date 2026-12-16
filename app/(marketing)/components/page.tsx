import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ShowcaseGrid } from "@/components/sections/showcase";
import { CTA } from "@/components/sections/cta";
import { Reveal } from "@/components/effects/reveal";
import { JsonLd } from "@/components/seo/json-ld";
import { Statement, statementGap, statementSection } from "@/components/ui/statement";
import { cn } from "@/lib/cn";
import { getRegistryIndex, piecePath } from "@/lib/registry";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { hubs } from "@/lib/hubs";
import { site } from "@/lib/site";
import { summaries } from "@/registry/summaries";

// The in-page filter pills are views of this one page, so they share its canonical URL; each
// category also has its own page (/components/cards), linked from the directory below the grid.
// No count in the title or description: it goes stale with every release, and what a searcher
// wants to know is what the pieces are and how they install.
export const metadata: Metadata = pageMetadata({
  title: "Free SwiftUI Components with Live Previews",
  description: "SwiftPieces' free SwiftUI components for iOS, with live previews: buttons, inputs, sheets, charts, AI chat and Liquid Glass. One Swift file each, by CLI or MCP.",
  path: "/components",
});

export default function ComponentsPage() {
  const items = getRegistryIndex();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        url: `${site.url}/components`,
        name: "Free SwiftUI components",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: items.length,
          itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.title, url: new URL(piecePath(item), site.url).href })),
        },
      },
      breadcrumbJsonLd([["SwiftPieces", "/"], ["Components", "/components"]]),
    ],
  };
  return (
    <>
      <JsonLd data={structuredData} />
      <section className={cn("relative overflow-x-clip pb-12 sm:pb-[68px]", statementSection)}>
        <Container>
          <Reveal>
            <Statement
              quiet={
                <>
                  Buttons, inputs, sheets, charts, AI chat and Liquid Glass, one Swift file each,{" "}
                  <Link href="/docs/sounds" className="link-underline text-accent">
                    now in sound.
                  </Link>
                </>
              }
            >{`${items.length} free SwiftUI components.`}</Statement>
          </Reveal>
          <div className={statementGap}>
            <ShowcaseGrid items={items} bleed />
          </div>
        </Container>

      </section>
      <CTA />
    </>
  );
}
