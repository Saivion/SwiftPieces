import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { Button, Arrow } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { EmberStage } from "@/components/visual/ember-stage";
import { AgentWindow } from "@/components/landing/agent-window";
import { Band, Caption, LandingHead, Tile, Well } from "@/components/landing/frame";
import { body as bodyType, heading } from "@/components/landing/type";
import { getRegistryIndex, getRegistryItem, piecePath } from "@/lib/registry";
import { categories, categoryTitle } from "@/lib/categories";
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

export function AgentSection() {
  const lines = 514;
  return (
    <Band>
      <LandingHead
        title="Ask your agent for a piece."
        muted="It finds it and wires it in."
        body="The SwiftPieces MCP server lets Claude Code or Cursor search the library, install a piece and add it to your screen."
        action={{ label: "Set up the MCP server", href: "/docs/mcp" }}
      />
      <Reveal>
        <AgentWindow
          title="checkout-app · Claude Code"
          prompt="Add a slide to pay button to the checkout screen."
          calls={[
            { name: 'search_pieces("pay")', result: "Slide to Pay · Controls · iOS 17+" },
            { name: 'install_piece("SlideToPay")', result: `wrote SlideToPay.swift · ${lines} lines` },
          ]}
          diff={{ file: "CheckoutView.swift", before: "TotalRow(total)", added: 'SlideToPay("Slide to pay", isComplete: $paid) { pay() }' }}
          screen={
            <div className="flex h-full flex-col">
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
          }
        />
      </Reveal>
    </Band>
  );
}

/* ---------- Source code, not a package ---------- */

const TREE: [string, boolean][] = [["▾ Checkout", false], ["   CheckoutView.swift", false], ["   SlideToPay.swift", true], ["   Assets", false], ["▸ Profile", false]];

function CodeTile() {
  return (
    <Tile className="md:col-span-6">
      <Well className="min-h-[300px]">
        <div className="hidden w-[190px] shrink-0 border-r border-[var(--line)] px-2 py-3 sm:block">
          {TREE.map(([n, on]) => (
            <p key={n} className={cn("rounded-[8px] px-2.5 py-1 font-mono text-[11.5px] whitespace-pre", on ? "bg-background text-foreground" : "text-subtle")}>{n}</p>
          ))}
        </div>
        <div className={cn("min-w-0 flex-1 overflow-hidden px-5 py-4", mono)}>
          <p className="mb-1.5 text-subtle">SlideToPay.swift · 514 lines</p>
          <p><span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">public struct</span> SlideToPay: View {"{"}</p>
          <p className="pl-4"><span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">let</span> title: String</p>
          <p className="pl-4">@Binding <span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">var</span> isComplete: Bool</p>
          <p className="pl-4">@State <span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">private var</span> offset: CGFloat = 0</p>
          <p className="pl-4 text-subtle">// a haptic tick at each third</p>
          <p className="pl-4 text-subtle">// springs back if let go early</p>
          <p className="pl-4"><span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">public var</span> body: <span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">some</span> View {"{"} … {"}"}</p>
          <p>{"}"}</p>
        </div>
      </Well>
      <Caption title="One file, yours to edit." line="No package, no runtime. Read every line before you ship it." />
    </Tile>
  );
}

function CountTile() {
  const all = getRegistryIndex();
  const byCat = Object.keys(categories)
    .map((c) => ({ id: c, n: all.filter((e) => e.category === c).length }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n);
  return (
    <Tile href="/components" className="md:col-span-6">
      <Well className="min-h-[300px] items-center justify-center p-6">
        <div className="text-center">
          <p className="text-[72px] leading-none font-normal tracking-[-0.05em] sm:text-[88px]">{all.length}</p>
          <ul className="mx-auto mt-6 flex max-w-[480px] flex-wrap justify-center gap-2">
            {byCat.map((c) => (
              <li key={c.id} className="inline-flex h-[30px] items-center gap-2 rounded-[12px] border border-[var(--line-strong)] px-3 text-[13px]">
                {categoryTitle(c.id)} <span className="text-subtle">{c.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </Well>
      <Caption title={`${all.length} pieces in ${byCat.length} categories.`} line="iOS 17 and up. Try each one live on its page." />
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
        <Tile className="md:col-span-4">
          <Well className={cn("aspect-[4/3] flex-none flex-col items-center justify-center gap-1 px-5", stillGround)}>
            <p className={cn("w-full rounded-[10px] bg-surface-2 px-3 py-2 text-foreground ring-1 ring-[var(--line)]", mono)}>
              SlideToPay(&quot;Slide to pay&quot;,<br />&nbsp;&nbsp;isComplete: $paid)
            </p>
            <Still light={slideToPay("light")} dark={slideToPay("dark")} alt="Slide to Pay" className="block w-[78%]" />
          </Well>
          <Caption title="One line to use it." line="It binds to your own state." />
        </Tile>
        <Tile href={pageOf("RingBreakdown")} className="md:col-span-4">
          <Well className="aspect-[4/3] flex-none">
            {/* The light still whole, the dark one over it cut on a diagonal: one piece, both looks. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={piece("ring-breakdown", "light")} alt="Ring Breakdown in light and dark mode" loading="lazy" className="absolute inset-0 size-full bg-[#fff] object-contain" />
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={piece("ring-breakdown", "dark")} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full bg-[#1e1e1e] object-contain [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]" />
          </Well>
          <Caption title="Light and dark, built in." line="Every piece ships both looks." />
        </Tile>
        <Tile href={pageOf("TimerDial")} className="md:col-span-4">
          <Well className="aspect-[4/3] flex-none">
            <Still light={piece("timer-dial", "light")} dark={piece("timer-dial", "dark")} alt="Timer Dial" className="size-full object-contain" />
            <ul className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {["Motion", "Haptics", "VoiceOver"].map((p) => (
                <li key={p} className="inline-flex h-6 items-center rounded-[10px] bg-surface-2 px-2.5 text-[12px] ring-1 ring-[var(--line-strong)]">{p}</li>
              ))}
            </ul>
          </Well>
          <Caption title="Finished, not a demo." line="Every piece moves, taps back and reads aloud." />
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
            <span aria-hidden className="grid size-[72px] place-items-center rounded-[22px] bg-[#fff]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="" width={40} height={40} className="size-10 rounded-[30%]" />
            </span>
            <h2 className={cn(heading, "mx-auto mt-6 max-w-[640px] text-[#fff]")}>Start with one piece. <span className="text-[#fff]/70">It is free.</span></h2>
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
