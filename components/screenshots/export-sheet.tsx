"use client";
// The export sheet: which languages, which sizes, which format, and what the visitor's plan gives.
// Free: the required iPhone size, one language, with a small SwiftPieces mark. Pro: clean, every
// size, every language, every style. Pro's pieces can be tried free; the sheet says what needs Pro.
import { proPlans } from "@/lib/pro-catalog";
import { useEffect, useMemo, useState } from "react";
import { exportProject } from "@/lib/screenshots/export";
import { BACKGROUNDS, OVERLAYS, FONTS, FRAMES, FREE_SHOTS, LAYOUTS, SIZES, localeName, proUses, type Project } from "@/lib/screenshots/model";
import { proSignInUrl, type ProSession } from "@/lib/pro-bridge";
import { pro as proSite } from "@/lib/site";
import { ProBadge } from "@/components/ui/pro-badge";
import { cn } from "@/lib/cn";
import { Icon, Seg, focus } from "./controls";
import type { Studio } from "./use-studio";

function Check({ on, locked }: { on: boolean; locked?: boolean }) {
  return (
    <span className={cn("grid size-[18px] flex-none place-items-center rounded-[6px] border transition-colors", on ? "border-transparent bg-foreground text-background" : "border-[var(--line-strong)] text-transparent", locked && "border-dashed text-subtle")}>
      {locked ? Icon.lock : Icon.check}
    </span>
  );
}

/** A project with its Pro pieces swapped for the nearest free ones. */
function toFree(p: Project): Project {
  const freeBg = (id: string | undefined) => (id && BACKGROUNDS.find((b) => b.id === id)?.pro ? (BACKGROUNDS.find((b) => b.id === id)?.dark ? "ink" : "paper") : id);
  const freeFrame = (id: Project["style"]["frame"] | undefined) => (id && FRAMES.find((f) => f.id === id)?.pro ? "black" : id);
  return {
    ...p,
    style: { ...p.style, background: freeBg(p.style.background) ?? "paper", frame: freeFrame(p.style.frame) ?? "black", font: FONTS.find((f) => f.id === p.style.font)?.pro ? "manrope" : p.style.font },
    shots: p.shots.slice(0, FREE_SHOTS).map((s) => ({ ...s, pops: undefined, back: undefined, frame: freeFrame(s.frame), overlays: s.overlays?.filter((o) => !OVERLAYS.find((k) => k.kind === o.kind)?.pro), background: freeBg(s.background), layout: LAYOUTS.find((l) => l.id === s.layout)?.pro ? "top" : s.layout })),
    locales: [p.locales[0]],
    copy: { [p.locales[0]]: p.copy[p.locales[0]] },
  };
}

export function ExportSheet({ studio, session, mark, onClose }: { studio: Studio; session: ProSession; mark: HTMLImageElement | null; onClose: () => void }) {
  const { project } = studio;
  const pro = session === "pro";
  const [sizes, setSizes] = useState<string[]>(() => [SIZES.find((s) => s.device === studio.device && (pro || !s.pro))?.id ?? "iphone-69"]);
  const [locales, setLocales] = useState<string[]>(() => (pro ? project.locales : [studio.locale]));
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const needs = useMemo(() => (pro ? [] : proUses({ ...project, locales: locales.length > 1 ? project.locales : [project.locales[0]] })), [pro, project, locales.length]);
  const count = sizes.length * locales.length * project.shots.length;
  const noIpad = sizes.some((id) => id.startsWith("ipad")) && project.shots.some((s) => !s.image.ipad);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const toggle = (list: string[], id: string, set: (v: string[]) => void) => set(list.includes(id) ? (list.length > 1 ? list.filter((x) => x !== id) : list) : [...list, id]);

  const run = async () => {
    setError(null);
    setDone(null);
    setBusy({ done: 0, total: count });
    try {
      const n = await exportProject(project, { sizes, locales, format, mark: pro ? null : mark, image: studio.imageFor, picture: studio.pictureFor, onProgress: (d, t) => setBusy({ done: d, total: t }) });
      setDone(n);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The export didn't finish. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const blocked = needs.length > 0;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Export screenshots">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className="relative flex max-h-full w-full max-w-[520px] flex-col overflow-hidden rounded-[26px] bg-surface-2 shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)]">
        <div className="flex flex-none items-center justify-between gap-3 px-6 pt-5 pb-1">
          <h2 className="text-[19px] font-normal tracking-[-0.02em]">Export for the App Store</h2>
          <button type="button" aria-label="Close" onClick={() => !busy && onClose()} className={cn("grid size-[34px] place-items-center rounded-[14.3px] text-muted hover:bg-surface hover:text-foreground", focus)}>{Icon.close}</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 [scrollbar-width:thin]">
          <p className="text-[13.5px] leading-[21px] text-muted">Drawn in your browser at the exact pixels App Store Connect asks for. Nothing is uploaded.</p>

          <h3 className="mt-5 mb-2 text-[13px] font-medium">Sizes</h3>
          <ul className="flex flex-col gap-1.5">
            {SIZES.map((s) => {
              const locked = s.pro && !pro;
              const on = sizes.includes(s.id);
              return (
                <li key={s.id}>
                  <button type="button" disabled={locked} aria-pressed={on} onClick={() => toggle(sizes, s.id, setSizes)} className={cn("flex w-full items-center gap-3 rounded-[15px] bg-surface px-3.5 py-2 text-left", focus, locked ? "cursor-default" : "hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]")}>
                    <Check on={on} locked={locked} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("flex items-center gap-2 text-[13.5px]", locked ? "text-muted" : "text-foreground")}>{s.label}<span className="text-[12px] text-subtle tabular-nums">{s.w} × {s.h}</span></span>
                      <span className="block truncate text-[12px] text-subtle">{s.note}</span>
                    </span>
                    {locked ? <ProBadge size="sm" className="!rotate-0" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {noIpad ? <p className="mt-2 text-[12px] leading-[18px] text-subtle">Shots without an iPad screenshot use their iPhone one. Switch the canvas to iPad to add them.</p> : null}

          {project.locales.length > 1 ? (
            <>
              <h3 className="mt-5 mb-2 flex items-center gap-2 text-[13px] font-medium">Languages{!pro ? <span className="text-[12px] font-normal text-subtle">one at a time on Free</span> : null}</h3>
              <div className="flex flex-wrap gap-1.5">
                {project.locales.map((code) => {
                  const on = locales.includes(code);
                  return (
                    <button key={code} type="button" aria-pressed={on} onClick={() => (pro ? toggle(locales, code, setLocales) : setLocales([code]))} className={cn("inline-flex h-8 items-center gap-1.5 rounded-[13.5px] px-3 text-[13px]", focus, on ? "bg-foreground text-background" : "bg-surface text-muted hover:text-foreground")}>
                      {localeName(code)}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          <h3 className="mt-5 mb-2 text-[13px] font-medium">Format</h3>
          <Seg label="Format" value={format} onChange={setFormat} options={[{ id: "png", label: "PNG, no alpha" }, { id: "jpeg", label: "JPEG, smaller" }]} />
          <p className="mt-2 text-[12px] leading-[18px] text-subtle">PNGs are written without an alpha channel, which App Store Connect requires.</p>

          {blocked ? (
            <div className="mt-5 rounded-[18px] bg-surface p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-medium"><ProBadge size="sm" className="!rotate-0" />This set uses Pro pieces</p>
              <p className="mt-1.5 text-[13px] leading-[20px] text-muted">It has {needs.join(", ").replace(/, ([^,]*)$/, " and $1")}. Export it clean with Pro or the ${proPlans.tool} Studio add-on, or switch to the nearest free pieces and export now.</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={proSite.create} className="inline-flex h-9 items-center rounded-[15px] bg-foreground px-4 text-[13px] font-semibold text-background">Unlock</a>
                <button type="button" onClick={() => { studio.load(toFree(project)); setLocales([project.locales[0]]); }} className={cn("inline-flex h-9 items-center rounded-[15px] px-3 text-[13px] font-medium text-foreground hover:bg-surface-2", focus)}>Use free pieces</button>
                {session === "signed-out" ? <a href={proSignInUrl(typeof location === "undefined" ? "" : location.href)} className="ml-auto text-[13px] text-muted underline-offset-4 hover:text-foreground hover:underline">Have Pro or the add-on? Sign in</a> : null}
              </div>
            </div>
          ) : null}
        </div>
        <div className="flex flex-none items-center gap-3 border-t border-[var(--line)] px-6 py-4">
          <p className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-muted" aria-live="polite">
            {error ? <span className="text-accent">{error}</span> : busy ? `Drawing ${busy.done} of ${busy.total}…` : done ? `${done} ${done === 1 ? "file" : "files"} saved to your downloads.` : pro ? `${count} ${count === 1 ? "file" : "files"}, clean, in one zip.` : <>{count} {count === 1 ? "file" : "files"} with a small SwiftPieces mark. <a href={proSite.create} className="text-foreground underline underline-offset-4">Pro or the ${proPlans.tool} add-on removes it</a>.</>}
          </p>
          <button type="button" disabled={!!busy || blocked} onClick={() => void run()} className={cn("relative inline-flex h-10 flex-none items-center gap-2 overflow-hidden rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity disabled:opacity-40", focus)}>
            {busy ? <span aria-hidden className="absolute inset-y-0 left-0 bg-background/20 transition-[width]" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /> : null}
            <span className="relative flex items-center gap-2">{Icon.download}{busy ? "Exporting" : "Export"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
