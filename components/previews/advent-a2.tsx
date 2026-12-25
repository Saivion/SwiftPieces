"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { accent, font, ground, signal, shade } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup, MorphText, liquid } from "./piece-liquid";
import { setTimeout, clearTimeout, setInterval, clearInterval } from "@/lib/page-timers";

/* Step Tray, Split Button and Pull to Search. Each loops through what the Swift piece does: the tray walking three
   steps, the button splitting and melting back, the list pulled until a glass drop becomes the search field.
   The stage is 4:3; one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's
   --pv-* variables, so the previews follow the site theme. */

const UNIT = "0.16cqw";
const u = (n: number) => `${+(n * 0.16).toFixed(3)}cqw`;

/* Clear glass, local to this preview (skill §4): one glass body with a hairline ring, a top light and one soft
   shadow; a brighter glass lens marks the selection. */
const GLASS = "linear-gradient(180deg, var(--pv-glass-solid, #2a2a2d), color-mix(in srgb, var(--pv-glass-solid, #2a2a2d) 70%, var(--pv-bg, #121212)))";
const glassShadow = (lift = false) => `inset 0 1px 0 var(--pv-glass-rim, rgba(255,255,255,.12)), 0 0 0 0.5px var(--pv-glass-edge, rgba(255,255,255,.12)), 0 ${u(1)} ${u(2)} ${shade(0.1)}, 0 ${u(lift ? 18 : 12)} ${u(lift ? 34 : 28)} -${u(16)} ${shade(lift ? 0.8 : 0.6)}`;
const LENS = "var(--pv-glass-light, #3a3a3a)";
const lensShadow = () => `0 0 0 0.5px var(--pv-glass-edge, rgba(255,255,255,.12)), 0 ${u(1)} ${u(3)} ${shade(0.3)}`;
/** A quiet fill (chips, icon tiles, tracks) and the strong hairline (outline badges), both tints of ink. */
const FILL = "color-mix(in srgb, var(--pv-ink, #fafafa) 7%, transparent)";
const STRONG = "color-mix(in srgb, var(--pv-ink, #fafafa) 18%, transparent)";

function Stage({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: ground.bg, color: ground.text, fontFamily: font.stack, fontWeight: 400, ...style }}>
      {children}
    </div>
  );
}

function Glyph({ d, size, color, stroke = 1.7, fill }: { d: string; size: number; color?: string; stroke?: number; fill?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" style={{ width: u(size), height: u(size), flexShrink: 0, color }} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const ICON = {
  pause: "M8.5 5.5v13M15.5 5.5v13",
  play: "M8 5.5v13l10.5-6.5z",
  flag: "M6 21V4M6 4.5h11l-2.5 4 2.5 4H6",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20",
  check: "M7 12.4l3.3 3.3L17.2 8.8",
  list: "M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01",
} as const;

/** Runs `script` in a loop until the preview unmounts. Under Reduce Motion it never starts: the first frame holds. */
function useLoop(script: (wait: (ms: number) => Promise<void>) => Promise<void>) {
  useEffect(() => {
    if (reduced()) return;
    let alive = true;
    const timers = new Set<number>();
    const wait = (ms: number) => new Promise<void>((resolve) => {
      const id = setTimeout(() => { timers.delete(id); if (alive) resolve(); }, ms);
      timers.add(id);
    });
    (async () => { while (alive) await script(wait); })();
    return () => { alive = false; timers.forEach((id) => clearTimeout(id)); };
  }, []);
}

// MARK: Step Tray

const TRAY_W = 360, TRAY_BOTTOM = 440;
/* Fallback content heights in points, used until the steps are measured. The tray fits the measured step, like
   the Swift piece, so text that wraps or a page line-height never pushes the rows under the button. */
const TRAY_CONTENT = [118, 196, 120];
const TRAY_CHROME = 24 + 18 + 54 + 18; // top inset, gap, button, bottom inset

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between" style={{ paddingBlock: u(8), lineHeight: 1.25, borderBottom: `1px solid ${ground.line}`, fontSize: u(14.5) }}>
      <span style={{ color: ground.muted }}>{k}</span><span>{v}</span>
    </div>
  );
}

export function StepTrayPreview() {
  const [step, setStep] = useState(0);
  useLoop(async (wait) => {
    await wait(1600); setStep(1);
    await wait(1700); setStep(2);
    await wait(2000); setStep(0);
  });
  const steps: ReactNode[] = [
    <div key="0">
      <div className="flex items-center" style={{ gap: u(10), fontSize: u(16) }}>
        <span className="grid place-items-center rounded-full" style={{ width: u(32), height: u(32), background: FILL, color: ground.muted, fontSize: u(12), fontWeight: 500 }}>MC</span>
        Send to Maya
      </div>
      <div className="text-center" style={{ marginTop: u(16), fontSize: u(58), letterSpacing: "-0.03em" }}>$40</div>
    </div>,
    <div key="1">
      <div style={{ fontSize: u(19), marginBottom: u(8) }}>Review</div>
      <Row k="To" v="Maya Chen" /><Row k="Amount" v="$40.00" /><Row k="Fee" v="Free" /><Row k="Arrives" v="Instantly" />
    </div>,
    <div key="2" className="flex flex-col items-center" style={{ gap: u(8), paddingTop: u(4) }}>
      <svg aria-hidden viewBox="0 0 24 24" style={{ width: u(50), height: u(50) }}>
        <circle cx="12" cy="12" r="11" fill="none" stroke={accent.main} strokeWidth="1.6" />
        <path d={ICON.check} fill="none" stroke={accent.main} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={step === 2 ? 0 : 1} style={{ transition: step === 2 ? "stroke-dashoffset 420ms cubic-bezier(.3,.7,.3,1) 260ms" : "none" }} />
      </svg>
      <span style={{ fontSize: u(22) }}>Sent</span>
      <span style={{ fontSize: u(14), color: ground.muted }}>Maya gets it instantly</span>
    </div>,
  ];
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [measured, setMeasured] = useState<(number | null)[]>([null, null, null]);
  useLayoutEffect(() => {
    const read = () => setMeasured(refs.current.map((el) => (el ? el.offsetHeight : null)));
    read();
    const ro = new ResizeObserver(read);
    refs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, []);
  const px = measured[step];
  const h = px == null ? u(TRAY_CONTENT[step] + TRAY_CHROME) : `calc(${px}px + ${u(TRAY_CHROME)})`;
  return (
    <Stage style={{ lineHeight: 1.25 }}>
      <div className="absolute overflow-hidden" style={{
        left: `calc(50% - ${u(TRAY_W / 2)})`, width: u(TRAY_W), top: `calc(${u(TRAY_BOTTOM)} - ${h})`, height: h,
        borderRadius: u(30), background: GLASS, boxShadow: glassShadow(),
        transition: tr(["top", "height"], "morph"),
      }}>
        {steps.map((node, i) => (
          <div key={i} ref={(el) => { refs.current[i] = el; }} className="absolute" style={{
            left: u(24), right: u(24), top: u(24),
            opacity: i === step ? 1 : 0, filter: `blur(${i === step ? 0 : 8}px)`, transform: `translateY(${i === step ? 0 : u(8)})`,
            transition: i === step ? "opacity 320ms ease-out 120ms, filter 320ms ease-out 120ms, transform 320ms ease-out 120ms" : "opacity 160ms ease-out, filter 160ms ease-out, transform 160ms ease-out",
          }}>
            {node}
          </div>
        ))}
        <div className="absolute flex items-center justify-center" style={{ left: u(18), right: u(18), bottom: u(18), height: u(54), borderRadius: u(22), background: signal.fill, color: signal.on, fontSize: u(17) }}>
          <MorphText text={["Continue", "Send $40", "Done"][step]} />
        </div>
      </div>
    </Stage>
  );
}

// MARK: Split Button

const SB_H = 56, SB_GAP = liquid.apart * 0.6;

export function SplitButtonPreview() {
  const [paused, setPaused] = useState(false);
  const [secs, setSecs] = useState(12 * 60 + 48);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  useLoop(async (wait) => {
    await wait(1600); setPaused(true);
    await wait(2400); setPaused(false);
  });
  const [shown, setShown] = useState(secs);
  useEffect(() => { if (!paused) setShown(secs); }, [secs, paused]);
  const mainW = paused ? 150 : 138, finW = 128;
  const mainX = paused ? -(SB_GAP + finW) / 2 : 0;
  const finRest = (mainW + SB_GAP) / 2;
  return (
    <Stage style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: u(78) }}>
      <span className="flex items-center" style={{ fontSize: u(15), lineHeight: 1.3, color: ground.muted, gap: u(7) }}><span style={{ width: u(8), height: u(8), borderRadius: "50%", background: accent.main, opacity: paused ? 0.35 : 1, transition: "opacity 300ms" }} />Outdoor Run</span>
      <span style={{ fontSize: u(80), lineHeight: 1.1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", opacity: paused ? 0.45 : 1, transition: "opacity 300ms" }}>{Math.floor(shown / 60)}:{String(shown % 60).padStart(2, "0")}</span>
      <span style={{ fontSize: u(15), lineHeight: 1.3, color: ground.muted }}>2.14 km · 5&apos;58&quot; /km</span>
      <LiquidGroup unit={UNIT} axis="x" style={{ marginTop: u(56), width: u(440), height: u(SB_H) }}>
        <div className="relative" style={{ width: u(440), height: u(SB_H) }}>
          <Liquid radius={SB_H * 0.42} tint={signal.fill} bud={{ out: paused, rest: [finRest, 0], home: [0, 0] }} className="absolute flex items-center justify-center" style={{ left: `calc(50% - ${u(finW / 2)})`, top: 0, width: u(finW), height: u(SB_H), gap: u(8), fontSize: u(17), color: signal.on, opacity: paused ? 1 : 0, transition: paused ? "opacity 120ms" : "opacity 200ms ease-in 60ms" }}>
            <span className="flex items-center" style={{ gap: u(8), opacity: paused ? 1 : 0, filter: `blur(${paused ? 0 : 6}px)`, transition: paused ? "opacity 300ms ease-out 100ms, filter 300ms ease-out 100ms" : "opacity 140ms, filter 140ms" }}>
              <Glyph d={ICON.flag} size={16} color={accent.main} />Finish
            </span>
          </Liquid>
          <Liquid radius={SB_H * 0.42} className="absolute flex items-center justify-center" style={{ left: `calc(50% - ${u(mainW / 2)})`, top: 0, width: u(mainW), height: u(SB_H), gap: u(8), fontSize: u(17), color: ground.text, transform: `translateX(${u(mainX)})`, transition: tr(["transform", "width", "left"], "morph") }}>
            <Glyph d={paused ? ICON.play : ICON.pause} size={16} fill={paused} />
            <MorphText text={paused ? "Resume" : "Pause"} />
          </Liquid>
        </div>
      </LiquidGroup>
    </Stage>
  );
}

// MARK: Pull to Search

const LISTS: [string, number][] = [["Groceries", 12], ["Side projects", 7], ["Trip to Lisbon", 4], ["Reading list", 9], ["Workouts", 3]];
const PS_W = 380, PS_TH = 72;

export function PullToSearchPreview() {
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  useLoop(async (wait) => {
    await wait(900); setDragging(true);
    for (let i = 1; i <= 30; i++) { setPull(110 * (1 - Math.pow(1 - i / 30, 2))); await wait(28); }
    await wait(150); setDragging(false); setPull(0); setSearching(true);
    await wait(900);
    for (const ch of "side") { setQuery((q) => q + ch); await wait(170); }
    await wait(1800);
    setQuery(""); setSearching(false);
    await wait(1200);
  });
  const progress = Math.min(1, pull / PS_TH);
  const d = 10 + 34 * progress, stretch = 1 + 0.45 * Math.sin(progress * Math.PI * 0.9);
  const listTop = 96 + (searching ? 58 : pull * 0.62);
  const shown = LISTS.filter(([n]) => !query || n.toLowerCase().includes(query));
  const fieldW = PS_W, fieldH = 46;
  const w = searching ? fieldW : d, h = searching ? fieldH : d * stretch;
  const top = searching ? 30 : 18 + pull * 0.2 - (pull === 0 ? d : 0);
  return (
    <Stage>
      <div className="absolute" style={{ left: `calc(50% - ${u(PS_W / 2)})`, width: u(PS_W), top: u(listTop - 50), opacity: searching ? 0 : 1 - progress * 0.9, transition: dragging ? "none" : `${tr("top", "morph")}, opacity 240ms`, fontSize: u(28) }}>Lists</div>
      <div className="absolute" style={{ left: `calc(50% - ${u(PS_W / 2)})`, width: u(PS_W), top: u(listTop), transition: dragging ? "none" : tr("top", "morph") }}>
        {LISTS.map(([n, c]) => {
          const on = shown.some(([m]) => m === n);
          return (
            <div key={n} className="flex items-center overflow-hidden" style={{ gap: u(12), height: on ? u(50) : 0, opacity: on ? 1 : 0, borderBottom: on ? `1px solid ${ground.line}` : "none", fontSize: u(16.5), transition: "height 380ms cubic-bezier(.2,.8,.2,1), opacity 240ms" }}>
              <Glyph d={ICON.list} size={18} color={ground.subtle} />
              {n}
              <span style={{ marginLeft: "auto", fontSize: u(14), color: ground.muted }}>{c}</span>
            </div>
          );
        })}
      </div>
      <LiquidGroup unit={UNIT} axis="y" className="absolute inset-0" style={{ position: "absolute" }}>
        <div className="relative" style={{ width: "100%", height: "100%" }}>
          <Liquid radius={searching ? fieldH * 0.42 : Math.min(w, h) / 2} className="absolute flex items-center overflow-hidden" style={{
            left: `calc(50% - ${u(w / 2)})`, top: u(top), width: u(w), height: u(h),
            opacity: searching || pull > 2 ? 1 : 0,
            transition: dragging ? "none" : `${tr(["left", "top", "width", "height"], searching ? liquid.split : liquid.home)}, opacity 200ms`,
          }}>
            <span className="flex items-center" style={{ width: "100%", gap: u(8), paddingInline: u(16), fontSize: u(16), whiteSpace: "nowrap", opacity: searching ? 1 : 0, filter: `blur(${searching ? 0 : 6}px)`, transition: searching ? "opacity 300ms ease-out 150ms, filter 300ms ease-out 150ms" : "opacity 120ms, filter 120ms" }}>
              <Glyph d={ICON.search} size={17} color={ground.muted} />
              {query ? <span>{query}</span> : null}
              <span style={{ width: 2, height: u(19), background: accent.main, borderRadius: 1, flexShrink: 0 }} />
              {query ? null : <span style={{ color: ground.muted }}>Search lists</span>}
              <span style={{ marginLeft: "auto", color: signal.fill, fontSize: u(15) }}>Cancel</span>
            </span>
          </Liquid>
        </div>
      </LiquidGroup>
    </Stage>
  );
}
