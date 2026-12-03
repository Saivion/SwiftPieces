"use client";
// The studio's sidebar, as Screenshot Studio's: a rail of three tabs and the open tab beside it. Mark
// (bring yours, type a letter or pick a symbol), Style (one of twelve finished looks, each drawn with
// your own mark) and Colour (the colour, and three small adjustments). Export is the button over the stage.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FONTS } from "@/lib/screenshots/model";
import { BOX, GLYPH_GROUPS, loadGlyphs, pathOf, type Glyph } from "@/lib/icon-studio/library";
import type { MarkSource, Rendition } from "@/lib/icon-studio/model";
import { COLOURS, DEFAULT_TUNE, STYLES, buildIcon } from "@/lib/icon-studio/styles";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { Group, Icon, Range, SelectRow, field, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { IconView } from "./icon-view";
import type { IconStudioState, Tab } from "./use-studio";

export const RAIL: Array<{ id: Tab; label: string; icon: DuoName }> = [
  { id: "mark", label: "Mark", icon: "pen-nib" },
  { id: "style", label: "Style", icon: "swatches" },
  { id: "colour", label: "Colour", icon: "palette" },
];

/** The four ways the system shows an icon, as the studio names them. */
export const APPEARANCES: Array<{ id: Rendition; label: string }> = [
  { id: "default", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "clear-light", label: "Clear" },
  { id: "tinted-dark", label: "Tinted" },
];

const pct = (v: number) => `${Math.round(v)}%`;
const tile = (on: boolean) => cn("relative rounded-[15px] text-muted", field, focus, on && "bg-surface-2 text-foreground outline-2 outline-foreground hover:bg-surface-2");

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">{children}</p>;
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cn("flex h-9 w-full items-center justify-between gap-3 rounded-[15px] px-3.5 text-[13px]", field, focus)}>
      <span className="text-muted">{label}</span>
      <span className={cn("relative h-[18px] w-[30px] rounded-full transition-colors", on ? "bg-foreground" : "bg-[var(--line-strong)]")}><span className={cn("absolute top-[2px] size-[14px] rounded-full bg-background transition-[left]", on ? "left-[14px]" : "left-[2px]")} /></span>
    </button>
  );
}

/** The mark drawn small in the panel. */
function MarkThumb({ source, url, className }: { source: MarkSource; url?: string; className?: string }) {
  const d = pathOf(source);
  if (d) return <svg aria-hidden viewBox={`0 0 ${BOX} ${BOX}`} className={className} fill="currentColor"><path d={d} /></svg>;
  if (source.kind === "monogram") return <span aria-hidden className={cn("grid place-items-center text-[15px] font-bold", className)}>{source.text.slice(0, 2)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img aria-hidden alt="" src={url} className={cn("object-contain", className)} />;
  return <span aria-hidden className={cn("grid place-items-center", className)}>{Icon.image}</span>;
}

/* ---------- Mark ---------- */

function Symbols({ onPick, current }: { onPick: (g: Glyph) => void; current?: string }) {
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
  const shown = more || q ? list : list.slice(0, 48);
  return (
    <>
      <label className={cn("flex h-9 items-center gap-2 rounded-[15px] px-3.5 text-[13px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="7" cy="7" r="4.2" /><path d="m10.2 10.2 3 3" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search symbols" aria-label="Search symbols" className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1">
        {["All", ...GLYPH_GROUPS].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => { setGroup(g); setMore(false); }} className={cn("h-7 rounded-[11.5px] px-2.5 text-[12px]", focus, group === g ? "bg-foreground font-medium text-background" : "bg-surface text-muted hover:text-foreground")}>{g}</button>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-5 gap-1">
        {shown.map((g) => (
          <button key={g.id} type="button" title={g.name} aria-label={g.name} aria-pressed={current === g.id} onClick={() => onPick(g)} className={cn("grid aspect-square place-items-center", tile(current === g.id))}>
            <svg aria-hidden viewBox={`0 0 ${BOX} ${BOX}`} className="size-[55%]" fill="currentColor"><path d={g.d} /></svg>
          </button>
        ))}
      </div>
      {!all ? <Note>Loading the symbols…</Note> : !list.length ? <Note>Nothing matches. Try a plainer word, or add your own logo.</Note> : shown.length < list.length ? <button type="button" onClick={() => setMore(true)} className={cn("mt-2 h-9 w-full rounded-[15px] text-[13px] font-medium text-foreground", field, focus)}>Show all {list.length}</button> : null}
    </>
  );
}

function MarkTab({ studio }: { studio: IconStudioState }) {
  const { recipe, doc, images } = studio;
  const mark = recipe.mark;
  const input = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState(false);
  const pickFile = async (f: File | undefined) => f && setBad(!(await studio.uploadMark(f)));
  const mono = mark.kind === "monogram" ? mark : { kind: "monogram" as const, text: "", font: "manrope", weight: 800 };
  const faces = useMemo(() => FONTS.filter((f) => ["Sans", "Display", "Serif", "Rounded"].includes(f.group)).map((f) => [f.id, f.name] as const), []);
  const art = mark.kind === "upload" ? images.get(mark.asset) : undefined;
  const url = art && "src" in art ? art.src : undefined;
  return (
    <>
      <Group label="Your logo" aside={<span className="text-[12px] text-subtle">SVG or PNG</span>}>
        <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); void pickFile([...e.dataTransfer.files][0]); }} className={cn("flex w-full items-center gap-3 rounded-[18px] p-2 text-left", field, focus)}>
          <span className="grid size-[58px] flex-none place-items-center overflow-hidden rounded-[14px] bg-surface-2 text-foreground ring-1 ring-[var(--line)]"><MarkThumb source={mark} url={url} className="size-8" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium text-foreground">{mark.kind === "upload" ? "Replace your logo" : "Add your logo"}</span>
            <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">{bad ? "That file isn't an SVG, PNG, JPEG or WebP." : "Drop, paste or click. A clear background works best."}</span>
          </span>
        </button>
        <input ref={input} type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp" hidden onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ""; }} />
        {mark.kind === "upload" ? <div className="mt-1.5"><Toggle label="Keep its own colours" on={!!recipe.keepColours} onChange={studio.setKeepColours} /></div> : null}
      </Group>

      <Group label="Or a letter">
        <div className="flex gap-1.5">
          <input aria-label="Letters" value={mono.text} maxLength={3} placeholder={(doc.name.trim()[0] ?? "A").toUpperCase()} onFocus={(e) => e.target.select()} onChange={(e) => studio.setMark({ ...mono, text: e.target.value.slice(0, 3) }, "monogram")} className={cn("h-9 w-[72px] flex-none rounded-[15px] px-3.5 text-center text-[14px] font-semibold text-foreground outline-none placeholder:text-subtle focus:outline-2 focus:outline-offset-1 focus:outline-accent", field)} />
          <SelectRow className="min-w-0 flex-1" label="Font" value={mono.font} options={faces} onChange={(v) => studio.setMark({ ...mono, text: mono.text || (doc.name.trim()[0] ?? "A").toUpperCase(), font: v }, "monogram")} />
        </div>
      </Group>

      <Group label="Or a symbol" aside={<a href="/icon-studio/LICENSES.txt" target="_blank" rel="noreferrer" className="text-[12px] text-subtle hover:text-foreground">Licences</a>}>
        <Symbols current={mark.kind === "glyph" ? mark.id : undefined} onPick={(g) => studio.setMark({ kind: "glyph", id: g.id, d: g.d })} />
      </Group>

      <button type="button" onClick={studio.reset} className={cn("mt-6 h-9 w-full rounded-[15px] text-[13px] text-muted hover:text-foreground", field, focus)}>Start over</button>
    </>
  );
}

/* ---------- Style and Colour ---------- */

function StyleTab({ studio }: { studio: IconStudioState }) {
  const { recipe, doc, images, stamp } = studio;
  // Each tile is the whole icon in that style: your mark, your colour.
  const tiles = useMemo(() => STYLES.map((s) => ({ style: s, doc: buildIcon(doc.name, { ...recipe, style: s.id }, doc.preview) })), [recipe, doc.name, doc.preview]);
  return (
    <Group label="Style" aside={<span className="text-[12px] text-subtle">Drawn with your mark</span>}>
      <div role="radiogroup" aria-label="Style" className="grid grid-cols-2 gap-1.5">
        {tiles.map(({ style, doc: d }) => {
          const on = recipe.style === style.id;
          return (
            <button key={style.id} type="button" role="radio" aria-checked={on} title={style.hint} onClick={() => studio.setStyle(style.id)} className={cn("flex flex-col items-center gap-2.5 px-1 pt-4 pb-3 text-[12.5px] leading-none", tile(on), on && "font-medium")}>
              <IconView doc={d} images={images} stamp={stamp} px={76} label={`${style.name} style`} />
              {style.name}
            </button>
          );
        })}
      </div>
    </Group>
  );
}

function ColourTab({ studio }: { studio: IconStudioState }) {
  const { recipe } = studio;
  const t = recipe.tune;
  const custom = !COLOURS.some((c) => c.hex === recipe.colour);
  const tuned = t.size !== DEFAULT_TUNE.size || t.glass !== DEFAULT_TUNE.glass || t.shadow !== DEFAULT_TUNE.shadow;
  return (
    <>
      <Group label="Colour">
        <div role="radiogroup" aria-label="Colour" className="grid grid-cols-4 gap-1.5">
          {COLOURS.map((c) => {
            const on = recipe.colour === c.hex;
            return (
              <button key={c.hex} type="button" role="radio" aria-checked={on} aria-label={c.name} title={c.name} onClick={() => studio.setColour(c.hex)} className={cn("flex h-11 items-center justify-center", tile(on))}>
                <span className="size-6 rounded-full ring-1 ring-black/10 ring-inset" style={{ background: c.hex }} />
              </button>
            );
          })}
        </div>
        <label className={cn("relative mt-1.5 flex h-9 cursor-pointer items-center justify-between gap-3 rounded-[15px] px-3.5 text-[13px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field, custom && "outline-2 outline-foreground")}>
          <span className="text-muted">Your own colour</span>
          <span className="flex items-center gap-2 text-[12px] text-subtle tabular-nums">{custom ? recipe.colour.toUpperCase() : null}<span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: custom ? recipe.colour : "conic-gradient(#ff4438,#ffc014,#2ebd59,#19a8f0,#9b5cff,#ff3d80,#ff4438)" }} /></span>
          <input type="color" aria-label="Your own colour" value={recipe.colour} onChange={(e) => studio.setColour(e.target.value, "colour")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
      </Group>

      <Group label="Fine-tune" aside={tuned ? <button type="button" onClick={() => studio.setTune(DEFAULT_TUNE)} className={cn("rounded-[8px] px-1.5 text-[12px] text-subtle hover:text-foreground", focus)}>Reset</button> : undefined}>
        <div className="flex flex-col gap-1.5">
          <Range label="Size" min={60} max={140} value={Math.round(t.size * 100)} reset={100} format={pct} onChange={(v) => studio.setTune({ size: v / 100 }, "tune:size")} />
          <Range label="Glass" min={0} max={100} value={Math.round(t.glass * 100)} reset={50} format={pct} onChange={(v) => studio.setTune({ glass: v / 100 }, "tune:glass")} />
          <Range label="Shadow" min={0} max={100} value={Math.round(t.shadow * 100)} reset={50} format={pct} onChange={(v) => studio.setTune({ shadow: v / 100 }, "tune:shadow")} />
        </div>
      </Group>
    </>
  );
}

/* ---------- the panel ---------- */

export function Panel({ studio, foot }: { studio: IconStudioState; foot: ReactNode }) {
  const { tab, setTab } = studio;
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
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => setTab(t.id)} className={cn("relative flex flex-none flex-col items-center gap-2 py-3 text-[11px] leading-none transition-colors max-lg:min-w-[64px]", focus, on ? "duo-on font-medium text-foreground" : "text-subtle hover:text-foreground")}>
                <span aria-hidden className={cn("absolute rounded-full bg-foreground transition-opacity max-lg:bottom-0 max-lg:left-1/2 max-lg:h-[3px] max-lg:w-6 max-lg:-translate-x-1/2 lg:top-1/2 lg:-right-px lg:h-7 lg:w-[3px] lg:-translate-y-1/2 lg:rounded-r-none", on ? "opacity-100" : "opacity-0")} />
                <DuoIcon name={t.icon} className="size-[22px]" />
                {t.label}
              </button>
            );
          })}
        </nav>
        <div ref={scroller} className="min-h-0 min-w-0 flex-1 px-4 pb-5 lg:overflow-y-auto lg:overscroll-contain lg:pt-1 lg:[scrollbar-width:thin]">
          {tab === "mark" ? <MarkTab studio={studio} /> : tab === "style" ? <StyleTab studio={studio} /> : <ColourTab studio={studio} />}
        </div>
      </div>
      {foot}
    </div>
  );
}
