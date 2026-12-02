"use client";
// The studio's sidebar: the mark, how it is arranged, its glass, the look, what each appearance
// changes, and the family of alternate icons. Everything is open to try; the export says what it needs.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FONTS } from "@/lib/screenshots/model";
import { ARRANGEMENTS, BOX, FAMILY_PALETTES, GLYPH_GROUPS, LOOKS, SCENES, SHAPES, applyLook, arrange, loadGlyphs, markOf, pathOf, type Glyph } from "@/lib/icon-studio/library";
import {
  MAX_GROUPS, STUDIO_ROUTE, applyVariant, autoDark, autoMono, fillMid, linear, pick, solid,
  type Appearance, type Fill, type IconDoc, type Layer, type MarkSource, type Rendition, type ShapeId, type Specular, type StudioKey,
} from "@/lib/icon-studio/model";
import { swiftPicker } from "@/lib/icon-studio/export/family";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { Group, Icon, IconButton, Range, Seg, SelectRow, field, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { IconView } from "./icon-view";
import type { IconStudioState, Tab } from "./use-studio";

export const RAIL: Array<{ id: Tab; label: string; icon: DuoName }> = [
  { id: "mark", label: "Mark", icon: "pen-nib" },
  { id: "arrange", label: "Arrange", icon: "stack" },
  { id: "glass", label: "Glass", icon: "drop" },
  { id: "looks", label: "Looks", icon: "swatches" },
  { id: "appearances", label: "Modes", icon: "moon-stars" },
  { id: "family", label: "Family", icon: "cards-three" },
];

/* ---------- small pieces ---------- */

/** How an effect reaches Apple's format: written as is, baked into a layer, or only drawn into flat images. */
export function EffectChip({ route }: { route: "native" | "bake" | "flat" }) {
  const text = route === "native" ? "Native" : route === "bake" ? "Studio · baked" : "Studio · flat";
  const title = route === "native" ? "Apple's format holds this as is." : route === "bake" ? "Past Apple's format: exported as a baked image layer inside the .icon." : "Past Apple's format: only in the flat PNG exports.";
  return <span title={title} className={cn("inline-flex h-[18px] items-center rounded-[7.5px] px-1.5 text-[10.5px] font-medium whitespace-nowrap", route === "native" ? "bg-surface text-subtle" : "studio-chip")}>{text}</span>;
}

const pct = (v: number) => `${Math.round(v)}%`;
const tile = (on: boolean) => cn("relative rounded-[15px] text-muted", field, focus, on && "bg-surface-2 text-foreground outline-2 outline-foreground hover:bg-surface-2");

function Swatch({ value, onChange, label, className }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  return (
    <label title={label} className={cn("relative grid size-9 flex-none cursor-pointer place-items-center rounded-[15px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field, className)}>
      <span className="size-[18px] rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: value }} />
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
    </label>
  );
}

/** A fill: one colour, or two with a direction. */
function FillEditor({ fill, onChange, label }: { fill: Fill; onChange: (f: Fill) => void; label: string }) {
  const grad = fill.kind === "linear";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1.5">
        <Seg label={`${label} fill`} fill className="min-w-0 flex-1" value={fill.kind} onChange={(k) => onChange(k === "solid" ? solid(fillMid(fill)) : fill.kind === "linear" ? fill : linear(fill.color, fill.color))} options={[{ id: "solid", label: "Solid" }, { id: "linear", label: "Gradient" }]} />
        {grad ? (
          <>
            <Swatch label={`${label}, from`} value={fill.from} onChange={(v) => onChange({ ...fill, from: v })} />
            <Swatch label={`${label}, to`} value={fill.to} onChange={(v) => onChange({ ...fill, to: v })} />
          </>
        ) : <Swatch label={`${label} colour`} value={fill.color} onChange={(v) => onChange(solid(v))} />}
      </div>
      {grad ? <Range label="Angle" min={0} max={360} step={5} value={fill.angle} reset={180} format={(v) => `${v}°`} onChange={(v) => onChange({ ...fill, angle: v })} /> : null}
    </div>
  );
}

function Toggle({ label, on, onChange, aside }: { label: string; on: boolean; onChange: (v: boolean) => void; aside?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cn("flex h-9 w-full items-center justify-between gap-3 rounded-[15px] px-3.5 text-[13px]", field, focus)}>
      <span className="flex items-center gap-2 text-muted">{label}{aside}</span>
      <span className={cn("relative h-[18px] w-[30px] rounded-full transition-colors", on ? "bg-foreground" : "bg-[var(--line-strong)]")}><span className={cn("absolute top-[2px] size-[14px] rounded-full bg-background transition-[left]", on ? "left-[14px]" : "left-[2px]")} /></span>
    </button>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">{children}</p>;
}

/** A source drawn small in the panel. */
function SourceGlyph({ source, className }: { source: MarkSource; className?: string }) {
  const d = pathOf(source);
  if (d) return <svg aria-hidden viewBox={`0 0 ${BOX} ${BOX}`} className={className} fill="currentColor"><path d={d} /></svg>;
  if (source.kind === "monogram") return <span aria-hidden className={cn("grid place-items-center text-[13px] font-bold", className)}>{source.text.slice(0, 2)}</span>;
  return <span aria-hidden className={cn("grid place-items-center", className)}>{Icon.image}</span>;
}

/* ---------- Mark ---------- */

function GlyphGrid({ onPick, current }: { onPick: (g: Glyph) => void; current?: string }) {
  const [all, setAll] = useState<Glyph[] | null>(null);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string>("All");
  const [more, setMore] = useState(false);
  useEffect(() => {
    let live = true;
    void loadGlyphs().then((g) => live && setAll(g));
    return () => {
      live = false;
    };
  }, []);
  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (all ?? []).filter((g) => (group === "All" || g.group === group) && words.every((w) => g.name.includes(w) || g.tags.includes(w)));
  }, [all, q, group]);
  const shown = more || q ? list : list.slice(0, 72);
  return (
    <>
      <label className={cn("flex h-9 items-center gap-2 rounded-[15px] px-3.5 text-[13px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="7" cy="7" r="4.2" /><path d="m10.2 10.2 3 3" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={all ? `Search ${all.length} glyphs` : "Search glyphs"} aria-label="Search glyphs" className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1">
        {["All", ...GLYPH_GROUPS].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => { setGroup(g); setMore(false); }} className={cn("h-7 rounded-[11.5px] px-2.5 text-[12px]", focus, group === g ? "bg-foreground font-medium text-background" : "bg-surface text-muted hover:text-foreground")}>{g}</button>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-6 gap-1">
        {shown.map((g) => (
          <button key={g.id} type="button" title={g.name} aria-label={g.name} aria-pressed={current === g.id} onClick={() => onPick(g)} className={cn("grid aspect-square place-items-center", tile(current === g.id))}>
            <svg aria-hidden viewBox={`0 0 ${BOX} ${BOX}`} className="size-[55%]" fill="currentColor"><path d={g.d} /></svg>
          </button>
        ))}
      </div>
      {!all ? <Note>Loading the glyphs…</Note> : !list.length ? <Note>Nothing matches. Try a plainer word, or drop in your own art.</Note> : shown.length < list.length ? <button type="button" onClick={() => setMore(true)} className={cn("mt-2 h-9 w-full rounded-[15px] text-[13px] font-medium text-foreground", field, focus)}>Show all {list.length}</button> : null}
    </>
  );
}

function MarkTab({ studio }: { studio: IconStudioState }) {
  const { doc } = studio;
  const mark = markOf(doc);
  const input = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState(false);
  const pickFile = async (f: File | undefined) => f && setBad(!(await studio.uploadMark(f)));
  const mono = mark.kind === "monogram" ? mark : { kind: "monogram" as const, text: (doc.name.trim()[0] ?? "A").toUpperCase(), font: "manrope", weight: 800 };
  const setMono = (patch: Partial<typeof mono>) => studio.setMark({ ...mono, ...patch }, "monogram");
  const faces = useMemo(() => FONTS.filter((f) => ["Sans", "Display", "Serif", "Rounded"].includes(f.group)).map((f) => [f.id, f.name] as const), []);
  return (
    <>
      <Group label="Your art" aside={<span className="text-[12px] text-subtle">SVG or PNG</span>}>
        <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); void pickFile([...e.dataTransfer.files][0]); }} className={cn("flex w-full items-center gap-3 rounded-[18px] p-2 text-left", field, focus)}>
          <span className="grid size-[58px] flex-none place-items-center overflow-hidden rounded-[14px] bg-surface-2 text-foreground ring-1 ring-[var(--line)]"><SourceGlyph source={mark} className="size-8" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium text-foreground">{mark.kind === "upload" ? "Replace your mark" : "Bring your mark"}</span>
            <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">{bad ? "That file isn't an SVG, PNG, JPEG or WebP." : "A logo or symbol on a clear background. Drop, paste or click."}</span>
          </span>
        </button>
        <input ref={input} type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp" hidden onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ""; }} />
        <Note>You place and dress the mark here; you never redraw it. Filled shapes take glass best; thin lines get lost.</Note>
      </Group>

      <Group label="Monogram">
        <div className="flex gap-1.5">
          <input aria-label="Monogram letters" value={mono.text} maxLength={3} onFocus={(e) => e.target.select()} onChange={(e) => setMono({ text: e.target.value.slice(0, 3) })} className={cn("h-9 w-[72px] flex-none rounded-[15px] px-3.5 text-center text-[14px] font-semibold text-foreground outline-none focus:outline-2 focus:outline-offset-1 focus:outline-accent", field)} />
          <SelectRow className="min-w-0 flex-1" label="Face" value={mono.font} options={faces} onChange={(v) => setMono({ font: v })} />
        </div>
        <div className="mt-1.5"><Range label="Weight" min={500} max={800} step={100} value={mono.weight} onChange={(v) => setMono({ weight: v })} /></div>
        {mark.kind !== "monogram" ? <Note>Type a letter to make it the mark.</Note> : null}
      </Group>

      <Group label="Scenes" aside={<span className="text-[12px] text-subtle">Drawn in layers</span>}>
        <div className="grid grid-cols-4 gap-1.5">
          {SCENES.map((s) => (
            <button key={s.id} type="button" title={s.name} aria-label={`${s.name} scene`} onClick={() => studio.setScene(s)} className={cn("grid aspect-square place-items-center overflow-hidden", tile(false))}>
              <svg aria-hidden viewBox={`0 0 ${BOX} ${BOX}`} className="size-[62%]" fill="currentColor">
                {s.parts.map((p, i) => <path key={i} d={p.d} opacity={0.35 + (0.65 * (i + 1)) / s.parts.length} transform={p.rotate ? `rotate(${p.rotate} 128 128)` : undefined} />)}
              </svg>
            </button>
          ))}
        </div>
      </Group>

      <Group label="Glyphs" aside={<a href="/icon-studio/LICENSES.txt" target="_blank" rel="noreferrer" className="text-[12px] text-subtle hover:text-foreground">Licences</a>}>
        <GlyphGrid current={mark.kind === "glyph" ? mark.id : undefined} onPick={(g) => studio.setMark({ kind: "glyph", id: g.id, d: g.d })} />
      </Group>
    </>
  );
}

/* ---------- Arrange ---------- */

function LayerRow({ studio, layer, first, last }: { studio: IconStudioState; layer: Layer; first: boolean; last: boolean }) {
  const on = studio.layer?.id === layer.id;
  const hidden = layer.hidden?.base ?? false;
  const fill = layer.fill.base;
  return (
    <li className={cn("flex h-10 items-center gap-1 rounded-[15px] pr-1 pl-1.5", on ? "bg-surface" : "hover:bg-surface")}>
      <button type="button" aria-pressed={on} onClick={() => studio.selectLayer(layer.id)} className={cn("flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-[12px] text-left", focus)}>
        <span className="grid size-7 flex-none place-items-center rounded-[10px] ring-1 ring-[var(--line)]" style={{ background: fill === "artwork" ? "var(--surface-2)" : fill.kind === "solid" ? fill.color : `linear-gradient(${fill.angle}deg, ${fill.from}, ${fill.to})` }}>
          <SourceGlyph source={layer.source} className="size-4 mix-blend-difference text-[#fff]" />
        </span>
        <span className={cn("truncate text-[13px]", on ? "font-medium text-foreground" : "text-muted", hidden && "line-through opacity-60")}>{layer.name}</span>
      </button>
      <IconButton label="Bring forward" disabled={first} onClick={() => studio.moveLayer(layer.id, 1)} className="size-7 rounded-[11px]"><svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 9.5 8 6l3.5 3.5" /></svg></IconButton>
      <IconButton label="Send back" disabled={last} onClick={() => studio.moveLayer(layer.id, -1)} className="size-7 rounded-[11px]"><svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg></IconButton>
      <IconButton label={hidden ? "Show" : "Hide"} onClick={() => studio.setLayerHidden(layer.id, "base", !hidden)} className="size-7 rounded-[11px]"><svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 8S4.2 3.8 8 3.8 14.2 8 14.2 8 11.800 12.2 8 12.2 1.8 8 1.8 8Z" /><circle cx="8" cy="8" r="1.8" />{hidden ? <path d="m3 13 10-10" /> : null}</svg></IconButton>
      <IconButton label="Remove" onClick={() => studio.removeLayer(layer.id)} className="size-7 rounded-[11px]">{Icon.trash}</IconButton>
    </li>
  );
}

function ArrangeTab({ studio }: { studio: IconStudioState }) {
  const { doc, layer, images, stamp } = studio;
  const mark = markOf(doc);
  const previews = useMemo(() => ARRANGEMENTS.map((a) => ({ a, doc: arrange(doc, a.id, mark) })), // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc.look, doc.background, JSON.stringify(mark)]);
  const groups = [...doc.groups].reverse();
  const flat = groups.flatMap((g) => [...g.layers].reverse());
  const place = (patch: Partial<Layer["position"]>) => layer && studio.setLayer(layer.id, { position: { ...layer.position, ...patch } }, `place:${layer.id}:${Object.keys(patch)[0]}`);
  const shape = doc.platforms.circles && !doc.platforms.squares ? "watch" : doc.platforms.circles ? "all" : "square";
  return (
    <>
      <Group label="Arrangement">
        <div className="grid grid-cols-4 gap-1.5">
          {previews.map(({ a, doc: d }) => (
            <button key={a.id} type="button" title={`${a.name}. ${a.hint}`} aria-label={a.name} aria-pressed={doc.arrangement === a.id} onClick={() => studio.setArrangement(a.id)} className={cn("grid aspect-square place-items-center", tile(doc.arrangement === a.id))}>
              <IconView doc={d} images={images} stamp={stamp} px={46} mask="squircle" label={a.name} />
            </button>
          ))}
        </div>
        <Note>{ARRANGEMENTS.find((a) => a.id === doc.arrangement)?.hint ?? "Placed by hand. Pick an arrangement to start over from one."}</Note>
      </Group>

      <Group anchor="layers" label="Layers" aside={<span className={cn("text-[12px] tabular-nums", doc.groups.length > MAX_GROUPS ? "font-medium text-accent" : "text-subtle")}>{doc.groups.length} of {MAX_GROUPS} groups</span>}>
        <ul className="flex flex-col gap-0.5">
          {groups.map((g) => (
            <li key={g.id}>
              {groups.length > 1 || g.layers.length > 1 ? <p className="flex h-6 items-center px-1.5 text-[11px] font-medium tracking-[0.02em] text-subtle uppercase">{g.name}</p> : null}
              <ul className="flex flex-col gap-0.5">
                {[...g.layers].reverse().map((l) => <LayerRow key={l.id} studio={studio} layer={l} first={flat[0]?.id === l.id} last={flat[flat.length - 1]?.id === l.id} />)}
              </ul>
            </li>
          ))}
        </ul>
        <SelectRow className="mt-1.5" label="Add a part" value="" options={[["", "Choose a shape"], ...Object.entries(SHAPES).map(([id, s]) => [id, s.name] as const)]} onChange={(v) => v && studio.addPart(v as ShapeId)} />
      </Group>

      {layer ? (
        <Group anchor="place" label={`Place: ${layer.name}`} aside={<button type="button" onClick={() => place({ x: 0, y: 0 })} className="text-[12px] text-subtle hover:text-foreground">Centre</button>}>
          <div className="flex flex-col gap-1.5">
            <Range label="Across" min={-50} max={50} value={Math.round(layer.position.x * 100)} reset={0} onChange={(v) => place({ x: v / 100 })} />
            <Range label="Down" min={-50} max={50} value={Math.round(layer.position.y * 100)} reset={0} onChange={(v) => place({ y: v / 100 })} />
            <Range label="Size" min={15} max={300} value={Math.round(layer.position.scale * 100)} reset={100} format={pct} onChange={(v) => place({ scale: v / 100 })} />
            <Range label="Turn" min={-180} max={180} value={layer.position.rotate ?? 0} reset={0} format={(v) => `${v}°`} onChange={(v) => place({ rotate: v || undefined })} />
          </div>
          <Note>Or drag it on the canvas; arrow keys nudge. You place, size and order layers; paths are never edited.</Note>
        </Group>
      ) : null}

      <Group label="Made for">
        <Seg label="Platforms" fill value={shape} onChange={(v) => studio.setPlatforms({ squares: v !== "watch", circles: v !== "square" })} options={[{ id: "square", label: "iPhone, iPad, Mac" }, { id: "all", label: "All" }, { id: "watch", label: "Watch" }]} />
        <div className="mt-1.5"><Toggle label="Apple's grid" on={studio.grid} onChange={studio.setGrid} /></div>
        <Note>{shape === "watch" ? "Apple Watch icons are circles, with no Dark or Tinted versions." : shape === "all" ? "One design for every platform. The Watch icon is the same layers under a circle." : "A square for iPhone, iPad and Mac. The system rounds the corners."}</Note>
      </Group>
    </>
  );
}

/* ---------- Glass ---------- */

const ROUTE_NAME: Record<StudioKey, string> = { dispersion: "Dispersion", glow: "Glow", highlight: "Highlight", grain: "Grain" };

function GlassTab({ studio }: { studio: IconStudioState }) {
  const { doc, group, layer } = studio;
  if (!group || !layer) return <Note>Add a mark first, then shape its glass here.</Note>;
  const set = (patch: Parameters<typeof studio.setGroup>[1], key: string) => studio.setGroup(group.id, patch, `glass:${group.id}:${key}`);
  const r = group.refraction.base, t = group.translucency.base, sh = group.shadow.base, s = doc.studio;
  const row = (label: string, route: "native" | "bake" | "flat", control: ReactNode) => (
    <div className="flex items-center gap-1.5">
      <div className="min-w-0 flex-1">{control}</div>
      <span className="w-[86px] flex-none text-right" title={label}><EffectChip route={route} /></span>
    </div>
  );
  const fill = layer.fill.base;
  return (
    <>
      <Group label="Group" aside={<span className="text-[12px] text-subtle">{group.layers.length} {group.layers.length === 1 ? "layer" : "layers"}</span>}>
        <SelectRow label="Editing" value={group.id} options={[...doc.groups].reverse().map((g) => [g.id, g.name] as const)} onChange={(id) => studio.selectLayer(doc.groups.find((g) => g.id === id)?.layers.at(-1)?.id ?? null)} />
        {group.layers.length > 1 ? <div className="mt-1.5"><Seg label="Lighting" fill value={group.lighting} onChange={(v) => set({ lighting: v }, "lighting")} options={[{ id: "individual", label: "Each layer lit" }, { id: "combined", label: "Lit as one" }]} /></div> : null}
      </Group>

      <Group anchor="glass" label="Liquid Glass" aside={<EffectChip route="native" />}>
        <div className="flex flex-col gap-1.5">
          <Seg<Specular> label="Highlight" fill value={group.specular.base} onChange={(v) => set({ specular: { ...group.specular, base: v } }, "specular")} options={[{ id: "off", label: "Off" }, { id: "automatic", label: "Auto" }, { id: "inside", label: "Inside", title: "The light sits inside the edge. Drawn from iOS 27." }, { id: "outside", label: "Outside", title: "The light sits just outside the edge. Drawn from iOS 27." }]} />
          <Toggle label="Translucency" on={t.on} onChange={(v) => set({ translucency: { ...group.translucency, base: { ...t, on: v } } }, "tr-on")} />
          {t.on ? <Range label="Amount" min={0} max={100} value={Math.round(t.value * 100)} format={pct} onChange={(v) => set({ translucency: { ...group.translucency, base: { on: true, value: v / 100 } } }, "tr")} /> : null}
          <Range label="Blur" min={0} max={100} value={Math.round(group.blur.base * 100)} format={pct} onChange={(v) => set({ blur: { ...group.blur, base: v / 100 } }, "blur")} />
          <Toggle label="Refraction" on={r.on} onChange={(v) => set({ refraction: { ...group.refraction, base: { ...r, on: v } } }, "rf-on")} aside={<span className="text-[11px] text-subtle">iOS 27</span>} />
          {r.on ? (
            <>
              <Range label="Strength" min={-100} max={100} value={Math.round(r.strength * 100)} reset={50} onChange={(v) => set({ refraction: { ...group.refraction, base: { ...r, strength: v / 100 } } }, "rf-s")} />
              <Range label="Height" min={0} max={100} value={Math.round(r.height * 100)} reset={50} onChange={(v) => set({ refraction: { ...group.refraction, base: { ...r, height: v / 100 } } }, "rf-h")} />
            </>
          ) : null}
          <Seg label="Shadow" fill value={sh.kind} onChange={(v) => set({ shadow: { ...group.shadow, base: { kind: v, opacity: sh.opacity || 0.5 } } }, "sh-k")} options={[{ id: "none", label: "None" }, { id: "neutral", label: "Neutral" }, { id: "chromatic", label: "Chromatic", title: "The shadow takes the layer's colour." }]} />
          {sh.kind !== "none" ? <Range label="Shadow" min={0} max={100} value={Math.round(sh.opacity * 100)} format={pct} onChange={(v) => set({ shadow: { ...group.shadow, base: { ...sh, opacity: v / 100 } } }, "sh")} /> : null}
          <Range label="Opacity" min={0} max={100} value={Math.round(group.opacity.base * 100)} format={pct} onChange={(v) => set({ opacity: { ...group.opacity, base: v / 100 } }, "op")} />
        </div>
        {doc.preview.os === 26 && (r.on || group.specular.base === "inside" || group.specular.base === "outside") ? <Note>Refraction and highlight placement are drawn from iOS 27. Switch the preview to iOS 27 under the canvas to see them.</Note> : null}
      </Group>

      <Group anchor="layer" label={`Layer: ${layer.name}`}>
        <div className="flex flex-col gap-1.5">
          {fill === "artwork" ? (
            <Toggle label="Keep the art's own colours" on onChange={() => studio.setLayerFill(layer.id, "base", solid("#ffffff"))} />
          ) : (
            <>
              <FillEditor label={layer.name} fill={fill} onChange={(f) => studio.setLayerFill(layer.id, "base", f)} />
              {layer.source.kind === "upload" ? <Toggle label="Keep the art's own colours" on={false} onChange={() => studio.setLayerFill(layer.id, "base", "artwork")} /> : null}
            </>
          )}
          <Toggle label="Liquid Glass" on={layer.glass} onChange={(v) => studio.setLayer(layer.id, { glass: v })} />
          <SelectRow label="Blend" value={layer.blend ?? "normal"} options={[["normal", "Normal"], ["plus-lighter", "Plus lighter"]]} onChange={(v) => studio.setLayer(layer.id, { blend: v === "normal" ? undefined : (v as "plus-lighter") })} />
          <Range label="Opacity" min={0} max={100} value={Math.round(layer.opacity.base * 100)} format={pct} onChange={(v) => studio.setLayer(layer.id, { opacity: { ...layer.opacity, base: v / 100 } }, `lop:${layer.id}`)} />
        </div>
      </Group>

      <Group anchor="studio" label="Studio effects" aside={<span className="text-[12px] text-subtle">Past Apple's format</span>}>
        <div className="flex flex-col gap-1.5">
          {row(ROUTE_NAME.dispersion, STUDIO_ROUTE.dispersion, <Range label="Dispersion" min={0} max={100} value={Math.round(s.dispersion.base * 100)} reset={0} format={pct} onChange={(v) => studio.setStudio({ dispersion: { ...s.dispersion, base: v / 100 } }, "fx:disp")} />)}
          {row(ROUTE_NAME.glow, STUDIO_ROUTE.glow, <Range label="Glow" min={0} max={100} value={Math.round(s.glow.base.amount * 100)} reset={0} format={pct} onChange={(v) => studio.setStudio({ glow: { ...s.glow, base: { ...s.glow.base, amount: v / 100 } } }, "fx:glow")} />)}
          {row("Highlight width", STUDIO_ROUTE.highlight, <Range label="Width" min={30} max={300} value={Math.round(s.highlight.base.width * 100)} reset={100} format={pct} onChange={(v) => studio.setStudio({ highlight: { ...s.highlight, base: { ...s.highlight.base, width: v / 100 } } }, "fx:hw")} />)}
          {row("Highlight strength", STUDIO_ROUTE.highlight, <Range label="Strength" min={0} max={200} value={Math.round(s.highlight.base.strength * 100)} reset={100} format={pct} onChange={(v) => studio.setStudio({ highlight: { ...s.highlight, base: { ...s.highlight.base, strength: v / 100 } } }, "fx:hs")} />)}
          {row(ROUTE_NAME.grain, STUDIO_ROUTE.grain, <Range label="Grain" min={0} max={100} value={Math.round(s.grain.base * 100)} reset={0} format={pct} onChange={(v) => studio.setStudio({ grain: { ...s.grain, base: v / 100 } }, "fx:grain")} />)}
        </div>
        <Note>Apple's format has no word for these, so each leaves its own way: baked into an image layer inside the .icon, or drawn into the flat PNGs. Switch to “.icon view” under the canvas to see the icon without them.</Note>
      </Group>
    </>
  );
}

/* ---------- Looks ---------- */

function LooksTab({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp } = studio;
  const previews = useMemo(() => LOOKS.map((look) => ({ look, doc: applyLook(doc, look) })), // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc.groups.map((g) => g.layers.map((l) => `${JSON.stringify(l.source).slice(0, 80)}${JSON.stringify(l.position)}`).join()).join("|")]);
  return (
    <>
      <Group label="Looks" aside={<span className="text-[12px] text-subtle">Glass, colour and modes at once</span>}>
        <div className="grid grid-cols-2 gap-1.5">
          {previews.map(({ look, doc: d }) => (
            <button key={look.id} type="button" title={look.hint} aria-pressed={doc.look === look.id} onClick={() => studio.setLook(look)} className={cn("flex flex-col items-center px-2 pt-3 pb-2", tile(doc.look === look.id), "rounded-[18px]")}>
              <IconView doc={d} images={images} stamp={stamp} px={76} mask="squircle" label={look.name} />
              <span className="mt-2 text-[12.5px] font-medium text-foreground">{look.name}</span>
            </button>
          ))}
        </div>
        <Note>{LOOKS.find((l) => l.id === doc.look)?.hint ?? "Your own mix. A look replaces colours, glass and studio effects; your layers stay where they are."}</Note>
      </Group>
      <Group anchor="background" label="Background">
        <FillEditor label="Background" fill={doc.background.base} onChange={(f) => studio.setBackground("base", f)} />
        <Note>Apple's format takes a solid or a gradient here. Anything richer belongs in a layer.</Note>
      </Group>
    </>
  );
}

/* ---------- Appearances ---------- */

function AppearancesTab({ studio }: { studio: IconStudioState }) {
  const { doc, rendition } = studio;
  const a: Appearance = rendition === "default" ? "base" : rendition === "dark" ? "dark" : "mono";
  const go = (v: Appearance) => studio.setRendition(v === "base" ? "default" : v === "dark" ? "dark" : rendition.startsWith("clear") || rendition.startsWith("tinted") ? rendition : "tinted-dark");
  const layers = doc.groups.flatMap((g) => g.layers).reverse();
  const total = layers.length;
  return (
    <>
      <Group label="Mode">
        <Seg<Appearance> label="Mode" fill value={a} onChange={go} options={[{ id: "base", label: "Default" }, { id: "dark", label: "Dark" }, { id: "mono", label: "Mono" }]} />
        <Note>{a === "base" ? "The icon as designed. Dark and Mono start from it and change only what you set." : a === "dark" ? "What changes in Dark mode. Anything you leave alone follows Default; the background darkens on its own." : "Greys only. The system makes Clear and Tinted from this one, so it has to read without colour."}</Note>
        {a === "mono" ? <div className="mt-2"><Seg<Rendition> label="Shown as" fill value={rendition} onChange={studio.setRendition} options={[{ id: "clear-light", label: "Clear" }, { id: "clear-dark", label: "Clear dark" }, { id: "tinted-light", label: "Tinted" }, { id: "tinted-dark", label: "Tinted dark" }]} /></div> : null}
      </Group>

      {a !== "mono" ? (
        <Group label="Background" aside={a === "dark" && doc.background.dark ? <button type="button" onClick={() => studio.setBackground("dark", undefined)} className="text-[12px] text-subtle hover:text-foreground">Automatic</button> : a === "dark" ? <span className="text-[12px] text-subtle">Automatic</span> : null}>
          <FillEditor label="Background" fill={a === "dark" ? doc.background.dark ?? autoDark(doc.background.base) : doc.background.base} onChange={(f) => studio.setBackground(a, f)} />
        </Group>
      ) : (
        <Group label="Tint" aside={<span className="text-[12px] text-subtle">Preview only</span>}>
          <div className="flex items-center gap-1.5">
            <Swatch label="Tint" value={doc.preview.tint} onChange={(v) => studio.setPreview({ tint: v }, "tint")} />
            <p className="text-[12.5px] leading-[18px] text-muted">People pick their own tint in Settings. Try a few to see the icon hold up.</p>
          </div>
        </Group>
      )}

      <Group label="Layers" aside={<span className="text-[12px] text-subtle">{a === "base" ? "As designed" : "Changes only"}</span>}>
        <ul className="flex flex-col gap-1.5">
          {layers.map((l, i) => {
            const own = a === "base" ? l.fill.base : l.fill[a];
            const shown: Fill | "artwork" = a === "mono" ? own ?? autoMono(l.fill.base, total - 1 - i, total) : own ?? l.fill.base;
            const hidden = l.hidden ? pick(l.hidden, a) : false;
            const colour = shown === "artwork" ? "#808080" : fillMid(shown);
            return (
              <li key={l.id} className="flex items-center gap-1.5">
                <button type="button" onClick={() => studio.selectLayer(l.id)} className={cn("flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-[15px] px-2 text-left text-[13px]", field, focus)}>
                  <span className="grid size-6 flex-none place-items-center rounded-[9px] bg-surface-2 text-foreground ring-1 ring-[var(--line)]"><SourceGlyph source={l.source} className="size-3.5" /></span>
                  <span className={cn("truncate", hidden ? "text-subtle line-through" : "text-foreground")}>{l.name}</span>
                  {a !== "base" && own ? <span className="ml-auto flex-none text-[11px] text-subtle">Own</span> : null}
                </button>
                <Swatch label={`${l.name} in ${a === "base" ? "Default" : a === "dark" ? "Dark" : "Mono"}`} value={colour} onChange={(v) => studio.setLayerFill(l.id, a, solid(a === "mono" ? grey(v) : v))} />
                {a !== "base" ? (
                  <>
                    <IconButton label={hidden ? `Show in ${a === "dark" ? "Dark" : "Mono"}` : `Hide in ${a === "dark" ? "Dark" : "Mono"}`} onClick={() => studio.setLayerHidden(l.id, a, !hidden)} className="size-9 rounded-[15px]"><svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 8S4.2 3.8 8 3.8 14.2 8 14.2 8 11.8 12.2 8 12.2 1.8 8 1.8 8Z" /><circle cx="8" cy="8" r="1.8" />{hidden ? <path d="m3 13 10-10" /> : null}</svg></IconButton>
                    <IconButton label="Back to automatic" disabled={!own} onClick={() => studio.setLayerFill(l.id, a, undefined)} className="size-9 rounded-[15px]">{Icon.undo}</IconButton>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
        {a === "mono" ? <Note>Mono fills are greys: white reads strongest, darker greys fall back. If two layers share a grey they merge when tinted.</Note> : null}
      </Group>
    </>
  );
}

/** A colour's grey, for Mono fills. */
function grey(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const v = Math.round(0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
  return `#${v.toString(16).padStart(2, "0").repeat(3)}`;
}

/* ---------- Family ---------- */

function FamilyTab({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp, variant, variantId } = studio;
  const [copied, setCopied] = useState(false);
  const [swap, setSwap] = useState(false);
  const snippet = useMemo(() => swiftPicker(doc), [doc.name, doc.variants]); // eslint-disable-line react-hooks/exhaustive-deps
  const layers = doc.groups.flatMap((g) => g.layers).reverse();
  const entry = (id: string | null, name: string, d: IconDoc) => (
    <button key={id ?? "main"} type="button" aria-pressed={variantId === id} onClick={() => { studio.setVariantId(id); setSwap(false); }} className={cn("flex flex-col items-center px-1 pt-2.5 pb-2", tile(variantId === id), "rounded-[18px]")}>
      <IconView doc={d} images={images} stamp={stamp} px={58} mask="squircle" label={name} />
      <span className="mt-1.5 max-w-full truncate text-[12px] font-medium text-foreground">{name}</span>
    </button>
  );
  return (
    <>
      <Group label="Alternate icons" aside={<span className="text-[12px] text-subtle tabular-nums">{doc.variants.length + 1} in the family</span>}>
        <div className="grid grid-cols-3 gap-1.5">
          {entry(null, "Main", doc)}
          {doc.variants.map((v) => entry(v.id, v.name, applyVariant(doc, v)))}
        </div>
        <Note>Each alternate is the same layers with its colours, or its mark, changed. It exports as its own .icon, with the SwiftUI to switch between them.</Note>
      </Group>

      <Group label="Add one">
        <div className="flex flex-wrap gap-1.5">
          {FAMILY_PALETTES.filter((p) => !doc.variants.some((v) => v.name === p.name)).map((p) => (
            <button key={p.name} type="button" disabled={doc.variants.length >= 12} onClick={() => studio.addVariant({ name: p.name, background: p.background })} className={cn("inline-flex h-8 items-center gap-2 rounded-[13.5px] pr-3 pl-2 text-[12.5px] font-medium text-foreground disabled:opacity-40", field, focus)}>
              <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: `linear-gradient(180deg, ${fillMid(p.background.base)}, ${p.background.base.kind === "linear" ? p.background.base.to : fillMid(p.background.base)})` }} />{p.name}
            </button>
          ))}
          <button type="button" disabled={doc.variants.length >= 12} onClick={() => studio.addVariant({ name: `Alternate ${doc.variants.length + 1}`, background: doc.background })} className={cn("inline-flex h-8 items-center gap-1.5 rounded-[13.5px] px-3 text-[12.5px] font-medium text-foreground disabled:opacity-40", field, focus)}>{Icon.plusSm}Copy of main</button>
        </div>
      </Group>

      {variant ? (
        <Group label={`Editing: ${variant.name}`} aside={<button type="button" onClick={() => studio.removeVariant(variant.id)} className="text-[12px] text-subtle hover:text-accent">Remove</button>}>
          <div className="flex flex-col gap-1.5">
            <input aria-label="Alternate's name" value={variant.name} maxLength={24} onChange={(e) => studio.setVariant(variant.id, { name: e.target.value }, `vname:${variant.id}`)} className={cn("h-9 rounded-[15px] px-3.5 text-[13px] text-foreground outline-none focus:outline-2 focus:outline-offset-1 focus:outline-accent", field)} />
            <FillEditor label="Background" fill={(variant.background ?? doc.background).base} onChange={(f) => studio.setVariant(variant.id, { background: { ...(variant.background ?? doc.background), base: f } }, `vbg:${variant.id}`)} />
            <div className="flex flex-wrap items-center gap-1.5">
              {layers.filter((l) => l.fill.base !== "artwork").map((l) => (
                <Swatch key={l.id} label={`${l.name} in ${variant.name}`} value={fillMid(variant.fills?.[l.id] ?? l.fill.base)} onChange={(v) => studio.setVariant(variant.id, { fills: { ...variant.fills, [l.id]: solid(v) } }, `vfill:${variant.id}:${l.id}`)} />
              ))}
              {variant.fills ? <button type="button" onClick={() => studio.setVariant(variant.id, { fills: undefined })} className="px-1 text-[12px] text-subtle hover:text-foreground">Main's colours</button> : null}
            </div>
            <Toggle label="A different mark" on={!!variant.mark || swap} onChange={(v) => { setSwap(v); if (!v) studio.setVariant(variant.id, { mark: undefined }); }} />
            {variant.mark || swap ? <div className="mt-1"><GlyphGrid current={variant.mark?.kind === "glyph" ? variant.mark.id : undefined} onPick={(g) => studio.setVariant(variant.id, { mark: { kind: "glyph", id: g.id, d: g.d } })} /></div> : null}
          </div>
        </Group>
      ) : null}

      {doc.variants.length ? (
        <Group label="Switching in SwiftUI" aside={<button type="button" onClick={() => { void navigator.clipboard?.writeText(snippet).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }); }} className="inline-flex items-center gap-1 text-[12px] text-subtle hover:text-foreground">{copied ? Icon.check : Icon.copy}{copied ? "Copied" : "Copy"}</button>}>
          <pre className="max-h-[220px] overflow-auto rounded-[15px] bg-surface p-3 font-mono text-[11px] leading-[16px] text-muted [scrollbar-width:thin]">{snippet}</pre>
          <Note>The export adds this file, and the build setting that ships the alternates.</Note>
        </Group>
      ) : null}
    </>
  );
}

/* ---------- the panel ---------- */

export function Panel({ studio, foot }: { studio: IconStudioState; foot: ReactNode }) {
  const { tab, setTab, doc } = studio;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab]);
  return (
    <div className="flex min-h-0 flex-col lg:h-full lg:overflow-hidden">
      <div className="flex min-h-0 flex-1 max-lg:flex-col">
        {/* The rail: one glyph and word per tab, no fills; the open tab is drawn darker with a short ink marker on the panel's edge. */}
        <nav aria-label="Panel" className="flex flex-none gap-1 px-3 pb-3 max-lg:overflow-x-auto lg:w-[76px] lg:flex-col lg:border-r lg:border-[var(--line)] lg:px-0 lg:pt-1">
          {RAIL.map((t) => {
            const on = tab === t.id;
            const n = t.id === "family" ? doc.variants.length : 0;
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => setTab(t.id)} className={cn("relative flex flex-none flex-col items-center gap-2 py-3 text-[11px] leading-none transition-colors max-lg:min-w-[64px]", focus, on ? "duo-on font-medium text-foreground" : "text-subtle hover:text-foreground")}>
                <span aria-hidden className={cn("absolute rounded-full bg-foreground transition-opacity max-lg:bottom-0 max-lg:left-1/2 max-lg:h-[3px] max-lg:w-6 max-lg:-translate-x-1/2 lg:top-1/2 lg:-right-px lg:h-7 lg:w-[3px] lg:-translate-y-1/2 lg:rounded-r-none", on ? "opacity-100" : "opacity-0")} />
                <span className="relative">
                  <DuoIcon name={t.icon} className="size-[22px]" />
                  {n ? <span aria-label={`${n} alternates`} className="absolute -top-1.5 -right-2.5 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-foreground px-1 text-[9px] font-semibold text-background tabular-nums">{n}</span> : null}
                </span>
                {t.label}
              </button>
            );
          })}
        </nav>
        <div ref={scroller} className="min-h-0 min-w-0 flex-1 px-4 pb-5 lg:overflow-y-auto lg:overscroll-contain lg:pt-1 lg:[scrollbar-width:thin]">
          {tab === "mark" ? <MarkTab studio={studio} /> : tab === "arrange" ? <ArrangeTab studio={studio} /> : tab === "glass" ? <GlassTab studio={studio} /> : tab === "looks" ? <LooksTab studio={studio} /> : tab === "appearances" ? <AppearancesTab studio={studio} /> : <FamilyTab studio={studio} />}
        </div>
      </div>
      {foot}
    </div>
  );
}
