import { Hero } from "@/components/landing/hero";
import { LandingFrame } from "@/components/landing/frame";
import { AgentSection, CloseBand, MorePair, SourceBento, Steps } from "@/components/landing/sections";
import { SponsorStrip } from "@/components/sections/sponsors";
import { getSponsorsFrom } from "@/lib/sponsors";
import { JsonLd } from "@/components/seo/json-ld";
import { ORG_ID, pageMetadata, SOFTWARE_ID, WEBSITE_ID } from "@/lib/seo";
import { site } from "@/lib/site";
import { getRegistryIndex } from "@/lib/registry";

export const metadata = pageMetadata({ title: site.title, description: site.description, path: "/", absoluteTitle: true });

const count = getRegistryIndex().length;

/**
 * Who publishes the site and what the library is, for search
 * results and AI answers. Only facts the page shows: the name, the logo, the GitHub and X profiles
 * in the footer, and the library's license and baseline. No FAQ: the page shows no questions. No ratings: the
 * site has none to report.
 */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": WEBSITE_ID, name: site.name, alternateName: "SwiftPieces", url: site.url, description: site.description, publisher: { "@id": ORG_ID } },
    { "@type": "Organization", "@id": ORG_ID, name: site.name, alternateName: "SwiftPieces", url: site.url, logo: `${site.url}/logo.png`, sameAs: [site.github, site.twitter] },
    // The free library as a product: price 0, no rating (the site has none to report).
    {
      "@type": "SoftwareApplication",
      "@id": SOFTWARE_ID,
      name: site.name,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "iOS 17 or later",
      description: site.description,
      url: site.url,
      installUrl: `${site.url}/docs/installation`,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", url: site.url, price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
      license: `${site.url}/license`,
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${site.url}/#library`,
      name: `${site.name} free SwiftUI component library`,
      description: `${count} free SwiftUI components for iOS: one self-contained Swift file each, Apple frameworks only, installed by copy-paste, the swiftpieces CLI or an MCP server.`,
      url: `${site.url}/components`,
      codeRepository: site.github,
      programmingLanguage: { "@type": "ComputerLanguage", name: "Swift" },
      runtimePlatform: "iOS 17+",
      license: `${site.url}/license`,
      isAccessibleForFree: true,
      targetProduct: { "@id": SOFTWARE_ID },
      publisher: { "@id": ORG_ID },
    },
  ],
};

/**
 * The hero shows the visit count, which only a render inside the Worker can produce: pages are
 * prerendered during the Cloudflare build, where Worker secrets do not exist.
 *
 * This was 60 seconds so that count appeared quickly. The cost was hidden and large: Next emits
 * the remaining window as `s-maxage`, so the homepage was advertising a cache lifetime counting
 * down from 60 and production was measured serving `s-maxage=2`. Nothing could hold it. Five
 * minutes gives the edge something worth caching while still picking the count up promptly, and
 * the count itself is streamed in a Suspense boundary so a slow call never holds the document.
 */
export const revalidate = 300;

/**
 * The landing page in the frame shared with pro.swiftpieces.com (Saivion's Grid pick, 2026-12-15):
 * the claim over a wall of whole pieces, the agent adding a piece, the source bento, three steps, Pro
 * and Games, and the close on Foundation Light. Pricing lives only on pro.swiftpieces.com.
 */
export default async function HomePage() {
  // Gold sponsors only; the strip renders nothing until there is one.
  const gold = await getSponsorsFrom("gold");
  return (
    <>
      <JsonLd data={structuredData} />
      <LandingFrame>
        <Hero />
        <SponsorStrip sponsors={gold} />
        <AgentSection />
        <SourceBento />
        <Steps />
        <MorePair />
        <CloseBand />
      </LandingFrame>
    </>
  );
}
