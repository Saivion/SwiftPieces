"use client";
import { useEffect, useState, type ReactNode } from "react";
import { accent, font, ground, shade } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup } from "./piece-liquid";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/* Sort Reflow. The loop does what the Swift piece does: the glass lens flows to a new sort and each row that moves
   lifts and slides to its new place a beat after the one above it. The stage is 4:3; one iOS point is 0.16cqw, so
   the stage is 625 x 469 points. Colours come from the stage's --pv-* variables, so the preview follows the site theme. */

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

/** One stroke icon family (1.7), in a neutral tile: rows carry no colour squares. */
const ICON: Record<string, string> = {
  doc: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  book: "M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H18v-3",
  plane: "M21 4L3 11l7 2.5L12.5 21z",
  cook: "M6 13h12v6a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM4 13h16M9 9.5c0-1.5 1-1.5 1-3M14 9.5c0-1.5 1-1.5 1-3",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  film: "M4 5h16v14H4zM8 5v14M16 5v14M4 9.5h4M16 9.5h4M4 14.5h4M16 14.5h4",
  sheet: "M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14",
  pages: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4",
  note: "M6 4h12v16H6zM9 9h6M9 13h6M9 17h3",
  map: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  wifi: "M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.5a3 3 0 0 1 4 0M12 19.5h.01",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 3 6",
  bag: "M5 8h14v12H5zM9 8V5h6v3",
  chat: "M5 5h14v10H10l-5 4z",
  fork: "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 0-3.5 3-3.5 7s1.5 4 3.5 4",
  gym: "M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12",
  plus: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8",
  car: "M5 16v-4.5L7 6h10l2 5.5V16zM5 16v2.5M19 16v2.5M5 11.5h14M8.5 14h.01M15.5 14h.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0",
};

function Tile({ icon, size = 28, hide = false }: { icon: string; size?: number; hide?: boolean }) {
  return (
    <span className="grid place-items-center" style={{ width: u(size), height: u(size), borderRadius: u(size * 0.32), background: FILL, color: ground.muted, flexShrink: 0, opacity: hide ? 0 : 1, transition: "opacity 200ms" }}>
      <svg viewBox="0 0 24 24" style={{ width: u(size * 0.58), height: u(size * 0.58) }} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={ICON[icon]} /></svg>
    </span>
  );
}

const SORTS = ["Name", "Recent", "Size"];
const FILES = [
  { name: "Budget.xlsx", meta: "2d · 48 KB", icon: "sheet" },
  { name: "Cover.png", meta: "1h · 2.1 MB", icon: "image" },
  { name: "Draft.pages", meta: "5m · 320 KB", icon: "pages" },
  { name: "Invoice.pdf", meta: "3d · 96 KB", icon: "doc" },
  { name: "Trailer.mov", meta: "4h · 1.2 GB", icon: "film" },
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
          <Liquid radius={19} tint={ground.field} className="absolute inset-0" />
          <Liquid radius={16} tint={LENS} className="absolute" style={{ boxShadow: lensShadow(),  left: u(4 + sort * SEG), top: u(4), width: u(SEG), height: u(PICK_H - 8), transition: tr(["left"], "snap") }} />
        </div>
      </LiquidGroup>
      <div className="absolute flex" style={{ left: u(left), top: u(56), width: u(W), height: u(PICK_H), zIndex: 2 }}>
        {SORTS.map((s, i) => (
          <span key={s} className="flex flex-1 items-center justify-center" style={{ fontSize: u(16), color: i === sort ? accent.main : ground.muted, fontWeight: i === sort ? 500 : 400, transition: "color 200ms" }}>{s}</span>
        ))}
      </div>
      {FILES.map((f, i) => {
        const place = RANK[sort][i], up = lifted.includes(i);
        return (
          <div key={f.name} className="absolute flex items-center" style={{
            left: u(left), top: u(TOP + place * (ROW_H + GAP)), width: u(W), height: u(ROW_H), gap: u(12), paddingInline: u(14),
            borderRadius: u(18), background: GLASS, boxShadow: glassShadow(up),
            transform: `scale(${up ? 1.03 : 1})`, zIndex: up ? 3 : 1,
            transition: `${tr(["top"], { duration: 0.6, bounce: 0.15 }, place * 35)}, ${tr(["transform"], up ? "press" : "settle")}, box-shadow 250ms`,
          }}>
            <Tile icon={f.icon} />
            <span style={{ flex: 1, fontSize: u(16), whiteSpace: "nowrap" }}>{f.name}</span>
            <span style={{ fontSize: u(13), color: ground.muted, whiteSpace: "nowrap" }}>{f.meta}</span>
          </div>
        );
      })}
    </Stage>
  );
}
