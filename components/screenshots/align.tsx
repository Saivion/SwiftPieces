"use client";
// Lining a piece up on its shot: left, centre or right across it, and top, middle or foot down it.
// Two small segmented rows of icons, the pressed one showing where the piece already sits.
import type { ReactNode } from "react";
import { aligned, alignedOn, type Edge } from "@/lib/screenshots/direct";
import { cn } from "@/lib/cn";
import { focus } from "./controls";
import type { Studio } from "./use-studio";

const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** A line for the edge, and two bars that sit against it. Drawn for "across"; turned a quarter for "down". */
const glyph = (edge: "start" | "centre" | "end", down: boolean) => {
  const line = edge === "start" ? 2.5 : edge === "centre" ? 8 : 13.5;
  const bar = (len: number, at: number) => {
    const from = edge === "start" ? 4.6 : edge === "centre" ? 8 - len / 2 : 11.4 - len;
    return <rect x={from} y={at} width={len} height="3" rx="1.1" fill="currentColor" stroke="none" />;
  };
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s} style={down ? { transform: "rotate(90deg) scaleY(-1)" } : undefined}>
      <path d={`M${line} 2v12`} opacity={0.55} />
      {bar(7.4, 4)}
      {bar(4.6, 9)}
    </svg>
  );
};

const ROWS: Array<{ label: string; edges: Array<{ id: Edge; name: string; icon: ReactNode }> }> = [
  { label: "Line up across", edges: [{ id: "left", name: "Left", icon: glyph("start", false) }, { id: "center", name: "Centre", icon: glyph("centre", false) }, { id: "right", name: "Right", icon: glyph("end", false) }] },
  { label: "Line up down", edges: [{ id: "top", name: "Top", icon: glyph("start", true) }, { id: "middle", name: "Middle", icon: glyph("centre", true) }, { id: "bottom", name: "Bottom", icon: glyph("end", true) }] },
];

/** The align rows for one piece of a shot (`device`, `text`, `overlay:<id>`). Hidden until the canvas has drawn it. */
export function PieceAlign({ studio, shotId, piece, className }: { studio: Studio; shotId: string; piece: string; className?: string }) {
  const drawn = studio.hits[shotId];
  const hit = drawn?.list.find((x) => x.key === piece);
  const shot = studio.project.shots.find((x) => x.id === shotId);
  if (!drawn || !hit || !shot) return null;
  // The words line up their lines with the row across, so it shows how they line up rather than
  // where their box sits (a wide box sits on every edge at once).
  const across = piece === "text" && hit.text ? [hit.text.align] : null;
  const on = alignedOn(hit, drawn.w, drawn.h).filter((e) => !across || !["left", "center", "right"].includes(e)).concat(across ?? []);
  const go = (edge: Edge) => studio.setShot(shotId, aligned(shot, hit, drawn.list, drawn.w, drawn.h, edge), `align:${shotId}:${piece}:${edge}`);
  return (
    <div className={cn("flex gap-1.5", className)}>
      {ROWS.map((row) => (
        <div key={row.label} role="group" aria-label={row.label} className="flex h-9 flex-1 items-center gap-0.5 rounded-[15px] bg-surface p-[3px]">
          {row.edges.map((e) => {
            const pressed = on.includes(e.id);
            return (
              <button
                key={e.id}
                type="button"
                title={`Align ${e.name.toLowerCase()}`}
                aria-label={`Align ${e.name.toLowerCase()}`}
                aria-pressed={pressed}
                onClick={() => go(e.id)}
                className={cn("grid h-full flex-1 place-items-center rounded-[12.5px] transition-colors", focus, pressed ? "bg-surface-2 text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-[var(--line)]" : "text-muted hover:text-foreground")}
              >
                {e.icon}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
