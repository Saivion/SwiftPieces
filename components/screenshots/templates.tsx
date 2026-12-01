"use client";
// Templates: whole sets to start from, each built on a layout App Store apps use today. Every card
// is drawn by the export's own renderer with the screenshots already in the set, so the gallery
// shows your app in each one. Using a template rewrites the set; every piece stays editable.
import { useEffect, useMemo, useState } from "react";
import { ProBadge } from "@/components/ui/pro-badge";
import type { DeviceClass, Project } from "@/lib/screenshots/model";
import { ALL_TEMPLATES, INSPIRED, SAMPLE_SCREENS, TEMPLATES, applyTemplate, templateIsPro, templateOf, templateProject, type StoreRef, type Template } from "@/lib/screenshots/templates";
import { cn } from "@/lib/cn";
import { ShotCanvas } from "./canvas";
import { Seg, focus } from "./controls";
import type { Studio } from "./use-studio";

type Filter = "all" | "free" | "pro";
const PRO = new Map(ALL_TEMPLATES.map((t) => [t.id, templateIsPro(t)]));
const SHOT_W = 100;

function Card({ t, studio, pro, inUse, onUse, store, samples }: { t: Template; studio: Studio; pro: boolean; inUse: boolean; onUse: () => void; store?: StoreRef; samples: Map<string, HTMLImageElement> }) {
  const { project, device, locale, images } = studio;
  // The template on this set's own screenshots (the samples, until yours are in).
  const preview = useMemo(() => templateProject(t, project), [t, project]);
  const imageFor = (i: number, cls: DeviceClass) => {
    const s = preview.shots[i];
    const id = s?.image[cls] ?? s?.image[cls === "ipad" ? "iphone" : "ipad"];
    return (id && (images.get(id) ?? samples.get(id))) || null;
  };
  const shown = preview.shots.slice(0, 3);
  return (
    <li className={cn("flex flex-col rounded-[26px] bg-surface p-2", inUse && "outline-2 outline-foreground")}>
      <button type="button" onClick={onUse} aria-pressed={inUse} title={t.pattern} className={cn("group flex w-full flex-1 flex-col rounded-[19px] text-left", focus)}>
        <span className="flex w-full justify-center gap-1.5 overflow-hidden rounded-[19px] bg-surface-2 px-3 pt-4 ring-1 ring-[var(--line)]">
          {shown.map((s, i) => (
            <span key={s.id} className="-mb-6 overflow-hidden rounded-[9px] shadow-[0_10px_24px_-14px_rgb(0_0_0/0.35)] ring-1 ring-black/[0.06] transition-transform duration-300 group-hover:-translate-y-1" style={{ transitionDelay: `${i * 40}ms` }}>
              <ShotCanvas project={preview} index={i} device={device} locale={locale} width={device === "ipad" ? 116 : SHOT_W} imageFor={imageFor} />
            </span>
          ))}
        </span>
        <span className="flex w-full flex-1 flex-col px-2.5 pt-3.5 pb-2.5">
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- the app's own icon, from Apple */}
            {store ? <img src={store.icon} alt="" loading="lazy" className="size-[22px] flex-none rounded-[6.5px] ring-1 ring-black/[0.08]" /> : null}
            <span className="min-w-0 truncate text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">{t.appName ? `Inspired by ${t.appName}` : t.name}</span>
            {PRO.get(t.id) && !pro ? <ProBadge size="sm" className="!rotate-0" /> : null}
            <span className="ml-auto flex-none text-[12px] text-subtle">{inUse ? "In use" : `${t.shots.length} shots`}</span>
          </span>
          <span className="mt-1.5 text-[12.5px] leading-[19px] text-muted">{t.appName ? t.pattern : t.why}</span>
          {t.appName ? null : <span className="mt-auto pt-2.5 text-[12px] leading-[18px] text-subtle">Common in: {t.seen[0].toLowerCase() + t.seen.slice(1)}.</span>}
        </span>
      </button>
      {store ? (
        <a href={store.url} target="_blank" rel="noreferrer" title={`${store.name} in the App Store`} className={cn("mt-auto flex items-center gap-2.5 rounded-[17px] border-t border-[var(--line)] px-2.5 pt-2.5 pb-1 text-[12px] text-subtle hover:text-foreground", focus)}>
          <span className="flex gap-1">
            {store.shots.slice(0, 4).map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- the live App Store screenshot, shown as the reference
              <img key={src} src={src} alt="" loading="lazy" className="h-[52px] w-auto rounded-[5px] ring-1 ring-black/[0.08]" />
            ))}
          </span>
          <span className="min-w-0 flex-1 leading-[17px]">The set in the App Store today<span className="block truncate text-muted">{store.developer} ↗</span></span>
        </a>
      ) : null}
    </li>
  );
}

export function Templates({ studio, pro, onUsed, refs }: { studio: Studio; pro: boolean; onUsed: (p: Project) => void; refs: Record<string, StoreRef> }) {
  const [filter, setFilter] = useState<Filter>("all");
  const current = templateOf(studio.project);
  // The screens of ours that templates stand in with, loaded once for every card.
  const [samples, setSamples] = useState<Map<string, HTMLImageElement>>(() => new Map());
  useEffect(() => {
    let live = true;
    for (const src of SAMPLE_SCREENS) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => live && setSamples((m) => new Map(m).set(src, img));
      img.src = src;
    }
    return () => {
      live = false;
    };
  }, []);
  const keep = (t: Template) => filter === "all" || (filter === "pro") === PRO.get(t.id);
  const use = (t: Template) => {
    const next = applyTemplate(studio.project, t);
    studio.load(next);
    onUsed(next);
  };
  const grid = "mt-4 grid grid-cols-[repeat(auto-fill,minmax(318px,1fr))] gap-3";
  const inspired = INSPIRED.filter(keep);
  const layouts = TEMPLATES.filter(keep);
  return (
    <div className="size-full overflow-y-auto px-5 pt-[92px] pb-10 [scrollbar-width:thin] sm:px-6">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-[600px]">
            <h2 className="text-[19px] font-semibold tracking-[-0.025em]">Start from what works in the App Store</h2>
            <p className="mt-1.5 text-[13.5px] leading-[21px] text-muted">
              {ALL_TEMPLATES.length} sets, shown with the screens in yours. Pick one: your screenshots stay, the layout, colours and type change, and every piece can be edited after.
            </p>
          </div>
          <Seg<Filter> label="Show" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "free", label: "Free" }, { id: "pro", label: "Pro" }]} />
        </div>
        {inspired.length ? (
          <section className="mt-7">
            <h3 className="px-1 text-[13px] font-medium">From apps in the App Store</h3>
            <p className="mt-1 max-w-[640px] px-1 text-[12.5px] leading-[19px] text-muted">Each one follows a set live in the store now shot for shot: the same grounds, type, placement, devices, badges and count, with the original under it. The screens are yours, and every word and piece can be edited.</p>
            <ul className={grid}>{inspired.map((t) => <Card key={t.id} t={t} studio={studio} pro={pro} inUse={current?.id === t.id} onUse={() => use(t)} store={t.app ? refs[t.app] : undefined} samples={samples} />)}</ul>
          </section>
        ) : null}
        {layouts.length ? (
          <section className="mt-9">
            <h3 className="px-1 text-[13px] font-medium">Layouts that work</h3>
            <p className="mt-1 px-1 text-[12.5px] leading-[19px] text-muted">The patterns behind most sets in the store, with no one app in mind.</p>
            <ul className={grid}>{layouts.map((t) => <Card key={t.id} t={t} studio={studio} pro={pro} inUse={current?.id === t.id} onUse={() => use(t)} samples={samples} />)}</ul>
          </section>
        ) : null}
        <p className="mt-6 px-1 text-[12px] leading-[18px] text-subtle">
          Pro templates can be tried here; the export says what they need. App names and screenshots belong to their owners and are shown for reference.
        </p>
      </div>
    </div>
  );
}
