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
import { proPlans } from "@/lib/pro-catalog";
import { localeName, orientationOf, type DeviceClass, type Orientation } from "@/lib/screenshots/model";
import { pro as proSite } from "@/lib/site";
import { cn } from "@/lib/cn";
import { ToolFrame, bar, innerSeg, segBar, useToolPlan } from "@/components/create/tool-frame";
import { Stage } from "./canvas";
import { Icon, IconButton, Seg, focus } from "./controls";
import { ExportSheet } from "./export-sheet";
import { NewSet } from "./new-set";
import { SaveButton } from "./save-button";
import { Panel, type Tab } from "./panel";
import { StorePreview } from "./store-preview";
import { Templates } from "./templates";
import type { StoreRef } from "@/lib/screenshots/templates";
import { useStudio, type View } from "./use-studio";

export default function ScreenshotStudio({ onReady, refs }: { onReady?: () => void; refs: Record<string, StoreRef> }) {
  const studio = useStudio();
  const plan = useToolPlan("studio");
  const { session, ownsPro } = plan;
  const pro = session === "pro";
  const [tab, setTab] = useState<Tab>("shot");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    // The shell stays up until the set and the visitor's tier are both known, so the studio opens drawn as it will stay.
    if (studio.loaded && plan.known) onReady?.();
  }, [studio.loaded, plan.known, onReady]);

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
    <ToolFrame
      panelLabel="Screenshot settings"
      stage={
        <>
        {/* The canvas, its bar floating over its top edge. */}
        <header className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
          {/* Where you are, and the set's name: sized to the name, so it never cuts off. */}
          <div className={cn(bar, "min-w-0 gap-1 px-1.5")}>
            <Link href="/create" aria-label="Back to Create" title="Back to Create" className={cn("grid size-9 flex-none place-items-center rounded-[15px] text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}>{Icon.left}</Link>
            <nav aria-label="Breadcrumb" className="flex flex-none items-center gap-2 pr-0.5 pl-0.5 text-[13.5px] text-muted @max-[1100px]:hidden">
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
            <span aria-hidden className="mx-0.5 h-5 w-px flex-none bg-[var(--line)]" />
            <NewSet studio={studio} />
          </div>
          {/* Below 960px of header the device and view bars move to a second row, so the set's name, Save and Export always fit (the canvas, templates and store views make room at the same width: 992px of stage). */}
          <div className="mx-auto flex flex-none items-center gap-3 @max-[960px]:absolute @max-[960px]:-inset-x-4 @max-[960px]:top-[60px] @max-[960px]:gap-2 @max-[960px]:overflow-x-auto @max-[960px]:px-4 @max-[960px]:[scrollbar-width:none] @max-[960px]:[&>*]:flex-none">
            {/* What the set is drawn for: the device, and which way up. One bar, two choices. */}
            <div className={cn(bar, "gap-1 p-1.5 max-md:h-11")}>
              <Seg<DeviceClass> label="Device" value={studio.device} onChange={studio.setDevice} className={innerSeg} options={[{ id: "iphone", label: <>{Icon.phone}<span className="@max-[1180px]:sr-only">iPhone</span></>, title: "iPhone" }, { id: "ipad", label: <>{Icon.tablet}<span className="@max-[1180px]:sr-only">iPad</span></>, title: "iPad" }]} />
              <span aria-hidden className="mx-0.5 h-5 w-px bg-[var(--line)]" />
              <Seg<Orientation> label="Orientation" value={orientationOf(studio.project)} onChange={studio.setOrientation} className={innerSeg} options={[{ id: "portrait", label: <>{Icon.portrait}<span className="sr-only">Portrait</span></>, title: "Portrait" }, { id: "landscape", label: <>{Icon.landscape}<span className="sr-only">Landscape</span></>, title: "Landscape" }]} />
            </div>
            <Seg<View> label="View" value={studio.view} onChange={studio.setView} className={segBar} options={[{ id: "canvas", label: "Canvas" }, { id: "templates", label: "Templates", title: "Start from a layout App Store apps use" }, { id: "store", label: <><span className="max-md:hidden">App </span>Store</>, title: "See the set as search results and the product page show it" }]} />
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
            <IconButton label="Redo (⇧⌘Z)" onClick={studio.redo} disabled={!studio.canRedo} className="size-9 rounded-[15px] @max-[900px]:hidden">{Icon.redo}</IconButton>
            <ThemeButton className="size-9 rounded-[15px] hover:bg-surface max-sm:hidden @max-[1180px]:hidden" />
            <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
            <SaveButton studio={studio} session={session} />
            <button type="button" onClick={() => setExporting(true)} className={cn("ml-1 inline-flex h-9 items-center gap-1.5 rounded-[15px] bg-foreground pr-4 pl-3.5 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90", focus)}>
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
        </>
      }
      panel={
        <>

        <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
          <Link href="/" aria-label="SwiftPieces home" className="flex-none [&_img]:size-[22px]"><span className="logo-ink contents"><LogoMark /></span></Link>
          <span className="min-w-0 flex-1 truncate text-[15.5px] font-medium tracking-[-0.03em]">Screenshot Studio</span>
          {!plan.known ? null : pro ? <ProBadge size="sm" tone={ownsPro ? "pro" : "addon"} label={ownsPro ? "Pro" : "Add-On"} /> : <span className="inline-flex h-5 items-center rounded-[8.5px] bg-surface px-2 text-[11px] font-medium text-muted">Free</span>}
        </div>
        <div className="min-h-0 flex-1 max-lg:flex-none">
          <Panel
            studio={studio}
            pro={pro}
            tab={tab}
            onTab={setTab}
            foot={
              pro ? null : (
                <div className="flex flex-none items-center gap-3 border-t border-[var(--line)] py-3 pr-3 pl-5">
                  <p className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-muted">Free to try. Export with Pro or the ${proPlans.tool} add-on.</p>
                  <a href={proSite.create} className={cn("inline-flex h-8 flex-none items-center rounded-[13.5px] bg-surface px-3 text-[12.5px] font-medium text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,var(--surface))]", focus)}>Unlock</a>
                </div>
              )
            }
          />
        </div>
        </>
      }
    >

      {exporting ? <ExportSheet studio={studio} session={session} onClose={() => setExporting(false)} /> : null}
    </ToolFrame>
  );
}
