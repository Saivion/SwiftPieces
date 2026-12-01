"use client";
// Templates: whole sets to start from, each built on a layout App Store apps use today. Every card
// is drawn by the export's own renderer with the screenshots already in the set, so the gallery
// shows your app in each one. Using a template rewrites the set; every piece stays editable.
import { useMemo, useState } from "react";
import { ProBadge } from "@/components/ui/pro-badge";
import type { DeviceClass, Project } from "@/lib/screenshots/model";
import { TEMPLATES, applyTemplate, templateIsPro, templateOf, templateProject, type Template } from "@/lib/screenshots/templates";
import { cn } from "@/lib/cn";
import { ShotCanvas } from "./canvas";
import { Seg, focus } from "./controls";
import type { Studio } from "./use-studio";

type Filter = "all" | "free" | "pro";
const PRO = new Map(TEMPLATES.map((t) => [t.id, templateIsPro(t)]));
const SHOT_W = 100;

function Card({ t, studio, pro, inUse, onUse }: { t: Template; studio: Studio; pro: boolean; inUse: boolean; onUse: () => void }) {
  const { project, device, locale, images } = studio;
  // The template on this set's own screenshots (the samples, until yours are in).
  const preview = useMemo(() => templateProject(t, project), [t, project]);
  const imageFor = (i: number, cls: DeviceClass) => {
    const s = preview.shots[i];
    const id = s?.image[cls] ?? s?.image[cls === "ipad" ? "iphone" : "ipad"];
    return (id && images.get(id)) || null;
  };
  const shown = preview.shots.slice(0, 3);
  return (
    <li className="flex">
      <button type="button" onClick={onUse} aria-pressed={inUse} title={t.pattern} className={cn("group flex w-full flex-col rounded-[26px] bg-surface p-2 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]", focus, inUse && "outline-2 outline-foreground")}>
        <span className="flex justify-center gap-1.5 overflow-hidden rounded-[19px] bg-surface-2 px-3 pt-4 ring-1 ring-[var(--line)]">
          {shown.map((s, i) => (
            <span key={s.id} className="-mb-6 overflow-hidden rounded-[9px] shadow-[0_10px_24px_-14px_rgb(0_0_0/0.35)] ring-1 ring-black/[0.06] transition-transform duration-300 group-hover:-translate-y-1" style={{ transitionDelay: `${i * 40}ms` }}>
              <ShotCanvas project={preview} index={i} device={device} locale={locale} width={device === "ipad" ? 116 : SHOT_W} imageFor={imageFor} />
            </span>
          ))}
        </span>
        <span className="flex flex-1 flex-col px-2.5 pt-3.5 pb-2.5">
          <span className="flex items-center gap-2">
            <span className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">{t.name}</span>
            {PRO.get(t.id) && !pro ? <ProBadge size="sm" className="!rotate-0" /> : null}
            <span className="ml-auto text-[12px] text-subtle">{inUse ? "In use" : `${t.shots.length} shots`}</span>
          </span>
          <span className="mt-1.5 text-[12.5px] leading-[19px] text-muted">{t.why}</span>
          <span className="mt-auto pt-2.5 text-[12px] leading-[18px] text-subtle">Common in: {t.seen[0].toLowerCase() + t.seen.slice(1)}.</span>
        </span>
      </button>
    </li>
  );
}

export function Templates({ studio, pro, onUsed }: { studio: Studio; pro: boolean; onUsed: (p: Project) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const current = templateOf(studio.project);
  const list = TEMPLATES.filter((t) => filter === "all" || (filter === "pro") === PRO.get(t.id));
  const use = (t: Template) => {
    const next = applyTemplate(studio.project, t);
    studio.load(next);
    onUsed(next);
  };
  return (
    <div className="size-full overflow-y-auto px-5 pt-[84px] pb-10 [scrollbar-width:thin] sm:px-6">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-[560px]">
            <h2 className="text-[19px] font-semibold tracking-[-0.025em]">Start from what works in the App Store</h2>
            <p className="mt-1.5 text-[13.5px] leading-[21px] text-muted">
              {TEMPLATES.length} sets built on the layouts apps in the store use today, shown with the screens in your set. Pick one: your screenshots stay, the layout, colours and type change, and every piece can be edited after.
            </p>
          </div>
          <Seg<Filter> label="Show" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "free", label: "Free" }, { id: "pro", label: "Pro" }]} />
        </div>
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(318px,1fr))] gap-3">
          {list.map((t) => <Card key={t.id} t={t} studio={studio} pro={pro} inUse={current?.id === t.id} onUse={() => use(t)} />)}
        </ul>
        <p className="mt-6 px-1 text-[12px] leading-[18px] text-subtle">
          Templates follow common layouts, not any one app's artwork. Pro templates can be tried here; the export says what they need.
        </p>
      </div>
    </div>
  );
}
