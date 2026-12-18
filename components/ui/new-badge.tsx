import { cn } from "@/lib/cn";

/**
 * Small badge for something that just launched (pieces shipped in the last 30 days, the Library's New
 * count) or is still in Beta. Clear glass (2026-12-16): the one outline chip (brand `.chip-outline`),
 * ink label inside a strong hairline, radius 8 at 20px tall. No pink pill, no tint.
 * `solid` is for a badge laid over a preview, where a hairline would get lost: a glass chip.
 */
export function NewBadge({ className, children = "New", solid: isSolid = false }: { className?: string; children?: string; solid?: boolean }) {
  return (
    <span className={cn("chip-outline", isSolid && "bg-[var(--glass)] shadow-[var(--glass-shadow-sm)]", className)}>
      {children}
    </span>
  );
}
