"use client";
import { useEffect, useState, type ReactNode } from "react";
import { font, ground, signal } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";

/* Sort Reflow. The loop does what the Swift piece does: the red pill flows to a new sort and each row that moves
   lifts and slides to its new place a beat after the one above it. The stage is 4:3; one iOS point is 0.16cqw, so
   the stage is 625 x 469 points. Colours come from the stage's --pv-* variables, so the preview follows the site theme. */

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

const SORTS = ["Name", "Recent", "Size"];
const FILES = [
  { name: "Budget.xlsx", meta: "2d · 48 KB", color: "#2e8bff" },
  { name: "Cover.png", meta: "1h · 2.1 MB", color: "#ffc21a" },
  { name: "Draft.pages", meta: "5m · 320 KB", color: "#00c4a7" },
  { name: "Invoice.pdf", meta: "3d · 96 KB", color: "#ff005c" },
  { name: "Trailer.mov", meta: "4h · 1.2 GB", color: "#ff8a1f" },
];
/** Each file's place under each sort: by name, by recent, by size. */
const RANK = [[0, 1, 2, 3, 4], [3, 1, 0, 4, 2], [4, 1, 2, 3, 0]];
const W = 400, PICK_H = 46, ROW_H = 52, GAP = 9, TOP = 128;
const SEG = (W - 8) / 3;

export function SortReflowPreview() {
  const [sort, setSort] = useState(0);
  const [lifted, setLifted] = useState<number[]>([]);
  useLoop(async (wait) => {
    for (const next of [1, 2, 0]) {
      await wait(1700);
      setSort((prev) => {
        setLifted(FILES.map((_, i) => i).filter((i) => RANK[prev][i] !== RANK[next][i]));
        return next;
      });
      await wait(650);
      setLifted([]);
    }
  });
  const left = (625 - W) / 2;
  return (
    <Stage>
      <LiquidGroup unit={UNIT} axis="x" className="absolute" style={{ left: u(left), top: u(56), width: u(W), height: u(PICK_H) }}>
        <div className="relative" style={{ width: u(W), height: u(PICK_H) }}>
          <Liquid radius="capsule" className="absolute inset-0" />
          <Liquid radius="capsule" tint={signal.fill} className="absolute" style={{ left: u(4 + sort * SEG), top: u(4), width: u(SEG), height: u(PICK_H - 8), transition: tr(["left"], "snap") }} />
        </div>
      </LiquidGroup>
      <div className="absolute flex" style={{ left: u(left), top: u(56), width: u(W), height: u(PICK_H), zIndex: 2 }}>
        {SORTS.map((s, i) => (
          <span key={s} className="flex flex-1 items-center justify-center" style={{ fontSize: u(16), color: i === sort ? signal.on : ground.text, transition: "color 200ms" }}>{s}</span>
        ))}
      </div>
      {FILES.map((f, i) => {
        const place = RANK[sort][i], up = lifted.includes(i);
        return (
          <div key={f.name} className="absolute flex items-center" style={{
            left: u(left), top: u(TOP + place * (ROW_H + GAP)), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
            borderRadius: u(16), background: ground.surface, boxShadow: up ? `inset 0 0 0 1px ${ground.line}, 0 ${u(8)} ${u(22)} rgba(0,0,0,.16)` : `inset 0 0 0 1px ${ground.line}`,
            transform: `scale(${up ? 1.03 : 1})`, zIndex: up ? 3 : 1,
            transition: `${tr(["top"], { duration: 0.6, bounce: 0.15 }, place * 35)}, ${tr(["transform"], up ? "press" : "settle")}, box-shadow 250ms`,
          }}>
            <span style={{ width: u(28), height: u(28), borderRadius: u(8), background: f.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: u(16), whiteSpace: "nowrap" }}>{f.name}</span>
            <span style={{ fontSize: u(13), color: ground.muted, whiteSpace: "nowrap" }}>{f.meta}</span>
          </div>
        );
      })}
    </Stage>
  );
}
