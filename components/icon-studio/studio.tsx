"use client";
// App Icon Studio: your logo as a Liquid Glass app icon, ready for Xcode. One window, as Screenshot
// Studio and the Playground: a panel docked on the left and the icon on the stage. The panel is three
// tabs (Mark, Style, Colour); the stage only shows: the icon large or on a Home Screen, in Light,
// Dark, Clear or Tinted. The icon stays in this browser as you go; Save keeps it in the account.
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/ui/logo";
import { ThemeButton } from "@/components/layout/theme-toggle";
import { ProBadge } from "@/components/ui/pro-badge";
import { proPlans } from "@/lib/pro-catalog";
import { pro as proSite } from "@/lib/site";
import type { Rendition } from "@/lib/icon-studio/model";
import { cn } from "@/lib/cn";
import { ToolFrame, bar, segBar, useToolPlan } from "@/components/create/tool-frame";
import { Icon, IconButton, Seg, focus } from "@/components/create/controls";
import { ExportSheet } from "./export-sheet";
import { HomePreview } from "./home-preview";
import { APPEARANCES, Panel } from "./panel";
import { SaveButton } from "./save-button";
import { Stage } from "./stage";
import { useIconStudio, type View } from "./use-studio";

export default function IconStudio({ onReady }: { onReady?: () => void }) {
  const studio = useIconStudio();
  const plan = useToolPlan("iconstudio");
  const { session, ownsPro } = plan;
  const paid = session === "pro";
  const [exporting, setExporting] = useState(false);
  const [wallpaper, setWallpaper] = useState<string | null>(null);

  useEffect(() => {
    // The shell stays up until the icon and the visitor's tier are both known, so the studio opens drawn as it will stay.
    if (studio.loaded && plan.known) onReady?.();
  }, [studio.loaded, plan.known, onReady]);

  const { undo, redo } = studio;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const el = e.target as HTMLInputElement | null;
      // A text field keeps its own undo.
      if (el && ((el.tagName === "INPUT" && el.type !== "range" && el.type !== "color") || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // Art on the clipboard (⌘V after copying a logo from Finder or a design tool) becomes the mark.
  const { uploadMark } = studio;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      void uploadMark(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [uploadMark]);

  return (
    <ToolFrame
      panelLabel="Icon settings"
      stage={
        <>
          <header className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
            <div className={cn(bar, "min-w-0 gap-1 px-1.5")}>
              <Link href="/create" aria-label="Back to Create" title="Back to Create" className={cn("grid size-9 flex-none place-items-center rounded-[15px] text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}>{Icon.left}</Link>
              <nav aria-label="Breadcrumb" className="flex flex-none items-center gap-2 pr-0.5 pl-0.5 text-[13.5px] text-muted @max-[900px]:hidden">
                <Link href="/create" className="transition-colors hover:text-foreground">Create</Link>
                <span aria-hidden className="text-subtle">/</span>
              </nav>
              <label className="relative inline-grid min-w-0 max-w-[26ch] items-center @max-[900px]:max-w-[14ch]">
                <span aria-hidden className="invisible col-start-1 row-start-1 truncate px-2.5 text-[13.5px] font-medium whitespace-pre">{studio.doc.name || "App name"}</span>
                <input aria-label="App name" value={studio.doc.name} onChange={(e) => studio.rename(e.target.value)} placeholder="App name" spellCheck={false} size={1} maxLength={40} className="col-start-1 row-start-1 h-9 w-full min-w-[6ch] rounded-[15px] bg-transparent px-2.5 text-[13.5px] font-medium text-ellipsis text-foreground outline-none transition-colors placeholder:text-subtle hover:bg-surface focus:bg-surface" />
              </label>
            </div>
            {/* On a narrow stage the view switch moves to a second row, so the name and Save always fit. */}
            <div className="mx-auto flex flex-none items-center @max-[720px]:absolute @max-[720px]:inset-x-0 @max-[720px]:top-[60px] @max-[720px]:justify-center">
              <Seg<View> label="View" value={studio.view} onChange={studio.setView} className={segBar} options={[{ id: "icon", label: "Icon" }, { id: "home", label: "Home Screen", title: "The icon among neighbours, on a wallpaper" }]} />
            </div>
            <div className={cn(bar, "ml-auto flex-none gap-1 px-1.5")}>
              <IconButton label="Undo (⌘Z)" onClick={studio.undo} disabled={!studio.canUndo} className="size-9 rounded-[15px]">{Icon.undo}</IconButton>
              <IconButton label="Redo (⇧⌘Z)" onClick={studio.redo} disabled={!studio.canRedo} className="size-9 rounded-[15px] @max-[560px]:hidden">{Icon.redo}</IconButton>
              <ThemeButton className="size-9 rounded-[15px] hover:bg-surface @max-[900px]:hidden" />
              <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
              <SaveButton studio={studio} session={session} />
              <button type="button" onClick={() => setExporting(true)} className={cn("ml-1 inline-flex h-9 items-center gap-1.5 rounded-[15px] bg-foreground pr-4 pl-3.5 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>
                {Icon.download}Export
              </button>
            </div>
          </header>

          {studio.view === "icon" ? <Stage studio={studio} /> : <HomePreview studio={studio} wallpaper={wallpaper} onWallpaper={setWallpaper} />}

          {/* Along the bottom: which appearance is on screen. */}
          <footer className="absolute inset-x-4 bottom-4 z-10 flex justify-center">
            <Seg<Rendition> label="Appearance" value={studio.rendition} onChange={studio.setRendition} className={segBar} options={APPEARANCES.map((a) => ({ id: a.id, label: a.label }))} />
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
      {exporting ? <ExportSheet studio={studio} session={session} onClose={() => setExporting(false)} /> : null}
    </ToolFrame>
  );
}
