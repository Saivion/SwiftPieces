import { strokes } from "@/components/advent/sketch";
import { cn } from "@/lib/cn";

/**
 * A door's hand-drawn logo (sketch.ts), ink only, on a 100 x 100 board. The strokes ink in one after
 * another when the logo enters (`.advent-ink`, globals.css), like the changelog sketches.
 */
export function DoorLogo({
  day,
  className,
}: {
  day: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("advent-ink", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokes(day).map((s, i) => (
        <path
          key={i}
          d={s.d}
          pathLength={1}
          style={{ ["--i" as string]: i }}
          fill={s.dot ? "currentColor" : "none"}
        />
      ))}
    </svg>
  );
}
