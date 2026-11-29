"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";

/* Inline Add. The loop does what the Swift piece does: the glass New row turns into a field in place, a title is
   typed, and on return the new row settles in above while the field slides down, empty, for the next one. The stage
   is 4:3; one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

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

const ITEMS = ["Oat milk", "Lemons", "Coffee beans"];
const NEW = "Basil plant";
const W = 400, ROW_H = 50, GAP = 8, TOP = 70;
const MORPH = { duration: 0.4, bounce: 0.2 };

function Ring() {
  return <span style={{ width: u(24), height: u(24), borderRadius: "50%", boxShadow: `inset 0 0 0 ${u(2)} ${ground.subtle}`, flexShrink: 0 }} />;
}

export function InlineAddPreview() {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [added, setAdded] = useState(false);
  const [touch, setTouch] = useState(false);
  useLoop(async (wait) => {
    setEditing(false); setText(""); setAdded(false);
    await wait(1100);
    setTouch(true); await wait(160); setEditing(true); await wait(120); setTouch(false);
    await wait(350);
    for (const s of ["B", "Bas", "Basil", "Basil pl", NEW]) { setText(s); await wait(150); }
    await wait(550);
    setAdded(true); setText("");
    await wait(2300);
  });
  const left = (625 - W) / 2;
  const rows = added ? [...ITEMS, NEW] : ITEMS;
  const addTop = TOP + rows.length * (ROW_H + GAP);
  return (
    <Stage>
      {rows.map((t, i) => (
        <div key={t} className="absolute flex items-center" style={{
          left: u(left), top: u(TOP + i * (ROW_H + GAP)), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
          borderRadius: u(16), background: ground.surface, boxShadow: `inset 0 0 0 1px ${ground.line}`,
          animation: t === NEW ? "inline-add-in 420ms cubic-bezier(.2,.9,.3,1.1) both" : undefined,
        }}>
          <Ring />
          <span style={{ fontSize: u(16), whiteSpace: "nowrap" }}>{t}</span>
        </div>
      ))}
      <LiquidGroup unit={UNIT} axis="y" className="absolute" style={{ left: u(left), top: u(addTop), width: u(W), height: u(ROW_H), transition: tr(["top"], MORPH) }}>
        <Liquid radius={16} className="absolute inset-0">
          <span className="flex h-full items-center" style={{ gap: u(12), paddingInline: u(14), fontSize: u(16), whiteSpace: "nowrap" }}>
            <svg viewBox="0 0 24 24" style={{ width: u(24), height: u(24), flexShrink: 0, color: editing ? ground.muted : signal.fill, transform: `rotate(${editing ? 90 : 0}deg)`, transition: `color 200ms, ${tr(["transform"], "reveal")}` }} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            {editing
              ? (() => {
                  const caret = <span className="inline-block align-middle" style={{ width: u(2), height: u(19), marginInline: u(1), background: signal.fill }} />;
                  return text ? <span>{text}{caret}</span> : <span>{caret}<span style={{ color: ground.muted }}>New item</span></span>;
                })()
              : <span style={{ color: ground.muted }}>New item</span>}
          </span>
        </Liquid>
      </LiquidGroup>
      <span className="absolute rounded-full" style={{
        left: u(left + 120 - 22), top: u(addTop + ROW_H / 2 - 22), width: u(44), height: u(44), zIndex: 5,
        background: ground.text, opacity: touch ? 0.16 : 0, transform: `scale(${touch ? 1 : 0.6})`,
        transition: `opacity 160ms, ${tr(["transform"], "press")}`,
      }} />
      <style>{`@keyframes inline-add-in { from { opacity: 0; transform: translateY(${u(10)}) scale(.96); } to { opacity: 1; transform: none; } }`}</style>
    </Stage>
  );
}
