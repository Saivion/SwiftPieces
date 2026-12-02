"use client";
// The checks, as a pill on the stage that opens the list: what passes, what doesn't, and a Fix for
// each thing that doesn't.
import { useEffect, useMemo, useRef, useState } from "react";
import { openChecks, runChecks, type Check } from "@/lib/icon-studio/checks";
import { bar } from "@/components/create/tool-ui";
import { Icon, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import type { IconStudioState } from "./use-studio";

const dot = (level: Check["level"]) => (level === "pass" ? "bg-[#1fae6b]" : level === "warn" ? "bg-[#f5a524]" : "bg-accent");

export function CheckList({ studio, checks, compact }: { studio: IconStudioState; checks: Check[]; compact?: boolean }) {
  const list = compact ? checks.filter((c) => c.level !== "pass") : checks;
  return (
    <ul className="flex flex-col gap-1">
      {list.map((c) => (
        <li key={c.id} className="flex items-start gap-2.5 rounded-[14px] bg-surface px-3 py-2.5">
          <span aria-hidden className={cn("mt-[5px] size-2 flex-none rounded-full", dot(c.level))} />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium text-foreground">{c.title}</span>
            <span className="mt-0.5 block text-[12px] leading-[17px] text-muted">{c.detail}</span>
          </span>
          {c.fix ? <button type="button" onClick={() => studio.edit(c.fix!.apply)} className={cn("mt-0.5 inline-flex h-7 flex-none items-center rounded-[11.5px] bg-foreground px-2.5 text-[12px] font-semibold text-background hover:opacity-90", focus)}>{c.fix.label}</button> : null}
        </li>
      ))}
    </ul>
  );
}

export function useChecks(studio: IconStudioState) {
  return useMemo(() => runChecks(studio.doc), [studio.doc]);
}

export function ChecksPill({ studio, checks }: { studio: IconStudioState; checks: Check[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const n = openChecks(checks);
  const fail = checks.some((c) => c.level === "fail");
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
  return (
    <div ref={wrap} className="relative flex-none">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn(bar, "gap-2 px-3.5 text-[13.5px] font-medium whitespace-nowrap text-foreground max-md:h-11", focus)}>
        <span aria-hidden className={cn("size-2 rounded-full", n ? (fail ? "bg-accent" : "bg-[#f5a524]") : "bg-[#1fae6b]")} />
        {n ? `${n} to check` : <>Checks pass{Icon.check}</>}
      </button>
      {open ? (
        <div role="dialog" aria-label="Checks" className="absolute right-0 bottom-[58px] z-30 w-[min(380px,calc(100vw-48px))] rounded-[22px] bg-surface-2 p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)]">
          <p className="px-2 pt-1.5 pb-2.5 text-[12.5px] leading-[18px] text-muted">Checked as you work. Fix changes the icon; Undo takes it back.</p>
          <div className="max-h-[52vh] overflow-y-auto [scrollbar-width:thin]"><CheckList studio={studio} checks={checks} /></div>
        </div>
      ) : null}
    </div>
  );
}
