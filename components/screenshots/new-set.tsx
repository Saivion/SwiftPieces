"use client";
// New screenshot set, beside the app name: starts a fresh set blank, from a template, or from the sample. The set on screen is never
// lost: it stays one Undo away, and in the account's Saved if it was saved.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { focus } from "./controls";
import type { Studio } from "./use-studio";

const NewSetIcon = (
  <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 2.5H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V6.5" />
    <path d="M12 1.5v4M10 3.5h4" />
  </svg>
);

export function NewSet({ studio }: { studio: Studio }) {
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

  // A template starts from a blank set too, so picking one never restyles the set you had.
  const start = (kind: "blank" | "sample" | "template") => {
    studio.reset(kind === "sample" ? "sample" : "blank");
    if (kind === "template") studio.setView("templates");
    setOpen(false);
  };

  const choices = [
    { kind: "blank", name: "Blank", note: "One empty screen to drop yours on" },
    { kind: "template", name: "From a template", note: "Start from a layout App Store apps use" },
    { kind: "sample", name: "Sample", note: "Three example screens with words to edit" },
  ] as const;

  return (
    <span ref={wrap} className="relative flex-none">
      <button
        type="button"
        aria-label="New screenshot set"
        title="New screenshot set"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn("grid size-9 place-items-center rounded-[15px] text-muted transition-colors hover:bg-surface hover:text-foreground", open && "bg-surface text-foreground", focus)}
      >
        {NewSetIcon}
      </button>
      {open ? (
        <span role="menu" aria-label="New screenshot set" className="absolute top-[50px] left-0 z-30 block w-[288px] rounded-[18px] bg-surface-2 p-1.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)]">
          <span className="block px-3 pt-2 pb-1 text-[12px] font-medium text-subtle">New screenshot set</span>
          {choices.map((c) => (
            <button key={c.kind} type="button" role="menuitem" onClick={() => start(c.kind)} className={cn("block w-full cursor-pointer rounded-[13px] px-3 py-2 text-left transition-colors hover:bg-surface", focus)}>
              <span className="block text-[13.5px] font-medium text-foreground">{c.name}</span>
              <span className="block text-[12.5px] leading-[18px] text-muted">{c.note}</span>
            </button>
          ))}
          <span className="mt-1 block border-t border-[var(--line)] px-3 pt-2 pb-1 text-[12px] leading-[17px] text-subtle">Your current set isn't lost. Undo brings it back, and saved sets stay in Saved.</span>
        </span>
      ) : null}
    </span>
  );
}
