"use client";
import { useEffect, useState, type ReactNode } from "react";
import { accent, font, ground, shade } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/* Section Fold. The loop does what the Swift piece does: a tap on a section title folds its rows into a stack of
   cards with an outline count while the next section slides up, and a second tap deals them back out. The stage is 4:3;
   one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours come from the stage's --pv-* variables. */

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

const TODAY = [
  { title: "Standup notes", time: "9:30", icon: "chat" },
  { title: "Lunch with Ana", time: "12:30", icon: "fork" },
  { title: "Gym", time: "18:00", icon: "gym" },
];
const EARLIER = [
  { title: "Dentist", time: "Mon", icon: "plus" },
  { title: "Car service", time: "Sat", icon: "car" },
  { title: "Haircut", time: "Fri", icon: "user" },
];
const W = 400, ROW_H = 48, GAP = 8, TOP = 34, HEAD_H = 30, PEEK = 6, SECTION_GAP = 18;
const FOLD = { duration: 0.5, bounce: 0.16 };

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

type Row = { title: string; time: string; icon: string };

function Header({ left, top, title, folded, count }: { left: number; top: number; title: string; folded: boolean; count: number }) {
  return (
    <div className="absolute flex items-center" style={{ left: u(left + 4), top: u(top), width: u(W - 8), height: u(22), gap: u(6), fontSize: u(14), color: ground.muted, transition: tr(["top"], FOLD) }}>
      <svg viewBox="0 0 24 24" style={{ width: u(15), height: u(15), color: accent.main, transform: `rotate(${folded ? -90 : 0}deg)`, transition: tr(["transform"], FOLD) }} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M7 10l5 5 5-5" /></svg>
      {title}
      <span style={{ marginLeft: "auto", background: accent.main, color: accent.on, borderRadius: u(8), padding: `0 ${u(7)}`, fontSize: u(11), fontWeight: 500, lineHeight: 1.8, fontVariantNumeric: "tabular-nums", opacity: folded ? 1 : 0, transform: `scale(${folded ? 1 : 0.5})`, transition: `opacity 200ms, ${tr(["transform"], "success")}` }}>{count}</span>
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
            borderRadius: u(18), background: GLASS, boxShadow: glassShadow(),
            transform: `scale(${folded ? 1 - Math.min(i, 3) * 0.04 : 1})`, transformOrigin: "bottom center",
            transition: tr(["top", "transform"], FOLD, step * 35),
          }}>
            <Tile icon={r.icon} hide={folded && i > 0} />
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
