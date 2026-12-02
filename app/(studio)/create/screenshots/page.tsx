import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { ScreenshotStudioLoader } from "@/components/screenshots/studio-loader";
import { StudioShell } from "@/components/screenshots/studio-shell";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { proPlans } from "@/lib/pro-catalog";
import { pro, site } from "@/lib/site";
import store from "@/lib/apps/app-store.json";
import { INSPIRED_APPS, type StoreRef } from "@/lib/screenshots/templates";

/** The App Store listings the app-inspired templates name: read here, on the server, so the studio's bundle carries only these. */
const apps = store.apps as Record<string, { name: string; developer: string; icon: string; url: string; screenshots: Array<{ url: string }> }>;
const refs: Record<string, StoreRef> = Object.fromEntries(
  INSPIRED_APPS.filter((id) => apps[id]).map((id) => [id, { name: apps[id].name, developer: apps[id].developer, icon: apps[id].icon.replace("512x512bb", "88x88bb"), url: apps[id].url, shots: apps[id].screenshots.slice(0, 8).map((s) => s.url) }]),
);

const PATH = "/create/screenshots";
const description = "SwiftPieces Screenshot Studio makes App Store screenshots in your browser: drop in your screens, write a headline, pick a layout, and export portrait or landscape at the exact sizes App Store Connect asks for. Free to try; exporting comes with Pro or the Studio add-on. Nothing leaves your browser until you choose to save it to your account.";

export const metadata: Metadata = pageMetadata({
  title: "Screenshot Studio: App Store Screenshot Maker",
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
            { "@type": "WebApplication", "@id": `${site.url}${PATH}#app`, url: `${site.url}${PATH}`, name: "SwiftPieces Screenshot Studio", description, applicationCategory: "DesignApplication", operatingSystem: "Any (web browser)", browserRequirements: "Requires JavaScript", offers: [{ "@type": "Offer", name: "Free to try (every layout, piece and look)", price: "0", priceCurrency: "USD" }, { "@type": "Offer", name: "Screenshot Studio add-on (export every size, orientation and language; included with SwiftPieces Pro)", price: proPlans.tool.toFixed(2), priceCurrency: "USD", url: pro.create }], isPartOf: { "@id": WEBSITE_ID } },
            breadcrumbJsonLd([["SwiftPieces", "/"], ["Create", "/create"], ["Screenshot Studio", PATH]]),
          ],
        }}
      />
      <ScreenshotStudioLoader refs={refs}>
        <StudioShell />
      </ScreenshotStudioLoader>
    </>
  );
}
