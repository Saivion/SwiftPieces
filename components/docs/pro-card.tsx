import { Button, Arrow } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { EmberStage } from "@/components/visual/ember-stage";
import { pro } from "@/lib/site";

/**
 * Get Pro: SwiftPieces Pro's lockup, then the pitch and one button. The docs
 * show the library pitch; the playground passes its template's own title, copy and link, so both
 * places use the same card.
 */
export function ProCard({
  title = "Build the whole app with one library.",
  body = "Production-ready screens, whole flows, complete app templates, a Build Kit your agent follows and Pro remixing.",
  cta = { label: "Explore Pro", href: pro.home },
  seed = "docs",
}: { title?: string; body?: string; cta?: { label: string; href: string }; seed?: string }) {
  return (
    <div className="docs-glass overflow-hidden rounded-[22px] p-2">
      {/* SwiftPieces Pro's own lockup (Pro components/layout/pro-logo.tsx): Pro's mark on a small tile, the
          name in white and the Pro badge, on the Foundation Light shader (Saivion, 2026-12-16: the docs Explore Pro
          card keeps its shader), seeded per page so no two covers match. */}
      <div className="relative isolate flex h-24 items-center justify-center overflow-hidden rounded-[16px]">
        <EmberStage seed={`pro-card-${seed}`} />
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap text-[#fff] [text-shadow:0_1px_8px_rgb(0_0_0/0.25)]">
          <span className="grid size-[30px] place-items-center rounded-[9px] bg-[#fff] shadow-[0_0_0_0.5px_rgb(10_10_10/0.12),0_1px_2px_rgb(0_0_0/0.06)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a 96px brand mark shown at 20px, like the brand LogoMark */}
            <img src="/pro-logo-mark.png" alt="" aria-hidden width={20} height={20} className="size-[20px] object-cover" />
          </span>
          <span className="text-[15px] leading-none font-medium tracking-[-0.02em]">SwiftPieces</span>
          <ProBadge size="sm" />
        </span>
      </div>
      <div className="px-2 pt-3.5 pb-1.5">
        <p className="text-[15px] leading-snug font-medium tracking-[-0.01em] text-foreground">{title}</p>
        <p className="mt-1.5 text-[13px] leading-[20px] text-muted">{body}</p>
        <Button href={cta.href} size="sm" className="mt-4 w-full">{cta.label} <Arrow className="size-3.5" /></Button>
      </div>
    </div>
  );
}
