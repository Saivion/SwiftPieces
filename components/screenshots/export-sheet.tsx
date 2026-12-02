"use client";
// The export sheet: which languages, which sizes, which format. Everything in the studio is free to
// try; exporting is what Pro, the Studio add-on or the Creative Suite unlocks, and once unlocked it
// is all of it: clean files, every size, every language, every shot.
import { proPlans } from "@/lib/pro-catalog";
import { useEffect, useState } from "react";
import { exportProject } from "@/lib/screenshots/export";
import { SIZES, localeName, orientationOf, turned } from "@/lib/screenshots/model";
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

export function ExportSheet({ studio, session, onClose }: { studio: Studio; session: ProSession; onClose: () => void }) {
  const { project } = studio;
  const pro = session === "pro";
  const orientation = orientationOf(project);
  // Opens on the sets Apple asks for: 6.9″, and 13″ too when the set is made for iPad.
  const [sizes, setSizes] = useState<string[]>(() => SIZES.filter((s) => s.required && (s.device === "iphone" || studio.device === "ipad" || project.shots.some((x) => x.image.ipad))).map((s) => s.id));
  const [locales, setLocales] = useState<string[]>(() => project.locales);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const count = sizes.length * locales.length * project.shots.length;
  const noIpad = sizes.some((id) => id.startsWith("ipad")) && project.shots.some((s) => !s.image.ipad);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const toggle = (list: string[], id: string, set: (v: string[]) => void) => set(list.includes(id) ? (list.length > 1 ? list.filter((x) => x !== id) : list) : [...list, id]);

  const run = async () => {
    if (!pro) return;
    setError(null);
    setDone(null);
    setBusy({ done: 0, total: count });
    try {
      const n = await exportProject(project, { sizes, locales, format, image: studio.imageFor, picture: studio.pictureFor, onProgress: (d, t) => setBusy({ done: d, total: t }) });
      setDone(n);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The export didn't finish. Try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Export screenshots">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className="relative flex max-h-full w-full max-w-[520px] flex-col overflow-hidden rounded-[26px] bg-surface-2 shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)]">
        <div className="flex flex-none items-center justify-between gap-3 px-6 pt-5 pb-1">
          <h2 className="text-[19px] font-normal tracking-[-0.02em]">Export for the App Store</h2>
          <button type="button" aria-label="Close" onClick={() => !busy && onClose()} className={cn("grid size-[34px] place-items-center rounded-[14.3px] text-muted hover:bg-surface hover:text-foreground", focus)}>{Icon.close}</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 [scrollbar-width:thin]">
          <p className="text-[13.5px] leading-[21px] text-muted">Exact App Store Connect sizes, drawn in your browser.</p>
          {!pro && session !== "checking" ? (
            <div className="mt-4 rounded-[18px] bg-surface p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-medium"><ProBadge size="sm" tone="addon" label="Add-On" className="!rotate-0" />Exporting comes with the Studio add-on</p>
              <p className="mt-1.5 text-[13px] leading-[20px] text-muted">${proPlans.tool} once, for life, unlocks every size, language and shot. Also in the Creative Suite and Pro.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 empty:hidden">
                {session === "signed-out" ? <a href={proSignInUrl(typeof location === "undefined" ? "" : location.href)} className={cn("-ml-1 inline-flex h-8 items-center rounded-[13px] px-2 text-[13px] font-medium text-foreground underline-offset-4 hover:underline", focus)}>Have it already? Sign in</a> : null}
              </div>
            </div>
          ) : null}

          <h3 className="mt-5 mb-2 flex items-center justify-between text-[13px] font-medium">Sizes<span className="font-normal text-subtle">{orientation === "landscape" ? "Landscape" : "Portrait"}</span></h3>
          <ul className="flex flex-col gap-1.5">
            {SIZES.map((size) => {
              const s = turned(size, orientation);
              const locked = false;
              const on = sizes.includes(s.id);
              return (
                <li key={s.id}>
                  <button type="button" disabled={locked} aria-pressed={on} onClick={() => toggle(sizes, s.id, setSizes)} className={cn("flex w-full items-center gap-3 rounded-[15px] bg-surface px-3.5 py-2 text-left", focus, locked ? "cursor-default" : "hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]")}>
                    <Check on={on} locked={locked} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("flex items-center gap-2 text-[13.5px]", locked ? "text-muted" : "text-foreground")}>{s.label}<span className="text-[12px] text-subtle tabular-nums">{s.w} × {s.h}</span></span>
                      <span className="block truncate text-[12px] text-subtle">{s.note}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {noIpad ? <p className="mt-2 text-[12px] leading-[18px] text-subtle">Shots without an iPad screenshot show an iPhone.</p> : null}

          {project.locales.length > 1 ? (
            <>
              <h3 className="mt-5 mb-2 flex items-center gap-2 text-[13px] font-medium">Languages</h3>
              <div className="flex flex-wrap gap-1.5">
                {project.locales.map((code) => {
                  const on = locales.includes(code);
                  return (
                    <button key={code} type="button" aria-pressed={on} onClick={() => toggle(locales, code, setLocales)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-[13.5px] px-3 text-[13px]", focus, on ? "bg-foreground text-background" : "bg-surface text-muted hover:text-foreground")}>
                      {localeName(code)}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          <h3 className="mt-5 mb-2 text-[13px] font-medium">Format</h3>
          <Seg label="Format" value={format} onChange={setFormat} options={[{ id: "png", label: "PNG, no alpha" }, { id: "jpeg", label: "JPEG, smaller" }]} />

        </div>
        <div className="flex flex-none items-center gap-3 border-t border-[var(--line)] px-6 py-4">
          <p className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-muted" aria-live="polite">
            {error ? <span className="text-accent">{error}</span> : busy ? `Drawing ${busy.done} of ${busy.total}…` : done ? `${done} ${done === 1 ? "file" : "files"} saved to your downloads.` : pro ? `${count} ${count === 1 ? "file" : "files"}${count > 1 ? ", one zip for fastlane" : ""}` : <>{count} {count === 1 ? "file" : "files"}, ready once export is unlocked.</>}
          </p>
          {pro || session === "checking" ? (
          <button type="button" disabled={!!busy || !pro} onClick={() => void run()} className={cn("relative inline-flex h-10 flex-none items-center gap-2 overflow-hidden rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity disabled:opacity-40", focus)}>
            {busy ? <span aria-hidden className="absolute inset-y-0 left-0 bg-background/20 transition-[width]" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /> : null}
            <span className="relative flex items-center gap-2">{Icon.download}{busy ? "Exporting" : "Export"}</span>
          </button>
          ) : (
            <a href={proSite.create} className={cn("inline-flex h-10 flex-none items-center gap-2 rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90", focus)}>{Icon.download}Unlock Export</a>
          )}
        </div>
      </div>
    </div>
  );
}
