"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";

/* Pin to Top. The loop does what the Swift piece does: a long press lifts a row, it flies up under a Pinned title
   while the rows it left close the gap a beat after each other, and a second long press sends it home. The stage
   is 4:3; one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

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

const NOTES = [
  { title: "Groceries", detail: "Eggs, oat milk, lemons", color: "#2e8bff" },
  { title: "Trip ideas", detail: "Porto, Kyoto", color: "#ffc21a" },
  { title: "Wi-Fi password", detail: "Home network", color: "#00c4a7" },
  { title: "Book club", detail: "Chapter 9 by Thursday", color: "#ff005c" },
  { title: "Packing list", detail: "14 items", color: "#ff8a1f" },
];
const W = 400, ROW_H = 52, GAP = 8, TOP = 62, TITLE_H = 26;
const FLY = { duration: 0.55, bounce: 0.14 };
const PINNED = 2;

/** Where each row sits, its place in the list, and where the two titles sit, with or without the pinned row. */
function layout(pinned: boolean) {
  if (!pinned) return { rows: NOTES.map((_, i) => TOP + i * (ROW_H + GAP)), places: NOTES.map((_, i) => i), titles: [TOP - TITLE_H, TOP + ROW_H + 16] };
  const rows: number[] = [], places: number[] = [];
  let k = 0;
  NOTES.forEach((_, i) => {
    if (i === PINNED) { rows.push(TOP); places.push(0); return; }
    rows.push(TOP + ROW_H + 16 + TITLE_H + k * (ROW_H + GAP)); places.push(1 + k); k++;
  });
  return { rows, places, titles: [TOP - TITLE_H, TOP + ROW_H + 16] };
}

export function PinToTopPreview() {
  const [pinned, setPinned] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [touch, setTouch] = useState(false);
  useLoop(async (wait) => {
    await wait(1100);
    setTouch(true); await wait(150); setLifted(true); await wait(350);
    setPinned(true); await wait(250); setTouch(false); await wait(250); setLifted(false);
    await wait(2000);
    setTouch(true); await wait(150); setLifted(true); await wait(350);
    setPinned(false); await wait(250); setTouch(false); await wait(250); setLifted(false);
    await wait(1300);
  });
  const left = (625 - W) / 2;
  const { rows, places, titles } = layout(pinned);
  const touchY = rows[PINNED] + ROW_H / 2;
  return (
    <Stage>
      {["Pinned", "Notes"].map((t, i) => (
        <span key={t} className="absolute" style={{ left: u(left + 4), top: u(titles[i]), fontSize: u(13), color: ground.muted, opacity: pinned ? 1 : 0, transition: `opacity 250ms, ${tr(["top"], FLY)}` }}>{t}</span>
      ))}
      {NOTES.map((n, i) => {
        const up = lifted && i === PINNED, isPinned = pinned && i === PINNED;
        return (
          <div key={n.title} className="absolute flex items-center" style={{
            left: u(left), top: u(rows[i]), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
            borderRadius: u(16), background: ground.surface,
            boxShadow: up ? `inset 0 0 0 1px ${ground.line}, 0 ${u(8)} ${u(22)} rgba(0,0,0,.16)` : `inset 0 0 0 1px ${ground.line}`,
            transform: `scale(${up ? 1.035 : 1})`, zIndex: up ? 3 : 1,
            transition: `${tr(["top"], FLY, i === PINNED ? 0 : Math.min(places[i], 8) * 30)}, ${tr(["transform"], up ? { duration: 0.4, bounce: 0 } : "settle")}, box-shadow 250ms`,
          }}>
            <span style={{ width: u(28), height: u(28), borderRadius: u(8), background: n.color, flexShrink: 0 }} />
            <span className="grid" style={{ gap: u(2), flex: 1, minWidth: 0, alignContent: "center", lineHeight: 1.2 }}>
              <span style={{ fontSize: u(16), whiteSpace: "nowrap" }}>{n.title}</span>
              <span style={{ fontSize: u(12.5), color: ground.muted, whiteSpace: "nowrap" }}>{n.detail}</span>
            </span>
            <span className="absolute grid place-items-center" style={{
              right: u(-5), top: u(-5), width: u(22), height: u(22), borderRadius: "50%", background: signal.fill, color: signal.on,
              opacity: isPinned ? 1 : 0, transform: `scale(${isPinned ? 1 : 0.4})`, transition: `opacity 200ms, ${tr(["transform"], "success")}`,
            }}>
              <svg viewBox="0 0 24 24" style={{ width: u(13), height: u(13) }} fill="currentColor"><path d="M9 3h6l-1 6 3.5 3.5V14H13v6l-1 1-1-1v-6H6.5v-1.5L10 9z" /></svg>
            </span>
          </div>
        );
      })}
      <span className="absolute rounded-full" style={{
        left: u(left + 250 - 22), top: u(touchY - 22), width: u(44), height: u(44), zIndex: 5,
        background: ground.text, opacity: touch ? 0.16 : 0, transform: `scale(${touch ? 1 : 0.6})`,
        transition: `opacity 180ms, ${tr(["transform"], "press")}, ${tr(["top"], FLY)}`,
      }} />
    </Stage>
  );
}
