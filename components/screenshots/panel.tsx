"use client";
// The studio's sidebar: the selected shot (its screenshot, words and layout), the set's style, and
// its languages. Pro's options are all here to try; the export says what they need.
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BACKGROUNDS, CUSTOM_BG, DEFAULT_ACCENT, DEFAULT_POP, DEFAULT_TEXT, FONTS, NO_PLACE, OVERLAYS, newId, FRAMES, FREE_SHOTS, LAYOUTS, LOCALES, PRESETS, RTL, WEIGHTS, copyOf, isSample, localeName,
  type Background, type FontId, type FrameId, type LayoutId, type Overlay, type Place, type Pop, type TextPlace,
} from "@/lib/screenshots/model";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { cn } from "@/lib/cn";
import { Group, Icon, ProTag, Range, Seg, SelectRow, TextArea, field, focus } from "./controls";
import { BackgroundTab, ElementsTab, TextTab } from "./panel-library";
import type { Studio } from "./use-studio";

export type Tab = "shot" | "elements" | "text" | "background" | "languages";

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

export const swatchOf = (b: Background): string =>
  b.kind === "solid" || b.kind === "pattern" ? (b.kind === "solid" ? b.color : b.base)
  : b.kind === "linear" ? `linear-gradient(${b.angle ?? 180}deg, ${b.stops.join(", ")})`
  : b.kind === "radial" ? `radial-gradient(circle at ${b.at[0] * 100}% ${b.at[1] * 100}%, ${b.stops.join(", ")})`
  : b.kind === "mesh" ? [...b.blobs.map(([x, y, , c]) => `radial-gradient(80% 65% at ${x * 100}% ${y * 100}%, ${c}, transparent)`), b.base].join(", ")
  : b.swatch;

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
  const pct = (v: number) => `${v}%`;
  const gate = (name: string) => (pro ? name : `${name} · Pro`);
  const setPlace = (p: Partial<Place>) => studio.setShot(shot.id, { place: { ...place, ...p } }, `place:${shot.id}:${Object.keys(p)[0]}`);
  const pops = shot.pops ?? [];
  const setPops = (next: Pop[], key?: string) => studio.setShot(shot.id, { pops: next.length ? next : undefined }, key);
  const free = shot.layout === "free";
  const text = { ...DEFAULT_TEXT, ...shot.text };
  const setText = (t: Partial<TextPlace>) => studio.setShot(shot.id, { text: { ...text, ...t } }, `text:${shot.id}:${Object.keys(t)[0]}`);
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
            {img instanceof HTMLImageElement ? <img src={img.src} alt="" className="size-full object-cover object-top" /> : img ? <canvas ref={(c) => { if (!c) return; c.width = 92; c.height = Math.round((92 * img.height) / img.width); c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height); }} className="size-full object-cover object-top" /> : <DuoIcon name="image-square" className="size-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium text-foreground">{imageId && !isSample(imageId) ? "Replace screenshot" : "Add your screenshot"}</span>
            <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">
              {isSample(imageId) ? "This is a sample. Drop, paste (⌘V) or click to add yours." : fallback ? `Using the ${device === "ipad" ? "iPhone" : "iPad"} one. Add an ${device === "ipad" ? "iPad" : "iPhone"} screenshot.` : "PNG or JPEG. Drop, paste (⌘V) or click."}
            </span>
          </span>
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </Group>

      <Group anchor="text" label="Words" aside={project.locales.length > 1 ? <span className="text-[12px] text-subtle">{localeName(locale)}</span> : null}>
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
        <Group anchor="text-place" label="Words placement" aside={shot.text ? <button type="button" onClick={() => studio.setShot(shot.id, { text: undefined })} className="text-[12px] text-subtle hover:text-foreground">Reset</button> : null}>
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

      <Group anchor="device" label="Device" aside={shot.place || shot.back ? <button type="button" onClick={() => studio.setShot(shot.id, { place: undefined, back: undefined })} className="text-[12px] text-subtle hover:text-foreground">Reset</button> : <span className="text-[12px] text-subtle">As the layout</span>}>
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
            <div key={n} data-anchor={`pop:${n}`} className={cn("flex scroll-mt-3 flex-col gap-1.5 rounded-[19px] p-1.5 ring-1 ring-[var(--line)] transition-shadow", n > 0 && "mt-3")}>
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

    </>
  );
}

export function LanguagesTab({ studio, pro }: { studio: Studio; pro: boolean }) {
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

const RAIL: Array<{ id: Tab; label: string; icon: DuoName }> = [
  { id: "shot", label: "Shot", icon: "device-mobile" },
  { id: "elements", label: "Pieces", icon: "shapes" },
  { id: "text", label: "Type", icon: "text-aa" },
  { id: "background", label: "Background", icon: "palette" },
  { id: "languages", label: "Languages", icon: "globe" },
];

/** The tab and the part of it that edit a piece picked on the canvas. */
function placeOf(key: string, free: boolean): { tab: Tab; anchor: string } {
  if (key.startsWith("overlay:")) return { tab: "elements", anchor: key };
  if (key === "text") return { tab: "shot", anchor: free ? "text-place" : "text" };
  return { tab: "shot", anchor: key };
}

export function Panel({ studio, pro, tab, onTab, foot }: { studio: Studio; pro: boolean; tab: Tab; onTab: (t: Tab) => void; foot: ReactNode }) {
  const langs = studio.project.locales.length;
  const pieces = studio.shot.overlays?.length ?? 0;
  const scroller = useRef<HTMLDivElement>(null);
  const [goto, setGoto] = useState<{ anchor: string; n: number } | null>(null);
  const { piece } = studio;
  const free = studio.shot.layout === "free";

  // Picking a piece on the canvas opens the tab that edits it, with its controls brought into view.
  useEffect(() => {
    if (!piece) return;
    const at = placeOf(piece.key, free);
    onTab(at.tab);
    setGoto((g) => ({ anchor: at.anchor, n: (g?.n ?? 0) + 1 }));
    // Only a new pick moves the panel; editing what is picked must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece?.shot, piece?.key]);

  useEffect(() => {
    if (!goto) return;
    let tries = 0;
    let raf = 0;
    const find = () => {
      const el = scroller.current?.querySelector<HTMLElement>(`[data-anchor="${CSS.escape(goto.anchor)}"]`);
      if (!el) {
        if (++tries < 20) raf = requestAnimationFrame(find);
        return;
      }
      const box = scroller.current!;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
      // Already in view near the top: leave it, so a second click on the same piece doesn't jolt the panel.
      if (top < 8 || top > box.clientHeight * 0.35) el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.animate([{ boxShadow: "0 0 0 2px #2f7bff" }, { boxShadow: "0 0 0 2px #2f7bff00" }], { duration: 1100, easing: "ease-out" });
    };
    raf = requestAnimationFrame(find);
    return () => cancelAnimationFrame(raf);
  }, [goto]);
  return (
    <div className="flex min-h-0 flex-col lg:h-full lg:overflow-hidden">
      <div className="flex min-h-0 flex-1 max-lg:flex-col">
        {/* The rail: what the panel is showing, one word and a glyph each. */}
        <nav aria-label="Panel" className="flex flex-none gap-1 px-3 pb-3 max-lg:overflow-x-auto lg:w-[76px] lg:flex-col lg:border-r lg:border-[var(--line)] lg:px-2 lg:pt-1">
          {RAIL.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => onTab(t.id)} className={cn("relative flex flex-none flex-col items-center gap-1.5 rounded-[16px] px-1 py-2.5 text-[11px] leading-none transition-colors max-lg:min-w-[64px]", focus, tab === t.id ? "bg-surface font-medium text-foreground" : "text-muted hover:bg-surface/60 hover:text-foreground")}>
              <span className={cn("grid size-8 place-items-center rounded-[13px]", tab === t.id ? "duo-on bg-surface-2 ring-1 ring-[var(--line)]" : "")}><DuoIcon name={t.icon} className="size-[19px]" /></span>
              {t.label}
              {t.id === "languages" && langs > 1 ? <span className="absolute top-1.5 right-2 text-[10px] text-subtle tabular-nums">{langs}</span> : null}
              {t.id === "elements" && pieces ? <span aria-label={`${pieces} on this shot`} className="absolute top-1.5 right-2 text-[10px] text-subtle tabular-nums">{pieces}</span> : null}
            </button>
          ))}
        </nav>
        <div ref={scroller} className="min-h-0 min-w-0 flex-1 px-4 pb-5 lg:overflow-y-auto lg:overscroll-contain lg:pt-1 lg:[scrollbar-width:thin]">
          {tab === "shot" ? <ShotTab studio={studio} pro={pro} /> : tab === "elements" ? <ElementsTab studio={studio} pro={pro} /> : tab === "text" ? <TextTab studio={studio} pro={pro} /> : tab === "background" ? <BackgroundTab studio={studio} pro={pro} /> : <LanguagesTab studio={studio} pro={pro} />}
          {tab === "shot" && studio.project.shots.length > FREE_SHOTS && !pro ? <p className="mt-5 rounded-[15px] bg-surface px-3.5 py-2.5 text-[12.5px] leading-[19px] text-muted">Free sets hold {FREE_SHOTS} screenshots. Sets up to 10 export with Pro or the Studio add-on.</p> : null}
        </div>
      </div>
      {foot}
    </div>
  );
}
