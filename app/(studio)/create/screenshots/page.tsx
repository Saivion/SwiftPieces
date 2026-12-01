import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { ScreenshotStudioLoader } from "@/components/screenshots/studio-loader";
import { StudioShell } from "@/components/screenshots/studio-shell";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { site } from "@/lib/site";

const PATH = "/create/screenshots";
const description = "SwiftPieces Screenshot Studio makes App Store screenshots in your browser: drop in your screens, write a headline, pick a layout, and export at the exact sizes App Store Connect asks for. Free to use, and nothing is uploaded.";

export const metadata: Metadata = pageMetadata({
  title: "Screenshot Studio: Free App Store Screenshot Maker",
  description,
  path: PATH,
});

/**
 * Screenshot Studio: the second tool of Create. The whole window, like Styles: the studio runs in
 * the browser and keeps the set on the device.
 */
export default function ScreenshotStudioPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebApplication", "@id": `${site.url}${PATH}#app`, url: `${site.url}${PATH}`, name: "SwiftPieces Screenshot Studio", description, applicationCategory: "DesignApplication", operatingSystem: "Any (web browser)", browserRequirements: "Requires JavaScript", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, isPartOf: { "@id": WEBSITE_ID } },
            breadcrumbJsonLd([["SwiftPieces", "/"], ["Create", "/create"], ["Screenshot Studio", PATH]]),
          ],
        }}
      />
      <ScreenshotStudioLoader>
        <StudioShell />
      </ScreenshotStudioLoader>
    </>
  );
}
