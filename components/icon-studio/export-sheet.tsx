"use client";
// The export sheet, as Screenshot Studio's: a short list of files and one button. The checks live in their own pill. Everything in the
// studio is free to try, and so is one full-size PNG of the icon; the Xcode-ready files (.icon,
// baked layers, the flat set, renditions, the family) are what Pro, the App Icon Studio add-on or
// the Creative Suite unlock.
import { useEffect, useState } from "react";
import { proPlans } from "@/lib/pro-catalog";
import { proSignInUrl, type ProSession } from "@/lib/pro-bridge";
import { pro as proSite } from "@/lib/site";
import type { Check } from "@/lib/icon-studio/checks";
import { exportFreePng, runExport, type ExportChoice } from "@/lib/icon-studio/export";
import { groupBudget } from "@/lib/icon-studio/export/icon-json";
import { MAX_GROUPS, studioInUse } from "@/lib/icon-studio/model";
import { ProBadge } from "@/components/ui/pro-badge";
import { Icon, Seg, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import type { IconStudioState } from "./use-studio";

function Box({ on }: { on: boolean }) {
  return <span className={cn("grid size-[18px] flex-none place-items-center rounded-[6px] border transition-colors", on ? "border-transparent bg-foreground text-background" : "border-[var(--line-strong)] text-transparent")}>{Icon.check}</span>;
}

export function ExportSheet({ studio, session, checks, onClose }: { studio: IconStudioState; session: ProSession; checks: Check[]; onClose: () => void }) {
  const { doc, images } = studio;
  const paid = session === "pro";
  const use = studioInUse(doc);
  const bakeable = use.dispersion || use.glow || use.highlight;
  const [choice, setChoice] = useState<ExportChoice>({ icon: bakeable && groupBudget(doc, true) <= MAX_GROUPS ? "baked" : "native", flat: true, renditions: false, family: doc.variants.length > 0 });
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const budget = groupBudget(doc, choice.icon === "baked" && bakeable);
  const over = budget > MAX_GROUPS;
  const failing = checks.some((c) => c.level === "fail");
  const nothing = choice.icon === "none" && !choice.flat && !choice.renditions && !(choice.family && doc.variants.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const run = async (folder: boolean) => {
    if (!paid || nothing || over) return;
    setError(null);
    setDone(null);
    setBusy({ done: 0, total: 1 });
    try {
      const n = await runExport(doc, images, choice, { folder, onProgress: (d, t) => setBusy({ done: d, total: t }) });
      setDone(`${n} files ${folder ? "written to your folder" : "in one zip, in your downloads"}.`);
    } catch (e) {
      setError(e instanceof Error && e.message.length < 160 ? e.message : "The export didn't finish. Try again.");
    } finally {
      setBusy(null);
    }
  };
  const free = async () => {
    setError(null);
    try {
      await exportFreePng(doc, images);
      setDone("The 1024 PNG is in your downloads.");
    } catch {
      setError("The PNG didn't save. Try again.");
    }
  };

  const option = (on: boolean, toggle: () => void, title: string, note: string, aside?: string, disabled?: boolean) => (
    <li>
      <button type="button" aria-pressed={on} disabled={disabled} onClick={toggle} className={cn("flex w-full items-center gap-3 rounded-[15px] bg-surface px-3.5 py-2 text-left disabled:opacity-50", focus, !disabled && "hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]")}>
        <Box on={on} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[13.5px] text-foreground">{title}{aside ? <span className="text-[12px] text-subtle tabular-nums">{aside}</span> : null}</span>
          <span className="block truncate text-[12px] text-subtle">{note}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Export the icon">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className="relative flex max-h-full w-full max-w-[520px] flex-col overflow-hidden rounded-[26px] bg-surface-2 shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)]">
        <div className="flex flex-none items-center justify-between gap-3 px-6 pt-5 pb-1">
          <h2 className="text-[19px] font-normal tracking-[-0.02em]">Export for Xcode</h2>
          <button type="button" aria-label="Close" onClick={() => !busy && onClose()} className={cn("grid size-[34px] place-items-center rounded-[14.3px] text-muted hover:bg-surface hover:text-foreground", focus)}>{Icon.close}</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 [scrollbar-width:thin]">
          <p className="text-[13.5px] leading-[21px] text-muted">Xcode-ready files, drawn in your browser.</p>

          {!paid && session !== "checking" ? (
            <div className="mt-4 rounded-[18px] bg-surface p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-medium"><ProBadge size="sm" tone="addon" label="Add-On" className="!rotate-0" />Xcode files come with the Icon Studio add-on</p>
              <p className="mt-1.5 text-[13px] leading-[20px] text-muted">${proPlans.tool} once, for life. Also in the Creative Suite and Pro. A 1024 PNG is free.</p>
              {session === "signed-out" ? <a href={proSignInUrl(typeof location === "undefined" ? "" : location.href)} className={cn("mt-2 -ml-1 inline-flex h-8 items-center rounded-[13px] px-2 text-[13px] font-medium text-foreground underline-offset-4 hover:underline", focus)}>Have it already? Sign in</a> : null}
            </div>
          ) : null}

          <h3 className="mt-5 mb-2 text-[13px] font-medium">Files</h3>
          <ul className="flex flex-col gap-1.5">
            {option(choice.icon !== "none", () => setChoice((c) => ({ ...c, icon: c.icon === "none" ? (bakeable && groupBudget(doc, true) <= MAX_GROUPS ? "baked" : "native") : "none" })), "Icon Composer file", "For Xcode 26 and later, with live system glass.", "AppIcon.icon")}
            {option(choice.flat, () => setChoice((c) => ({ ...c, flat: !c.flat })), "Asset catalog", "Default, Dark and Tinted, for earlier Xcode.", "3 × 1024")}
            {option(choice.renditions, () => setChoice((c) => ({ ...c, renditions: !c.renditions })), "Rendition PNGs", "All six looks, for docs and marketing.", "18 files")}
            {doc.variants.length ? option(choice.family, () => setChoice((c) => ({ ...c, family: !c.family })), "Alternate icons", "A set for each, with the SwiftUI picker.", `${doc.variants.length + 1} icons`) : null}
          </ul>

          {bakeable && choice.icon !== "none" ? (
            <>
              <h3 className="mt-5 mb-2 text-[13px] font-medium">Studio effects in the .icon</h3>
              <Seg label="Studio effects in the .icon" fill value={choice.icon} onChange={(v) => setChoice((c) => ({ ...c, icon: v }))} options={[{ id: "baked", label: "Keep", title: "Glow, dispersion and highlights go in as image layers." }, { id: "native", label: "Leave out", title: "Apple's own glass only." }]} />
              {over ? <p className="mt-2 px-1 text-[12px] leading-[18px] text-accent">Keeping them takes a fifth group, and Apple allows four. Leave them out, or join two groups in Arrange.</p> : null}
            </>
          ) : null}
        </div>
        <div className="flex flex-none items-center gap-3 border-t border-[var(--line)] px-6 py-4">
          <p className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-muted" aria-live="polite">
            {error ? <span className="text-accent">{error}</span> : busy ? `Drawing ${busy.done} of ${busy.total}…` : done ? done : failing ? "Fix the failing check first." : paid ? (nothing ? "Choose a file to export." : "One zip, ready for Xcode.") : "Ready once export is unlocked."}
          </p>
          {paid || session === "checking" ? (
            <button type="button" disabled={!!busy || !paid || nothing || over || failing} onClick={() => void run(false)} className={cn("relative inline-flex h-10 flex-none items-center gap-2 overflow-hidden rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity disabled:opacity-40", focus)}>
              {busy ? <span aria-hidden className="absolute inset-y-0 left-0 bg-background/20 transition-[width]" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /> : null}
              <span className="relative flex items-center gap-2">{Icon.download}{busy ? "Exporting" : "Export"}</span>
            </button>
          ) : (
            <>
              <button type="button" onClick={() => void free()} className={cn("inline-flex h-10 flex-none items-center rounded-[17px] px-3.5 text-[13.5px] font-semibold text-foreground ring-1 ring-[var(--line-strong)] transition-colors hover:bg-surface", focus)}>Free PNG</button>
              <a href={proSite.create} className={cn("inline-flex h-10 flex-none items-center gap-2 rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>{Icon.download}Unlock Export</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
