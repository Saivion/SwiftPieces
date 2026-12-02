"use client";
// New: start another icon, from the sample or from the spark alone. The one on screen stays one
// Undo away.
import { useEffect, useRef, useState } from "react";
import { focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import type { IconStudioState } from "./use-studio";

export function NewIcon({ studio }: { studio: IconStudioState }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex w-full flex-col rounded-[13px] px-3 py-2 text-left hover:bg-surface";
  return (
    <span ref={wrap} className="relative flex-none">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn("h-9 rounded-[15px] px-3 text-[13.5px] text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}>New</button>
      {open ? (
        <span role="menu" className="absolute top-[50px] left-0 z-30 block w-[240px] rounded-[18px] bg-surface-2 p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)]">
          <button type="button" role="menuitem" className={cn(item, focus)} onClick={() => { studio.reset("blank"); studio.setTab("mark"); setOpen(false); }}>
            <span className="text-[13.5px] font-medium text-foreground">Blank icon</span>
            <span className="text-[12px] leading-[17px] text-muted">One mark on a plain tile.</span>
          </button>
          <button type="button" role="menuitem" className={cn(item, focus)} onClick={() => { studio.reset("sample"); setOpen(false); }}>
            <span className="text-[13.5px] font-medium text-foreground">The sample</span>
            <span className="text-[12px] leading-[17px] text-muted">A spark on frosted plates, with two alternates.</span>
          </button>
          <span className="block px-3 pt-1 pb-1.5 text-[11.5px] leading-[16px] text-subtle">Undo brings back the icon you have now.</span>
        </span>
      ) : null}
    </span>
  );
}
