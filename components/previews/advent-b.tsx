"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";

/* Undo Pill. The loop does what the Swift piece does: a row is deleted and melts down into a glass Undo pill whose
   ring drains, then Undo grows the pill back into the row. The stage is 4:3; one iOS point is 0.16cqw, so the stage
   is 625 x 469 points. Colours come from the stage's --pv-* variables, so the preview follows the site theme. */

const UNIT = "0.16cqw";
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

// MARK: Undo Pill

const FILES = [
  { name: "Flight to Lisbon", detail: "Itinerary · PDF", color: "#ffc21a" },
  { name: "Meeting notes", detail: "Edited 2h ago", color: "#00c4a7" },
  { name: "Rent receipt", detail: "March · PDF", color: "#ff005c" },
  { name: "Tax return", detail: "Draft", color: "#ff8a1f" },
];
const ROW_W = 380, ROW_H = 64, GAP = 10, TOP = 70;
const PILL_W = 128, PILL_H = 50, PILL_Y = 392;
const RING = 2 * Math.PI * 9;

export function UndoPillPreview() {
  const [deleted, setDeleted] = useState(false);
  const [swipe, setSwipe] = useState(false);
  const [drain, setDrain] = useState(false);
  useLoop(async (wait) => {
    setDeleted(false); setSwipe(false); setDrain(false);
    await wait(1300); setSwipe(true);
    await wait(320); setDeleted(true);
    await wait(120); setDrain(true);
    await wait(2400); setDeleted(false); setSwipe(false); setDrain(false);
    await wait(1800);
  });
  const left = (625 - ROW_W) / 2;
  const slot = (i: number) => {
    const shift = deleted && i > 1 ? i - 1 : i;
    return TOP + shift * (ROW_H + GAP);
  };
  const morph = tr(["left", "top", "width", "height", "border-radius", "transform"], deleted ? "morph" : { duration: 0.62, bounce: 0.22 });
  return (
    <Stage>
      <LiquidGroup unit={UNIT} axis="both" className="absolute inset-0" style={{ position: "absolute" }}>
        <div className="relative" style={{ width: "100%", height: "100%" }}>
          {FILES.map((f, i) => {
            const pill = i === 1 && deleted;
            return (
              <Liquid key={f.name} radius={pill ? "capsule" : 22} className="absolute overflow-hidden" style={{
                left: u(pill ? (625 - PILL_W) / 2 : left), top: u(pill ? PILL_Y : slot(i)),
                width: u(pill ? PILL_W : ROW_W), height: u(pill ? PILL_H : ROW_H),
                transform: i === 1 && swipe && !deleted ? `translateX(${u(-70)})` : "none",
                transition: i === 1 ? (swipe && !deleted ? tr(["transform"], "reveal") : morph) : tr(["top"], { duration: 0.55, bounce: 0.14 }),
              }}>
                <span className="absolute inset-0 flex items-center" style={{ gap: u(14), paddingLeft: u(12), opacity: pill ? 0 : 1, transition: pill ? "opacity 140ms" : "opacity 220ms ease-out 260ms" }}>
                  <span style={{ width: u(40), height: u(40), borderRadius: u(12), background: f.color, flexShrink: 0 }} />
                  <span className="flex flex-col" style={{ gap: u(3) }}>
                    <span style={{ fontSize: u(17), whiteSpace: "nowrap" }}>{f.name}</span>
                    <span style={{ fontSize: u(13), color: ground.muted, whiteSpace: "nowrap" }}>{f.detail}</span>
                  </span>
                </span>
                {i === 1 ? (
                  <span className="absolute inset-0 flex items-center justify-center" style={{ gap: u(9), opacity: pill ? 1 : 0, transition: pill ? "opacity 220ms ease-out 240ms" : "opacity 120ms" }}>
                    <svg aria-hidden viewBox="0 0 24 24" style={{ width: u(20), height: u(20), transform: "rotate(-90deg)" }}>
                      <circle cx="12" cy="12" r="9" fill="none" stroke={ground.line} strokeWidth="3" />
                      <circle cx="12" cy="12" r="9" fill="none" stroke={signal.fill} strokeWidth="3" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={drain ? RING * 0.62 : 0} style={{ transition: drain ? "stroke-dashoffset 2400ms linear" : "none" }} />
                    </svg>
                    <span style={{ fontSize: u(16) }}>Undo</span>
                  </span>
                ) : null}
              </Liquid>
            );
          })}
        </div>
      </LiquidGroup>
    </Stage>
  );
}
