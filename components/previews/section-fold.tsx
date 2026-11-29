"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";

/* Section Fold. The loop does what the Swift piece does: a tap on a section title folds its rows into a stack of
   cards with a red count while the next section slides up, and a second tap deals them back out. The stage is 4:3;
   one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

const u = (n: number) => `${+(n * 0.16).toFixed(3)}cqw`;

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: ground.bg, color: ground.text, fontFamily: font.stack, fontWeight: 600 }}>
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
      const id = window.setTimeout(() => { timers.delete(id); if (alive) resolve(); }, ms);
      timers.add(id);
    });
    (async () => { while (alive) await script(wait); })();
    return () => { alive = false; timers.forEach((id) => clearTimeout(id)); };
  }, []);
}

const TODAY = [
  { title: "Standup notes", time: "9:30", color: "#2e8bff" },
  { title: "Lunch with Ana", time: "12:30", color: "#ffc21a" },
  { title: "Gym", time: "18:00", color: "#00c4a7" },
];
const EARLIER = [
  { title: "Dentist", time: "Mon", color: "#ff005c" },
  { title: "Car service", time: "Sat", color: "#ff8a1f" },
  { title: "Haircut", time: "Fri", color: "#2e8bff" },
];
const W = 400, ROW_H = 48, GAP = 8, TOP = 34, HEAD_H = 30, PEEK = 6, SECTION_GAP = 18;
const FOLD = { duration: 0.5, bounce: 0.16 };

type Row = { title: string; time: string; color: string };

function Header({ left, top, title, folded, count }: { left: number; top: number; title: string; folded: boolean; count: number }) {
  return (
    <div className="absolute flex items-center" style={{ left: u(left + 4), top: u(top), width: u(W - 8), height: u(22), gap: u(6), fontSize: u(14), color: ground.muted, transition: tr(["top"], FOLD) }}>
      <svg viewBox="0 0 24 24" style={{ width: u(15), height: u(15), transform: `rotate(${folded ? -90 : 0}deg)`, transition: tr(["transform"], FOLD) }} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M7 10l5 5 5-5" /></svg>
      {title}
      <span style={{ marginLeft: "auto", background: signal.fill, color: signal.on, borderRadius: 999, padding: `0 ${u(9)}`, fontSize: u(13), lineHeight: 1.6, opacity: folded ? 1 : 0, transform: `scale(${folded ? 1 : 0.5})`, transition: `opacity 200ms, ${tr(["transform"], "success")}` }}>{count}</span>
    </div>
  );
}

function Rows({ left, top, rows, folded }: { left: number; top: number; rows: Row[]; folded: boolean }) {
  return (
    <>
      {rows.map((r, i) => {
        const y = folded ? top + Math.min(i, 2) * PEEK : top + i * (ROW_H + GAP);
        const step = folded ? rows.length - 1 - i : i;
        return (
          <div key={r.title} className="absolute flex items-center" style={{
            left: u(left), top: u(y), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14), zIndex: 10 - i,
            borderRadius: u(16), background: ground.surface, boxShadow: `inset 0 0 0 1px ${ground.line}`,
            transform: `scale(${folded ? 1 - Math.min(i, 3) * 0.04 : 1})`, transformOrigin: "bottom center",
            transition: tr(["top", "transform"], FOLD, step * 35),
          }}>
            <span style={{ width: u(28), height: u(28), borderRadius: u(8), background: r.color, flexShrink: 0, opacity: folded && i > 0 ? 0 : 1, transition: "opacity 200ms" }} />
            <span style={{ flex: 1, fontSize: u(16), whiteSpace: "nowrap", opacity: folded && i > 0 ? 0 : 1, transition: "opacity 200ms" }}>{r.title}</span>
            <span style={{ fontSize: u(13), color: ground.muted, opacity: folded && i > 0 ? 0 : 1, transition: "opacity 200ms" }}>{r.time}</span>
          </div>
        );
      })}
    </>
  );
}

export function SectionFoldPreview() {
  const [folded, setFolded] = useState(false);
  const [touch, setTouch] = useState(false);
  useLoop(async (wait) => {
    await wait(1200);
    setTouch(true); await wait(160); setFolded(true); await wait(140); setTouch(false);
    await wait(2100);
    setTouch(true); await wait(160); setFolded(false); await wait(140); setTouch(false);
    await wait(1500);
  });
  const left = (625 - W) / 2;
  const todayRows = TOP + HEAD_H;
  const todayH = folded ? ROW_H + 2 * PEEK : TODAY.length * ROW_H + (TODAY.length - 1) * GAP;
  const earlierTop = todayRows + todayH + SECTION_GAP;
  return (
    <Stage>
      <Header left={left} top={TOP} title="Today" folded={folded} count={TODAY.length} />
      <Rows left={left} top={todayRows} rows={TODAY} folded={folded} />
      <Header left={left} top={earlierTop} title="Earlier" folded={false} count={EARLIER.length} />
      <Rows left={left} top={earlierTop + HEAD_H} rows={EARLIER} folded={false} />
      <span className="absolute rounded-full" style={{
        left: u(left + 60 - 22), top: u(TOP + 11 - 22), width: u(44), height: u(44), zIndex: 20,
        background: ground.text, opacity: touch ? 0.16 : 0, transform: `scale(${touch ? 1 : 0.6})`,
        transition: `opacity 160ms, ${tr(["transform"], "press")}`,
      }} />
    </Stage>
  );
}
