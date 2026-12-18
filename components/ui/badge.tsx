import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A small pill: tinted accent, a quiet surface, or an outline. */
export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "accent" | "outline"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center gap-1.5 rounded-[11px] px-2.5 text-[12px] font-medium",
        tone === "accent" && "bg-fill text-foreground",
        tone === "neutral" && "bg-fill text-muted",
        tone === "outline" && "text-muted shadow-[inset_0_0_0_1px_var(--line-strong)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * The hero eyebrow: a fill chip with a small green live glyph. Children
 * after the first read as the quieter half, set off by a hairline (see LiveViews).
 */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-[30px] items-center gap-2 rounded-[12px] bg-fill pr-3 pl-2.5 text-[13px] font-medium text-foreground", className)}>
      {/* Live: the small status glyph in green, still. */}
      <span className="size-[6px] rounded-full bg-success" />
      {children}
    </span>
  );
}
