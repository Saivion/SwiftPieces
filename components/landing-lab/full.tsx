import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Button, Arrow } from "@/components/ui/button";
import { MoreTiles, CloseTile } from "@/components/landing/tiles";
import { getRegistryIndex, getRegistryItem } from "@/lib/registry";
import { piecePath } from "@/lib/registry-paths";
import { categories, categoryTitle } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { Live as LiveC, Swift } from "./heroes";

/** A live piece with its preview still standing in until it mounts. */
function Live(props: { name: string; aspect?: string; className?: string }) {
  const item = getRegistryItem(props.name);
  return <LiveC {...props} still={item ? `/previews/${item.category}/${item.slug}/${item.slug}` : undefined} />;
}

/* The whole landing as bento: every section is one short title, one lead and a grid of tiles. Lab only. */

const h1 = "text-[30px] leading-[1.12] font-normal tracking-[-0.03em] text-balance sm:text-[40px] lg:text-[46px]";
const h2 = "text-[24px] leading-[1.2] font-normal tracking-[-0.025em] text-balance sm:text-[30px]";
const lead = "text-[15px] leading-[24px] text-pretty text-muted sm:text-[16px] sm:leading-[26px]";
const tName = "text-[15px] font-medium tracking-[-0.01em]";
const tBody = "text-[13.5px] leading-[21px] text-muted text-pretty";

function Tile({ children, cap, className, panel, href }: { children: ReactNode; cap?: ReactNode; className?: string; panel?: string; href?: string }) {
  const inner = (
    <>
      <div className={cn("panel lab-panel relative", panel)}>{children}</div>
      {cap ? <div className="px-3 pt-3 pb-1.5">{cap}</div> : null}
    </>
  );
  const cls = cn("tray lab-tray group flex flex-col", className);
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

function Head({ title, rest, text, link }: { title: string; rest?: string; text?: string; link?: { label: string; href: string } }) {
  return (
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className={cn(h2, "max-w-[640px]")}>{title} {rest ? <span className="text-muted">{rest}</span> : null}</h2>
        {text ? <p className={cn(lead, "mt-3 max-w-[520px]")}>{text}</p> : null}
      </div>
      {link ? <Link href={link.href} className="inline-flex shrink-0 items-center gap-1.5 text-[14px] text-muted hover:text-foreground">{link.label} <Arrow className="size-3.5" /></Link> : null}
    </div>
  );
}

const PieceCap = ({ name, api }: { name: string; api: string }) => (
  <div className="flex items-baseline justify-between gap-4"><p className={cn(tName, "shrink-0")}>{name}</p><Swift src={api} className="hidden min-w-0 truncate text-[11.5px] text-muted sm:block" /></div>
);

/* 1. Hero: the claim, then a bento of live pieces. */
function Hero({ count }: { count: number }) {
  return (
    <section className="pt-14 pb-10 sm:pt-20">
      <Container>
        <div className="mx-auto max-w-[720px] text-center">
          <h1 className={h1}>{count} SwiftUI pieces. <span className="text-muted">One file each.</span></h1>
          <p className={cn(lead, "mx-auto mt-4 max-w-[480px]")}>Free components with motion, haptics and accessibility built in. Copy a file, run the CLI or ask your agent.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button href="/components" size="sm">Browse components <Arrow /></Button>
            <Button href="/docs/installation" size="sm" variant="secondary">Install the CLI</Button>
          </div>
        </div>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[auto_auto]">
          <Tile className="sm:col-span-2 lg:row-span-2 lab-color" panel="flex-1" cap={<PieceCap name="Slide to Pay" api={'SlideToPay("Slide to pay", isComplete: $paid)'} />}>
            <Live name="SlideToPay" aspect="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[470px]" className="w-full" />
          </Tile>
          <Tile cap={<PieceCap name="Timer Dial" api="TimerDial(seconds:)" />}><Live name="TimerDial" aspect="aspect-[4/3]" className="w-full" /></Tile>
          <Tile cap={<PieceCap name="Reaction Toggle" api="ReactionToggle(isOn:)" />}><Live name="ReactionToggle" aspect="aspect-[4/3]" className="w-full" /></Tile>
          <Tile className="sm:col-span-2" cap={<PieceCap name="Scrub Chart" api="ScrubChart(series: [prices])" />}><Live name="ScrubChart" aspect="aspect-[2/1]" className="w-full" /></Tile>
        </div>
      </Container>
    </section>
  );
}

/* 2. What every piece has. */
function Craft({ lines }: { lines: number }) {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Head title="Every piece is finished." rest="Not a demo to rebuild." />
        <div className="grid gap-3 lg:grid-cols-3">
          <Tile cap={<><p className={tName}>One Swift file</p><p className={tBody}>Apple frameworks only. No package, no dependency, nothing to update.</p></>}>
            <div className="flex aspect-[4/3] flex-col justify-center gap-2 p-6">
              {[["SlideToPay.swift", `${lines} lines`], ["Your app", "drop it in"], ["Dependencies", "none"]].map(([a, b], i) => (
                <div key={a} className={cn("flex items-center justify-between rounded-[14px] px-4 py-3 text-[14px]", i === 0 ? "bg-foreground text-background" : "bg-surface")}>
                  <span className="font-medium">{a}</span><span className={i === 0 ? "opacity-70" : "text-muted"}>{b}</span>
                </div>
              ))}
            </div>
          </Tile>
          <Tile cap={<><p className={tName}>Motion, haptics, VoiceOver</p><p className={tBody}>Springs, sounds and haptics are in the file. So are Reduce Motion and Dynamic Type.</p></>}>
            <Live name="HoldToConfirm" aspect="aspect-[4/3]" className="w-full" />
          </Tile>
          <Tile cap={<><p className={tName}>iOS 17 to iOS 26</p><p className={tBody}>Real Liquid Glass on iOS 26, with a material fallback on older systems.</p></>}>
            <Live name="GlassSegments" aspect="aspect-[4/3]" className="w-full" />
          </Tile>
        </div>
      </Container>
    </section>
  );
}

/* 3. Three ways to add one. */
function Ways() {
  const mono = "font-mono text-[12.5px] leading-[21px]";
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Head title="Add it your way." rest="Copy, CLI or your agent." />
        <div className="grid gap-3 lg:grid-cols-3">
          <Tile cap={<><p className={tName}>Copy the file</p><p className={tBody}>Every page shows the whole source. Copy it into Xcode.</p></>}>
            <div className="flex aspect-[4/3] flex-col p-5">
              <div className="flex items-center justify-between"><span className="text-[13px] text-muted">SlideToPay.swift</span><span className="rounded-[11px] bg-foreground px-3 py-1.5 text-[12.5px] font-medium text-background">Copy</span></div>
              <pre className={cn(mono, "mt-4 overflow-hidden text-muted")}>{`public struct SlideToPay: View {
  @Binding var isComplete: Bool
  let title: String
  let action: () -> Void

  public var body: some View {
    track
      .overlay(alignment: .leading) {
        thumb.gesture(drag)
      }`}</pre>
            </div>
          </Tile>
          <Tile cap={<><p className={tName}>Run the CLI</p><p className={tBody}>One command from the folder with your .xcodeproj.</p></>}>
            <div className="flex aspect-[4/3] flex-col justify-center gap-3 p-5">
              <div className={cn(mono, "rounded-[16px] bg-[#141414] p-4 text-[#e8e8e4]")}>
                <p><span className="text-[#8a8a85]">$</span> npx swiftpieces add SlideToPay</p>
                <p className="mt-2 text-[#8a8a85]">Added Controls/SlideToPay.swift</p>
              </div>
            </div>
          </Tile>
          <Tile cap={<><p className={tName}>Ask your agent</p><p className={tBody}>Claude Code, Cursor and other MCP clients read the real source.</p></>}>
            <div className="flex aspect-[4/3] flex-col justify-center gap-2.5 p-5 text-[13.5px]">
              <p className="ml-auto max-w-[85%] rounded-[16px] rounded-br-[6px] bg-foreground px-3.5 py-2.5 text-background">Add a slide to pay button to checkout.</p>
              <p className="max-w-[90%] rounded-[16px] rounded-bl-[6px] bg-surface px-3.5 py-2.5">Added SlideToPay.swift from SwiftPieces and wired it to <span className="font-mono text-[12px]">pay()</span>.</p>
              <p className={cn(mono, "mt-1 truncate text-[11.5px] text-muted")}>claude mcp add swiftpieces https://swiftpieces.com/api/mcp</p>
            </div>
          </Tile>
        </div>
      </Container>
    </section>
  );
}

/* 4. The library by category: one live piece per tile and the count. */
const SHELF = ["CommitButton", "AmountField", "ParallaxCard", "StatusTimeline", "RingBreakdown", "RatingScrub", "StreamingReply"];
function Library({ count }: { count: number }) {
  const all = getRegistryIndex();
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <Head title="The library." rest={`${count} pieces in ${Object.keys(categories).length} categories.`} link={{ label: `See all ${count}`, href: "/components" }} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SHELF.map((name) => {
            const item = getRegistryItem(name);
            if (!item) return null;
            const n = all.filter((e) => e.category === item.category).length;
            return (
              <Tile key={name} href={piecePath(item)} cap={<div className="flex items-center justify-between"><p className={tName}>{categoryTitle(item.category)} <span className="text-subtle">{n}</span></p><span className="text-subtle transition-transform group-hover:translate-x-0.5">→</span></div>}>
                <Live name={name} aspect="aspect-square" className="w-full" />
              </Tile>
            );
          })}
          <Tile href="/components" panel="grid flex-1 place-items-center !bg-foreground text-background min-h-[160px]" cap={<p className={tName}>Browse all</p>}>
            <div className="text-center"><p className="text-[44px] leading-none font-normal tracking-[-0.04em]">{count}</p><p className="mt-2 text-[13px] opacity-70">pieces, free</p></div>
          </Tile>
        </div>
      </Container>
    </section>
  );
}

export function FullLanding() {
  const count = getRegistryIndex().length;
  let lines = 0;
  try { lines = require("node:fs").readFileSync(process.cwd() + "/registry/swift/controls/SlideToPay.swift", "utf8").trimEnd().split("\n").length; } catch {}
  return (
    <>
      <Hero count={count} />
      <Craft lines={lines} />
      <Ways />
      <Library count={count} />
      <MoreTiles />
      <CloseTile />
    </>
  );
}
