import { Container } from "@/components/ui/container";
// Off with the eyebrow in ProHero until its replacement lands, as on the home hero.
// import { Eyebrow } from "@/components/ui/badge";
import { Button, Arrow } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { SectionHead, Tags, Glyph, band, cardTitle, heroTitle, sectionTitle, sectionBody } from "@/components/sections/feature-row";
import { CountUp } from "@/components/ui/stat";
import { FoundationLight } from "@/components/visual/foundation-light";
import { Reveal, RevealGroup, RevealItem } from "@/components/effects/reveal";
import { cn } from "@/lib/cn";
import { pro } from "@/lib/site";
import { namesWithMore, proCatalog, proCountsLabel, proGames, proPlans, remixingPoint } from "@/lib/pro-catalog";
import { getRegistryIndex } from "@/lib/registry";

// Marketing copy only. Counts and names come from lib/pro-catalog.ts, the one hand-maintained copy of Pro's catalog.
const buy = pro.buy;
const { screens, templates, buildKit } = proCatalog;
/** The free count, read from the registry so it never drifts when pieces are added or removed. */
const freeCount = getRegistryIndex().length;
// No prices on Free: pricing lives on Pro, so the secondary CTAs say "View pricing" and go there.
// The hero is the exception: its secondary CTA sends people into the Pro library instead.
const pricing = pro.pricing;

type Kind = "screen" | "flow" | "template";
const catalog: { name: string; kind: Kind; cat: string }[] = [
  { name: "Wallet", kind: "screen", cat: "Finance" },
  { name: "Onboarding", kind: "screen", cat: "Onboarding" },
  { name: "Subscription App", kind: "template", cat: "Commerce" },
  { name: "Chat", kind: "screen", cat: "AI" },
  { name: "Now Playing", kind: "screen", cat: "Media" },
  { name: "Meditation App", kind: "template", cat: "Health" },
  { name: "Paywall", kind: "screen", cat: "Commerce" },
  { name: "Book A Stay", kind: "flow", cat: "Travel" },
  { name: "Dashboard", kind: "screen", cat: "Productivity" },
  { name: "Finance App", kind: "template", cat: "Finance" },
  { name: "Voice Mode", kind: "screen", cat: "AI" },
  { name: "Cook Tonight's Dinner", kind: "flow", cat: "Meal planner" },
  { name: "Breathe", kind: "screen", cat: "Health" },
  { name: "First Run", kind: "flow", cat: "Weather" },
  { name: "AI Assistant", kind: "template", cat: "AI" },
  { name: "Discover", kind: "screen", cat: "Travel" },
  { name: "Travel App", kind: "template", cat: "Travel" },
];

const kindLabel: Record<Kind, string> = { screen: "Screen", flow: "Flow", template: "Template" };

/* ---------- Hero ---------- */

/** The quiet second action beside a primary pill: words and an arrow that nudges, as on the landing. */
const quietLink = "group inline-flex h-9 items-center gap-2 px-2 text-[13.5px] font-medium text-foreground";

/** A fact as a fill chip (brand `.chip`, Clear glass): 30px at a 12px squircle, Text 2. */
const chip = "chip";

export function ProHero() {
  const facts = [`${screens} screens`, `${proCatalog.blocks} patterns`, `${proCatalog.flows.total} flows`, `${templates} app templates`, `${buildKit.total}-item Build Kit`, "Pro remixing", "Swift source, no runtime"];
  return (
    <section className="relative pt-14 pb-12 sm:pt-20">
      <Container className="flex flex-col items-center text-center">
        {/* Clear glass (2026-12-16, the C10-FreePro boards): two outline chips, the claim in two tones, the ink
            primary beside a glass secondary, and the facts as fill chips. */}
        <Reveal priority>
          <div className="flex items-center justify-center gap-1.5">
            <ProBadge label="SwiftPieces Pro" size="sm" />
            <ProBadge label="SwiftPieces Games" tone="games" size="sm" />
          </div>
        </Reveal>
        <Reveal priority delay={0.1}>
          <h1 className={cn("mt-5 max-w-[640px]", heroTitle)}>
            Every flow a featured app needs. <span className="text-subtle">Screens, flows and complete app templates in SwiftUI, with a Build Kit for your coding agent.</span>
          </h1>
        </Reveal>
        <Reveal priority delay={0.2} className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button href={buy}>Start building <Arrow /></Button>
          <Button href={pro.library} variant="secondary">Browse the library <Arrow /></Button>
        </Reveal>
        <Reveal priority delay={0.3}>
          <ul className="mt-9 flex flex-wrap items-center justify-center gap-2">
            {facts.map((f) => <li key={f} className={chip}>{f}</li>)}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}

/* ---------- Gallery ---------- */

/** Abstract phone mock so the gallery reads as a product wall without shipping Pro previews in Free. Greys only, so it never competes with the grounds it sits on. */
function Mock({ kind, i }: { kind: Kind; i: number }) {
  const bar = "rounded-full bg-foreground/[.10]";
  const rows = kind === "screen" ? 5 : 6;
  return (
    <div className="relative mx-auto h-[150px] w-[76px] rounded-[14px] border-2 border-foreground bg-background p-2">
      <div className="mx-auto mb-2 h-1 w-6 rounded-full bg-foreground/[.12]" />
      {kind === "screen" ? <div className="mb-2 h-9 rounded-[8px] bg-foreground/[.16]" /> : null}
      <div className="space-y-1.5">
        {Array.from({ length: rows }, (_, r) => <div key={r} className={cn(bar, "h-1.5")} style={{ width: `${[92, 64, 78, 50, 84, 40][(r + i) % 6]}%` }} />)}
      </div>
      {kind === "template" ? <div className="absolute inset-x-2 bottom-2 flex h-5 items-center justify-around rounded-full bg-foreground/[.10]">{[0, 1, 2, 3].map((d) => <span key={d} className={cn("size-1.5 rounded-full", d === 1 ? "bg-foreground/60" : "bg-foreground/25")} />)}</div> : null}
    </div>
  );
}

/** A flow as the gallery draws it: three phones of a journey in a row, each with its step number. */
function FlowMock({ i }: { i: number }) {
  return (
    <div className="flex items-start justify-center gap-2">
      {[1, Math.max(2, 4 + (i % 3)), 9 + (i % 4)].map((n, k) => (
        <div key={k} className="flex flex-col items-center gap-1.5" style={{ transform: `translateY(${k * -6}px)` }}>
          <div className="origin-top scale-[0.82]"><Mock kind={k === 1 ? "screen" : "flow"} i={i + k} /></div>
          <span className="-mt-6 rounded-[7px] bg-foreground px-1.5 py-px text-[10.5px] font-medium tabular-nums text-background">{String(n).padStart(2, "0")}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * One gallery card, Clear glass tray + well: the mock rising out of the well's foot, its name (15/500) and
 * kind (13, Text 3) on the tray under it. "Open in Pro" shows on the well on hover as a glass chip.
 */
function Tile({ item, i }: { item: (typeof catalog)[number]; i: number }) {
  return (
    <a href={buy} className="group flex w-[286px] shrink-0 flex-col rounded-[28px] bg-surface p-2">
      <div className="relative h-[204px] overflow-hidden rounded-[20px] bg-surface-2">
        <div className="absolute inset-x-0 top-[30px] origin-top scale-[1.12] transition-transform duration-500 ease-out group-hover:-translate-y-1">{item.kind === "flow" ? <FlowMock i={i} /> : <Mock kind={item.kind} i={i} />}</div>
        <span className="glass absolute right-3 bottom-3 inline-flex h-7 items-center gap-1.5 rounded-[11px] px-2.5 text-[11.5px] font-medium whitespace-nowrap text-foreground opacity-0 transition-opacity duration-300 group-hover:opacity-100">Open in Pro <Arrow className="size-3" /></span>
      </div>
      <div className="px-3 pt-3.5 pb-2.5">
        <p className="truncate text-[15px]">{item.name}</p>
        <p className="mt-0.5 text-[13px] text-subtle">{kindLabel[item.kind]} · {item.cat}</p>
      </div>
    </a>
  );
}

export function ProGallery() {
  const a = catalog.slice(0, 9);
  const b = catalog.slice(9);
  const tabs: { label: string; n: string }[] = [
    { label: "Screens", n: String(screens) }, { label: "Flows", n: String(proCatalog.flows.total) }, { label: "Templates", n: String(templates) },
  ];
  return (
    <section className="relative">
      {/* Two rows of library cards drifting in opposite directions inside the content edges; hover pauses them. */}
      <Container>
        <div className="marquee-pause space-y-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
          {/* pr-4 keeps the gap after the last card so the -50% loop lands exactly on the copy. */}
          <div className="marquee flex w-max gap-4 pr-4" style={{ ["--marquee-duration" as string]: "70s" }}>
            {[...a, ...a].map((item, i) => <Tile key={`${item.name}-${i}`} item={item} i={i % a.length} />)}
          </div>
          <div className="marquee marquee-reverse flex w-max gap-4 pr-4" style={{ ["--marquee-duration" as string]: "80s" }}>
            {[...b, ...b].map((item, i) => <Tile key={`${item.name}-${i}`} item={item} i={(i % b.length) + a.length} />)}
          </div>
        </div>
      </Container>
      <Container>
        <Reveal className="mt-6 flex justify-center">
          <div className="fill-track inline-flex gap-0.5 rounded-[14px] p-[3px]">
            {tabs.map((t, i) => (
              <a key={t.label} href={buy} className={cn("inline-flex h-7 items-center gap-1.5 rounded-[11px] px-3 text-[13px] transition-colors duration-200", i === 0 ? "lens" : "text-muted hover:text-foreground")}>
                {t.label} <span className="tabular-nums">{t.n}</span>
              </a>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ---------- What you get ---------- */

export function WhatYouGet() {
  const items = [
    { value: screens, label: "Screens", detail: `${namesWithMore(proCatalog.screenExamples, 3)}.` },
    { value: proCatalog.flows.total, label: "Flows", detail: "Whole journeys, from first run to settings." },
    { value: templates, label: "App templates", detail: "Complete Xcode apps you rename and ship." },
    { value: proCatalog.buildKit.total, label: "Build Kit items", detail: "Styles, briefs and recipes your agent follows." },
    { value: proCatalog.remixing.apps, label: "Apps to remix", detail: "Every Playground app, remixed with AI." },
  ];
  return (
    <section className={band}>
      <Container>
        <SectionHead centered title={<>What you get. <span className="text-subtle">Finished, not mockups.</span></>} />
        {/* Count tiles: tray-and-well, the count at the top, the name and line at the foot. No shader. */}
        <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" stagger={0.08}>
          {items.map((s) => (
            <RevealItem key={s.label}>
              <a href={buy} className="tray-card group flex h-[220px] flex-col p-[22px] text-foreground">
                <CountUp value={s.value} className="text-[56px] leading-none font-normal tracking-[-0.04em] tabular-nums" />
                <p className="mt-auto text-[15px] font-medium tracking-[-0.01em]">{s.label}</p>
                <p className="mt-1 text-[13px] leading-[19px] text-pretty text-muted">{s.detail}</p>
              </a>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}

/* ---------- Free vs Pro ---------- */

function Check({ strong }: { strong?: boolean }) {
  return <svg aria-hidden viewBox="0 0 16 16" className={cn("ai mt-[3px] size-3.5 shrink-0", strong ? "text-foreground" : "text-subtle")} fill="none" stroke="currentColor" strokeWidth="1.75"><path className="ai-check" pathLength={1} d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/**
 * Comparison card, Clear glass (the C10-FreePro board): a glass card with its tag and outline chip, a
 * 20/400 title, a short body, ink-ticked points and a text link with an arrow. The three sit edge to edge
 * under the Free strip, their outer corners 24 and the joins 8, so they read as one set.
 */
function PlanCard({ tag, title, body, points, cta, href = buy, badge, tone = "pro", corners = "" }: { tag: string; title: string; body: string; points: string[]; cta: string; href?: string; badge?: string; tone?: "pro" | "games" | "addon"; corners?: string }) {
  return (
    <div className={cn("glass relative flex min-h-[330px] flex-col rounded-[8px] p-[22px]", corners)}>
      <div className="flex h-6 items-center justify-between">
        <span className="text-[13px] text-subtle">{tag}</span>
        {badge ? <ProBadge label={badge} tone={tone} size="sm" /> : null}
      </div>
      <h3 className={cn("mt-5", cardTitle)}>{title}</h3>
      <p className="mt-1.5 max-w-md text-[13.5px] leading-[20px] text-pretty text-muted">{body}</p>
      <ul className="mt-4 mb-6 flex flex-col gap-2.5">
        {points.map((pt) => <li key={pt} className="flex gap-2.5 text-[13.5px] leading-[19px] text-muted"><Check strong />{pt}</li>)}
      </ul>
      <a href={href} className="group mt-auto inline-flex items-center gap-1.5 text-[13.5px] font-medium text-foreground">{cta}<Arrow className="size-3.5" /></a>
    </div>
  );
}

/** The free library as one strip in a tray-and-well card: what it is, its promises as fill chips. */
function FreeStrip() {
  const points = ["MIT + Commons Clause, forever", "Single-file pieces", "CLI, MCP or copy-paste"];
  return (
    <div className="tray-card flex flex-col gap-4 rounded-b-[12px] px-[22px] py-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
      <div className="min-w-0">
        <span className="text-[13px] text-muted">Free library</span>
        <p className="mt-1 text-[17px] leading-tight tracking-[-0.01em]"><span className="font-medium">A curated taste.</span> <span className="text-subtle">{freeCount} animated pieces, free to ship.</span></p>
      </div>
      <ul className="flex flex-wrap items-center gap-2">
        {points.map((pt) => <li key={pt} className="chip">{pt}</li>)}
      </ul>
    </div>
  );
}

export function Compare() {
  return (
    <section className={band}>
      <Container>
        <SectionHead
          centered
          title="Free to start, Pro to finish."
          body="The libraries are plain SwiftUI in your project, and the creative tools run in your browser, so you can mix them freely."
        />
        <Reveal className="flex flex-col gap-2">
          <FreeStrip />
          <div className="grid gap-2 lg:grid-cols-3">
            <PlanCard corners="lg:rounded-bl-[24px]" tag="SwiftPieces Pro" title="The complete library." body="Screens, flows and full app templates, with a Build Kit for your agent." points={[proCountsLabel, remixingPoint, "Full SwiftUI source that lives in your project", "Lifetime access, everything added later included"]} cta="Get SwiftPieces Pro" badge="Pro" />
            <PlanCard tag="SwiftPieces Games" title="Complete games." body="Finished iOS games in SwiftUI and Metal, and the engine they run on." points={[`${proGames.list.length} complete games, new ones included`, "Real levels, Game Center and a StoreKit shop", "Full Xcode projects you rename and ship", "Lifetime access, every new game included"]} cta="Get SwiftPieces Games" href={pro.gamesPricing} badge="Games" tone="games" />
            {/* The Create suite as Pro lib/product.ts sells it: Pro includes every tool; without Pro, the
                Creative Suite add-on is every tool, later ones too (comingTools). No price, as on the other cards. */}
            <PlanCard corners="lg:rounded-br-[24px] max-lg:rounded-b-[24px]" tag="Creative Suite" title="Every creative tool." body="The tools around your app, from App Store screenshots to remixes, in the browser." points={["Screenshot Studio, App Icon Studio and the Playground today", "Shader Lab and Motion Lab as they land", "Screenshot Studio exports in every size and language", "Included with Pro, or an add-on of its own for life"]} cta="See the Creative Suite" href={pro.create} badge="Add-on" tone="addon" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ---------- Preview the quality ---------- */

export function TryFirst() {
  // The library by kind, not three hand-picked items (2026-12-02, Saivion: "more generic since we have a
  // variety of screens, flows, templates etc."). Counts come from lib/pro-catalog.ts.
  const { flows } = proCatalog;
  const cards = [
    { title: "Screens", body: `${namesWithMore(proCatalog.screenExamples, 4)}, finished and live on their own pages.`, kind: "screen" as Kind, more: "Browse screens", href: pro.screens },
    { title: "Flows", body: `From first run to settings: ${flows.onboarding} onboarding, ${flows.core} core and ${flows.account} settings flows.`, kind: "flow" as Kind, more: "Browse flows", href: pro.flows },
    { title: "App templates", body: "Whole apps you rename and ship: finance, AI assistant, travel, journal and more.", kind: "template" as Kind, more: "Browse templates", href: pro.templates },
  ];
  // The rest of the library, each with its own public pages too.
  const more = [
    { label: "Patterns", n: proCatalog.blocks, href: pro.patterns },
    { label: "Build Kit", n: buildKit.total, href: pro.kit },
    { label: "Brand presets", n: proCatalog.presets.total, href: pro.templates },
    { label: "Games", n: proGames.list.length, href: pro.games },
  ];
  return (
    <section className={band}>
      <Container>
        <SectionHead
          centered
          title="See the whole library first."
          body="Every screen, flow, template, pattern and game has its own public page with a live preview."
        />
        <RevealGroup className="grid gap-4 lg:grid-cols-3" stagger={0.1}>
          {cards.map((c, i) => (
            <RevealItem key={c.title} className="h-full">
              {/* Clear glass tray + well: the device rising out of the well's foot, the words on the tray. */}
              <a href={c.href} className="group flex h-full flex-col rounded-[28px] bg-surface p-2 text-foreground" aria-label={`${c.title} in SwiftPieces Pro`}>
                <div className="relative h-[250px] overflow-hidden rounded-[20px] bg-surface-2">
                  {c.kind === "flow" ? (
                    <div className="absolute inset-x-0 top-8 origin-top scale-[1.4] transition-transform duration-500 ease-out group-hover:-translate-y-1">
                      <FlowMock i={i + 2} />
                    </div>
                  ) : c.kind === "template" ? (
                    <div className="absolute inset-x-0 top-8 origin-top scale-[1.7] transition-transform duration-500 ease-out group-hover:-translate-y-1">
                      <div className="relative mx-auto h-[150px] w-[76px]">
                        {[
                          { x: -44, y: 0, s: 1, z: 1, kind: "screen" as Kind, i: 1 },
                          { x: 44, y: 0, s: 1, z: 2, kind: "template" as Kind, i: i + 3 },
                        ].map((p) => (
                          <div key={p.x} className="absolute inset-0" style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, zIndex: p.z }}>
                            <Mock kind={p.kind} i={p.i} />
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-x-0 top-8 origin-top scale-[1.9] transition-transform duration-500 ease-out group-hover:-translate-y-1">
                      <Mock kind={c.kind} i={i + 3} />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col px-3.5 pt-5 pb-3.5">
                  <h3 className="text-[17px] tracking-[-0.01em]">{c.title}</h3>
                  <p className="mt-1.5 max-w-md text-[13.5px] leading-[20px] text-pretty text-muted">{c.body}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-8 text-[13px] text-subtle transition-colors group-hover:text-foreground">{c.more} <Arrow className="size-3.5" /></span>
                </div>
              </a>
            </RevealItem>
          ))}
        </RevealGroup>
        <Reveal className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="mr-2 text-[13px] text-subtle">Also in the library</span>
          {more.map((m) => (
            <a key={m.label} href={m.href} className={cn(chip, "gap-1.5 transition-colors duration-200 hover:text-foreground")}>
              {m.label} <span className="tabular-nums">{m.n}</span>
            </a>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}

/* ---------- FAQ copy ---------- */

export const proFaqs = [
  { q: "Does Pro change anything about the free library?", a: "No. The free pieces stay MIT + Commons Clause and maintained on GitHub. Pro is the complete library that builds on them, and it is what pays for the free work." },
  { q: "How does installation work?", a: "Screens install the same way as the free pieces: the CLI or the MCP server writes Swift files into your project, or you copy them by hand. Templates are complete Xcode projects you download from their page, with a guide from download to a running, renamed app. Nothing is linked at runtime." },
  { q: "Can I ship Pro pieces in client and App Store apps?", a: "Yes. A per-developer license covers unlimited personal and commercial apps, including client work. Reselling or redistributing the pieces as a competing library, or sharing your key, is what it excludes." },
  { q: "Is there a subscription or are there tiers?", a: `No subscription. There are two products, each one payment with lifetime access to everything added later: SwiftPieces Pro for apps ($${proPlans.pro}) and SwiftPieces Games for games ($${proPlans.games}). Both together are $${proPlans.everything}, and an owner of one adds the other for $${proPlans.upgrade}. Files already in your projects are yours regardless.` },
  { q: "Do the Create tools come with Pro?", a: `Yes. Pro includes every creative tool on swiftpieces.com, Screenshot Studio and the Playground today and every tool added later, and so do Pro and Games and Team. Without Pro, each tool is a $${proPlans.tool} add-on, or $${proPlans.suite} for the Creative Suite, one payment, for life. Every tool stays free to try; exporting from Screenshot Studio comes with Pro or its add-on.` },
  { q: "Does it work with my coding agent?", a: "Yes. Connect Claude Code, Cursor or Xcode to the Pro MCP server with your license key, and your agent searches the library and installs the real screen instead of inventing a lookalike." },
  { q: "What are the requirements?", a: "An iOS 17 deployment target as the floor, with Xcode 16 for pieces and screens and Xcode 26 to open the app templates. Liquid Glass pieces use the real material on iOS 26 and fall back gracefully below it. Apple frameworks only, nothing third-party." },
];

/* ---------- Closing summary ---------- */

/**
 * The close is a summary, not a slogan: the promise and the action on a panel (no price: that lives on
 * Pro), what the purchase contains as six panels beside it, all in one tray, the shape of the offer on
 * pro.swiftpieces.com.
 */
/** The offer card. Used to close the Pro page and, with `id="pro"`, as the landing page's Pro block. */
export function ProCTA({ className }: { className?: string }) {
  // The same six parts, in the same order, as the offer card on pro.swiftpieces.com.
  const included = [
    { n: screens, label: "Screens", note: namesWithMore(proCatalog.screenExamples, 3), href: pro.screens },
    { n: proCatalog.flows.total, label: "Flows", note: `${proCatalog.flows.onboarding} onboarding, ${proCatalog.flows.core} core journeys and ${proCatalog.flows.account} settings`, href: `${pro.library}/flows` },
    { n: templates, label: "App Templates", note: "Complete Xcode projects you download and ship", href: pro.templates },
    { n: proCatalog.buildKit.total, label: "Build Kit Items", note: `${buildKit.styles} styles, ${buildKit.briefs} briefs, ${buildKit.recipes} recipes and ${buildKit.tools} tools`, href: pro.kit },
    { n: proCatalog.presets.total, label: "Brand Presets", note: `${proCatalog.presets.families} design families, each a one-tap restyle`, href: pro.templates },
    { n: proCatalog.remixing.saves, label: "Remix Saves", note: `All ${proCatalog.remixing.apps} Playground apps, remixed with AI`, href: "/apps" },
  ];
  const promises = ["Unlimited apps, commercial use included", "Everything added later included", "No subscription, nothing expires"];
  return (
    <section id="pro" className={cn("relative pt-12 pb-24 sm:pt-[68px] sm:pb-[136px]", className)}>
      <Container>
        <Reveal className="tray grid gap-2 lg:grid-cols-[5fr_7fr]">
          <div className="panel grain-ink relative isolate flex flex-col p-7 md:p-10">
            {/* Foundation Light, as on Pro's closing card; ink type on top (.grain-ink, app/globals.css). */}
            <FoundationLight seed="pro-offer" className="-z-10" />
            <Tags tags={[{ label: "One purchase", icon: <Glyph.tag /> }]} className="mb-5" />
            <h2 className={cn("max-w-md", sectionTitle)}>One Payment. Lifetime Access.</h2>
            <p className={cn("mt-4 max-w-md", sectionBody)}>The complete library as Swift you keep, with Pro remixing in the Playground.</p>
            <ul className="mt-8 flex flex-col gap-3 border-t border-[var(--line)] pt-6">
              {promises.map((p) => <li key={p} className="flex gap-2.5 text-[14px] leading-snug text-foreground"><Check strong />{p}</li>)}
            </ul>
            {/* Pinned to the bottom of the panel, level with the end of the included panels beside it. */}
            <div className="mt-10 flex flex-wrap items-center gap-2.5 lg:mt-auto lg:pt-10">
              <Button href={pricing}>View pricing <Arrow /></Button>
              <a href={pro.library} className={quietLink}>Browse the library <Arrow /></a>
            </div>
          </div>
          {/* Everything it includes, as six panels in the same tray: label, count, one line. */}
          <div className="flex flex-col">
            <div className="flex items-baseline justify-between gap-4 px-4 pt-4 pb-4 sm:px-5 lg:pt-5">
              <p className="text-[13px] font-medium text-foreground">Everything included</p>
              <p className="hidden text-[13px] text-subtle sm:block">One price for all of it</p>
            </div>
            <ul className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
              {included.map((row) => (
                <li key={row.label}>
                  <a href={row.href} className="group flex h-full min-h-[184px] flex-col rounded-[20px] bg-surface-2 p-5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/40 sm:min-h-[208px] sm:p-6">
                    <span className="flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-muted transition-colors group-hover:text-foreground">
                      {row.label}
                      <svg aria-hidden viewBox="0 0 16 16" className="ml-auto size-3.5 text-subtle opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M5 11l6-6M6 5h5v5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    <span className="mt-auto pt-8 text-[40px] leading-none font-normal tracking-[-0.045em] tabular-nums sm:text-[52px]">{row.n}</span>
                    {/* Held to its clamp's height, so the counts line up across a row whatever each note's length. */}
                    <span className="mt-2.5 line-clamp-3 min-h-[57px] text-[13px] leading-[19px] text-pretty text-subtle sm:line-clamp-2 sm:min-h-[38px]">{row.note}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
