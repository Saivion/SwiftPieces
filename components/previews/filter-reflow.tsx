"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";

/* Filter Reflow. The loop does what the Swift piece does: a query is typed into the search field, rows that stop
   matching fold away, the rest slide up a beat after each other, and the matching letters turn red. The stage is
   4:3; one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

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

const NOTES = [
  { title: "Rent receipt", detail: "March · PDF", color: "#2e8bff" },
  { title: "Recipes", detail: "12 saved", color: "#ffc21a" },
  { title: "Flight to Lisbon", detail: "Itinerary", color: "#00c4a7" },
  { title: "Reading list", detail: "8 books", color: "#ff005c" },
  { title: "Tax return", detail: "Draft", color: "#ff8a1f" },
];
const W = 400, FIELD_H = 46, ROW_H = 54, GAP = 8, TOP = 110;
const REFLOW = { duration: 0.5, bounce: 0.14 };

function Title({ text, query }: { text: string; query: string }) {
  const k = query ? text.toLowerCase().indexOf(query) : -1;
  if (k < 0) return <>{text}</>;
  return <>{text.slice(0, k)}<span style={{ color: signal.fill }}>{text.slice(k, k + query.length)}</span>{text.slice(k + query.length)}</>;
}

export function FilterReflowPreview() {
  const [query, setQuery] = useState("");
  useLoop(async (wait) => {
    setQuery("");
    await wait(1200);
    for (const q of ["r", "re", "rec"]) { setQuery(q); await wait(750); }
    await wait(1500);
    for (const q of ["re", ""]) { setQuery(q); await wait(650); }
    await wait(700);
  });
  const left = (625 - W) / 2;
  let place = 0;
  return (
    <Stage>
      <LiquidGroup unit={UNIT} className="absolute" style={{ left: u(left), top: u(42), width: u(W), height: u(FIELD_H) }}>
        <Liquid radius="capsule" className="absolute inset-0">
          <span className="flex h-full items-center" style={{ gap: u(9), paddingInline: u(16), fontSize: u(16) }}>
            <svg viewBox="0 0 24 24" style={{ width: u(18), height: u(18), color: ground.muted, flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
            {query ? <span>{query}<span className="inline-block align-middle" style={{ width: u(2), height: u(19), marginLeft: u(1), background: signal.fill }} /></span> : <span style={{ color: ground.muted }}>Search</span>}
          </span>
        </Liquid>
      </LiquidGroup>
      {NOTES.map((n, i) => {
        const hit = !query || n.title.toLowerCase().includes(query);
        const slot = hit ? place++ : -1;
        const top = TOP + (hit ? slot : i) * (ROW_H + GAP);
        return (
          <div key={n.title} className="absolute flex items-center" style={{
            left: u(left), top: u(top), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
            borderRadius: u(16), background: ground.surface, boxShadow: `inset 0 0 0 1px ${ground.line}`,
            opacity: hit ? 1 : 0, transform: `scale(${hit ? 1 : 0.94})`, transformOrigin: "top center",
            transition: `${tr(["top", "transform"], REFLOW, hit ? Math.min(slot, 8) * 35 : 0)}, opacity 220ms`,
          }}>
            <span style={{ width: u(28), height: u(28), borderRadius: u(8), background: n.color, flexShrink: 0 }} />
            <span className="grid" style={{ gap: u(2), flex: 1, minWidth: 0, alignContent: "center", lineHeight: 1.2 }}>
              <span style={{ fontSize: u(16), whiteSpace: "nowrap" }}><Title text={n.title} query={query} /></span>
              <span style={{ fontSize: u(12.5), color: ground.muted, whiteSpace: "nowrap" }}>{n.detail}</span>
            </span>
          </div>
        );
      })}
    </Stage>
  );
}
