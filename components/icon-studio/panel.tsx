"use client";
// The studio's sidebar: three steps and nothing else. Mark (bring yours, type a letter or pick a
// symbol), Style (one of twelve finished looks and a colour, each drawn with your own mark), Export.
// One button along the bottom always says what comes next.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FONTS } from "@/lib/screenshots/model";
import { proPlans } from "@/lib/pro-catalog";
import { proSignInUrl, type ProSession } from "@/lib/pro-bridge";
import { pro as proSite } from "@/lib/site";
import { exportFreePng, runExport } from "@/lib/icon-studio/export";
import { BOX, GLYPH_GROUPS, loadGlyphs, pathOf, type Glyph } from "@/lib/icon-studio/library";
import type { MarkSource, Rendition } from "@/lib/icon-studio/model";
import { COLOURS, DEFAULT_TUNE, STYLES, buildIcon } from "@/lib/icon-studio/styles";
import { Group, Icon, Range, SelectRow, field, focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { IconView } from "./icon-view";
import type { IconStudioState, Step } from "./use-studio";

export const STEPS: Array<{ id: Step; label: string }> = [
  { id: "mark", label: "Mark" },
  { id: "style", label: "Style" },
  { id: "export", label: "Export" },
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

/* ---------- 1. Mark ---------- */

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
      <div className="mt-2.5 grid grid-cols-6 gap-1">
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

function MarkStep({ studio }: { studio: IconStudioState }) {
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

/* ---------- 2. Style ---------- */

function StyleStep({ studio }: { studio: IconStudioState }) {
  const { recipe, doc, images, stamp } = studio;
  const [tuning, setTuning] = useState(false);
  const t = recipe.tune;
  const custom = !COLOURS.some((c) => c.hex === recipe.colour);
  const tuned = t.size !== DEFAULT_TUNE.size || t.glass !== DEFAULT_TUNE.glass || t.shadow !== DEFAULT_TUNE.shadow;
  // Each tile is the whole icon in that style: your mark, your colour.
  const tiles = useMemo(() => STYLES.map((s) => ({ style: s, doc: buildIcon(doc.name, { ...recipe, style: s.id }, doc.preview) })), [recipe, doc.name, doc.preview]);
  return (
    <>
      <Group label="Style">
        <div role="radiogroup" aria-label="Style" className="grid grid-cols-3 gap-1.5">
          {tiles.map(({ style, doc: d }) => {
            const on = recipe.style === style.id;
            return (
              <button key={style.id} type="button" role="radio" aria-checked={on} title={style.hint} onClick={() => studio.setStyle(style.id)} className={cn("flex flex-col items-center gap-2 px-1 pt-3 pb-2.5 text-[12px] leading-none", tile(on), on && "font-medium")}>
                <IconView doc={d} images={images} stamp={stamp} px={64} label={`${style.name} style`} />
                {style.name}
              </button>
            );
          })}
        </div>
      </Group>

      <Group label="Colour">
        <div role="radiogroup" aria-label="Colour" className="grid grid-cols-7 gap-1.5">
          {COLOURS.map((c) => {
            const on = recipe.colour === c.hex;
            return <button key={c.hex} type="button" role="radio" aria-checked={on} aria-label={c.name} title={c.name} onClick={() => studio.setColour(c.hex)} className={cn("aspect-square rounded-[13px] ring-1 ring-black/10 ring-inset", focus, on && "outline-2 outline-offset-2 outline-foreground")} style={{ background: c.hex }} />;
          })}
          <label title="Your own colour" className={cn("relative grid aspect-square cursor-pointer place-items-center rounded-[13px] text-muted ring-1 ring-[var(--line-strong)] ring-inset focus-within:outline-2 focus-within:outline-accent", custom ? "outline-2 outline-offset-2 outline-foreground" : "bg-surface")} style={custom ? { background: recipe.colour } : undefined}>
            {custom ? null : Icon.plusSm}
            <input type="color" aria-label="Your own colour" value={recipe.colour} onChange={(e) => studio.setColour(e.target.value, "colour")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          </label>
        </div>
      </Group>

      <Group label="Fine-tune" aside={tuned ? <button type="button" onClick={() => studio.setTune(DEFAULT_TUNE)} className={cn("rounded-[8px] px-1.5 text-[12px] text-subtle hover:text-foreground", focus)}>Reset</button> : undefined}>
        {tuning || tuned ? (
          <div className="flex flex-col gap-1.5">
            <Range label="Size" min={60} max={140} value={Math.round(t.size * 100)} reset={100} format={pct} onChange={(v) => studio.setTune({ size: v / 100 }, "tune:size")} />
            <Range label="Glass" min={0} max={100} value={Math.round(t.glass * 100)} reset={50} format={pct} onChange={(v) => studio.setTune({ glass: v / 100 }, "tune:glass")} />
            <Range label="Shadow" min={0} max={100} value={Math.round(t.shadow * 100)} reset={50} format={pct} onChange={(v) => studio.setTune({ shadow: v / 100 }, "tune:shadow")} />
          </div>
        ) : (
          <button type="button" onClick={() => setTuning(true)} className={cn("flex h-9 w-full items-center justify-between rounded-[15px] px-3.5 text-[13px] text-muted", field, focus)}>Size, glass and shadow<span aria-hidden className="text-subtle">{Icon.right}</span></button>
        )}
      </Group>
    </>
  );
}

/* ---------- 3. Export ---------- */

function Box({ on }: { on: boolean }) {
  return <span className={cn("grid size-[18px] flex-none place-items-center rounded-[6px] border transition-colors", on ? "border-transparent bg-foreground text-background" : "border-[var(--line-strong)] text-transparent")}>{Icon.check}</span>;
}

type Files = { icon: boolean; flat: boolean; renditions: boolean };

function ExportStep({ studio, session, files, setFiles }: { studio: IconStudioState; session: ProSession; files: Files; setFiles: (f: Files) => void }) {
  const { doc, images, stamp, rendition } = studio;
  const paid = session === "pro";
  const option = (key: keyof Files, title: string, note: string, aside: string) => (
    <li>
      <button type="button" aria-pressed={files[key]} onClick={() => setFiles({ ...files, [key]: !files[key] })} className={cn("flex w-full items-center gap-3 rounded-[15px] px-3.5 py-2 text-left", field, focus)}>
        <Box on={files[key]} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2 text-[13.5px] text-foreground">{title}<span className="text-[12px] text-subtle tabular-nums">{aside}</span></span>
          <span className="block truncate text-[12px] text-subtle">{note}</span>
        </span>
      </button>
    </li>
  );
  return (
    <>
      <Group label="App name">
        <input aria-label="App name" value={doc.name} onChange={(e) => studio.rename(e.target.value)} placeholder="My App" spellCheck={false} maxLength={40} className={cn("h-9 w-full rounded-[15px] px-3.5 text-[13.5px] text-foreground outline-none placeholder:text-subtle focus:outline-2 focus:outline-offset-1 focus:outline-accent", field)} />
      </Group>

      <Group label="Check every appearance">
        <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-4 gap-1.5">
          {APPEARANCES.map((a) => {
            const on = rendition === a.id;
            return (
              <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => studio.setRendition(a.id)} className={cn("flex flex-col items-center gap-2 px-1 pt-3 pb-2.5 text-[12px] leading-none", tile(on), on && "font-medium")}>
                <span className="grid size-[52px] place-items-center rounded-[26%]" style={a.id === "clear-light" ? { background: "linear-gradient(160deg,#8fb7ff,#c9a3ff)" } : undefined}>
                  <IconView doc={doc} images={images} stamp={stamp} rendition={a.id} px={a.id === "clear-light" ? 46 : 52} label={a.label} />
                </span>
                {a.label}
              </button>
            );
          })}
        </div>
        <Note>iOS makes Dark, Clear and Tinted from the same file.</Note>
      </Group>

      <Group label="Files">
        <ul className="flex flex-col gap-1.5">
          {option("icon", "Icon Composer file", "For Xcode 26 and later, with live glass.", "AppIcon.icon")}
          {option("flat", "Asset catalog", "Light, Dark and Tinted, for earlier Xcode.", "3 × 1024")}
          {option("renditions", "PNG set", "Every appearance, for your site and store page.", "18 files")}
        </ul>
        {!paid && session !== "checking" ? (
          <Note>
            These come with Pro, the Creative Suite or the ${proPlans.tool} add-on. A full-size PNG is free.
            {session === "signed-out" ? <> <a href={proSignInUrl(typeof location === "undefined" ? "" : location.href)} className="text-foreground underline-offset-2 hover:underline">Sign in</a> if you have it already.</> : null}
          </Note>
        ) : null}
      </Group>
    </>
  );
}

/* ---------- the panel ---------- */

export function Panel({ studio, session }: { studio: IconStudioState; session: ProSession }) {
  const { step, setStep, doc, images } = studio;
  const paid = session === "pro";
  const scroller = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<Files>({ icon: true, flat: true, renditions: false });
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [status, setStatus] = useState<{ text: string; bad?: boolean } | null>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    setStatus(null);
  }, [step]);
  const at = STEPS.findIndex((s) => s.id === step);
  const nothing = !files.icon && !files.flat && !files.renditions;

  const run = async () => {
    if (!paid || nothing || busy) return;
    setStatus(null);
    setBusy({ done: 0, total: 1 });
    try {
      const n = await runExport(doc, images, files, { onProgress: (d, t) => setBusy({ done: d, total: t }) });
      setStatus({ text: `${n} files in one zip, in your downloads.` });
    } catch (e) {
      setStatus({ text: e instanceof Error && e.message.length < 160 ? e.message : "The export didn't finish. Try again.", bad: true });
    } finally {
      setBusy(null);
    }
  };
  const free = async () => {
    try {
      await exportFreePng(doc, images);
      setStatus({ text: "The 1024 PNG is in your downloads." });
    } catch {
      setStatus({ text: "The PNG didn't save. Try again.", bad: true });
    }
  };

  const primary = "relative inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-[17px] bg-foreground px-4 text-[13.5px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40";
  const quiet = "inline-flex h-10 flex-none items-center justify-center rounded-[17px] px-4 text-[13.5px] font-semibold text-foreground ring-1 ring-[var(--line-strong)] ring-inset transition-colors hover:bg-surface";
  return (
    <div className="flex min-h-0 flex-col lg:h-full lg:overflow-hidden">
      {/* The three steps. Any of them can be opened at any time. */}
      <nav aria-label="Steps" className="flex flex-none gap-1 px-4 pb-3">
        {STEPS.map((s, i) => {
          const on = step === s.id;
          return (
            <button key={s.id} type="button" aria-current={on ? "step" : undefined} onClick={() => setStep(s.id)} className={cn("flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-[15px] text-[13px] transition-colors", focus, on ? "bg-surface font-medium text-foreground" : "text-muted hover:text-foreground")}>
              <span className={cn("grid size-[18px] flex-none place-items-center rounded-full text-[10.5px] font-semibold tabular-nums", on ? "bg-foreground text-background" : i < at ? "bg-surface text-foreground" : "bg-surface text-subtle")}>{i < at ? <span className="scale-[.8]">{Icon.check}</span> : i + 1}</span>
              {s.label}
            </button>
          );
        })}
      </nav>
      <div ref={scroller} className="min-h-0 min-w-0 flex-1 px-4 pb-5 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
        {step === "mark" ? <MarkStep studio={studio} /> : step === "style" ? <StyleStep studio={studio} /> : <ExportStep studio={studio} session={session} files={files} setFiles={setFiles} />}
      </div>
      <div className="flex-none border-t border-[var(--line)] px-4 pt-3 pb-4">
        {step === "export" && (status || busy) ? <p aria-live="polite" className={cn("mb-2.5 px-1 text-[12.5px] leading-[18px]", status?.bad ? "text-accent" : "text-muted")}>{busy ? `Drawing ${busy.done} of ${busy.total}…` : status?.text}</p> : null}
        <div className="flex items-center gap-2">
          {at > 0 ? <button type="button" onClick={() => setStep(STEPS[at - 1].id)} className={cn(quiet, focus)}>Back</button> : null}
          {step !== "export" ? (
            <button type="button" onClick={() => setStep(STEPS[at + 1].id)} className={cn(primary, focus)}>Next: {STEPS[at + 1].label}</button>
          ) : paid || session === "checking" ? (
            <button type="button" disabled={!paid || nothing || !!busy} onClick={() => void run()} className={cn(primary, focus)}>
              {busy ? <span aria-hidden className="absolute inset-y-0 left-0 bg-background/20 transition-[width]" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /> : null}
              <span className="relative flex items-center gap-2">{Icon.download}{busy ? "Exporting" : nothing ? "Choose a file" : "Export for Xcode"}</span>
            </button>
          ) : (
            <>
              <button type="button" onClick={() => void free()} className={cn(quiet, focus)}>Free PNG</button>
              <a href={proSite.create} className={cn(primary, focus)}>Unlock Xcode files</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
