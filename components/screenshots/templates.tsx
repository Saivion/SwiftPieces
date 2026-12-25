"use client";
// Templates: whole sets to start from, each built on a layout App Store apps use today. Every card
// is drawn by the export's own renderer with the screenshots already in the set, so the gallery
// shows your app in each one. Using a template rewrites the set; every piece stays editable.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BACKGROUNDS, type DeviceClass, type Project } from "@/lib/screenshots/model";
import { ALL_TEMPLATES, INSPIRED, SAMPLE_SCREENS, TEMPLATES, applyTemplate, standIns, templateOf, templateProject, type StoreRef, type Template } from "@/lib/screenshots/templates";
import { cn } from "@/lib/cn";
import { ShotCanvas } from "./canvas";
import { focus } from "./controls";
import type { Studio } from "./use-studio";
import type { Drawable } from "@/lib/screenshots/render";
import { isStoreScreen, loadStoreScreen } from "@/lib/screenshots/screens";

const SHOT_W = 104;
const SHOWN = 5;

/** What a set looks like at a glance, for the filter chips: its grounds, its devices, its type. */
type Tag = "light" | "dark" | "colourful" | "tilted";
const FILTERS: Array<{ id: "all" | Tag; label: string }> = [
  { id: "all", label: "All" }, { id: "light", label: "Light" }, { id: "dark", label: "Dark" },
  { id: "colourful", label: "Colourful" }, { id: "tilted", label: "Tilted devices" },
];
const groundOf = (t: Template, i: number) => BACKGROUNDS.find((b) => b.id === (t.shots[i]?.background ?? t.style.background));
const hexDark = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6).padEnd(6, "0"), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128;
};
const isDark = (t: Template, i: number) => {
  const id = t.shots[i]?.background ?? t.style.background;
  return id?.startsWith("#") ? hexDark(id) : !!groundOf(t, i)?.dark;
};
function tagsOf(t: Template): Set<Tag> {
  const tags = new Set<Tag>();
  const dark = t.shots.filter((_, i) => isDark(t, i)).length;
  tags.add(dark > t.shots.length / 2 ? "dark" : "light");
  const grounds = new Set(t.shots.map((s) => s.background ?? t.style.background));
  const plain = [...grounds].every((id) => id === "paper" || id === "white" || id === "ink" || id === "night");
  if (!plain || grounds.size > 2) tags.add("colourful");
  if (t.shots.some((s) => s.layout === "tilt" || Math.abs(s.place?.rotate ?? 0) > 2)) tags.add("tilted");
  return tags;
}
const TAGS = new Map(ALL_TEMPLATES.map((t) => [t.id, tagsOf(t)]));

function Card({ t, studio, pro, inUse, onUse, store, samples }: { t: Template; studio: Studio; pro: boolean; inUse: boolean; onUse: () => void; store?: StoreRef; samples: Map<string, Drawable> }) {
  const { project, device, locale, images } = studio;
  // The template on this set's own screenshots (the samples, until yours are in).
  // A set rebuilt from an app shows that app's own screens and words, like its listing; the others show your set in them.
  const real = !!store && standIns(t, store)?.some(isStoreScreen);
  const preview = useMemo(() => (real ? templateProject(t, undefined, store) : templateProject(t, project)), [t, project, store, real]);
  const own = (i: number, cls: DeviceClass) => {
    const s = preview.shots[i];
    const id = s?.image[cls] ?? s?.image[cls === "ipad" ? "iphone" : "ipad"];
    return (id && (images.get(id) ?? samples.get(id))) || null;
  };
  // Past the screens the set has, the card repeats them, so no phone in the gallery stands empty.
  const filled = preview.shots.map((_, i) => i).filter((i) => own(i, device));
  const imageFor = (i: number, cls: DeviceClass) => own(i, cls) ?? (filled.length ? own(filled[i % filled.length], cls) : null);
  const shown = preview.shots.slice(0, device === "ipad" ? 3 : SHOWN);
  // The strip fills the card's width, however wide the grid makes it.
  const strip = useRef<HTMLButtonElement>(null);
  const [stripW, setStripW] = useState(0);
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    const read = () => setStripW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const shotW = stripW ? Math.floor((stripW - 24 - 8 * (shown.length - 1)) / shown.length) : SHOT_W;
  return (
    <li className={cn("flex min-w-0 flex-col rounded-[26px] bg-surface p-2 transition-[outline-color]", inUse ? "outline-2 outline-foreground" : "outline-2 outline-transparent")}>
      <button ref={strip} type="button" onClick={onUse} aria-pressed={inUse} title={t.appName ? t.pattern : t.why} className={cn("group block w-full overflow-hidden rounded-[20px] bg-surface-2 ring-1 ring-[var(--line)]", focus)}>
        <span className="flex gap-2 p-3">
          {shown.map((s, i) => (
            <span key={s.id} className="overflow-hidden rounded-[10px] ring-1 ring-black/[0.06]">
              <ShotCanvas project={preview} index={i} device={device} locale={locale} width={shotW} imageFor={imageFor} lazy ready={stripW > 0} />
            </span>
          ))}
        </span>
      </button>
      <div className="flex items-center gap-2.5 px-2.5 pt-3 pb-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- the app's own icon, from Apple */}
        {store ? <img src={store.icon} alt="" loading="lazy" className="size-[22px] flex-none rounded-[6.5px] ring-1 ring-black/[0.08]" /> : null}
        <span className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-foreground">{t.appName ? `Inspired by ${t.appName}` : t.name}</span>
        <span className="ml-auto flex flex-none items-center gap-3 text-[12px] text-subtle">
          {inUse ? <span className="text-foreground">In use</span> : `${t.shots.length} shots`}
          {store ? <a href={store.url} target="_blank" rel="noreferrer" title={`${store.name}'s set in the App Store today`} className="rounded-[8px] hover:text-foreground">Live set ↗</a> : null}
        </span>
      </div>
    </li>
  );
}

export function Templates({ studio, pro, onUsed, refs }: { studio: Studio; pro: boolean; onUsed: (p: Project) => void; refs: Record<string, StoreRef> }) {
  const [filter, setFilter] = useState<"all" | Tag>("all");
  const current = templateOf(studio.project);
  // The screens of ours that templates stand in with, loaded once for every card.
  const [samples, setSamples] = useState<Map<string, Drawable>>(() => new Map());
  useEffect(() => {
    let live = true;
    // The apps' own screens, cut from their live App Store sets: the first few of each card.
    // Screens arrive one by one; they join the map once a frame, so a burst of arrivals re-renders
    // the gallery once rather than once per screen.
    let batch = new Map<string, Drawable>();
    let frame = 0;
    const add = (id: string, d: Drawable) => {
      if (!live) return;
      batch.set(id, d);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const arrived = batch;
        batch = new Map();
        setSamples((m) => {
          const next = new Map(m);
          for (const [k, v] of arrived) next.set(k, v);
          return next;
        });
      });
    };
    const real = new Set(INSPIRED.flatMap((t) => (t.app && refs[t.app] ? standIns(t, refs[t.app])?.slice(0, SHOWN) ?? [] : [])).filter(isStoreScreen));
    for (const id of real) void loadStoreScreen(id).then((c) => c && add(id, c));
    for (const src of SAMPLE_SCREENS) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => add(src, img);
      img.src = src;
    }
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [refs]);
  const keep = (t: Template) => filter === "all" || !!TAGS.get(t.id)?.has(filter);
  const use = (t: Template) => {
    const next = applyTemplate(studio.project, t, false, t.app ? refs[t.app] : undefined);
    studio.load(next);
    onUsed(next);
  };
  const grid = "mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,560px),1fr))] gap-3";
  const inspired = INSPIRED.filter(keep);
  const layouts = TEMPLATES.filter(keep);
  return (
    <div className="size-full overflow-y-auto px-4 pt-[144px] @min-[992px]/stage:pt-[92px] pb-6 [scrollbar-width:thin]">
      <div className="px-2 pt-2">
        <h2 className="text-[20px] font-medium tracking-[-0.025em]">Templates</h2>
        <p className="mt-1 text-[13.5px] text-muted">{ALL_TEMPLATES.length} sets. App sets show that app's own screens; using one keeps your screenshots and changes layout, colours and type, all of it editable.</p>
      </div>
      <div role="radiogroup" aria-label="Show" className="mt-4 flex flex-wrap gap-1.5 px-1">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} onClick={() => setFilter(f.id)} className={cn("h-8 rounded-[13.5px] px-3.5 text-[12.5px] transition-colors", focus, filter === f.id ? "bg-foreground font-medium text-background" : "bg-surface-2 text-muted ring-1 ring-[var(--line)] hover:text-foreground")}>
            {f.label}
          </button>
        ))}
      </div>
      {inspired.length ? (
        <section className="mt-6">
          <h3 className="px-2 text-[13px] font-medium">From apps in the App Store</h3>
          <ul className={grid}>{inspired.map((t) => <Card key={t.id} t={t} studio={studio} pro={pro} inUse={current?.id === t.id} onUse={() => use(t)} store={t.app ? refs[t.app] : undefined} samples={samples} />)}</ul>
        </section>
      ) : null}
      {layouts.length ? (
        <section className="mt-8">
          <h3 className="px-2 text-[13px] font-medium">Layouts that work</h3>
          <ul className={grid}>{layouts.map((t) => <Card key={t.id} t={t} studio={studio} pro={pro} inUse={current?.id === t.id} onUse={() => use(t)} samples={samples} />)}</ul>
        </section>
      ) : null}
      {!inspired.length && !layouts.length ? <p className="mt-10 px-2 text-[13px] text-muted">No sets match that yet.</p> : null}
      <p className="mt-6 max-w-3xl px-2 text-[12px] leading-[18px] text-subtle">
        Pro templates can be tried here; the export says what they need. Sets inspired by an app open on that app&apos;s own screens, shown from its live App Store listing until you add yours. App names, icons and screenshots belong to their developers, who aren&apos;t affiliated with SwiftPieces.{" "}
        <a href="/terms#removal" className="text-muted underline underline-offset-2 hover:text-foreground">Ask for an app to be removed</a>
      </p>
    </div>
  );
}
