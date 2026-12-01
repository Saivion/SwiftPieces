"use client";
// Screenshot Studio: App Store screenshots made in the browser. One window, as the Styles studio
// and the Playground: a settings panel docked on the left, a bar over the canvas (device, view,
// language, undo, save, export), and the set itself on the canvas. The set stays in this browser as
// you go; Save keeps it in the account (save-button.tsx), to open again from Pro's Saved.
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/ui/logo";
import { ThemeButton } from "@/components/layout/theme-toggle";
import { ProBadge } from "@/components/ui/pro-badge";
import { useProSession, useToolSession, type ProSession } from "@/lib/pro-bridge";
import { proPlans } from "@/lib/pro-catalog";
import { localeName, type DeviceClass } from "@/lib/screenshots/model";
import { pro as proSite } from "@/lib/site";
import { cn } from "@/lib/cn";
import { Stage } from "./canvas";
import { Icon, IconButton, Seg, focus } from "./controls";
import { ExportSheet } from "./export-sheet";
import { SaveButton } from "./save-button";
import { Panel, type Tab } from "./panel";
import { StorePreview } from "./store-preview";
import { Templates } from "./templates";
import type { StoreRef } from "@/lib/screenshots/templates";
import { useStudio, type View } from "./use-studio";

/**
 * The visitor's tier here: "pro" with Pro, the Creative Suite or the Studio add-on, and whether that is
 * Pro itself (the header's badge says which). `known` turns true once the Pro site has answered (or
 * stopped answering): until then nothing tier-specific is drawn, so no badge shows in one place and
 * then jumps to another. In development, `?plan=pro`, `?plan=addon` or `?plan=free` stands in for
 * the Pro site's answer.
 */
function usePlan(): { session: ProSession; ownsPro: boolean; known: boolean } {
  const tool = useToolSession("studio");
  const plan = useProSession();
  const [forced, setForced] = useState<"pro" | "addon" | "free" | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      const v = new URLSearchParams(location.search).get("plan");
      if (v === "pro" || v === "addon" || v === "free") setForced(v);
    }
    // A slow Pro site never holds the studio back for long: past this, it opens as Free.
    const t = window.setTimeout(() => setGaveUp(true), 2500);
    return () => window.clearTimeout(t);
  }, []);
  if (forced) return { session: forced === "free" ? "free" : "pro", ownsPro: forced === "pro", known: true };
  const known = gaveUp || (tool !== "checking" && plan !== "checking");
  return { session: tool, ownsPro: plan === "pro", known };
}

// The header's floating bars: corners about 42% of their height, as everywhere on the site.
const bar = "flex h-12 items-center rounded-[20px] bg-surface-2 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_28px_-18px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)]";
const segBar = "h-12 gap-1 rounded-[20px] bg-surface-2 p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_28px_-18px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)] [&>button]:rounded-[15px] [&>button]:px-3.5 [&>button]:text-[13.5px] [&>button[aria-checked=true]]:bg-surface [&>button[aria-checked=true]]:shadow-none [&>button[aria-checked=true]]:ring-0";

export default function ScreenshotStudio({ onReady, refs }: { onReady?: () => void; refs: Record<string, StoreRef> }) {
  const studio = useStudio();
  const plan = usePlan();
  const { session, ownsPro } = plan;
  const pro = session === "pro";
  const [tab, setTab] = useState<Tab>("shot");
  const [exporting, setExporting] = useState(false);
  const [mark, setMark] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    // The shell stays up until the set and the visitor's tier are both known, so the studio opens drawn as it will stay.
    if (studio.loaded && plan.known) onReady?.();
  }, [studio.loaded, plan.known, onReady]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setMark(img);
    img.src = "/logo-mark.png";
  }, []);

  // Undo, redo, and moving through the set from the keyboard.
  const { undo, redo, project, selected, setSelected, remove } = studio;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (typing || exporting || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = project.shots.findIndex((s) => s.id === selected);
      if (e.key === "ArrowRight" && i < project.shots.length - 1) setSelected(project.shots[i + 1].id);
      else if (e.key === "ArrowLeft" && i > 0) setSelected(project.shots[i - 1].id);
      else if ((e.key === "Backspace" || e.key === "Delete") && el === document.body) remove(selected);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, project.shots, selected, setSelected, remove, exporting]);

  // A screenshot on the clipboard (⌘V after a simulator capture or a copy from Finder) lands in the
  // selected shot, as a dropped file would.
  const { setImage, device } = studio;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file || exporting) return;
      e.preventDefault();
      void setImage(selected, file, device);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [setImage, selected, device, exporting]);

  const openShot = (id: string) => {
    setSelected(id);
    setTab("shot");
  };

  return (
    <div className="grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,56fr)_minmax(0,44fr)] bg-surface lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-3 lg:p-3 xl:grid-cols-[372px_minmax(0,1fr)]">
      {/* The canvas, its bar floating over its top edge. */}
      <div className="relative min-h-0 min-w-0 overflow-hidden bg-background lg:order-2 lg:rounded-[22px] lg:ring-1 lg:ring-[var(--line)]">
        <header className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
          {/* Where you are, and the set's name: sized to the name, so it never cuts off. */}
          <div className={cn(bar, "min-w-0 gap-1 pr-2 pl-1.5")}>
            <Link href="/create" aria-label="Back to Create" title="Back to Create" className={cn("grid size-9 flex-none place-items-center rounded-[15px] text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}>{Icon.left}</Link>
            <nav aria-label="Breadcrumb" className="flex flex-none items-center gap-2 pr-0.5 pl-0.5 text-[13.5px] text-muted @max-[980px]:hidden">
              <Link href="/create" className="transition-colors hover:text-foreground">Create</Link>
              <span aria-hidden className="text-subtle">/</span>
            </nav>
            <label className="relative inline-grid min-w-0 max-w-[26ch] items-center @max-[1180px]:max-w-[16ch]">
              <span aria-hidden className="invisible col-start-1 row-start-1 truncate px-2.5 text-[13.5px] font-medium whitespace-pre">{studio.project.name || "App name"}</span>
              <input
                aria-label="App name"
                value={studio.project.name}
                onChange={(e) => studio.rename(e.target.value)}
                placeholder="App name"
                spellCheck={false}
                size={1}
                className="col-start-1 row-start-1 h-9 w-full min-w-[6ch] rounded-[15px] bg-transparent px-2.5 text-[13.5px] font-medium text-ellipsis text-foreground outline-none transition-colors placeholder:text-subtle hover:bg-surface focus:bg-surface"
              />
            </label>
          </div>
          <div className="mx-auto flex flex-none items-center gap-3 max-md:hidden">
            <Seg<DeviceClass> label="Device" value={studio.device} onChange={studio.setDevice} className={segBar} options={[{ id: "iphone", label: <>{Icon.phone}<span className="@max-[1180px]:sr-only">iPhone</span></>, title: "iPhone" }, { id: "ipad", label: <>{Icon.tablet}<span className="@max-[1180px]:sr-only">iPad</span>{plan.known && !pro ? <ProBadge size="sm" className="!rotate-0 scale-90" /> : null}</>, title: pro ? "iPad" : "iPad sizes export with Pro" }]} />
            <Seg<View> label="View" value={studio.view} onChange={studio.setView} className={segBar} options={[{ id: "canvas", label: "Canvas" }, { id: "templates", label: "Templates", title: "Start from a layout App Store apps use" }, { id: "store", label: "App Store", title: "See the set as search results and the product page show it" }]} />
          </div>
          <div className={cn(bar, "ml-auto flex-none gap-1 px-1.5")}>
            {studio.project.locales.length > 1 ? (
              <>
                <label className="relative flex h-9 items-center gap-1.5 rounded-[15px] px-3 text-[13.5px] text-foreground transition-colors hover:bg-surface">
                  <span className="max-w-[16ch] truncate">{localeName(studio.locale)}</span>
                  <svg aria-hidden viewBox="0 0 16 16" className="size-3 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
                  <select aria-label="Language" value={studio.locale} onChange={(e) => studio.setLocale(e.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0">
                    {studio.project.locales.map((c) => <option key={c} value={c}>{localeName(c)}</option>)}
                  </select>
                </label>
                <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
              </>
            ) : null}
            <IconButton label="Undo (⌘Z)" onClick={studio.undo} disabled={!studio.canUndo} className="size-9 rounded-[15px]">{Icon.undo}</IconButton>
            <IconButton label="Redo (⇧⌘Z)" onClick={studio.redo} disabled={!studio.canRedo} className="size-9 rounded-[15px]">{Icon.redo}</IconButton>
            <ThemeButton className="size-9 rounded-[15px] hover:bg-surface max-sm:hidden @max-[1180px]:hidden" />
            <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
            <SaveButton studio={studio} session={session} />
            <button type="button" onClick={() => setExporting(true)} className={cn("ml-1 inline-flex h-9 items-center gap-1.5 rounded-[15px] bg-foreground pr-4 pl-3.5 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>
              {Icon.download}Export
            </button>
          </div>
        </header>
        {studio.view === "canvas" ? (
          <Stage studio={studio} onSelect={openShot} original={studio.project.ref ? refs[studio.project.ref] : undefined} />
        ) : studio.view === "templates" ? (
          <Templates studio={studio} pro={pro} refs={refs} onUsed={(p) => { studio.setView("canvas"); openShot(p.shots[0].id); }} />
        ) : (
          <StorePreview studio={studio} />
        )}
      </div>

      <aside aria-label="Screenshot settings" className="flex min-h-0 flex-col bg-surface-2 ring-1 ring-[var(--line)] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-t-[22px] lg:order-1 lg:overflow-hidden lg:rounded-[22px]">
        <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
          <Link href="/" aria-label="SwiftPieces home" className="flex-none [&_img]:size-[22px]"><LogoMark /></Link>
          <span className="min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-[-0.03em]">Screenshot Studio</span>
          {!plan.known ? null : pro ? <ProBadge size="sm" tone={ownsPro ? "pro" : "addon"} label={ownsPro ? "Pro" : "Add-On"} /> : <span className="inline-flex h-5 items-center rounded-[8.5px] bg-surface px-2 text-[11px] font-medium text-muted">Free</span>}
        </div>
        <div className="min-h-0 flex-1 max-lg:flex-none">
          <Panel
            studio={studio}
            pro={pro}
            tab={tab}
            onTab={setTab}
            foot={
              <div className="flex-none border-t border-[var(--line)] px-4 py-3.5">
                {pro ? (
                  <p className="px-1 text-[12.5px] leading-[19px] text-muted">Unlocked: clean exports, every size and every language. Kept in this browser as you go; Save keeps it in your account.</p>
                ) : (
                  <div className="flex items-center gap-3 px-1">
                    <p className="min-w-0 flex-1 text-[12.5px] leading-[19px] text-muted">Free exports carry a small SwiftPieces mark. Pro, or the ${proPlans.tool} Studio add-on, exports clean, in every size and language.</p>
                    <a href={proSite.create} className="inline-flex h-8 flex-none items-center rounded-[13.5px] bg-surface px-3 text-[12.5px] font-semibold text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,var(--surface))]">Unlock</a>
                  </div>
                )}
              </div>
            }
          />
        </div>
      </aside>

      {exporting ? <ExportSheet studio={studio} session={session} mark={mark} onClose={() => setExporting(false)} /> : null}
    </div>
  );
}
