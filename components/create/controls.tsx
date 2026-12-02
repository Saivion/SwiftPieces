"use client";
// The Create tools' small controls (Screenshot Studio, App Icon Studio), in the site's tokens: pills of the tray colour on the panel, corners
// about 42% of their height.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const field = "bg-surface transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function Group({ label, aside, children, className, anchor }: { label: string; aside?: ReactNode; children: ReactNode; className?: string; /** Where the panel scrolls to when this part is picked on the canvas. */ anchor?: string }) {
  return (
    <section data-anchor={anchor} className={cn("mt-6 scroll-mt-3 first:mt-0", className)}>
      <div className="mb-2.5 flex h-5 items-center justify-between gap-3 px-1">
        <h2 className="text-[13px] font-medium text-foreground">{label}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Pro's small tag on an option that comes with Pro. Hidden for Pro owners. */
export function ProTag({ show }: { show: boolean }) {
  return show ? (
    <span title="Pro" className="grid size-3.5 place-items-center rounded-full bg-[#f2361c] text-[#fff] ring-2 ring-[var(--surface-2)]">
      <svg aria-hidden viewBox="0 0 8 8" className="size-2" fill="currentColor"><rect x="3.3" y="1.6" width="1.4" height="4.8" rx=".7" /></svg>
      <span className="sr-only">Pro</span>
    </span>
  ) : null;
}

export function Seg<T extends string>({ value, options, onChange, label, className, fill }: { value: T; options: Array<{ id: T; label: ReactNode; title?: string }>; onChange: (v: T) => void; label: string; className?: string; fill?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex h-9 items-center gap-0.5 rounded-[15px] bg-surface p-[3px]", fill && "flex w-full", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          title={o.title}
          onClick={() => onChange(o.id)}
          className={cn("flex h-full items-center justify-center gap-1.5 rounded-[12.5px] px-3 text-[13px] whitespace-nowrap transition-colors", fill && "flex-1", focus, value === o.id ? "bg-surface-2 font-medium text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-[var(--line)]" : "text-muted hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Chevrons() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3 flex-none text-muted" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** One setting as one row: its name, its value, and the native menu under it. */
export function SelectRow({ label, value, options, onChange, className }: { label: string; value: string; options: ReadonlyArray<readonly [id: string, name: string]>; onChange: (v: string) => void; className?: string }) {
  const shown = options.find((o) => o[0] === value)?.[1] ?? value;
  return (
    <label className={cn("relative flex h-9 items-center justify-between gap-3 rounded-[15px] px-3.5 text-[13px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field, className)}>
      <span className="truncate text-muted">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-foreground">
        <span className="truncate">{shown}</span>
        <Chevrons />
      </span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0">
        {options.map((o) => (
          <option key={o[0]} value={o[0]}>{o[1]}</option>
        ))}
      </select>
    </label>
  );
}

/** A labelled slider: the value shown on the right, double-click to reset. */
export function Range({ label, value, min, max, step = 1, format, reset, onChange }: { label: string; value: number; min: number; max: number; step?: number; format?: (v: number) => string; reset?: number; onChange: (v: number) => void }) {
  return (
    <label className={cn("relative flex h-9 items-center gap-3 rounded-[15px] px-3.5 text-[13px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)} onDoubleClick={() => reset !== undefined && onChange(reset)}>
      <span className="w-[64px] flex-none text-muted">{label}</span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-[var(--line-strong)] accent-foreground outline-none [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-foreground [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground" />
      <span className="w-[38px] flex-none text-right text-[12px] text-subtle tabular-nums">{format ? format(value) : value}</span>
    </label>
  );
}

export function TextArea({ label, value, onChange, rows = 2, placeholder, dir }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; dir?: "rtl" | "ltr" }) {
  return (
    <label className="block">
      <span className="mb-1.5 block px-1 text-[12px] text-subtle">{label}</span>
      <textarea
        value={value}
        rows={rows}
        dir={dir}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn("block w-full resize-none rounded-[15px] bg-surface px-3.5 py-2.5 text-[13.5px] leading-[20px] text-foreground outline-none placeholder:text-subtle focus:outline-2 focus:outline-offset-1 focus:outline-accent", "[field-sizing:content]")}
      />
    </label>
  );
}

export function IconButton({ label, onClick, disabled, children, className }: { label: string; onClick?: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={cn("grid size-[34px] flex-none place-items-center rounded-[14.3px] text-muted transition-colors hover:bg-surface hover:text-foreground disabled:pointer-events-none disabled:opacity-35", focus, className)}>
      {children}
    </button>
  );
}

const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const Icon = {
  undo: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><path d="M6 3.5 3 6.5l3 3" /><path d="M3 6.5h6a3.5 3.5 0 0 1 0 7H7" /></svg>,
  redo: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><path d="m10 3.5 3 3-3 3" /><path d="M13 6.5H7a3.5 3.5 0 0 0 0 7h2" /></svg>,
  left: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>,
  right: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><path d="m6 3.5 4.5 4.5L6 12.5" /></svg>,
  copy: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path d="M10.5 5.5v-1a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1" /></svg>,
  trash: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><path d="M3 4.5h10M6.5 4.5v-1a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1M4.5 4.5l.5 8a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1l.5-8" /></svg>,
  grip: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor"><circle cx="6" cy="4" r="1.15" /><circle cx="10" cy="4" r="1.15" /><circle cx="6" cy="8" r="1.15" /><circle cx="10" cy="8" r="1.15" /><circle cx="6" cy="12" r="1.15" /><circle cx="10" cy="12" r="1.15" /></svg>,
  plusSm: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><path d="M8 3.5v9M3.5 8h9" /></svg>,
  plus: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><path d="M8 3v10M3 8h10" /></svg>,
  image: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><rect x="2" y="2.5" width="12" height="11" rx="2.5" /><circle cx="6" cy="6.5" r="1.1" /><path d="m3 12 3.5-3.5 2.5 2.5 2-2 2 2" /></svg>,
  download: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" /></svg>,
  close: <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...s}><path d="m4 4 8 8M12 4l-8 8" /></svg>,
  check: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s} strokeWidth={1.9}><path d="m3.5 8.5 3 3 6-7" /></svg>,
  lock: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="3.5" y="7" width="9" height="6.5" rx="2" /><path d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7" /></svg>,
  phone: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="4.5" y="1.5" width="7" height="13" rx="2" /></svg>,
  tablet: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="2.5" y="2" width="11" height="12" rx="2" /></svg>,
  portrait: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="5" y="2" width="6" height="12" rx="1.6" /><path d="M2 5.5v5" opacity=".45" /></svg>,
  landscape: <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" {...s}><rect x="2" y="5" width="12" height="6" rx="1.6" /><path d="M5.5 14h5" opacity=".45" /></svg>,
};
