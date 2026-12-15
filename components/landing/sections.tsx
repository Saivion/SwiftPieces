import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { Button, Arrow } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { EmberStage } from "@/components/visual/ember-stage";
import { FoundationLight } from "@/components/visual/foundation-light";
import { TileShader } from "@/components/landing/tile-shader";
import { Band, Caption, LandingHead, Tile, Well } from "@/components/landing/frame";
import { body as bodyType, heading } from "@/components/landing/type";
import { getRegistryIndex, getRegistryItem, piecePath } from "@/lib/registry";
import { categories } from "@/lib/categories";
import { proCatalog, proGames } from "@/lib/pro-catalog";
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

/** One turn of the chat: the person's asks on the right in a bubble, the agent's answers as plain text. */
function Turn({ me, children }: { me?: boolean; children: ReactNode }) {
  return me ? (
    <p className="ml-auto max-w-[78%] rounded-[16px_16px_4px_16px] bg-background px-3.5 py-2.5 text-[14px] leading-[21px]">{children}</p>
  ) : (
    <div className="flex max-w-[92%] gap-3">
      <i className="mt-0.5 size-6 shrink-0 rounded-[8px] bg-foreground" />
      <p className="text-[14px] leading-[22px] text-foreground/85">{children}</p>
    </div>
  );
}

/**
 * The agent at work, as a conversation and nothing else (Saivion, 2026-12-15: "remove the MCP commands,
 * just stick to the chat itself"): a chat window and the simulator's phone floating on Foundation Light.
 * Decoration only; the words around it say what happens.
 */
function AgentScene() {
  return (
    <div aria-hidden className="landing-tile relative overflow-hidden rounded-[22px]">
      <FoundationLight seed="landing-agent" mode="move" />
      <div className="relative flex min-h-[560px] items-end justify-center gap-10 px-4 pt-10 sm:px-10 lg:justify-between lg:px-14">
        {/* The chat */}
        <div className="flex w-full max-w-[560px] flex-col self-stretch overflow-hidden rounded-t-[18px] bg-surface shadow-[0_0_0_1px_var(--line)]">
          <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-[var(--line)] px-4">
            {[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-foreground/[0.12]" />)}
            <span className="mx-auto truncate text-[12.5px] text-muted">checkout-app</span>
            <span className="w-[42px]" />
          </div>
          <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
            <Turn me>Add a slide to pay button to the checkout screen.</Turn>
            <Turn>Added Slide to Pay under the total on the checkout screen. It is one Swift file in your project now, bound to your paid state.</Turn>
            <Turn me>Can it say Hold to pay and tick as it fills?</Turn>
            <Turn>Done. The label reads Hold to pay, with a haptic tick at each third. Let go early and it springs back.</Turn>
          </div>
          <div className="mx-5 mb-5 flex h-[46px] shrink-0 items-center justify-between rounded-[14px] border border-[var(--line)] pr-2 pl-4 text-[13.5px] text-subtle">
            Ask for anything…
            <span className="size-[30px] rounded-[12px] bg-foreground" />
          </div>
        </div>
        {/* The simulator's phone, rising out of the tile's bottom edge */}
        <div className="hidden h-[500px] w-[250px] shrink-0 translate-y-10 flex-col overflow-hidden rounded-[44px] border-[8px] border-[#141414] bg-surface-2 px-3.5 pt-11 pb-14 md:flex lg:mr-10">
          <p className="mb-3 text-center text-[13px] font-semibold">Checkout</p>
          <div className="flex flex-col gap-2.5">
            {["70%", "52%", "64%"].map((w) => (
              <div key={w} className="flex items-center gap-2.5 rounded-[12px] bg-background p-2.5">
                <i className="size-8 shrink-0 rounded-[10px] bg-foreground/[0.08]" />
                <div className="flex flex-1 flex-col gap-1.5"><Skeleton w={w} /><Skeleton w="36%" /></div>
              </div>
            ))}
          </div>
          <div className={cn("mt-auto overflow-hidden rounded-[14px]", stillGround)}>
            <Still light={slideToPay("light")} dark={slideToPay("dark")} alt="" className="block w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgentSection() {
  return (
    <Band>
      <LandingHead
        title="Ask your agent for a piece."
        muted="It finds it and wires it in."
        body="The SwiftPieces MCP server lets Claude Code or Cursor search the library, install a piece and add it to your screen."
        action={{ label: "Set up the MCP server", href: "/docs/mcp" }}
      />
      <Reveal>
        <AgentScene />
      </Reveal>
    </Band>
  );
}

/* ---------- Source code, not a package ---------- */

/*
 * The source bento, in the MobileShaders way (Saivion, 2026-12-15): words at the top left of each tile,
 * the visual under them and off the edge, some tiles on live shaders. Not Foundation Light again: the
 * three companions in tile-shader.tsx (contour lines, a dither, a dot screen), each echoing a mark of
 * the gutter grid. Shader tiles are ink in both themes, so their type is white.
 */

/** A tile's words at its top left. `onInk` for the shader tiles. */
function TileText({ title, line, onInk }: { title: ReactNode; line: ReactNode; onInk?: boolean }) {
  return (
    <div className="relative z-10 max-w-[300px] px-6 pt-6">
      <p className={cn("text-[15px] font-medium tracking-[-0.01em]", onInk && "text-[#fff]")}>{title}</p>
      <p className={cn("mt-1 text-[14px] leading-[21px] text-pretty", onInk ? "text-[#fff]/65" : "text-muted")}>{line}</p>
    </div>
  );
}

const TREE: [string, boolean][] = [["▾ Checkout", false], ["   CheckoutView.swift", false], ["   SlideToPay.swift", true], ["   Assets", false], ["▸ Profile", false]];
const kw = "text-[#c4b5fd]";

function CodeTile() {
  return (
    <Tile className="min-h-[400px] bg-[#120b0c] md:col-span-8">
      <TileShader mode="contour" seed={3} />
      <div className="relative flex flex-1 flex-col lg:flex-row">
        <TileText onInk title="One file, yours to edit." line="No package, no runtime. Read every line before you ship it." />
        {/* An editor window, off the tile's bottom and right edges */}
        <div className="relative mt-6 ml-6 flex flex-1 overflow-hidden rounded-tl-[14px] bg-[#0c0c0c]/90 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md lg:mt-16 lg:ml-0">
          <div className="hidden w-[170px] shrink-0 border-r border-[#fff]/10 px-2 py-3 sm:block">
            {TREE.map(([n, on]) => (
              <p key={n} className={cn("rounded-[8px] px-2.5 py-1 font-mono text-[11.5px] whitespace-pre", on ? "bg-[#fff]/10 text-[#fff]" : "text-[#fff]/45")}>{n}</p>
            ))}
          </div>
          <div className={cn("min-w-0 flex-1 overflow-hidden px-5 py-4", mono)}>
            <p className="mb-1.5 text-[#fff]/45">SlideToPay.swift · 514 lines</p>
            <p><span className={kw}>public struct</span> SlideToPay: View {"{"}</p>
            <p className="pl-4"><span className={kw}>let</span> title: String</p>
            <p className="pl-4">@Binding <span className={kw}>var</span> isComplete: Bool</p>
            <p className="pl-4">@State <span className={kw}>private var</span> offset: CGFloat = 0</p>
            <p className="pl-4 text-[#fff]/45">// a haptic tick at each third</p>
            <p className="pl-4 text-[#fff]/45">// springs back if let go early</p>
            <p className="pl-4"><span className={kw}>public var</span> body: <span className={kw}>some</span> View {"{"} … {"}"}</p>
            <p>{"}"}</p>
          </div>
        </div>
      </div>
    </Tile>
  );
}

function CountTile() {
  const all = getRegistryIndex();
  const cats = Object.keys(categories).filter((c) => all.some((e) => e.category === c)).length;
  return (
    <Tile href="/components" className="min-h-[400px] bg-[#120b0c] md:col-span-4">
      <TileShader mode="dither" seed={7} />
      <TileText onInk title="The whole library, free." line="iOS 17 and up. Try each one live on its page." />
      <div className="relative mt-auto flex items-baseline gap-3 px-6 pb-6 text-[#fff]">
        <span className="text-[72px] leading-none tracking-[-0.05em]">{all.length}</span>
        <span className="text-[14px] text-[#fff]/65">pieces in {cats} categories</span>
      </div>
    </Tile>
  );
}

function SourceBento() {
  return (
    <Band>
      <LandingHead title="Source code, not a package." muted="Yours to read and change." body="Every piece is one Swift file in your project. Nothing to update, nothing to lock you in." />
      <Reveal className="grid gap-3 md:grid-cols-12">
        <CodeTile />
        <CountTile />
        <Tile className="min-h-[340px] md:col-span-4">
          <TileText title="One line to use it." line="It binds to your own state." />
          <div className="mt-auto px-6 pt-5">
            <p className={cn("rounded-[10px] bg-surface-2 px-3 py-2 text-foreground ring-1 ring-[var(--line)]", mono)}>
              SlideToPay(&quot;Slide to pay&quot;,<br />&nbsp;&nbsp;isComplete: $paid)
            </p>
          </div>
          <div className={cn("mx-6 mt-3 flex justify-center overflow-hidden rounded-t-[14px]", stillGround)}>
            <Still light={slideToPay("light")} dark={slideToPay("dark")} alt="Slide to Pay" className="block w-[86%]" />
          </div>
        </Tile>
        <Tile href={pageOf("RingBreakdown")} className="min-h-[340px] md:col-span-4">
          <TileText title="Light and dark, built in." line="Every piece ships both looks." />
          <div className="relative mx-6 mt-auto aspect-[16/10] overflow-hidden rounded-t-[14px]">
            {/* The light still whole, the dark one over it cut on a diagonal: one piece, both looks. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={piece("ring-breakdown", "light")} alt="Ring Breakdown in light and dark mode" loading="lazy" className="absolute inset-0 size-full bg-[#fff] object-contain" />
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={piece("ring-breakdown", "dark")} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full bg-[#1e1e1e] object-contain [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]" />
          </div>
        </Tile>
        <Tile href={pageOf("TimerDial")} className="min-h-[340px] bg-[#120b0c] md:col-span-4">
          <TileShader mode="halftone" seed={11} />
          <TileText onInk title="Finished, not a demo." line="Every piece moves, taps back and reads aloud." />
          <ul className="relative mt-auto flex flex-wrap gap-1.5 px-6 pb-6">
            {["Motion", "Haptics", "VoiceOver", "Dynamic Type"].map((p) => (
              <li key={p} className="inline-flex h-7 items-center rounded-[12px] bg-[#000]/45 px-3 text-[12.5px] text-[#fff] ring-1 ring-[#fff]/15 backdrop-blur-md">{p}</li>
            ))}
          </ul>
        </Tile>
      </Reveal>
    </Band>
  );
}

/* ---------- Three steps ---------- */

const STEPS: { n: string; title: string; line: ReactNode; slug: string; href: string }[] = [
  { n: "1", title: "Pick a piece", line: "Play with each one live.", slug: "reaction-toggle", href: "/components" },
  { n: "2", title: "Add it", line: <code className="font-mono text-[12.5px]">npx swiftpieces add Name</code>, slug: "liquid-switch", href: "/docs/installation" },
  { n: "3", title: "Ship it", line: "It is your code now.", slug: "status-timeline", href: "/docs/installation" },
];

function Steps() {
  return (
    <Band>
      <LandingHead title="Get started in three steps." muted="No account needed." body="Free under MIT + Commons Clause. Use it in any app." />
      <Reveal className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s) => (
          <Tile key={s.n} href={s.href}>
            <div className="flex items-center gap-3.5 px-5 pt-5 pb-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-[12px] border border-[var(--line-strong)] text-[13px]">{s.n}</span>
              <div className="min-w-0">
                <p className="text-[15px] font-medium tracking-[-0.01em]">{s.title}</p>
                <p className="mt-0.5 text-[13.5px] text-muted">{s.line}</p>
              </div>
            </div>
            <Well className="mb-2 aspect-[4/3] flex-none">
              <Still light={piece(s.slug, "light")} dark={piece(s.slug, "dark")} alt="" className="size-full object-contain" />
            </Well>
          </Tile>
        ))}
      </Reveal>
    </Band>
  );
}

/* ---------- Pro and Games ---------- */

/**
 * Which template and game the pair shows. The stills (public/landing/more/<id>-well-light|dark.webp)
 * are the same wells pro.swiftpieces.com shows in its own pair, captured from Pro's home: three
 * template phones on a plain ground, and three Drift game screens.
 */
function MorePair() {
  const pair = [
    {
      key: "apps",
      id: "shop-app",
      alt: "The Atelier shop app template from SwiftPieces Pro",
      badge: <ProBadge size="sm" />,
      title: "Building an app?",
      line: `${proCatalog.screens} screens, ${proCatalog.flows.total} flows and ${proCatalog.templates} app templates as Xcode projects.`,
      cta: { label: "Explore Pro", href: pro.home },
    },
    {
      key: "games",
      id: "drift",
      alt: "Drift, a SwiftPieces game: the rally, a tutorial and the reward screen",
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
              <Still light={`/landing/more/${p.id}-well-light.webp`} dark={`/landing/more/${p.id}-well-dark.webp`} alt={p.alt} className="size-full object-cover" />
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

/** The close: one band on Foundation Light, moving slowly, flush to the content edges, white type over it. */
function CloseBand() {
  return (
    <section className="relative py-12 sm:py-[68px]">
      <Container>
        <Reveal>
          <div className="landing-tile grain-ink relative isolate flex min-h-[420px] flex-col items-center justify-center overflow-hidden rounded-[22px] px-6 py-20 text-center text-[#fff] sm:min-h-[480px]">
            <EmberStage seed="landing-close" move />
            <h2 className={cn(heading, "mx-auto max-w-[640px] text-[#fff]")}>Start with one piece. <span className="text-[#fff]/70">It is free.</span></h2>
            <p className={cn("mx-auto mt-3 max-w-[520px]", bodyType, "text-[#fff]/85")}>Copy it, change it, ship it.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/components" className="inline-flex h-[38px] items-center gap-2 rounded-[16px] bg-[#fff] px-4 text-[13.5px] font-medium text-[#141414] transition-colors hover:bg-[#fff]/90">Browse components <Arrow /></Link>
              <a href={pro.home} className="inline-flex h-[38px] items-center gap-2 px-2 text-[13.5px] font-semibold text-[#fff]">Explore Pro <Arrow /></a>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export { SourceBento, Steps, MorePair, CloseBand };
