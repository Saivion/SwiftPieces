"use client";
// The export sheet: which files, and what becomes of every effect on the way out. Everything in the
// studio is free to try, and so is one full-size PNG of the icon; the Xcode-ready files (.icon,
// baked layers, the flat set, renditions, the family) are what Pro, the App Icon Studio add-on or
// the Creative Suite unlock.
import { useEffect, useState } from "react";
import { proPlans } from "@/lib/pro-catalog";
import { proSignInUrl, type ProSession } from "@/lib/pro-bridge";
import { pro as proSite } from "@/lib/site";
import type { Check } from "@/lib/icon-studio/checks";
import { canSaveToFolder, effectRows, exportFreePng, runExport, type ExportChoice } from "@/lib/icon-studio/export";
import { groupBudget } from "@/lib/icon-studio/export/icon-json";
import { MAX_GROUPS, needsNewestXcode, studioInUse } from "@/lib/icon-studio/model";
import { ProBadge } from "@/components/ui/pro-badge";
import { Icon, Seg, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { CheckList } from "./checks";
import { EffectChip } from "./panel";
import type { IconStudioState } from "./use-studio";

function Box({ on }: { on: boolean }) {
  return <span className={cn("grid size-[18px] flex-none place-items-center rounded-[6px] border transition-colors", on ? "border-transparent bg-foreground text-background" : "border-[var(--line-strong)] text-transparent")}>{Icon.check}</span>;
}

const OUTCOME: Record<string, string> = { Baked: "text-foreground", "Drawn in": "text-foreground", Dropped: "text-accent", Written: "text-foreground", "Not used": "text-subtle" };

export function ExportSheet({ studio, session, checks, onClose }: { studio: IconStudioState; session: ProSession; checks: Check[]; onClose: () => void }) {
  const { doc, images } = studio;
  const paid = session === "pro";
  const use = studioInUse(doc);
  const anyStudio = use.dispersion || use.glow || use.highlight || use.grain;
  const bakeable = use.dispersion || use.glow || use.highlight;
  const [choice, setChoice] = useState<ExportChoice>({ icon: bakeable && groupBudget(doc, true) <= MAX_GROUPS ? "baked" : "native", flat: true, renditions: false, family: doc.variants.length > 0 });
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const budget = groupBudget(doc, choice.icon === "baked" && bakeable);
  const over = budget > MAX_GROUPS;
  const failing = checks.some((c) => c.level === "fail");
  const nothing = choice.icon === "none" && !choice.flat && !choice.renditions && !(choice.family && doc.variants.length);
  const mode = choice.icon === "none" ? "flat" : choice.icon;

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
          <span className="block text-[12px] leading-[17px] text-subtle">{note}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Export the icon">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className="relative flex max-h-full w-full max-w-[540px] flex-col overflow-hidden rounded-[26px] bg-surface-2 shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)]">
        <div className="flex flex-none items-center justify-between gap-3 px-6 pt-5 pb-1">
          <h2 className="text-[19px] font-normal tracking-[-0.02em]">Export for Xcode</h2>
          <button type="button" aria-label="Close" onClick={() => !busy && onClose()} className={cn("grid size-[34px] place-items-center rounded-[14.3px] text-muted hover:bg-surface hover:text-foreground", focus)}>{Icon.close}</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 [scrollbar-width:thin]">
          <p className="text-[13.5px] leading-[21px] text-muted">Drawn in your browser, at Apple's sizes. Nothing is uploaded.</p>

          {!paid && session !== "checking" ? (
            <div className="mt-4 rounded-[18px] bg-surface p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-medium"><ProBadge size="sm" tone="addon" label="Add-On" className="!rotate-0" />Xcode files come with the App Icon Studio add-on</p>
              <p className="mt-1.5 text-[13px] leading-[20px] text-muted">${proPlans.tool} once, for life: the .icon, baked layers, the flat set, renditions and alternate icons. Also in the Creative Suite and Pro. The 1024 PNG below is free.</p>
              {session === "signed-out" ? <a href={proSignInUrl(typeof location === "undefined" ? "" : location.href)} className={cn("mt-2 -ml-1 inline-flex h-8 items-center rounded-[13px] px-2 text-[13px] font-medium text-foreground underline-offset-4 hover:underline", focus)}>Have it already? Sign in</a> : null}
            </div>
          ) : null}

          {checks.some((c) => c.level !== "pass") ? (
            <>
              <h3 className="mt-5 mb-2 text-[13px] font-medium">Before you export</h3>
              <CheckList studio={studio} checks={checks} compact />
            </>
          ) : null}

          <h3 className="mt-5 mb-2 flex items-center justify-between text-[13px] font-medium">Icon Composer file<span className={cn("font-normal tabular-nums", over ? "text-accent" : "text-subtle")}>{budget} of {MAX_GROUPS} groups</span></h3>
          <Seg label="Icon Composer file" fill value={choice.icon} onChange={(v) => setChoice((c) => ({ ...c, icon: v }))} options={[{ id: "native", label: "Native .icon", title: "Apple's own effects only." }, { id: "baked", label: ".icon + baked layers", title: "Studio effects kept, as image layers inside the .icon." }, { id: "none", label: "None" }]} />
          <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">
            {choice.icon === "native" ? "AppIcon.icon with live system glass. The studio's own effects are left out, as listed below." : choice.icon === "baked" ? (bakeable ? "The same file, plus one group of image layers (glass off) holding the studio effects, for Default and Dark." : "Nothing to bake: no studio effects are in use, so this writes the native file.") : "No .icon is written."}
            {over ? " That is one group too many: join two groups in Arrange, or choose Native." : ""}
            {choice.icon !== "none" && needsNewestXcode(doc) ? " Uses refraction or placed highlights: needs the newest Xcode." : ""}
          </p>

          {anyStudio ? (
            <ul className="mt-2.5 flex flex-col gap-1">
              {effectRows(doc, mode).filter((r) => r.inUse).map((r) => (
                <li key={r.key} className="flex h-9 items-center justify-between gap-3 rounded-[15px] bg-surface px-3.5 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2 text-muted"><span className="truncate">{r.name}</span><EffectChip route={r.key === "grain" ? "flat" : "bake"} /></span>
                  <span className={cn("flex-none font-medium", OUTCOME[r.outcome])}>{r.outcome}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <h3 className="mt-5 mb-2 text-[13px] font-medium">Also write</h3>
          <ul className="flex flex-col gap-1.5">
            {option(choice.flat, () => setChoice((c) => ({ ...c, flat: !c.flat })), "Flat PNG set", "AppIcon.appiconset: Default, Dark and Tinted, no alpha, every effect drawn in. For iOS 18 and earlier.", "3 × 1024")}
            {option(choice.renditions, () => setChoice((c) => ({ ...c, renditions: !c.renditions })), "Rendition PNGs", "All six looks with the tile's shape cut out, for docs and marketing.", "18 files")}
            {option(choice.family && doc.variants.length > 0, () => setChoice((c) => ({ ...c, family: !c.family })), "Alternate icons", doc.variants.length ? "One set per alternate, the SwiftUI picker, and what to set in Xcode." : "Add alternates in the Family tab first.", doc.variants.length ? `${doc.variants.length + 1} icons` : undefined, !doc.variants.length)}
          </ul>
          <p className="mt-3 px-1 text-[12px] leading-[18px] text-subtle">For Xcode 26 and later use the .icon. For App Store Connect and marketing use the 1024 PNG. Flat images carry the preview's glass, so the system's live glass isn't added again.</p>
        </div>
        <div className="flex flex-none flex-wrap items-center gap-2 border-t border-[var(--line)] px-6 py-4">
          <p className="min-w-[140px] flex-1 text-[12.5px] leading-[18px] text-muted" aria-live="polite">
            {error ? <span className="text-accent">{error}</span> : busy ? `Drawing ${busy.done} of ${busy.total}…` : done ? done : failing ? "Fix the failing check first." : paid ? (nothing ? "Choose something to write." : "One zip, ready to drag into Xcode.") : "The 1024 PNG is free, with no mark of ours."}
          </p>
          <button type="button" disabled={!!busy} onClick={() => void free()} className={cn("inline-flex h-10 flex-none items-center gap-2 rounded-[17px] px-3.5 text-[13.5px] font-semibold text-foreground ring-1 ring-[var(--line-strong)] transition-colors hover:bg-surface disabled:opacity-40", focus)}>1024 PNG</button>
          {paid || session === "checking" ? (
            <>
              {paid && canSaveToFolder() ? <button type="button" disabled={!!busy || nothing || over || failing} onClick={() => void run(true)} title="Write the files straight into a folder" className={cn("inline-flex h-10 flex-none items-center rounded-[17px] px-3.5 text-[13.5px] font-semibold text-foreground ring-1 ring-[var(--line-strong)] transition-colors hover:bg-surface disabled:opacity-40 max-sm:hidden", focus)}>To a folder</button> : null}
              <button type="button" disabled={!!busy || !paid || nothing || over || failing} onClick={() => void run(false)} className={cn("relative inline-flex h-10 flex-none items-center gap-2 overflow-hidden rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity disabled:opacity-40", focus)}>
                {busy ? <span aria-hidden className="absolute inset-y-0 left-0 bg-background/20 transition-[width]" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /> : null}
                <span className="relative flex items-center gap-2">{Icon.download}{busy ? "Exporting" : "Export"}</span>
              </button>
            </>
          ) : (
            <a href={proSite.create} className={cn("inline-flex h-10 flex-none items-center gap-2 rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>{Icon.download}Unlock Export</a>
          )}
        </div>
      </div>
    </div>
  );
}
