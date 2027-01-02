"use client";
import { useEffect, useState, type ReactNode } from "react";
import { accent, font, ground } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/* Done Sinks. The loop does what the Swift piece does: a check fills red, the title strikes through, and a beat
   later the row sinks below a Done line while the rows under it move up. The stage is 4:3; one iOS point is
   0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

const u = (n: number) => `${+(n * 0.16).toFixed(3)}cqw`;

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

const TASKS = ["Call the dentist", "Renew passport", "Water the plants", "Send the invoice", "Book a haircut"];
const W = 400, ROW_H = 50, GAP = 8, TOP = 46, LINE_H = 30;
const SINK = { duration: 0.55, bounce: 0.14 };

export function DoneSinksPreview() {
  /** Rows that sit below the line, in data order. */
  const [done, setDone] = useState<number[]>([]);
  /** Rows that show checked, which runs ahead of `done` by the pause. */
  const [checked, setChecked] = useState<number[]>([]);
  const [touch, setTouch] = useState<number | null>(null);
  /** The row on its way down, drawn above the rows it passes. */
  const [moving, setMoving] = useState<number | null>(null);
  useLoop(async (wait) => {
    setChecked([]); setDone([]);
    await wait(1100);
    for (const i of [0, 2]) {
      setTouch(i); await wait(160);
      setChecked((c) => [...c, i]); await wait(140); setTouch(null);
      await wait(310);
      setMoving(i); setDone((d) => [...d, i].sort());
      await wait(650); setMoving(null);
      await wait(450);
    }
    await wait(700);
    setChecked([]); await wait(450); setDone([]);
    await wait(900);
  });
  const left = (625 - W) / 2;
  const open = TASKS.map((_, i) => i).filter((i) => !done.includes(i));
  const lineTop = TOP + open.length * (ROW_H + GAP);
  const top = (i: number) => {
    const k = open.indexOf(i);
    return k >= 0 ? TOP + k * (ROW_H + GAP) : lineTop + LINE_H + done.indexOf(i) * (ROW_H + GAP);
  };
  const place = (i: number) => (open.includes(i) ? open.indexOf(i) : open.length + done.indexOf(i));
  return (
    <Stage>
      <div className="absolute flex items-center" style={{ left: u(left + 4), top: u(lineTop), width: u(W - 8), height: u(LINE_H - 8), gap: u(8), color: ground.subtle, fontSize: u(13), opacity: done.length ? 1 : 0, transition: `opacity 200ms, ${tr(["top"], SINK)}` }}>
        Done<span style={{ flex: 1, height: 1, background: ground.subtle, opacity: 0.6 }} />
      </div>
      {TASKS.map((t, i) => {
        const on = checked.includes(i);
        return (
          <div key={t} className="absolute flex items-center" style={{
            left: u(left), top: u(top(i)), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
            borderRadius: u(16), background: ground.surface, zIndex: moving === i ? 3 : 1,
            boxShadow: moving === i ? `inset 0 0 0 1px ${ground.line}, 0 ${u(8)} ${u(22)} rgba(0,0,0,.14)` : `inset 0 0 0 1px ${ground.line}`,
            transform: `scale(${moving === i ? 1.03 : 1})`,
            transition: `${tr(["top"], SINK, moving === i ? 0 : Math.min(place(i), 8) * 30)}, ${tr(["transform"], moving === i ? "press" : "settle")}, box-shadow 250ms`,
          }}>
            <span className="relative grid place-items-center" style={{ width: u(24), height: u(24), flexShrink: 0 }}>
              <span className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 ${u(2)} ${ground.subtle}`, opacity: on ? 0 : 1, transition: "opacity 150ms" }} />
              <span className="absolute inset-0 rounded-full" style={{ background: accent.main, opacity: on ? 1 : 0, transform: `scale(${on ? 1 : 0.4})`, transition: `opacity 150ms, ${tr(["transform"], "success")}` }} />
              <svg viewBox="0 0 24 24" className="relative" style={{ width: u(14), height: u(14), color: accent.on, opacity: on ? 1 : 0, transform: `scale(${on ? 1 : 0.5})`, transition: `opacity 150ms, ${tr(["transform"], "success")}` }} fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <span style={{ fontSize: u(16), whiteSpace: "nowrap", color: on ? ground.muted : ground.text, textDecorationLine: on ? "line-through" : "none", textDecorationColor: ground.subtle, transition: "color 200ms" }}>{t}</span>
            <span className="absolute rounded-full" style={{
              left: u(14 + 12 - 22), top: u(ROW_H / 2 - 22), width: u(44), height: u(44),
              background: ground.text, opacity: touch === i ? 0.16 : 0, transform: `scale(${touch === i ? 1 : 0.6})`,
              transition: `opacity 160ms, ${tr(["transform"], "press")}`,
            }} />
          </div>
        );
      })}
    </Stage>
  );
}
