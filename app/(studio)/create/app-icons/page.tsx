import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { IconStudioLoader } from "@/components/icon-studio/studio-loader";
import { IconStudioShell } from "@/components/icon-studio/studio-shell";
import { breadcrumbJsonLd, pageMetadata, WEBSITE_ID } from "@/lib/seo";
import { proPlans } from "@/lib/pro-catalog";
import { pro, site } from "@/lib/site";
import { iconStudioOpen } from "@/lib/icon-studio/release";

const PATH = "/create/app-icons";
const description = "SwiftPieces App Icon Studio turns your logo into a Liquid Glass app icon in your browser: add your logo, a letter or a symbol, pick one of twelve finished styles and a colour, then check Light, Dark, Clear and Tinted on a Home Screen and export an Icon Composer .icon for Xcode. Free to try, with a free 1024 px PNG; Xcode files come with Pro or the App Icon Studio add-on.";

// Private until finalized (lib/icon-studio/release.ts): never indexed, and a 404 outside `next dev`.
export const metadata: Metadata = {
  ...pageMetadata({ title: "App Icon Studio: Liquid Glass App Icon Maker", description, path: PATH }),
  robots: { index: false, follow: false },
};

/**
 * App Icon Studio: the third tool of Create. The whole window, like Screenshot Studio: the studio
 * runs in the browser and keeps the icon on the device.
 */
export default function AppIconStudioPage() {
  if (!iconStudioOpen) notFound();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebApplication", "@id": `${site.url}${PATH}#app`, url: `${site.url}${PATH}`, name: "SwiftPieces App Icon Studio", description, applicationCategory: "DesignApplication", operatingSystem: "Any (web browser)", browserRequirements: "Requires JavaScript and WebGL2", offers: [{ "@type": "Offer", name: "Free to try (every style, colour and preview, and a 1024 px PNG)", price: "0", priceCurrency: "USD" }, { "@type": "Offer", name: "App Icon Studio add-on (Icon Composer .icon, asset catalog and every appearance as a PNG; included with SwiftPieces Pro)", price: proPlans.tool.toFixed(2), priceCurrency: "USD", url: pro.create }], isPartOf: { "@id": WEBSITE_ID } },
            breadcrumbJsonLd([["SwiftPieces", "/"], ["Create", "/create"], ["App Icon Studio", PATH]]),
          ],
        }}
      />
      <IconStudioLoader>
        <IconStudioShell />
      </IconStudioLoader>
    </>
  );
}
