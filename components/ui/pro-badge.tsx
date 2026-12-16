import { cn } from "@/lib/cn";

/**
 * The Pro badge (2026-12-16): the Frosted chip, Clear glass over the Foundation Light shader in the red (`.pro-badge`, app/globals.css; the accent #ff0000),
 * on brand `.chip-outline`), ink label in a strong hairline. `tone="games"` and `tone="addon"` keep their
 * labels and class names for anything that targets them, but share the one look; no foil, no colourway.
 * `size="md"` is a step taller (24px) for a badge that stands on its own.
 */
export function ProBadge({ label = "Pro", size = "md", tone = "pro", className }: { label?: string; size?: "sm" | "md"; tone?: "pro" | "games" | "addon"; className?: string }) {
  return (
    <span className={cn("pro-badge chip-outline", size === "md" && "h-6 rounded-[10px] px-2 text-[12px]", tone === "games" && "games-badge", tone === "addon" && "addon-badge", className)}>
      {label}
    </span>
  );
}
