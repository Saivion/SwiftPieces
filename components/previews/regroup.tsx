"use client";
import { PreviewStyle } from "./preview-style";
import { useEffect, useState, type ReactNode } from "react";
import { accent, font, ground, shade } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/* Regroup. The loop does what the Swift piece does: the glass lens flows to a new grouping, every row travels to its
   new section a beat after the one above, and the section titles rename themselves in place. The stage is 4:3; one
   iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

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

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: ground.bg, color: ground.text, fontFamily: font.stack, fontWeight: 400 }}>
      {children}
    </div>
  );
}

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

const OPTIONS = ["By date", "By project"];
const TASKS = [
  { title: "Pay rent", day: "Today", project: "Home" },
  { title: "Draft report", day: "Today", project: "Work" },
  { title: "Fix the sink", day: "This week", project: "Home" },
  { title: "Team review", day: "This week", project: "Work" },
  { title: "Buy paint", day: "Today", project: "Home" },
];
const W = 400, PICK_H = 44, ROW_H = 46, GAP = 8, TITLE_H = 28, TOP = 92;
const SEG = (W - 8) / 2;
const MOVE = { duration: 0.6, bounce: 0.15 };

/** Section titles in order, and each task's top and place, under a grouping. */
function layout(mode: number) {
  const key = (t: (typeof TASKS)[number]) => (mode === 0 ? t.day : t.project);
  const order: string[] = [];
  TASKS.forEach((t) => { if (!order.includes(key(t))) order.push(key(t)); });
  const titles: { text: string; top: number }[] = [];
  const tops: number[] = new Array(TASKS.length), places: number[] = new Array(TASKS.length);
  let y = TOP, place = 0;
  for (const k of order) {
    titles.push({ text: k, top: y }); y += TITLE_H;
    TASKS.forEach((t, i) => { if (key(t) === k) { tops[i] = y; places[i] = place++; y += ROW_H + GAP; } });
    y += 6;
  }
  return { titles, tops, places };
}

export function RegroupPreview() {
  const [mode, setMode] = useState(0);
  const [touch, setTouch] = useState<number | null>(null);
  useLoop(async (wait) => {
    for (const next of [1, 0]) {
      await wait(1500);
      setTouch(next); await wait(150); setMode(next); await wait(140); setTouch(null);
      await wait(1500);
    }
  });
  const left = (625 - W) / 2;
  const { titles, tops, places } = layout(mode);
  return (
    <Stage>
      <LiquidGroup unit={UNIT} axis="x" className="absolute" style={{ left: u(left), top: u(24), width: u(W), height: u(PICK_H) }}>
        <div className="relative" style={{ width: u(W), height: u(PICK_H) }}>
          <Liquid radius={18} tint={ground.field} className="absolute inset-0" />
          <Liquid radius={15} tint={LENS} className="absolute" style={{ boxShadow: lensShadow(),  left: u(4 + mode * SEG), top: u(4), width: u(SEG), height: u(PICK_H - 8), transition: tr(["left"], "snap") }} />
        </div>
      </LiquidGroup>
      <div className="absolute flex" style={{ left: u(left), top: u(24), width: u(W), height: u(PICK_H), zIndex: 2 }}>
        {OPTIONS.map((s, i) => (
          <span key={s} className="flex flex-1 items-center justify-center" style={{ fontSize: u(15), color: i === mode ? accent.main : ground.muted, fontWeight: i === mode ? 500 : 400, transition: "color 200ms" }}>{s}</span>
        ))}
      </div>
      {titles.map((t, slot) => (
        <span key={slot} className="absolute" style={{ left: u(left + 4), top: u(t.top), height: u(TITLE_H), fontSize: u(13), color: ground.muted, transition: tr(["top"], MOVE) }}>
          <span key={t.text} style={{ display: "inline-block", animation: "regroup-swap 320ms ease-out both" }}>{t.text}</span>
        </span>
      ))}
      {TASKS.map((t, i) => (
        <div key={t.title} className="absolute flex items-center" style={{
          left: u(left), top: u(tops[i]), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
          borderRadius: u(18), background: GLASS, boxShadow: glassShadow(),
          transition: tr(["top"], MOVE, Math.min(places[i], 8) * 35),
        }}>
          <span style={{ width: u(22), height: u(22), borderRadius: "50%", boxShadow: `inset 0 0 0 ${u(1.7)} ${ground.subtle}`, flexShrink: 0 }} />
          <span style={{ fontSize: u(15), whiteSpace: "nowrap" }}>{t.title}</span>
        </div>
      ))}
      <span className="absolute rounded-full" style={{
        left: u(left + 4 + (touch ?? mode) * SEG + SEG / 2 - 22), top: u(24 + PICK_H / 2 - 22), width: u(44), height: u(44), zIndex: 5,
        background: ground.text, opacity: touch !== null ? 0.16 : 0, transform: `scale(${touch !== null ? 1 : 0.6})`,
        transition: `opacity 160ms, ${tr(["transform"], "press")}`,
      }} />
      <PreviewStyle>{`@keyframes regroup-swap { from { opacity: 0; filter: blur(4px); } to { opacity: 1; filter: none; } }`}</PreviewStyle>
    </Stage>
  );
}
