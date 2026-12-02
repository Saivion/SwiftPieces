"use client";
// App Icon Studio: a Liquid Glass app icon composed in the browser. One window, as Screenshot Studio
// and the Playground: a settings panel docked on the left, bars over the canvas (name, view, undo,
// save, export), and the icon itself on the canvas. You bring or pick a mark; the studio places it,
// dresses it in glass, proves it in all six looks and on a Home Screen, and exports what Xcode takes.
// The icon stays in this browser as you go; Save keeps it in the account (save-button.tsx).
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/ui/logo";
import { ThemeButton } from "@/components/layout/theme-toggle";
import { ProBadge } from "@/components/ui/pro-badge";
import { proPlans } from "@/lib/pro-catalog";
import { pro as proSite } from "@/lib/site";
import type { Fidelity } from "@/lib/icon-studio/model";
import { cn } from "@/lib/cn";
import { ToolFrame, bar, innerSeg, segBar, useToolPlan } from "@/components/create/tool-frame";
import { Icon, IconButton, Seg, focus } from "@/components/create/controls";
import { Stage } from "./canvas";
import { ChecksPill, useChecks } from "./checks";
import { Compare } from "./compare";
import { ExportSheet } from "./export-sheet";
import { HomePreview } from "./home-preview";
import { NewIcon } from "./new-icon";
import { Panel } from "./panel";
import { SaveButton } from "./save-button";
import { Sizes } from "./sizes";
import { useIconStudio, type View } from "./use-studio";

export default function IconStudio({ onReady }: { onReady?: () => void }) {
  const studio = useIconStudio();
  const plan = useToolPlan("iconstudio");
  const { session, ownsPro } = plan;
  const paid = session === "pro";
  const [exporting, setExporting] = useState(false);
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const checks = useChecks(studio);

  useEffect(() => {
    // The shell stays up until the icon and the visitor's tier are both known, so the studio opens drawn as it will stay.
    if (studio.loaded && plan.known) onReady?.();
  }, [studio.loaded, plan.known, onReady]);

  // Undo and redo, nudging the picked layer, and removing it.
  const { undo, redo, setLayer, removeLayer } = studio;
  // Only a layer the person picked answers the keys, so Delete never takes one they did not choose.
  const layer = studio.selected ? studio.layer : null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (typing && (el as HTMLInputElement).type !== "range") return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (typing || exporting || e.metaKey || e.ctrlKey || e.altKey || !layer) return;
      const step = e.shiftKey ? 0.05 : 0.01;
      const by = e.key === "ArrowRight" ? [step, 0] : e.key === "ArrowLeft" ? [-step, 0] : e.key === "ArrowDown" ? [0, step] : e.key === "ArrowUp" ? [0, -step] : null;
      if (by && (el === document.body || el?.closest("[data-testid=icon-stage]"))) {
        e.preventDefault();
        setLayer(layer.id, { position: { ...layer.position, x: Number((layer.position.x + by[0]).toFixed(3)), y: Number((layer.position.y + by[1]).toFixed(3)) } }, `nudge:${layer.id}`);
      } else if ((e.key === "Backspace" || e.key === "Delete") && el === document.body) removeLayer(layer.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, layer, setLayer, removeLayer, exporting]);

  // Art on the clipboard (⌘V after copying a logo from Finder or a design tool) becomes the mark.
  const { uploadMark } = studio;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file || exporting) return;
      e.preventDefault();
      void uploadMark(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [uploadMark, exporting]);

  return (
    <ToolFrame
      panelLabel="Icon settings"
      stage={
        <>
          {/* The canvas, its bar floating over its top edge. */}
          <header className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
            <div className={cn(bar, "min-w-0 gap-1 px-1.5")}>
              <Link href="/create" aria-label="Back to Create" title="Back to Create" className={cn("grid size-9 flex-none place-items-center rounded-[15px] text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}>{Icon.left}</Link>
              <nav aria-label="Breadcrumb" className="flex flex-none items-center gap-2 pr-0.5 pl-0.5 text-[13.5px] text-muted @max-[1100px]:hidden">
                <Link href="/create" className="transition-colors hover:text-foreground">Create</Link>
                <span aria-hidden className="text-subtle">/</span>
              </nav>
              <label className="relative inline-grid min-w-0 max-w-[26ch] items-center @max-[1180px]:max-w-[16ch]">
                <span aria-hidden className="invisible col-start-1 row-start-1 truncate px-2.5 text-[13.5px] font-medium whitespace-pre">{studio.doc.name || "App name"}</span>
                <input aria-label="App name" value={studio.doc.name} onChange={(e) => studio.rename(e.target.value)} placeholder="App name" spellCheck={false} size={1} maxLength={40} className="col-start-1 row-start-1 h-9 w-full min-w-[6ch] rounded-[15px] bg-transparent px-2.5 text-[13.5px] font-medium text-ellipsis text-foreground outline-none transition-colors placeholder:text-subtle hover:bg-surface focus:bg-surface" />
              </label>
              <span aria-hidden className="mx-0.5 h-5 w-px flex-none bg-[var(--line)]" />
              <NewIcon studio={studio} />
            </div>
            {/* Below 960px of header the view bar moves to a second row, so the name, Save and Export always fit. */}
            <div className="mx-auto flex flex-none items-center gap-3 @max-[960px]:absolute @max-[960px]:-inset-x-4 @max-[960px]:top-[60px] @max-[960px]:gap-2 @max-[960px]:overflow-x-auto @max-[960px]:px-4 @max-[960px]:[scrollbar-width:none] @max-[960px]:[&>*]:flex-none">
              <Seg<View> label="View" value={studio.view} onChange={studio.setView} className={segBar} options={[{ id: "canvas", label: "Canvas" }, { id: "compare", label: "Compare", title: "All six looks side by side" }, { id: "home", label: <>Home<span className="max-md:hidden"> Screen</span></>, title: "The icon among neighbours, on a wallpaper" }, { id: "sizes", label: "Sizes", title: "From the App Store down to a notification" }]} />
            </div>
            <div className={cn(bar, "ml-auto flex-none gap-1 px-1.5")}>
              <IconButton label="Undo (⌘Z)" onClick={studio.undo} disabled={!studio.canUndo} className="size-9 rounded-[15px]">{Icon.undo}</IconButton>
              <IconButton label="Redo (⇧⌘Z)" onClick={studio.redo} disabled={!studio.canRedo} className="size-9 rounded-[15px] @max-[900px]:hidden">{Icon.redo}</IconButton>
              <ThemeButton className="size-9 rounded-[15px] hover:bg-surface max-sm:hidden @max-[1180px]:hidden" />
              <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
              <SaveButton studio={studio} session={session} />
              <button type="button" onClick={() => setExporting(true)} className={cn("ml-1 inline-flex h-9 items-center gap-1.5 rounded-[15px] bg-foreground pr-4 pl-3.5 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>
                {Icon.download}Export
              </button>
            </div>
          </header>

          {studio.view === "canvas" ? <Stage studio={studio} /> : studio.view === "compare" ? <Compare studio={studio} /> : studio.view === "home" ? <HomePreview studio={studio} wallpaper={wallpaper} onWallpaper={setWallpaper} /> : <Sizes studio={studio} />}

          {/* Along the bottom: how the icon is drawn, and the checks. */}
          <footer className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&>*]:flex-none">
              <div className={cn(bar, "gap-1 p-1.5 max-md:h-11")}>
                <Seg<Fidelity> label="Fidelity" value={studio.fidelity} onChange={studio.setFidelity} className={innerSeg} options={[{ id: "studio", label: <>Studio<span className="max-md:hidden"> view</span></>, title: "Every effect, as the flat exports draw it" }, { id: "native", label: <>.icon<span className="max-md:hidden"> view</span></>, title: "Only what Apple's format holds: the system draws this" }]} />
                <span aria-hidden className="mx-0.5 h-5 w-px bg-[var(--line)]" />
                <Seg<"26" | "27"> label="System" value={String(studio.doc.preview.os) as "26" | "27"} onChange={(v) => studio.setPreview({ os: v === "27" ? 27 : 26 })} className={innerSeg} options={[{ id: "26", label: "iOS 26", title: "Highlights inside the edge; nothing bends" }, { id: "27", label: "27", title: "iOS 27: refraction, placed highlights, a dark defining edge" }]} />
              </div>
              {studio.view === "canvas" ? (
                <button type="button" role="switch" aria-checked={studio.alive} onClick={() => studio.setAlive(!studio.alive)} title="Move the pointer over the icon: the light follows and the layers part in depth" className={cn(bar, "gap-2 px-3.5 text-[13.5px] max-md:h-11", focus, studio.alive ? "font-medium text-foreground" : "text-muted hover:text-foreground")}>
                  <span aria-hidden className={cn("size-2 rounded-full transition-colors", studio.alive ? "bg-[#ff0000]" : "bg-[var(--line-strong)]")} />Alive
                </button>
              ) : null}
            </div>
            <ChecksPill studio={studio} checks={checks} />
          </footer>
        </>
      }
      panel={
        <>
          <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
            <Link href="/" aria-label="SwiftPieces home" className="flex-none [&_img]:size-[22px]"><LogoMark /></Link>
            <span className="min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-[-0.03em]">App Icon Studio</span>
            {!plan.known ? null : paid ? <ProBadge size="sm" tone={ownsPro ? "pro" : "addon"} label={ownsPro ? "Pro" : "Add-On"} /> : <span className="inline-flex h-5 items-center rounded-[8.5px] bg-surface px-2 text-[11px] font-medium text-muted">Free</span>}
          </div>
          <div className="min-h-0 flex-1 max-lg:flex-none">
            <Panel
              studio={studio}
              foot={
                paid ? null : (
                  <div className="flex flex-none items-center gap-3 border-t border-[var(--line)] py-3 pr-3 pl-5">
                    <p className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-muted">Free to try. Xcode files with Pro or the ${proPlans.tool} add-on.</p>
                    <a href={proSite.create} className={cn("inline-flex h-8 flex-none items-center rounded-[13.5px] bg-surface px-3 text-[12.5px] font-semibold text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,var(--surface))]", focus)}>Unlock</a>
                  </div>
                )
              }
            />
          </div>
        </>
      }
    >
      {exporting ? <ExportSheet studio={studio} session={session} checks={checks} onClose={() => setExporting(false)} /> : null}
    </ToolFrame>
  );
}
