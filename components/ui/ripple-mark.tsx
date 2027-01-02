import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * The navbar's logo mark as inline SVG (Saivion picked "Ripple", 2026-12-15): the same tile and pieces as
 * /logo-mark.png, drawn piece by piece so a hover can run a pop through them from the top-left corner to the
 * bottom-right. Each piece carries --d, its place along that diagonal (0 to 1), and `.logo-ripple` in
 * app/globals.css times the pop from it. Geometry traced from /logo.png on a 1024 box.
 */
const S = 107;
const PIECES: [number, number][] = [
  // The two loose chains tumbling down the stairs.
  [284, 137], [357, 222], [445, 302], [135, 278], [219, 358], [303, 440],
  // The grid.
  [657, 166], [780, 166], [780, 289], [535, 411], [780, 411], [412, 534], [535, 534], [657, 534], [780, 534],
  [167, 656], [535, 656], [657, 656], [780, 656], [167, 777], [290, 777], [412, 777], [535, 777], [657, 777], [780, 777],
];

export function RippleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1024 1024" aria-hidden className={cn("logo-ripple-mark size-[22px] shrink-0 overflow-visible", className)}>
      <rect width="1024" height="1024" rx="300" fill="#ff0000" />
      {PIECES.map(([x, y]) => (
        <rect key={`${x}-${y}`} className="lr-p" x={x} y={y} width={S} height={S} rx="28" fill="#ffffff" style={{ "--d": ((x + y + S) / 2048).toFixed(3) } as CSSProperties} />
      ))}
    </svg>
  );
}

/** The name, one span per letter so the ripple can carry on through it. Screen readers read the link's label. */
export function RippleName({ text = "SwiftPieces", className }: { text?: string; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex", className)}>
      {[...text].map((c, i) => (
        <span key={i} className="lr-ch inline-block" style={{ "--c": i } as CSSProperties}>{c}</span>
      ))}
    </span>
  );
}
