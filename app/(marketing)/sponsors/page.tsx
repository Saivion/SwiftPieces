import type { Metadata } from "next";
import { SponsorHero, SponsorTiers, SponsorWall, SponsorUse, sponsorFaqs } from "@/components/sections/sponsors";
import { Questions } from "@/components/sections/questions";
import { band } from "@/components/sections/feature-row";
import { getSponsors } from "@/lib/sponsors";
import { pageMetadata } from "@/lib/seo";
import { LandingFrame } from "@/components/landing/frame";

// Sponsorship funds the free, open-source library only; Pro is a product and is never sponsored.
// Same page rhythm as /pro, shorter: the ask, the tiers, who already sponsors, where it goes.
export const metadata: Metadata = pageMetadata({
  title: "Sponsor SwiftPieces",
  description: "Sponsor the free SwiftUI library. Monthly tiers for individuals and companies, with your logo on the homepage, the docs and the README.",
  path: "/sponsors",
  // The title already names the site, so no " — SwiftPieces" suffix.
  absoluteTitle: true,
});

// The sponsor list and reach numbers are read live, then held for an hour.
export const revalidate = 3600;

export default async function SponsorsPage() {
  const sponsors = await getSponsors();
  return (
    <LandingFrame className="pro-page">
      <SponsorHero />
      <SponsorTiers sponsors={sponsors} />
      <SponsorWall sponsors={sponsors} />
      <SponsorUse />
      {/* Stacked and centred with the same closing gap, as the FAQ that ends /pro. */}
      <Questions items={sponsorFaqs} spacing={`${band} pb-24 sm:pb-32`} stacked title="Questions before you sponsor" body="How sponsorship works, what each tier gets and how it relates to Pro." />
    </LandingFrame>
  );
}
