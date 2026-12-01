"use client";
// The studio's sidebar: the selected shot (its screenshot, words and layout), the set's style, and
// its languages. Pro's options are all here to try; the export says what they need.
import { useRef, useState, type ReactNode } from "react";
import {
  BACKGROUNDS, CUSTOM_BG, DEFAULT_ACCENT, DEFAULT_POP, DEFAULT_TEXT, FONTS, NO_PLACE, OVERLAYS, newId, FRAMES, FREE_SHOTS, LAYOUTS, LOCALES, PRESETS, RTL, WEIGHTS, copyOf, isSample, localeName,
  type Background, type FontId, type FrameId, type LayoutId, type Overlay, type Place, type Pop, type TextPlace,
} from "@/lib/screenshots/model";
import { cn } from "@/lib/cn";
import { Group, Icon, ProTag, Range, Seg, SelectRow, TextArea, field, focus } from "./controls";
import { ALL_TEMPLATES, templateOf } from "@/lib/screenshots/templates";
import type { Studio } from "./use-studio";

export type Tab = "shot" | "style" | "languages";

/** A layout as a small diagram: where the words and the device sit. */
function LayoutGlyph({ id }: { id: LayoutId }) {
  const line = (y: number, w = 16, x = 12 - w / 2) => <rect x={x} y={y} width={w} height="2.2" rx="1.1" fill="currentColor" opacity=".85" />;
  const dev = (x: number, y: number, w = 14, h = 26, rot = 0) => <rect x={x} y={y} width={w} height={h} rx="3" fill="currentColor" opacity=".28" stroke="currentColor" strokeWidth="1" transform={rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined} />;
  return (
    <svg aria-hidden viewBox="0 0 24 40" className="h-11 w-auto">
      <clipPath id={`lg-${id}`}><rect width="24" height="40" rx="3" /></clipPath>
      <g clipPath={`url(#lg-${id})`}>
        {id === "top" && <>{line(5)}{line(9, 10)}{dev(5, 15, 14, 30)}</>}
        {id === "bottom" && <>{dev(5, -5, 14, 30)}{line(30)}{line(34, 10)}</>}
        {id === "full" && <>{line(4, 12)}{dev(6, 9.5, 12, 26)}</>}
        {id === "tilt" && <>{line(5)}{dev(6, 15, 14, 30, -9)}</>}
        {id === "statement" && <>{line(15, 18)}{line(19.5, 14)}{line(24, 9)}</>}
        {id === "pan-right" && <>{line(5, 12, 3)}{dev(15, 13, 16, 32)}</>}
        {id === "pan-left" && <>{line(5, 12, 9)}{dev(-7, 13, 16, 32)}</>}
        {id === "free" && <>{line(6, 10, 3)}{dev(9, 14, 13, 24, 8)}<circle cx="6" cy="30" r="2.6" fill="currentColor" opacity=".85" /></>}
      </g>
    </svg>
  );
}

const swatchOf = (b: Background) => (b.kind === "solid" ? b.color : b.kind === "linear" ? `linear-gradient(180deg, ${b.stops.join(", ")})` : b.kind === "mesh" ? `radial-gradient(90% 70% at 10% 0%, ${b.blobs[0][3]}, transparent), radial-gradient(90% 70% at 100% 40%, ${b.blobs[1][3]}, transparent), radial-gradient(100% 80% at 40% 100%, ${b.blobs[2][3]}, transparent), ${b.base}` : b.swatch);

function Swatches({ value, onPick, pro, custom, onCustom, allowInherit }: { value: string | undefined; onPick: (id: string | undefined) => void; pro: boolean; custom: string; onCustom: (hex: string) => void; allowInherit?: boolean }) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {allowInherit ? (
        <button type="button" title="Same as the set" aria-label="Same as the set" aria-pressed={value === undefined} onClick={() => onPick(undefined)} className={cn("relative grid aspect-square place-items-center rounded-[11px] border border-dashed border-[var(--line-strong)] text-[10px] text-subtle", focus, value === undefined && "outline-2 outline-offset-1 outline-foreground")}>
          Set
        </button>
      ) : null}
      {BACKGROUNDS.map((b) => (
        <button key={b.id} type="button" title={b.pro && !pro ? `${b.name} · Pro` : b.name} aria-label={b.name} aria-pressed={value === b.id} onClick={() => onPick(b.id)} className={cn("relative aspect-square rounded-[11px] ring-1 ring-[var(--line-strong)] ring-inset", focus, value === b.id && "outline-2 outline-offset-1 outline-foreground")} style={{ background: swatchOf(b) }}>
          {b.pro && !pro ? <span className="absolute -top-1 -right-1"><ProTag show /></span> : null}
        </button>
      ))}
      <label title="Your own colour" className={cn("relative grid aspect-square cursor-pointer place-items-center rounded-[11px] ring-1 ring-[var(--line-strong)] ring-inset focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", value === CUSTOM_BG && "outline-2 outline-offset-1 outline-foreground")} style={{ background: value === CUSTOM_BG ? custom : "conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #32ade6, #5856d6, #ff2d55, #ff3b30)" }}>
        <input type="color" aria-label="Your own background colour" value={custom} onChange={(e) => { onCustom(e.target.value); onPick(CUSTOM_BG); }} onClick={() => onPick(CUSTOM_BG)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </label>
    </div>
  );
}

function ShotTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { project, shot, index, locale, device } = studio;
  const copy = copyOf(project, shot.id, locale);
  const input = useRef<HTMLInputElement>(null);
  const imageId = shot.image[device];
  const fallback = !imageId && shot.image[device === "ipad" ? "iphone" : "ipad"];
  const img = studio.imageFor(index, device);
  const source = project.locales[0];
  const rtl = RTL.has(locale) ? "rtl" : "ltr";
  const pick = (f: File | undefined) => f && f.type.startsWith("image/") && void studio.setImage(shot.id, f, device);
  const place = shot.place ?? NO_PLACE;
  const overlays = shot.overlays ?? [];
  const pct = (v: number) => `${v}%`;
  const gate = (name: string) => (pro ? name : `${name} · Pro`);
  const setPlace = (p: Partial<Place>) => studio.setShot(shot.id, { place: { ...place, ...p } }, `place:${shot.id}:${Object.keys(p)[0]}`);
  const pops = shot.pops ?? [];
  const setPops = (next: Pop[], key?: string) => studio.setShot(shot.id, { pops: next.length ? next : undefined }, key);
  const free = shot.layout === "free";
  const text = { ...DEFAULT_TEXT, ...shot.text };
  const setText = (t: Partial<TextPlace>) => studio.setShot(shot.id, { text: { ...text, ...t } }, `text:${shot.id}:${Object.keys(t)[0]}`);
  const picture = useRef<HTMLInputElement>(null);
  const pictureFor = useRef<string | null>(null);
  const setOverlays = (next: Overlay[], key?: string) => studio.setShot(shot.id, { overlays: next.length ? next : undefined }, key);
  return (
    <>
      <Group label={`Screenshot ${index + 1}`} aside={<span className="text-[12px] text-subtle">{device === "ipad" ? "iPad" : "iPhone"}</span>}>
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); pick([...e.dataTransfer.files][0]); }}
          className={cn("flex w-full items-center gap-3 rounded-[18px] p-2 text-left", field, focus)}
        >
          <span className="grid h-[72px] w-[46px] flex-none place-items-center overflow-hidden rounded-[9px] bg-surface-2 text-subtle ring-1 ring-[var(--line)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
            {img ? <img src={img.src} alt="" className="size-full object-cover object-top" /> : Icon.image}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium text-foreground">{imageId && !isSample(imageId) ? "Replace screenshot" : "Add your screenshot"}</span>
            <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">
              {isSample(imageId) ? "This is a sample. Drop yours here, or click to choose." : fallback ? `Using the ${device === "ipad" ? "iPhone" : "iPad"} one. Add an ${device === "ipad" ? "iPad" : "iPhone"} screenshot.` : "PNG or JPEG, straight from the simulator."}
            </span>
          </span>
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </Group>

      <Group label="Words" aside={project.locales.length > 1 ? <span className="text-[12px] text-subtle">{localeName(locale)}</span> : null}>
        <div className="flex flex-col gap-2.5">
          <TextArea label="Label" rows={1} value={copy.eyebrow ?? ""} dir={rtl} placeholder="Optional: ★ 4.9, Step 1, New" onChange={(v) => studio.setCopy(shot.id, locale, { eyebrow: v.replace(/\n/g, " ") })} />
          <TextArea label="Headline" value={copy.title} dir={rtl} placeholder={locale !== source ? copyOf(project, shot.id, source).title : "What this screen does"} onChange={(v) => studio.setCopy(shot.id, locale, { title: v })} />
          <TextArea label="Subtitle" value={copy.subtitle} dir={rtl} placeholder="Optional" onChange={(v) => studio.setCopy(shot.id, locale, { subtitle: v })} />
        </div>
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">Press Return for a line break. Put a word between *stars* to highlight it. Long lines shrink to fit, in every language.</p>
      </Group>

      <Group label="Layout">
        <div className="grid grid-cols-4 gap-1.5">
          {LAYOUTS.map((l) => (
            <button key={l.id} type="button" title={`${l.name}. ${l.hint}`} aria-label={l.name} aria-pressed={shot.layout === l.id} onClick={() => studio.setShot(shot.id, { layout: l.id })} className={cn("relative grid h-[66px] place-items-center rounded-[15px] text-muted", field, focus, shot.layout === l.id && "bg-surface-2 text-foreground outline-2 outline-foreground hover:bg-surface-2")}>
              <LayoutGlyph id={l.id} />
              {l.pro && !pro ? <span className="absolute top-1.5 right-1.5"><ProTag show /></span> : null}
            </button>
          ))}
        </div>
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">{LAYOUTS.find((l) => l.id === shot.layout)?.hint}</p>
      </Group>

      {free ? (
        <Group label="Words placement" aside={shot.text ? <button type="button" onClick={() => studio.setShot(shot.id, { text: undefined })} className="text-[12px] text-subtle hover:text-foreground">Reset</button> : null}>
          <div className="flex flex-col gap-1.5">
            <Seg fill label="Line up" value={text.align} onChange={(v) => setText({ align: v })} options={[{ id: "left", label: "Left" }, { id: "center", label: "Centre" }, { id: "right", label: "Right" }]} />
            <Range label="Across" min={0} max={100} value={Math.round(text.x * 100)} reset={50} onChange={(v) => setText({ x: v / 100 })} />
            <Range label="Down" min={0} max={95} value={Math.round(text.y * 100)} onChange={(v) => setText({ y: v / 100 })} />
            <Range label="Width" min={30} max={100} value={Math.round(text.w * 100)} format={pct} onChange={(v) => setText({ w: v / 100 })} />
            <Range label="Headline" min={14} max={90} value={Math.round(text.size)} onChange={(v) => setText({ size: v })} />
            <Range label="Subtitle" min={8} max={50} value={Math.round(text.sub)} onChange={(v) => setText({ sub: v })} />
            <div className="flex gap-1.5">
              <SelectRow className="flex-1" label="Colour" value={shot.color ? "own" : "set"} options={[["set", "Same as the set"], ["own", "This shot's own"]]} onChange={(v) => studio.setShot(shot.id, { color: v === "own" ? shot.color ?? project.style.color ?? "#141414" : undefined })} />
              {shot.color ? (
                <label title="Words colour" className={cn("relative grid size-9 flex-none cursor-pointer place-items-center rounded-[15px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
                  <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: shot.color }} />
                  <input type="color" aria-label="Words colour" value={shot.color} onChange={(e) => studio.setShot(shot.id, { color: e.target.value }, `color:${shot.id}`)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                </label>
              ) : null}
            </div>
          </div>
        </Group>
      ) : null}

      <Group label="Device" aside={shot.place || shot.back ? <button type="button" onClick={() => studio.setShot(shot.id, { place: undefined, back: undefined })} className="text-[12px] text-subtle hover:text-foreground">Reset</button> : <span className="text-[12px] text-subtle">As the layout</span>}>
        <div className="flex flex-col gap-1.5">
          <Range label="Size" min={30} max={260} value={Math.round(place.scale * 100)} reset={100} format={pct} onChange={(v) => setPlace({ scale: v / 100 })} />
          <Range label="Across" min={-120} max={120} value={Math.round(place.x * 100)} reset={0} onChange={(v) => setPlace({ x: v / 100 })} />
          <Range label="Down" min={-120} max={120} value={Math.round(place.y * 100)} reset={0} onChange={(v) => setPlace({ y: v / 100 })} />
          <Range label="Tilt" min={-180} max={180} value={place.rotate} reset={0} format={(v) => `${v}°`} onChange={(v) => setPlace({ rotate: v })} />
          <SelectRow label="Frame" value={shot.frame ?? ""} options={[["", "Same as the set"], ...FRAMES.map((f) => [f.id, f.pro && !pro ? `${f.name} · Pro` : f.name] as const)]} onChange={(v) => studio.setShot(shot.id, { frame: (v || undefined) as FrameId | undefined })} />
          {free ? <SelectRow label="Show" value={shot.bare ? "off" : "on"} options={[["on", "The device"], ["off", "Words and overlays only"]]} onChange={(v) => studio.setShot(shot.id, { bare: v === "off" ? true : undefined })} /> : null}
          <SelectRow label="Behind it" value={shot.back ?? ""} options={[["", "Nothing"], ["left", gate("A second phone, left")], ["right", gate("A second phone, right")]]} onChange={(v) => studio.setShot(shot.id, { back: (v || undefined) as "left" | "right" | undefined })} />
        </div>
        {shot.back ? <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">The second phone shows the next shot&rsquo;s screen.</p> : null}
      </Group>

      <Group label="Pop-outs" aside={<button type="button" onClick={() => setPops([...pops, { ...DEFAULT_POP, at: Math.min(0.9, DEFAULT_POP.at + pops.length * 0.2) }])} className="flex items-center gap-1.5 text-[12px] text-subtle hover:text-foreground">Add{!pro ? <ProTag show /> : null}</button>}>
        {pops.length ? pops.map((pop, n) => {
          const patch = (p: Partial<Pop>) => setPops(pops.map((x, i) => (i === n ? { ...x, ...p } : x)), `pop:${shot.id}:${n}:${Object.keys(p)[0]}`);
          return (
            <div key={n} className={cn("flex flex-col gap-1.5 rounded-[19px] p-1.5 ring-1 ring-[var(--line)]", n > 0 && "mt-3")}>
              <div className="flex h-6 items-center justify-between pr-0.5 pl-2 text-[12px] text-subtle">
                Pop-out {n + 1}
                <button type="button" aria-label="Remove pop-out" onClick={() => setPops(pops.filter((_, i) => i !== n))} className="grid size-6 place-items-center rounded-[9px] hover:bg-surface hover:text-foreground">{Icon.close}</button>
              </div>
              <Range label="Where" min={3} max={97} value={Math.round(pop.at * 100)} format={pct} onChange={(v) => patch({ at: v / 100 })} />
              <Range label="Height" min={4} max={70} value={Math.round(pop.size * 100)} format={pct} onChange={(v) => patch({ size: v / 100 })} />
              <Range label="Size" min={60} max={220} value={Math.round(pop.scale * 100)} format={pct} onChange={(v) => patch({ scale: v / 100 })} />
              <Range label="Lean" min={-250} max={250} step={5} value={Math.round(pop.side * 100)} reset={0} onChange={(v) => patch({ side: v / 100 })} />
            </div>
          );
        }) : (
          <p className="px-1 text-[12px] leading-[18px] text-subtle">Lifts a band of your screen off the phone, larger and shadowed, so the detail that matters reads at a glance.</p>
        )}
      </Group>

      <Group label="Overlays" aside={<span className="text-[12px] text-subtle">{overlays.length ? `${overlays.length} on this shot` : "None"}</span>}>
        <input ref={picture} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && pictureFor.current) void studio.setPicture(shot.id, pictureFor.current, f); e.target.value = ""; }} />
        <div className="grid grid-cols-4 gap-1.5">
          {OVERLAYS.map((k) => (
            <button key={k.kind} type="button" onClick={() => setOverlays([...overlays, { id: newId(), kind: k.kind, text: k.text, sub: k.sub, x: 0.5, y: k.kind === "review" ? 0.62 : 0.5, scale: 1, rotate: 0 }])} className={cn("relative flex h-9 items-center justify-center rounded-[15px] text-[12px] text-foreground", field, focus)}>
              {k.name}
              {k.pro && !pro ? <span className="absolute -top-1 -right-1"><ProTag show /></span> : null}
            </button>
          ))}
        </div>
        {overlays.map((o) => {
          const patch = (p: Partial<Overlay>) => setOverlays(overlays.map((x) => (x.id === o.id ? { ...x, ...p } : x)), `overlay:${o.id}:${Object.keys(p)[0]}`);
          return (
            <div key={o.id} className="mt-3 flex flex-col gap-1.5 rounded-[19px] p-1.5 ring-1 ring-[var(--line)]">
              <div className="flex h-6 items-center justify-between pr-0.5 pl-2 text-[12px] text-subtle">
                {OVERLAYS.find((k) => k.kind === o.kind)?.name}
                <button type="button" aria-label="Remove overlay" onClick={() => setOverlays(overlays.filter((x) => x.id !== o.id))} className="grid size-6 place-items-center rounded-[9px] hover:bg-surface hover:text-foreground">{Icon.close}</button>
              </div>
              {o.kind === "picture" ? (
                <button type="button" onClick={() => { pictureFor.current = o.id; picture.current?.click(); }} className={cn("flex h-9 items-center justify-between rounded-[15px] px-3.5 text-[13px] text-foreground", field, focus)}>
                  {o.image ? "Replace the picture" : "Choose a picture"}<span className="text-[12px] text-subtle">PNG, JPEG or SVG</span>
                </button>
              ) : <TextArea label={o.kind === "press" ? "Names, one row a line" : "Words"} rows={1} value={o.text} onChange={(v) => patch({ text: v })} />}
              {o.kind === "text" ? <Seg fill label="Line up" value={o.align ?? "center"} onChange={(v) => patch({ align: v })} options={[{ id: "left", label: "Left" }, { id: "center", label: "Centre" }, { id: "right", label: "Right" }]} /> : null}
              {o.kind === "review" || o.kind === "laurel" || o.kind === "press" || o.kind === "text" ? <TextArea label={o.kind === "review" ? "Who said it" : o.kind === "press" ? "Line over them" : "Line under it"} rows={1} value={o.sub ?? ""} placeholder="Optional" onChange={(v) => patch({ sub: v.replace(/\n/g, " ") })} /> : null}
              <Range label="Across" min={-10} max={110} value={Math.round(o.x * 100)} reset={50} onChange={(v) => patch({ x: v / 100 })} />
              <Range label="Down" min={-10} max={110} value={Math.round(o.y * 100)} onChange={(v) => patch({ y: v / 100 })} />
              <Range label="Size" min={30} max={400} value={Math.round(o.scale * 100)} reset={100} format={pct} onChange={(v) => patch({ scale: v / 100 })} />
              <Range label="Tilt" min={-180} max={180} value={o.rotate} reset={0} format={(v) => `${v}°`} onChange={(v) => patch({ rotate: v })} />
            </div>
          );
        })}
      </Group>

      <Group label="Background" aside={<span className="text-[12px] text-subtle">{shot.background ? "This shot only" : "Same as the set"}</span>}>
        <Swatches value={shot.background} allowInherit pro={pro} custom={project.style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => studio.setShot(shot.id, { background: id })} />
      </Group>
    </>
  );
}

function StyleTab({ studio, pro, onTemplates }: { studio: Studio; pro: boolean; onTemplates: () => void }) {
  const { style } = studio.project;
  const template = templateOf(studio.project);
  const preset = PRESETS.find((p) => Object.entries(p.style).every(([k, v]) => style[k as keyof typeof style] === v));
  return (
    <>
      <Group label="Template" aside={<span className="text-[12px] text-subtle">{template ? (template.appName ? `Like ${template.appName}` : template.name) : "Your own"}</span>}>
        <button type="button" onClick={onTemplates} aria-pressed={studio.view === "templates"} className={cn("flex h-11 w-full items-center justify-between rounded-[15px] pr-3.5 pl-3.5 text-[13.5px] font-medium text-foreground", field, focus)}>
          {studio.view === "templates" ? "Back to the canvas" : "Browse templates"}
          <span className="text-[12px] font-normal text-subtle">{ALL_TEMPLATES.length} from the App Store</span>
        </button>
      </Group>
      <Group label="Looks" aside={<span className="text-[12px] text-subtle">{preset?.name ?? "Your own"}</span>}>
        <div className="grid grid-cols-4 gap-1.5">
          {PRESETS.map((p) => {
            const bg = BACKGROUNDS.find((b) => b.id === p.style.background) ?? BACKGROUNDS[0];
            return (
              <button key={p.id} type="button" aria-pressed={preset?.id === p.id} onClick={() => studio.setStyle(p.style)} className={cn("group relative flex flex-col items-center gap-1.5 rounded-[15px] p-1.5 pb-2 text-[11.5px] text-muted", focus, preset?.id === p.id ? "bg-surface text-foreground" : "hover:bg-surface")}>
                <span className={cn("relative grid h-[52px] w-full place-items-end justify-center overflow-hidden rounded-[10px] ring-1 ring-[var(--line-strong)] ring-inset", preset?.id === p.id && "outline-2 outline-offset-1 outline-foreground")} style={{ background: swatchOf(bg) }}>
                  <span className="mb-[-10px] h-9 w-5 rounded-[5px] border-[1.5px]" style={{ background: "#0c0c0d", borderColor: p.style.frame === "white" ? "#ecebe7" : p.style.frame === "natural" ? "#b9b0a4" : p.style.frame === "none" ? "transparent" : "#2a2a2c" }} />
                </span>
                <span className="flex items-center gap-1">{p.name}</span>
                {p.pro && !pro ? <span className="absolute top-0.5 right-0.5"><ProTag show /></span> : null}
              </button>
            );
          })}
        </div>
      </Group>
      <Group label="Background" aside={<span className="text-[12px] text-subtle">{style.background === CUSTOM_BG ? style.custom.toUpperCase() : BACKGROUNDS.find((b) => b.id === style.background)?.name}</span>}>
        <Swatches value={style.background} pro={pro} custom={style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => id && studio.setStyle({ background: id })} />
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">Solids and gradients are free. Grains and meshes come with Pro or the Studio add-on.</p>
      </Group>
      <Group label="Device">
        <div className="flex flex-col gap-1.5">
          <SelectRow label="Frame" value={style.frame} options={FRAMES.map((f) => [f.id, f.pro && !pro ? `${f.name} · Pro` : f.name] as const)} onChange={(v) => studio.setStyle({ frame: v as FrameId })} />
          <SelectRow label="Glow" value={style.glow ?? "none"} options={[["none", "None"], ["soft", "Soft light behind"], ["strong", "Strong light behind"]]} onChange={(v) => studio.setStyle({ glow: v as "none" | "soft" | "strong" })} />
          <SelectRow label="Shadow" value={style.shadow ? "on" : "off"} options={[["on", "Soft"], ["off", "None"]]} onChange={(v) => studio.setStyle({ shadow: v === "on" })} />
        </div>
      </Group>
      <Group label="Type">
        <div className="flex flex-col gap-1.5">
          <SelectRow label="Font" value={style.font} options={FONTS.map((f) => [f.id, f.pro && !pro ? `${f.name} · Pro` : f.name] as const)} onChange={(v) => studio.setStyle({ font: v as FontId })} />
          <SelectRow label="Weight" value={String(style.weight)} options={WEIGHTS.map((w) => [String(w), { 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Heavy" }[w]] as const)} onChange={(v) => studio.setStyle({ weight: Number(v) as (typeof WEIGHTS)[number] })} />
          <SelectRow label="Align" value={style.align} options={[["center", "Centred"], ["left", "Leading"]]} onChange={(v) => studio.setStyle({ align: v as "center" | "left" })} />
          <div className="flex gap-1.5">
            <SelectRow className="flex-1" label="Highlight" value={style.emphasis ?? "color"} options={[["color", "Colour the word"], ["marker", "Marker behind it"]]} onChange={(v) => studio.setStyle({ emphasis: v as "color" | "marker" })} />
            <label title="Highlight colour" className={cn("relative grid size-9 flex-none cursor-pointer place-items-center rounded-[15px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
              <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: style.accent ?? DEFAULT_ACCENT }} />
              <input type="color" aria-label="Highlight colour" value={style.accent ?? DEFAULT_ACCENT} onChange={(e) => studio.setStyle({ accent: e.target.value }, "accent")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
          </div>
          <SelectRow label="Words" value={style.ink} options={[["auto", "Follow the background"], ["dark", "Dark"], ["light", "Light"]]} onChange={(v) => studio.setStyle({ ink: v as "auto" | "light" | "dark" })} />
        </div>
      </Group>
      <Group label="Set">
        <button type="button" onClick={() => window.confirm("Start over with the sample set? Your screenshots and words in this browser are replaced.") && studio.reset()} className={cn("flex h-9 w-full items-center justify-between rounded-[15px] px-3.5 text-[13px] text-muted hover:text-foreground", field, focus)}>
          Start over<span className="text-[12px] text-subtle">Back to the sample</span>
        </button>
      </Group>
    </>
  );
}

function LanguagesTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { project, locale } = studio;
  const [adding, setAdding] = useState("");
  const source = project.locales[0];
  const left = LOCALES.filter((l) => !project.locales.includes(l[0]));
  const missing = (code: string) => project.shots.filter((s) => !project.copy[code]?.[s.id]?.title?.trim()).length;
  return (
    <>
      <Group label="Languages" aside={<span className="text-[12px] text-subtle">{project.locales.length} of {LOCALES.length}</span>}>
        <ul className="flex flex-col gap-1.5">
          {project.locales.map((code) => (
            <li key={code} className={cn("flex h-9 items-center gap-2 rounded-[15px] pr-1 pl-3.5 text-[13px]", locale === code ? "bg-surface-2 ring-1 ring-[var(--line-strong)]" : field)}>
              <button type="button" onClick={() => studio.setLocale(code)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <span className={cn("truncate", locale === code ? "font-medium text-foreground" : "text-foreground")}>{localeName(code)}</span>
                <span className="text-[12px] text-subtle">{code === source ? "Source" : missing(code) ? `${missing(code)} to translate` : "Done"}</span>
              </button>
              {code !== source ? (
                <button type="button" aria-label={`Remove ${localeName(code)}`} onClick={() => studio.removeLocale(code)} className="grid size-7 place-items-center rounded-[10.5px] text-subtle hover:bg-surface hover:text-foreground">{Icon.close}</button>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-1.5">
          <SelectRow label="Add a language" value={adding} options={[["", "Choose"], ...left]} onChange={(v) => { if (v) { studio.addLocale(v); studio.setLocale(v); } setAdding(""); }} />
        </div>
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">
          {pro ? "Every language exports to its own folder, named the way App Store Connect and fastlane read them." : "Add languages and preview them free. Exporting more than one comes with Pro or the Studio add-on."}
        </p>
      </Group>
      {locale !== source ? (
        <Group label={localeName(locale)} aside={<span className="text-[12px] text-subtle">from {localeName(source)}</span>}>
          <div className="flex flex-col gap-4">
            {project.shots.map((s, i) => {
              const from = copyOf(project, s.id, source);
              const own = project.copy[locale]?.[s.id];
              return (
                <div key={s.id} className="flex flex-col gap-2">
                  <button type="button" onClick={() => studio.setSelected(s.id)} className="flex items-center gap-2 px-1 text-left text-[12px] text-subtle hover:text-foreground">
                    <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate">{from.title.replace(/\n/g, " ")}</span>
                  </button>
                  <TextArea label="Headline" value={own?.title ?? ""} placeholder={from.title} dir={RTL.has(locale) ? "rtl" : "ltr"} onChange={(v) => studio.setCopy(s.id, locale, { title: v, subtitle: own?.subtitle ?? "" })} />
                  <TextArea label="Subtitle" value={own?.subtitle ?? ""} placeholder={from.subtitle} dir={RTL.has(locale) ? "rtl" : "ltr"} onChange={(v) => studio.setCopy(s.id, locale, { subtitle: v, title: own?.title ?? "" })} />
                </div>
              );
            })}
          </div>
        </Group>
      ) : null}
    </>
  );
}

export function Panel({ studio, pro, tab, onTab, onTemplates, foot }: { studio: Studio; pro: boolean; tab: Tab; onTab: (t: Tab) => void; onTemplates: () => void; foot: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-col lg:h-full lg:overflow-hidden">
      <div className="flex-none px-4 pb-3">
        <Seg fill label="Panel" value={tab} onChange={onTab} options={[{ id: "shot", label: "Shot" }, { id: "style", label: "Style" }, { id: "languages", label: <>Languages{studio.project.locales.length > 1 ? <span className="text-[11.5px] text-subtle">{studio.project.locales.length}</span> : null}</> }]} />
      </div>
      <div className="min-h-0 flex-1 px-4 pb-5 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
        {tab === "shot" ? <ShotTab studio={studio} pro={pro} /> : tab === "style" ? <StyleTab studio={studio} pro={pro} onTemplates={onTemplates} /> : <LanguagesTab studio={studio} pro={pro} />}
        {tab === "shot" && studio.project.shots.length > FREE_SHOTS && !pro ? <p className="mt-5 rounded-[15px] bg-surface px-3.5 py-2.5 text-[12.5px] leading-[19px] text-muted">Free sets hold {FREE_SHOTS} screenshots. Sets up to 10 export with Pro or the Studio add-on.</p> : null}
      </div>
      {foot}
    </div>
  );
}
