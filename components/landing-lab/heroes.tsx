"use client";
import { useEffect, useState, type ReactNode } from "react";
import { PreviewFrame } from "@/components/previews/frame";
import { PiecePreview } from "@/components/previews";
import { Button, Arrow } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/cn";
import { Light } from "./light";

export const COUNT = 120;
const title = "text-[28px] leading-[1.15] font-normal tracking-[-0.025em] text-balance sm:text-[34px] lg:text-[40px] lg:tracking-[-0.03em]";
const lead = "text-[15px] leading-[24px] text-pretty text-muted sm:text-[16px] sm:leading-[26px]";
const code = "font-mono text-[12.5px] leading-[20px]";

/** Swift that reads in one glance: type in ink, strings in red, the rest muted. */
export function Swift({ src, className }: { src: string; className?: string }) {
  const parts = src.split(/("[^"]*")/g);
  return (
    <code className={cn(code, "whitespace-pre", className)}>
      {parts.map((p, i) => (p.startsWith('"') ? <span key={i} className="lab-str text-[#e5251b]">{p}</span> : <span key={i}>{p.split(/(\.[a-zA-Z]+|\$[a-zA-Z]+|\{|\})/g).map((q, j) => (/^[.${}]/.test(q) ? <span key={j} className="text-muted">{q}</span> : q))}</span>))}
    </code>
  );
}

function Actions({ center }: { center?: boolean }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", center && "justify-center")}>
      <Button href="/components" size="sm">Browse components <Arrow /></Button>
      <Button href="/docs/installation" size="sm" variant="secondary">Install the CLI</Button>
    </div>
  );
}

export function Live({ name, className, aspect = "aspect-square", still }: { name: string; className?: string; aspect?: string; still?: string }) {
  const ph = still ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${still}-light.webp`} alt="" className="hidden size-full object-contain [html.light_&]:block" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${still}-dark.webp`} alt="" className="size-full object-contain [html.light_&]:hidden" />
    </>
  ) : undefined;
  return (
    <PreviewFrame aspect={aspect} placeholder={ph} className={cn("rounded-none [--pv-bg:var(--surface-2)]", className)}>
      <PiecePreview name={name} />
    </PreviewFrame>
  );
}

const Tray = ({ children, className, panel }: { children: ReactNode; className?: string; panel?: string }) => (
  <div className={cn("tray lab-tray", className)}><div className={cn("panel lab-panel", panel)}>{children}</div></div>
);

/* H1 Touch: one piece, big, the aura under your thumb is the brand light. */
export function HeroTouch() {
  return (
    <section className="pt-16 pb-10 sm:pt-24">
      <Container className="text-center">
        <h1 className={cn(title, "mx-auto max-w-[620px]")}>{COUNT} SwiftUI pieces. <span className="text-muted">One file each.</span></h1>
        <p className={cn(lead, "mx-auto mt-4 max-w-[470px]")}>Free components with motion, haptics and accessibility built in. Copy a file, run the CLI or ask your agent.</p>
        <div className="mt-7"><Actions center /></div>
        <Tray className="mx-auto mt-12 max-w-[980px]" panel="grid gap-0 sm:grid-cols-[1.2fr_1fr]">
          <Live name="SlideToPay" aspect="aspect-[5/4]" className="lab-color w-full" />
          <div className="flex flex-col justify-center gap-4 border-t border-[var(--line)] p-7 text-left sm:border-t-0 sm:border-l">
            <p className="text-[13px] text-subtle">Controls · Slide to Pay</p>
            <Swift src={'SlideToPay("Slide to pay",\n  isComplete: $paid) {\n    checkout()\n}'} />
            <p className="text-[14px] leading-[22px] text-muted">A soft aura gathers under your thumb and floods the track at the end. Success haptic, VoiceOver button, Reduce Motion fallback.</p>
            <p className="text-[13px] text-subtle">1 Swift file · iOS 17+ · MIT + Commons Clause</p>
          </div>
        </Tray>
      </Container>
    </section>
  );
}

/* H2 Live shelf: five pieces side by side, each doing its job, each with its line of API. */
const SHELF = [
  { name: "TimerDial", t: "Timer Dial", api: "TimerDial(seconds: $s, isRunning: $on)" },
  { name: "ReactionToggle", t: "Reaction Toggle", api: "ReactionToggle(isOn: $liked, count: 128)" },
  { name: "SlideToPay", t: "Slide to Pay", api: 'SlideToPay("Slide to pay", isComplete: $paid)' },
  { name: "FanStack", t: "Fan Stack", api: "FanStack(names: friends)" },
  { name: "ScrubChart", t: "Scrub Chart", api: "ScrubChart(series: [prices])" },
];
export function HeroShelf() {
  const [on, set] = useState(2);
  useEffect(() => { const t = setInterval(() => set((v) => (v + 1) % SHELF.length), 2600); return () => clearInterval(t); }, []);
  return (
    <section className="pt-16 pb-10 sm:pt-24">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h1 className={cn(title, "max-w-[620px]")}>{COUNT} SwiftUI pieces. <span className="text-muted">One file each.</span></h1>
            <p className={cn(lead, "mt-4 max-w-[470px]")}>Free components with motion, haptics and accessibility built in. Copy a file, run the CLI or ask your agent.</p>
          </div>
          <Actions />
        </div>
      </Container>
      <div className="mt-12 overflow-x-auto px-[max(16px,calc((100vw-1240px)/2))] [scrollbar-width:none]">
        <div className="flex gap-3 lg:grid lg:grid-cols-5">
          {SHELF.map((s, j) => (
            <div key={s.name} onMouseEnter={() => set(j)} className={cn("tray lab-tray w-[260px] shrink-0 lg:w-auto", j === on && "lab-color")}>
              <div className="panel lab-panel"><Live name={s.name} /></div>
              <div className="px-3 pt-3 pb-2">
                <p className="text-[14px]">{s.t}</p>
                <Swift src={s.api} className="mt-1 block truncate text-[11.5px] text-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* H3 One line, one piece: the API on the left, the running piece on the right, taking turns. */
const LINES = [
  { name: "SlideToPay", src: 'SlideToPay("Slide to pay", isComplete: $paid) { checkout() }' },
  { name: "TimerDial", src: "TimerDial(seconds: $seconds, isRunning: $running)" },
  { name: "AmountField", src: 'AmountField("Send", value: $amount, limit: 2500)' },
  { name: "ReactionToggle", src: "ReactionToggle(isOn: $liked, count: 128)" },
  { name: "StatusTimeline", src: "StatusTimeline(steps: order.steps)" },
];
export function HeroLine() {
  const [i, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((v) => (v + 1) % LINES.length), 5200); return () => clearInterval(t); }, []);
  return (
    <section className="pt-16 pb-10 sm:pt-24">
      <Container>
        <h1 className={cn(title, "max-w-[620px]")}>One line of Swift. <span className="text-muted">A finished piece of app.</span></h1>
        <p className={cn(lead, "mt-4 max-w-[500px]")}>{COUNT} free SwiftUI components with motion, haptics and accessibility built in. Each one is a single file you own.</p>
        <div className="mt-7"><Actions /></div>
        <Tray className="mt-12" panel="grid lg:grid-cols-[1.1fr_1fr]">
          <ol className="flex min-w-0 flex-col justify-center gap-1 p-3 sm:p-7">
            {LINES.map((l, j) => (
              <li key={l.name}>
                <button onClick={() => set(j)} className={cn("w-full rounded-[14px] px-4 py-3 text-left transition-colors duration-300", j === i ? "bg-surface text-foreground" : "text-subtle hover:text-muted")}>
                  <Swift src={l.src} className={cn("block overflow-hidden text-ellipsis", j !== i && "opacity-60")} />
                </button>
              </li>
            ))}
          </ol>
          <div className="relative min-w-0 border-t border-[var(--line)] lg:border-t-0 lg:border-l">
            <Live key={LINES[i].name} name={LINES[i].name} aspect="aspect-[5/4]" className="lab-color w-full lab-fade" />
          </div>
        </Tray>
      </Container>
    </section>
  );
}

/* H4 Phone: a send-money screen made only of free pieces, named where they sit, on the foundation light. */
const TAGS = [
  { side: "l", top: "17%", name: "FanStack", api: "FanStack(names:)" },
  { side: "r", top: "44%", name: "AmountField", api: 'AmountField("Send", value:)' },
  { side: "l", top: "80%", name: "SlideToPay", api: 'SlideToPay("Slide to pay")' },
];
export function HeroPhone() {
  return (
    <section className="pt-16 pb-10 sm:pt-24">
      <Container className="text-center">
        <h1 className={cn(title, "mx-auto max-w-[640px]")}>Build the screen from pieces. <span className="text-muted">{COUNT} of them, free.</span></h1>
        <p className={cn(lead, "mx-auto mt-4 max-w-[470px]")}>SwiftUI components with motion, haptics and accessibility built in. Copy a file, run the CLI or ask your agent.</p>
        <div className="mt-7"><Actions center /></div>
        <Tray className="mt-12" panel="relative h-[640px] isolate">
          <Light k="F5b" moment={3.1} relief={0.45} speed={0.08} />
          <div className="lab-color absolute top-1/2 left-1/2 w-[300px] -translate-x-1/2 -translate-y-1/2">
            <div className="overflow-hidden rounded-[46px] border-[8px] border-[var(--surface-2)] bg-surface-2 shadow-[0_30px_80px_-30px_rgb(40_0_20/0.45)]">
              <div className="flex h-[560px] flex-col bg-surface-2 text-foreground">
                <p className="pt-12 text-[15px] font-semibold">Send money</p>
                <div className="relative mt-6 h-[120px] overflow-hidden"><Live name="FanStack" aspect="aspect-[4/3]" className="absolute top-1/2 w-full -translate-y-1/2 [--pv-bg:var(--surface-2)]" /></div>
                <div className="relative h-[200px] overflow-hidden"><Live name="AmountField" aspect="aspect-[4/3]" className="absolute top-1/2 w-full -translate-y-1/2 [--pv-bg:var(--surface-2)]" /></div>
                <div className="relative mt-auto mb-4 h-[84px] overflow-hidden"><Live name="SlideToPay" aspect="aspect-[4/3]" className="absolute bottom-[126px] w-full [--pv-bg:var(--surface-2)]" /></div>
              </div>
            </div>
          </div>
          {TAGS.map((t) => (
            <div key={t.name} className={cn("absolute hidden items-center gap-3 md:flex", t.side === "l" ? "right-[calc(50%+170px)] flex-row" : "left-[calc(50%+170px)] flex-row-reverse")} style={{ top: t.top }}>
              <div className="rounded-[14px] border border-[#fff]/50 bg-[#fff]/70 px-3.5 py-2 text-left text-[#141414] backdrop-blur-xl">
                <p className="text-[13px] font-semibold">{t.name}</p>
                <Swift src={t.api} className="text-[11.5px] text-[#141414]/70" />
              </div>
              <span className="h-px w-16 bg-[#fff]/80" />
            </div>
          ))}
        </Tray>
      </Container>
    </section>
  );
}

/* H5 Stage: the claim in white on the foundation light, one piece floating in glass beside it. */
export function HeroStage() {
  return (
    <section className="pt-6 pb-10">
      <Container>
        <Tray panel="relative isolate min-h-[640px] grid items-center gap-10 p-8 sm:p-14 lg:grid-cols-[1fr_420px]">
          <Light k="L3" moment={8.4} relief={0.25} speed={0.05} />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(30_0_8/0.75),rgb(30_0_8/0.45)_45%,transparent_80%)] lg:bg-[linear-gradient(90deg,rgb(30_0_8/0.7),rgb(30_0_8/0.25)_55%,transparent)]" />
          <div className="relative text-[#fff]">
            <h1 className={cn(title, "max-w-[560px] text-[#fff]")}>{COUNT} SwiftUI pieces. <span style={{ color: "rgb(255 255 255 / .7)" }}>One file each.</span></h1>
            <p className={cn(lead, "mt-4 max-w-[440px]")} style={{ color: "rgb(255 255 255 / .86)" }}>Free components with motion, haptics and accessibility built in. Copy a file, run the CLI or ask your agent.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <a href="/components" className="inline-flex h-[38px] items-center gap-2 rounded-full bg-[#fff] px-4 text-[13.5px] font-semibold text-[#141414]">Browse components <Arrow /></a>
              <a href="/docs/installation" className="inline-flex h-[38px] items-center rounded-full border border-[#fff]/50 px-4 text-[13.5px] font-semibold text-[#fff]">Install the CLI</a>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[28px] border border-[#fff]/30 bg-surface-2/80 p-2 backdrop-blur-2xl">
            <div className="lab-color overflow-hidden rounded-[21px]"><Live name="TimerDial" className="w-full [--pv-bg:var(--surface-2)]" /></div>
            <div className="px-3 pt-3 pb-2 text-foreground"><p className="text-[14px] font-semibold">Timer Dial</p><Swift src="TimerDial(seconds: $s, isRunning: $on)" className="text-[11.5px] text-muted" /></div>
          </div>
        </Tray>
      </Container>
    </section>
  );
}
