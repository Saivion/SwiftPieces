import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { Arrow, Button } from "@/components/ui/button";
import { NewBadge } from "@/components/ui/new-badge";
import { EmberStage } from "@/components/visual/ember-stage";
import { PLAN_COVER } from "@/lib/plan-cover";
import { SectionHead } from "@/components/sections/feature-row";
import { proCatalog, proGames, proGamesPricingList, proPlans } from "@/lib/pro-catalog";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";
import { CreateTools } from "@/components/sections/create-tools";

function Check() {
  return <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-foreground" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

type Plan = { id: string; eyebrow: string; name: string; line: string; price: number; was?: number; items: string[]; cta: string; href: string; featured?: boolean; isNew?: boolean };

/** The same three plans, words and order as Pro's pricing (SwiftPiecesPro components/blocks/plans.tsx). */
function plans(): Plan[] {
  const both = proPlans.pro + proPlans.games;
  return [
    {
      id: "pro",
      eyebrow: "Build apps",
      name: "SwiftPieces Pro",
      line: "Screens, patterns and complete app templates.",
      price: proPlans.pro,
      items: [`${proCatalog.screens} screens and ${proCatalog.blocks} patterns`, `${proCatalog.templates} complete app templates`, "The Game UI screens, as they land", "Build Kit skills for your agent", "Every Create tool: Screenshot Studio, Playground", "Everything added to the Pro library"],
      cta: "Get SwiftPieces Pro",
      href: pro.pricing,
    },
    {
      id: "everything",
      eyebrow: "Best value",
      name: "Pro and Games",
      line: "Every app and every game, for one price.",
      price: proPlans.everything,
      was: both,
      items: ["Everything in Pro", "Everything in Games", "Both licenses on one account and one key", `Save $${both - proPlans.everything}`],
      cta: "Get Pro and Games",
      href: pro.pricing,
      featured: true,
    },
    {
      id: "games",
      eyebrow: "Build games",
      name: "SwiftPieces Games",
      line: "Complete iOS games in SwiftUI and Metal, and the engine they run on.",
      price: proPlans.games,
      items: [`${proGames.list.length} complete games: ${proGamesPricingList}`, `The engine: ${proGames.systems} modules and the shader pack`, "Game Center, StoreKit 2 and saves, wired", "Every game added later"],
      cta: "Get SwiftPieces Games",
      href: pro.gamesPricing,
      isNew: true,
    },
  ];
}

/**
 * Pricing on the free site: the three plans exactly as pro.swiftpieces.com shows them, Pro and Games
 * in the middle under a short band of the ember cover, the sides on glass. Checkout happens on Pro, so each button opens Pro's pricing.
 */
export function Plans({ className }: { className?: string }) {
  return (
    <section id="pricing" className={cn("relative scroll-mt-24 py-12 sm:py-[68px]", className)}>
      <Container>
        <SectionHead
          centered
          title="Pick apps, games, or both."
          body={`Pay once and keep everything, including what we add later. Own one already? The other is $${proPlans.upgrade}.`}
        />
        <Reveal className="grid gap-4 lg:grid-cols-3">
          {plans().map((p) => (
            <div key={p.id} className="glass isolate flex flex-col overflow-hidden rounded-[22px]">
              {/* Pro's cover, kept to a short band on the featured plan: the shader is a signature surface (lib/plan-cover.ts). */}
              {p.featured ? (
                <div className="grain-ink relative h-24 overflow-hidden">
                  <div aria-hidden className="absolute inset-0"><EmberStage seed={PLAN_COVER.seed} still={PLAN_COVER.still} /></div>
                  <p className="absolute bottom-5 left-5 text-[13px] font-medium text-foreground">{p.eyebrow}</p>
                </div>
              ) : null}
              <div className="flex flex-1 flex-col px-5 pt-6 pb-5">
                {p.featured ? null : <p className="mb-6 text-[13px] text-subtle">{p.eyebrow}</p>}
                <p className="flex items-center gap-2 text-[18px] leading-tight font-medium tracking-[-0.015em]">{p.name}{p.isNew ? <NewBadge /> : null}</p>
                <p className="mt-2 min-h-[40px] text-[14px] leading-5 text-muted">{p.line}</p>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="text-[34px] leading-none font-normal tracking-[-0.03em] tabular-nums">${p.price}</span>
                  {p.was ? <span className="text-[14px] text-subtle tabular-nums line-through decoration-1">${p.was}</span> : null}
                </p>
                <p className="mt-2 text-[13px] text-subtle">One-time purchase · Lifetime access</p>
                <ul className="mt-5 flex flex-col gap-2">
                  {p.items.map((v) => <li key={v} className="flex gap-2.5 text-[14px] leading-5"><Check /><span>{v}</span></li>)}
                </ul>
                <div className="mt-8 lg:mt-auto lg:pt-8">
                  <Button href={p.href} size="md" variant={p.featured ? "primary" : "secondary"} className="w-full">{p.cta} <Arrow /></Button>
                </div>
              </div>
            </div>
          ))}
        </Reveal>
        {/* The Create suite: included with Pro, or a $29 add-on each (Pro's CreateTools). */}
        <CreateTools className="mt-4" />
      </Container>
    </section>
  );
}
