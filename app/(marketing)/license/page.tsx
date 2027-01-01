import { ProsePage } from "@/components/ui/prose-page";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "License",
  description: "Free pieces are MIT + Commons Clause: use them in any app, including client work, but don't resell them. Pro is a per-developer commercial license.",
  path: "/license",
});
export default function LicensePage() {
  return (
    <ProsePage label="Legal" title="License." lead="Free pieces are MIT + Commons Clause. Pro is a single-developer commercial license. Both in plain English.">
      <h2>Free pieces</h2>
      <p>Every free piece is free for personal and commercial use as part of an application, website or product. Copy them, modify them, ship them in any number of products, including client work.</p>
      <p>You may not sell, sublicense, or redistribute the pieces themselves, whether alone, in a bundle, or as a ported version. That is the only restriction.</p>
      <p>The legal text is MIT + Commons Clause License Condition v1.0, in the <a href={`${site.github}/blob/develop/LICENSE`}>LICENSE</a> file of the public repository.</p>
      <h2>SwiftPieces Pro</h2>
      <p>SwiftPieces Pro is a one-time purchase and a per-developer license. It covers the person who holds it across unlimited personal and commercial apps, including client work, with lifetime access to the complete library and everything added to it later. SwiftPieces Games is sold the same way, as a one-time per-developer license.</p>
      <p>You cannot resell or redistribute the Pro pieces as a competing library, and you cannot share your license key with people who do not hold a license.</p>
      <h2>Third-party apps</h2>
      <p>These licenses cover SwiftPieces code only. They grant no rights to any app shown in the Playground, or to its name, icon, screenshots, trademarks or design, which belong to their developers. See <a href="/terms#third-party-apps">Terms</a>.</p>
      <h2>Teams</h2>
      <p>Each developer who installs or works with Pro pieces needs their own license. Contributors who only build, review or ship the app without touching the pieces themselves do not. For a team, <a href="https://pro.swiftpieces.com/pro#team">SwiftPieces Team</a> is $799 once for up to 10 developers, with Pro and Games for everyone on the team. One account buys it and invites the others.</p>
    </ProsePage>
  );
}
