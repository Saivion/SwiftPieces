import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "dark" | "pro";
type Size = "sm" | "md" | "lg";

// Clear glass (2026-12-16): squircle corners at about 42% of the height (36 → 15, 44 → 18, 48 → 20), never a
// capsule. Primary is ink (brand `.btn-solid`), secondary clear glass (`.btn-glass`), weight 500. Red is never a button colour.
const base = "group inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium tracking-[-0.01em] select-none transition-[background-color,color,opacity,transform,box-shadow] duration-300 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 active:scale-[0.985]";
const variants: Record<Variant, string> = {
  primary: "btn-solid",
  // Clear glass, for the second action beside a primary.
  secondary: "btn-glass",
  // A quiet fill, for a third action or a toolbar.
  ghost: "bg-fill text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]",
  outline: "bg-transparent text-foreground shadow-[inset_0_0_0_1px_var(--line-strong)] hover:bg-fill",
  dark: "btn-glass",
  // Get Pro: the ink primary (`.btn-pro` in app/globals.css).
  pro: "btn-pro",
};
const sizes: Record<Size, string> = { sm: "h-9 rounded-[15px] px-4 text-[13.5px]", md: "h-11 rounded-[18px] px-5 text-[14.5px]", lg: "h-12 rounded-[20px] px-6 text-[15px]" };

type Props = { variant?: Variant; size?: Size; href?: string; children: ReactNode; className?: string } & Omit<ComponentProps<"button">, "children">;

/** A button's classes on their own, for a link that needs its own handlers or a ref (Button's link takes neither). */
export const buttonClass = (variant: Variant = "primary", size: Size = "md", className?: string) => cn(base, variants[variant], sizes[size], className);

export function Button({ variant = "primary", size = "md", href, className, children, ...rest }: Props) {
  const cls = cn(base, variants[variant], sizes[size], className);
  const inner = <>{children}</>;
  if (href) return href.startsWith("http") ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
  return <button type="button" className={cls} {...rest}>{inner}</button>;
}

/**
 * A forward arrow. It slides on its host's hover; with `motion` it plays the animated-icon nudge
 * instead (globals.css .ai-nudge), like the icons around it.
 */
export function Arrow({ className, motion = false }: { className?: string; motion?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4", motion ? "ai ai-nudge overflow-visible" : "transition-transform duration-300 ease-out group-hover:translate-x-0.5", className)} fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const cls = cn("group/l inline-flex items-center gap-2 text-sm font-medium text-foreground", className);
  const inner = (<><span className="u-link">{children}</span><Arrow className="group-hover/l:translate-x-1" /></>);
  return href.startsWith("http") ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}
