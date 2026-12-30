import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { Button, Arrow } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { EmberStage } from "@/components/visual/ember-stage";
import { FoundationLight } from "@/components/visual/foundation-light";
import { PreviewFrame } from "@/components/previews/frame";
import { PiecePreview } from "@/components/previews";
import { Parallax, Tilt } from "@/components/sections/stage";
import { AgentScene, type AgentPiece, type AgentScreen, type AgentVariant } from "@/components/landing/agent-scene";
import { Band, Caption, LandingHead, Tile, Well } from "@/components/landing/frame";
import { body as bodyType, heading } from "@/components/landing/type";
import { getRegistryIndex, getRegistryItem, piecePath } from "@/lib/registry";
import { categories } from "@/lib/categories";
import { featuredGames, proCatalog, proGames } from "@/lib/pro-catalog";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";

/*
 * The Free landing's sections in the frame system shared with pro.swiftpieces.com (Saivion, 2026-12-15:
 * "apply same changes we agreed on to the Free landing"): the agent at work, the source bento, three
 * steps, the Pro and Games pair and the close on Foundation Light.
 */

/** A still in both themes: the light file in light mode, the dark one otherwise. */
function Still({ light, dark, alt, className }: { light: string; dark: string; alt: string; className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={light} alt={alt} loading="lazy" decoding="async" className={cn("hidden [html.light_&]:block", className)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={dark} alt="" aria-hidden loading="lazy" decoding="async" className={cn("[html.light_&]:hidden", className)} />
    </>
  );
}

const piece = (slug: string, t: "light" | "dark") => `/landing/pieces/${slug}-${t}.webp`;
const slideToPay = (t: "light" | "dark") => `/previews/controls/slide-to-pay/slide-to-pay-${t}.webp`;
/** The ground Slide to Pay's preview stills were captured on (warm paper in light, ink in dark). */
const stillGround = "bg-[#f4f2ee] [html:not(.light)_&]:bg-[#111]";
/** A piece's page, by registry name. */
const pageOf = (name: string) => { const i = getRegistryItem(name); return i ? piecePath(i) : "/components"; };
const mono = "font-mono text-[12px] leading-[1.8]";

/* ---------- Ask your agent ---------- */

function Skeleton({ w, className }: { w: string; className?: string }) {
  return <i className={cn("block h-2 rounded-full bg-foreground/[0.08]", className)} style={{ width: w }} />;
}

export function AgentSection({ variant = "C", screen = 1, piece = "amount" }: { variant?: AgentVariant; screen?: AgentScreen; piece?: AgentPiece } = {}) {
  return (
    <Band>
      <LandingHead
        title="Ask your agent for a piece."
        muted="It finds it and wires it in."
        body="The SwiftPieces MCP server lets Claude Code or Cursor search the library, install a piece and add it to your screen."
        action={{ label: "Set up the MCP server", href: "/docs/mcp" }}
      />
      <Reveal>
        <AgentScene variant={variant} screen={screen} piece={piece} />
      </Reveal>
    </Band>
  );
}

/* ---------- Three steps ---------- */

const STEPS: { n: string; title: string; line: ReactNode; piece: string; href: string }[] = [
  { n: "1", title: "Pick a piece", line: "Play with each one live.", piece: "ReactionToggle", href: "/components" },
  { n: "2", title: "Add it", line: "npx swiftpieces add thought-orb", piece: "ThoughtOrb", href: "/docs/installation" },
  { n: "3", title: "Ship it", line: "It is your code now.", piece: "TaskRow", href: "/docs/installation" },
];

function Steps() {
  return (
    <Band>
      <LandingHead title="Get started in three steps." muted="No account needed." body="Free under MIT + Commons Clause. Use it in any app." />
      {/* Clear glass (2026-12-16): the step's number and words on the page, then its piece live in a
          tray-and-well card (no old stills). */}
      <Reveal className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <Tilt key={s.n} href={s.href} className="group flex flex-col gap-3 text-foreground">
            <div className="flex items-center gap-3 px-1">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-fill text-[11px] text-muted tabular-nums">{s.n}</span>
              <div className="min-w-0">
                <p className="text-[14px] font-medium tracking-[-0.01em]">{s.title}</p>
                <p className="text-[12.5px] text-subtle">{s.line}</p>
              </div>
            </div>
            <div className="tray-card aspect-[4/3] overflow-hidden">
              <PreviewFrame aspect="" tone="clear" className="size-full rounded-none">
                {/* The piece drifts with the pointer inside its well, as the agent scene's window does. */}
                <Parallax depth={12} className="absolute inset-0">
                  <PiecePreview name={s.piece} />
                </Parallax>
              </PreviewFrame>
            </div>
          </Tilt>
        ))}
      </Reveal>
    </Band>
  );
}

/* ---------- Pro and Games ---------- */

/** Same three simulator captures as Pro, using the docs assets in both themes. */
function GamePhones() {
  return (
    <div className="flex size-full items-center justify-center gap-[2%] [container-type:inline-size]">
      {featuredGames.map((game, i) => (
        <div key={game.id} className={cn("relative rounded-[15%/7%] border-[0.45cqw] border-foreground bg-background p-[0.6%]", i === 1 ? "w-[28%] -translate-y-[2%]" : "w-[24%] translate-y-[8%]")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized simulator captures */}
          <img src={`/pro-games/${game.id}.webp`} alt={game.title + " gameplay"} width={720} height={1565} loading="lazy" decoding="async" className="block w-full rounded-[12.6%/5.7%]" />
          <span aria-hidden className="absolute top-[3%] left-1/2 h-[4.5%] w-[29%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      ))}
    </div>
  );
}

function MorePair() {
  const pair = [
    {
      key: "apps",
      visual: <Still light="/landing/more/shop-app-well-light.webp" dark="/landing/more/shop-app-well-dark.webp" alt="The Atelier shop app template from SwiftPieces Pro" className="size-full object-cover" />,
      badge: <ProBadge size="sm" />,
      title: "Building an app?",
      line: `${proCatalog.screens} screens, ${proCatalog.flows.total} flows and ${proCatalog.templates} app templates as Xcode projects.`,
      cta: { label: "Explore Pro", href: pro.home },
    },
    {
      key: "games",
      visual: <GamePhones />,
      badge: <ProBadge tone="games" label="Games" size="sm" />,
      title: "Building a game?",
      line: `${proGames.list.length} finished iOS games in SwiftUI and Metal, with the full source.`,
      cta: { label: "See Games", href: pro.games },
    },
  ];
  return (
    <Band>
      <LandingHead title="When you need more." muted="Whole apps and games." body="Pro and Games are one-time purchases on pro.swiftpieces.com." />
      <Reveal className="grid gap-3 md:grid-cols-2">
        {pair.map((p) => (
          <Tile key={p.key}>
            <Well className="aspect-[600/420] flex-none">
              {/* Slightly larger than the well so drifting never shows its edge. */}
              <Parallax depth={-12} className="size-full scale-[1.06]">
                {p.visual}
              </Parallax>
            </Well>
            <div className="flex flex-1 flex-wrap items-end justify-between gap-4 px-6 pt-5 pb-6">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[17px] font-medium tracking-[-0.01em]">{p.title} {p.badge}</p>
                <p className="mt-1 max-w-[42ch] text-[14px] leading-[21px] text-muted">{p.line}</p>
              </div>
              <Button href={p.cta.href} size="sm" className="shrink-0">{p.cta.label} <Arrow /></Button>
            </div>
          </Tile>
        ))}
      </Reveal>
    </Band>
  );
}

/* ---------- Close ---------- */

/** The close: one band on Foundation Light, moving slowly, flush to the content edges, ink type over it
 * (Clear glass, 2026-12-16): the ink primary and a glass secondary. */
function CloseBand() {
  return (
    <section className="relative pt-20 sm:pt-[104px]">
      <Container>
        <Reveal>
          <div className="grain-ink relative isolate flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-[28px] px-6 py-16 text-center">
            <EmberStage seed="landing-close" move />
            <h2 className={cn(heading, "mx-auto max-w-[640px]")}>Start with one piece. <span className="text-subtle">It is free.</span></h2>
            <p className={cn("mx-auto mt-3 max-w-[520px]", bodyType)}>Copy it, change it, ship it.</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <Button href="/components">Browse components <Arrow /></Button>
              <Button href={pro.home} variant="secondary">Explore Pro <Arrow /></Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export { Steps, MorePair, CloseBand };
export { SourceBento } from "@/components/landing/source-bento";
