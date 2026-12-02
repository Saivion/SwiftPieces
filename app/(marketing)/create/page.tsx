import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { CreateTools, tools } from "@/components/create/tools";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { site } from "@/lib/site";

const PATH = "/create";
const description = "SwiftPieces Create is a set of free browser tools for SwiftUI apps: make App Store screenshots in Screenshot Studio, remix real app screens in the Playground, and build one theme for every screen in Styles.";

export const metadata: Metadata = pageMetadata({
  title: "Create: Free Tools for SwiftUI and iOS Apps",
  description,
  path: PATH,
});

/** Create: every tool on one screen. Static. */
export default function CreatePage() {
  const open = tools.filter((t) => t.href);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "CollectionPage", url: `${site.url}${PATH}`, name: "SwiftPieces Create", description, isPartOf: { "@id": WEBSITE_ID } },
            { "@type": "ItemList", itemListElement: open.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, description: t.line, url: t.href!.startsWith("http") ? t.href : `${site.url}${t.href}` })) },
            breadcrumbJsonLd([["SwiftPieces", "/"], ["Create", PATH]]),
          ],
        }}
      />
      <CreateTools />
    </>
  );
}
