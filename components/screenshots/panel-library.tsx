"use client";
// The panel's libraries: badges and devices (Pieces), type styles (Type), and looks and grounds
// (Background). Every list is filed under a few headings with a row of filter chips over it, and
// every tile is drawn by the studio's own renderer, so a tile looks exactly like what it adds.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  BACKGROUNDS, BADGES, BADGE_GROUPS, BG_GROUPS, BRAND, BRAND_ACCENT, CUSTOM_BG, DEFAULT_ACCENT, FONTS, FRAMES, FRAME_GROUPS, LOOK_GROUPS, NO_PLACE, PRESETS, TYPE_GROUPS, TYPE_STYLES, WEIGHTS,
  badgeOf, bgGroup, fontById, frameById, newId, type Background, type Badge, type Overlay, type Place, type Style,
} from "@/lib/screenshots/model";
import { drawBackgroundPreview, drawBadgePreview, drawFramePreview, loadFace } from "@/lib/screenshots/render";
import { cn } from "@/lib/cn";
import { Group, Icon, Range, Seg, SelectRow, TextArea, field, focus } from "./controls";
import type { Studio } from "./use-studio";
import { PieceAlign } from "./align";
import { useDeferredPaint } from "./deferred-paint";

/** Whether the site is in its dark theme (the `dark` class on <html>), kept current. */
function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setDark(el.classList.contains("dark"));
    read();
    const m = new MutationObserver(read);
    m.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => m.disconnect();
  }, []);
  return dark;
}

/**
 * One ResizeObserver for every Painted canvas, so a tab's worth of first sizes arrive in one callback
 * and their paints are measured and drawn together (one layout), not one canvas per callback.
 */
const sized = new Map<Element, (w: number, h: number) => void>();
let sizer: ResizeObserver | null = null;
function watchSize(el: Element, on: (w: number, h: number) => void): () => void {
  sizer ??= new ResizeObserver((entries) => {
    for (const e of entries) {
      const box = e.borderBoxSize?.[0];
      sized.get(e.target)?.(box ? box.inlineSize : e.contentRect.width, box ? box.blockSize : e.contentRect.height);
    }
  });
  sized.set(el, on);
  sizer.observe(el);
  return () => {
    sizer?.unobserve(el);
    sized.delete(el);
  };
}

/**
 * A canvas that fills its box at the screen's pixel density and is drawn by `draw` whenever `deps`
 * change. Its size comes from a ResizeObserver (read after layout, so it never forces one), and it
 * is drawn only once on or near screen (deferred-paint.ts): a tab holds a hundred or more of these.
 */
function Painted({ draw, deps, className }: { draw: (c: HTMLCanvasElement) => void; deps: unknown[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const size = useRef<{ w: number; h: number } | null>(null);
  const request = useDeferredPaint(ref);
  const paint = () => {
    const c = ref.current;
    const box = size.current;
    if (!c || !box) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(box.w * dpr));
    const H = Math.max(1, Math.round(box.h * dpr));
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    drawRef.current(c);
  };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    // The first size arrives before the first paint of the frame, like a layout effect's would.
    return watchSize(c, (w, h) => {
      if (size.current && size.current.w === w && size.current.h === h) return;
      size.current = { w, h };
      request(() => paintRef.current());
    });
  }, [request]);
  useLayoutEffect(() => {
    // Redrawn on the caller's own deps once a size is known (the observer draws the first time).
    if (size.current) request(() => paintRef.current());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redrawn on the caller's own deps
  }, deps);
  return <canvas ref={ref} aria-hidden className={cn("block size-full", className)} />;
}

/** Filter chips over a library: "All" and each heading, in one row that scrolls sideways (never ragged rows).
 *  The row keeps 4px of room above and below so the picked chip's ring and the focus outline are never clipped by
 *  the scroller, and each edge fades only while chips are actually hidden past it. */
function Chips({ value, groups, onChange, label }: { value: string; groups: readonly string[]; onChange: (g: string) => void; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const read = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, [groups]);
  const fade = `linear-gradient(90deg,${edges.start ? "transparent,#000 24px" : "#000,#000"},${edges.end ? "#000 calc(100% - 24px),transparent" : "#000"})`;
  return (
    <div
      ref={row}
      role="radiogroup"
      aria-label={label}
      style={{ maskImage: fade, WebkitMaskImage: fade }}
      className="-mx-4 -mt-1 mb-2 flex gap-1.5 overflow-x-auto scroll-px-4 px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {["All", ...groups].map((g) => (
        <button key={g} type="button" role="radio" aria-checked={value === g} onClick={() => onChange(g)} className={cn("h-7 flex-none rounded-[11px] px-2.5 text-[12px] transition-colors", focus, value === g ? "bg-surface-2 font-medium text-foreground ring-1 ring-inset ring-[var(--line-strong)]" : "bg-surface text-muted hover:text-foreground")}>
          {g}
        </button>
      ))}
    </div>
  );
}

/** A heading inside a library, between its groups. */
function Sub({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between px-1 text-[12px]">
      <span className="font-medium text-muted">{children}</span>
      {aside ? <span className="text-subtle">{aside}</span> : null}
    </div>
  );
}

/** Groups in order, filtered to one when a chip is on. */
function grouped<T>(items: T[], groups: readonly string[], group: (t: T) => string, only: string) {
  return groups.filter((g) => only === "All" || only === g).map((g) => [g, items.filter((t) => group(t) === g)] as const).filter(([, list]) => list.length);
}

/** A library tile: a grey tray holding a drawing, its name under it. */
function Tile({ label, on, onClick, children, title, ratio = "aspect-[4/3]" }: { label: string; on?: boolean; onClick: () => void; children: ReactNode; title?: string; ratio?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} title={title ?? label} className={cn("group flex min-w-0 flex-col items-center gap-1.5 rounded-[18px] text-[12px] text-muted", focus)}>
      <span className={cn("relative grid w-full place-items-center overflow-hidden rounded-[16px] bg-surface text-foreground ring-1 ring-[var(--line)] transition-colors group-hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]", ratio, on && "outline-2 outline-offset-2 outline-foreground")}>
        {children}
      </span>
      <span className={cn("w-full truncate text-center", on && "font-medium text-foreground")}>{label}</span>
    </button>
  );
}

/* ---------- Pieces: badges and devices ---------- */

function BadgeTile({ badge, pro, dark, accent, onAdd }: { badge: Badge; pro: boolean; dark: boolean; accent?: string; onAdd: () => void }) {
  const probe: Overlay = { id: badge.id, kind: badge.kind, look: badge.look, text: badge.text || (badge.kind === "picture" ? "Your picture" : ""), sub: badge.sub, color: badge.color ?? (badge.id === "mark-spot" && !dark ? "#8a8a8a" : undefined), accent, x: 0.5, y: 0.5, scale: 1, rotate: 0 };
  return (
    <Tile label={badge.name} onClick={onAdd}>
      <Painted deps={[badge.id, dark, accent]} draw={(c) => drawBadgePreview(c, probe, { dark, family: '"Manrope", sans-serif' })} />
    </Tile>
  );
}

/** Where a pose puts the device on this shot, over its layout. */
const POSES: Array<{ id: string; name: string; place?: Place }> = [
  { id: "layout", name: "As the layout" },
  { id: "big", name: "Bigger", place: { x: 0, y: 0.06, scale: 1.18, rotate: 0 } },
  { id: "left", name: "Lean left", place: { x: -0.02, y: 0.02, scale: 1, rotate: -8 } },
  { id: "right", name: "Lean right", place: { x: 0.02, y: 0.02, scale: 1, rotate: 8 } },
  { id: "crop", name: "Low and large", place: { x: 0, y: 0.16, scale: 1.4, rotate: 0 } },
  { id: "small", name: "Small", place: { x: 0, y: 0.04, scale: 0.82, rotate: 0 } },
];
const samePlace = (a: Place | undefined, b: Place | undefined) => (!a && !b) || (!!a && !!b && a.x === b.x && a.y === b.y && a.scale === b.scale && a.rotate === b.rotate);

function PoseGlyph({ place }: { place?: Place }) {
  const p = place ?? NO_PLACE;
  return (
    <svg aria-hidden viewBox="0 0 40 52" className="h-[78%] w-auto">
      <rect x="0.5" y="0.5" width="39" height="51" rx="6" fill="none" stroke="currentColor" strokeOpacity=".25" />
      <rect x="15" y="6" width="10" height="2" rx="1" fill="currentColor" opacity=".5" />
      <g transform={`translate(${20 + p.x * 40} ${33 + p.y * 52}) rotate(${p.rotate}) scale(${p.scale})`}>
        <rect x="-8" y="-17" width="16" height="34" rx="3.5" fill="currentColor" opacity=".3" stroke="currentColor" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** Accents a piece can wear: the brand ramp first, then a few clear hues. */
const ACCENTS = [BRAND_ACCENT, "#ff9f0a", "#30d158", "#0a84ff", "#5e5ce6", "#ff375f", "#141414"];
const BRAND_SWATCH = `linear-gradient(135deg, ${BRAND.pink}, ${BRAND.logo} 55%, ${BRAND.wine})`;
const RAINBOW = "conic-gradient(from 0deg, #ff3b30, #ffcc00, #34c759, #32ade6, #5856d6, #ff3b30)";

/** A piece's accent: a row of swatches and a picker, and a way to give every piece the same one. */
function AccentRow({ value, set, onChange, onAll }: { value?: string; set?: string; onChange: (c: string | undefined) => void; onAll: () => void }) {
  const now = value ?? set ?? BRAND_ACCENT;
  const custom = now !== BRAND_ACCENT && !ACCENTS.includes(now);
  const ring = "outline-2 outline-offset-2 outline-foreground";
  const dot = "size-5 flex-none rounded-full ring-1 ring-[var(--line-strong)] ring-inset";
  return (
    <div role="radiogroup" aria-label="Accent" className={cn("flex h-9 items-center gap-[5px] rounded-[15px] pr-1 pl-2.5", field)}>
      {ACCENTS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={now === c} title={c === BRAND_ACCENT ? "Brand" : c} onClick={() => onChange(c === (set ?? BRAND_ACCENT) ? undefined : c)} className={cn(dot, focus, now === c && ring)} style={{ background: c === BRAND_ACCENT ? BRAND_SWATCH : c }} />
      ))}
      <label title="Any colour" className={cn(dot, "relative cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent", custom && ring)} style={{ background: custom ? now : RAINBOW }}>
        <input type="color" aria-label="Any accent colour" value={custom ? now : "#0a84ff"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </label>
      {value !== undefined ? (
        <button type="button" title="Use this accent on every piece" onClick={onAll} className={cn("ml-auto h-7 rounded-[11px] px-2 text-[12px] text-muted hover:bg-surface-2 hover:text-foreground", focus)}>All</button>
      ) : null}
    </div>
  );
}

/** Pieces drawn in one colour (laurels, mastheads, plain chips, words, pictures): they take the row's own colour swatch, not an accent. */
const NO_ACCENT = new Set(["laurel", "laurel-stars", "laurel-wreath", "laurel-side", "award-trophy", "award-plaque", "stars-card", "stat-number", "stat-trio", "press", "press-quote", "press-strip", "chip", "chip-outline", "chip-glass", "platform-devices", "platform-download", "mark-spot", "text", "picture"]);
const hasAccent = (o: Overlay) => !NO_ACCENT.has(badgeOf(o)?.id ?? o.kind);

type ElementsView = "devices" | "badges";

export function ElementsTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const [view, setView] = useState<ElementsView>("badges");
  const [only, setOnly] = useState("All");
  const [frameOnly, setFrameOnly] = useState("All");
  const dark = useDark();
  const { project, shot } = studio;
  const { style } = project;
  const overlays = shot.overlays ?? [];
  const setOverlays = (next: Overlay[], key?: string) => studio.setShot(shot.id, { overlays: next.length ? next : undefined }, key);
  const picture = useRef<HTMLInputElement>(null);
  const pictureFor = useRef<string | null>(null);
  const pct = (v: number) => `${v}%`;
  // The badge picked on the canvas opens here; picking one here picks it on the canvas too.
  const held = studio.piece?.shot === shot.id && studio.piece.key.startsWith("overlay:") ? studio.piece.key.slice(8) : null;
  const pick = (id: string | null) => studio.setPiece(id ? { shot: shot.id, key: `overlay:${id}` } : null);
  useEffect(() => {
    if (held) setView("badges");
  }, [held]);
  const add = (k: Badge) => {
    const id = newId();
    setOverlays([...overlays, { id, kind: k.kind, ...(k.look ? { look: k.look } : {}), text: k.text, sub: k.sub, ...(k.color ? { color: k.color } : {}), x: 0.5, y: k.kind === "review" || k.kind === "notice" ? 0.62 : 0.5, scale: 1, rotate: 0 }]);
    pick(id);
  };
  const frame = shot.frame ?? style.frame;
  const pose = POSES.find((p) => samePlace(p.place, shot.place))?.id;
  return (
    <>
      <Seg fill label="Pieces" value={view} onChange={setView} options={[{ id: "badges", label: "Badges" }, { id: "devices", label: "Devices" }]} />
      {view === "devices" ? (
        <>
          <Group label="Frame" className="mt-5" aside={<span className="text-[12px] text-subtle">{shot.frame ? "This shot has its own" : frameById(frame).name}</span>}>
            <Chips label="Frame groups" value={frameOnly} groups={FRAME_GROUPS} onChange={setFrameOnly} />
            {grouped(FRAMES, FRAME_GROUPS, (f) => f.group, frameOnly).map(([g, list]) => (
              <div key={g} className="mt-4 first:mt-0">
                {frameOnly === "All" ? <Sub aside={g === "Clay" ? "Matte shells" : g === "Flat" ? "Borders" : undefined}>{g}</Sub> : null}
                <div className="grid grid-cols-3 gap-x-2 gap-y-3">
                  {list.map((f) => (
                    <Tile key={f.id} label={f.name} on={frame === f.id} onClick={() => (shot.frame ? studio.setShot(shot.id, { frame: f.id }) : studio.setStyle({ frame: f.id }))}>
                      <Painted deps={[f.id, dark, style.accent]} draw={(c) => drawFramePreview(c, f.id, { dark, accent: style.accent })} />
                    </Tile>
                  ))}
                </div>
              </div>
            ))}
          </Group>
          <Group label="Around it">
            <div className="flex flex-col gap-1.5">
              <SelectRow label="Glow" value={style.glow ?? "none"} options={[["none", "None"], ["soft", "Soft light behind"], ["strong", "Strong light behind"], ["tint", "Light in the highlight colour"]]} onChange={(v) => studio.setStyle({ glow: v as Style["glow"] })} />
              <SelectRow label="Shadow" value={style.shadow ? style.shadowKind ?? "soft" : "off"} options={[["soft", "Soft"], ["lifted", "Lifted"], ["long", "Long"], ["hard", "Hard, printed"], ["off", "None"]]} onChange={(v) => studio.setStyle(v === "off" ? { shadow: false } : { shadow: true, shadowKind: v === "soft" ? undefined : (v as Style["shadowKind"]) })} />
            </div>
          </Group>
          <Group label={`Pose · shot ${studio.index + 1}`} aside={<span className="text-[12px] text-subtle">{POSES.find((p) => p.id === pose)?.name ?? "Placed by hand"}</span>}>
            <div className="grid grid-cols-3 gap-x-2 gap-y-3">
              {POSES.map((p) => (
                <Tile key={p.id} label={p.name} on={pose === p.id} onClick={() => studio.setShot(shot.id, { place: p.place })} ratio="aspect-[5/4]">
                  <span className="grid size-full place-items-center text-foreground/75"><PoseGlyph place={p.place} /></span>
                </Tile>
              ))}
            </div>
          </Group>
        </>
      ) : (
        <>
          {overlays.length ? (
          <Group label="On this shot" className="mt-5" aside={<span className="text-[12px] text-subtle">{overlays.length === 1 ? "1 piece" : `${overlays.length} pieces`} · tap one to edit</span>}>
            <input ref={picture} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && pictureFor.current) void studio.setPicture(shot.id, pictureFor.current, f); e.target.value = ""; }} />
            {overlays.map((o) => {
              const patch = (p: Partial<Overlay>) => setOverlays(overlays.map((x) => (x.id === o.id ? { ...x, ...p } : x)), `overlay:${o.id}:${Object.keys(p)[0]}`);
              const def = badgeOf(o);
              const textLabel = def?.textLabel === undefined ? "Words" : def.textLabel;
              const subLabel = def?.subLabel;
              const open = held === o.id;
              const summary = o.kind === "picture" ? (o.image ? "Your picture" : "No picture yet") : [o.text, o.sub].filter(Boolean).join(" · ").replace(/\n/g, " ");
              return (
                <div key={o.id} data-anchor={`overlay:${o.id}`} className={cn("mt-2 flex scroll-mt-3 flex-col gap-1.5 rounded-[19px] p-1.5 ring-1 transition-[box-shadow,background-color] first:mt-0", open ? "bg-surface ring-[#2f7bff]/60" : "ring-[var(--line)]")}>
                  <div className={cn("flex items-center justify-between gap-2 pr-0.5 text-[12px] text-subtle", open ? "h-6 pl-2" : "h-8")}>
                    <button type="button" aria-expanded={open} onClick={() => pick(open ? null : o.id)} className={cn("flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-[11px] text-left", !open && "px-2 hover:bg-surface", focus)}>
                      <span className={cn("flex-none", open ? "font-medium text-foreground" : "text-foreground")}>{def?.name ?? "Piece"}</span>
                      {!open && summary ? <span className="min-w-0 truncate text-subtle">{summary}</span> : null}
                      <svg aria-hidden viewBox="0 0 16 16" className={cn("ml-auto size-3 flex-none text-subtle transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
                    </button>
                    <span className="flex flex-none items-center gap-1">
                      {o.kind !== "picture" && !hasAccent(o) ? (
                        <label title="Its own colour" className="relative grid size-6 cursor-pointer place-items-center rounded-[9px] hover:bg-surface">
                          <span className="size-3.5 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: o.color ?? "conic-gradient(from 0deg, #ff3b30, #ffcc00, #34c759, #32ade6, #5856d6, #ff3b30)" }} />
                          <input type="color" aria-label="Its own colour" value={o.color ?? style.accent ?? DEFAULT_ACCENT} onChange={(e) => patch({ color: e.target.value })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                        </label>
                      ) : null}
                      {o.color ? <button type="button" onClick={() => patch({ color: undefined })} className="rounded-[8px] px-1.5 hover:bg-surface hover:text-foreground">Reset</button> : null}
                      <button type="button" aria-label="Remove overlay" onClick={() => { if (open) pick(null); setOverlays(overlays.filter((x) => x.id !== o.id)); }} className="grid size-6 place-items-center rounded-[9px] hover:bg-surface hover:text-foreground">{Icon.close}</button>
                    </span>
                  </div>
                  {open ? (<>
                  {hasAccent(o) ? <AccentRow value={o.accent} set={style.pieces} onChange={(c) => patch({ accent: c })} onAll={() => studio.setPiecesAccent(o.accent === BRAND_ACCENT ? undefined : o.accent)} /> : null}
                  {o.kind === "picture" ? (
                    <button type="button" onClick={() => { pictureFor.current = o.id; picture.current?.click(); }} className={cn("flex h-9 items-center justify-between rounded-[15px] px-3.5 text-[13px] text-foreground", field, focus)}>
                      {o.image ? "Replace the picture" : "Choose a picture"}<span className="text-[12px] text-subtle">PNG, JPEG or SVG</span>
                    </button>
                  ) : textLabel ? <TextArea label={textLabel} rows={1} value={o.text} onChange={(v) => patch({ text: v })} /> : null}
                  {o.kind === "text" ? <Seg fill label="Line up" value={o.align ?? "center"} onChange={(v) => patch({ align: v })} options={[{ id: "left", label: "Left" }, { id: "center", label: "Centre" }, { id: "right", label: "Right" }]} /> : null}
                  {subLabel ? <TextArea label={subLabel} rows={1} value={o.sub ?? ""} placeholder="Optional" onChange={(v) => patch({ sub: v.replace(/\n/g, " ") })} /> : null}
                  <PieceAlign studio={studio} shotId={shot.id} piece={`overlay:${o.id}`} />
                  <Range label="Across" min={-10} max={110} value={Math.round(o.x * 100)} reset={50} onChange={(v) => patch({ x: v / 100 })} />
                  <Range label="Down" min={-10} max={110} value={Math.round(o.y * 100)} onChange={(v) => patch({ y: v / 100 })} />
                  <Range label="Size" min={30} max={400} value={Math.round(o.scale * 100)} reset={100} format={pct} onChange={(v) => patch({ scale: v / 100 })} />
                  <Range label="Tilt" min={-180} max={180} value={o.rotate} reset={0} format={(v) => `${v}°`} onChange={(v) => patch({ rotate: v })} />
                  </>) : null}
                </div>
              );
            })}
          </Group>
          ) : null}
          <Group label="Add to this shot" className={overlays.length ? undefined : "mt-5"} aside={<span className="text-[12px] text-subtle">{BADGES.length} pieces</span>}>
            <Chips label="Badge groups" value={only} groups={BADGE_GROUPS} onChange={setOnly} />
            {grouped(BADGES, BADGE_GROUPS, (k) => k.group, only).map(([g, list]) => (
              <div key={g} className="mt-4 first:mt-0">
                {only === "All" ? <Sub>{g}</Sub> : null}
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
                  {list.map((k) => <BadgeTile key={k.id} badge={k} pro={pro} dark={dark} accent={style.pieces} onAdd={() => add(k)} />)}
                </div>
              </div>
            ))}
          </Group>
        </>
      )}
    </>
  );
}

/* ---------- Type ---------- */

/** "Made for you", set the way a type style sets a headline. */
function TypeSample({ t, accent }: { t: (typeof TYPE_STYLES)[number]; accent: string }) {
  const f = fontById(t.style.font as string);
  const up = t.style.case === "upper";
  const em = t.style.emphasis ?? "color";
  const word = up ? "YOU" : "you";
  return (
    <span className={cn("flex w-full flex-col px-3 text-[19px]", t.style.align === "left" ? "items-start text-left" : "items-center text-center")} style={{ fontFamily: f.css, fontWeight: t.style.weight, letterSpacing: `${t.style.tracking ?? (f.group === "Mono" ? -0.04 : -0.028)}em`, lineHeight: t.style.leading ?? 1.06 }}>
      <span className="whitespace-nowrap" style={f.id === "unbounded" || f.id === "syne" ? { fontSize: 15 } : undefined}>{up ? "MADE FOR" : "Made for"}</span>
      <span className="relative">
        {em === "marker" ? <span aria-hidden className="absolute inset-x-[-3px] top-[48%] bottom-[2%] rounded-[3px] opacity-40" style={{ background: accent }} /> : null}
        {em === "underline" ? <span aria-hidden className="absolute inset-x-[-2px] bottom-[-3px] h-[4px] -rotate-2 rounded-full" style={{ background: accent }} /> : null}
        <span className="relative" style={{ ...(f.id === "unbounded" || f.id === "syne" ? { fontSize: 15 } : {}), ...(em === "color" || em === "italic" ? { color: accent, fontStyle: em === "italic" ? "italic" : undefined } : {}) }}>{word}</span>
      </span>
    </span>
  );
}

export function TextTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { style } = studio.project;
  const accent = style.accent ?? DEFAULT_ACCENT;
  const [only, setOnly] = useState("All");
  const [, setLoaded] = useState(0);
  // The tiles set each style in its own face: fetch them, then draw again.
  useEffect(() => {
    let live = true;
    void Promise.all(TYPE_STYLES.flatMap((t) => [loadFace(t.style.font as string), t.style.emphasis === "italic" ? loadFace(t.style.font as string, true) : null])).then(() => live && setLoaded((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  const keys = ["font", "weight", "emphasis", "align", "case", "tracking", "leading"] as const;
  const current = TYPE_STYLES.find((t) => keys.every((k) => (t.style[k] ?? (k === "emphasis" ? "color" : undefined)) === (style[k] ?? (k === "emphasis" ? "color" : undefined)) || (k === "align" && t.style.align === undefined)));
  // A style sets every part of the type it is about, so one tap gives the same headline from any start.
  const apply = (s: Partial<Style>) => studio.setStyle({ emphasis: undefined, case: undefined, tracking: undefined, leading: undefined, ...s });
  const fonts = [...FONTS].sort((a, b) => TYPE_GROUPS.indexOf(a.group as (typeof TYPE_GROUPS)[number]) - TYPE_GROUPS.indexOf(b.group as (typeof TYPE_GROUPS)[number]));
  return (
    <>
      <Group label="Type styles" aside={<span className="text-[12px] text-subtle">{current?.name ?? "Your own"}</span>}>
        <Chips label="Type groups" value={only} groups={TYPE_GROUPS} onChange={setOnly} />
        {grouped(TYPE_STYLES, TYPE_GROUPS, (t) => t.group, only).map(([g, list]) => (
          <div key={g} className="mt-4 first:mt-0">
            {only === "All" ? <Sub>{g}</Sub> : null}
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
              {list.map((t) => (
                <Tile key={t.id} label={t.name} on={current?.id === t.id} onClick={() => apply(t.style)} title={`${t.name} · ${fontById(t.style.font as string).name}`}>
                  <TypeSample t={t} accent={accent} />
                </Tile>
              ))}
            </div>
          </div>
        ))}
      </Group>
      <Group label="Fine-tune">
        <div className="flex flex-col gap-1.5">
          <SelectRow label="Font" value={style.font} options={fonts.map((f) => [f.id, f.name] as const)} onChange={(v) => { void loadFace(v); studio.setStyle({ font: v }); }} />
          <SelectRow label="Weight" value={String(style.weight)} options={WEIGHTS.map((w) => [String(w), { 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Heavy" }[w]] as const)} onChange={(v) => studio.setStyle({ weight: Number(v) as (typeof WEIGHTS)[number] })} />
          <SelectRow label="Align" value={style.align} options={[["center", "Centred"], ["left", "Leading"], ["right", "Trailing"]]} onChange={(v) => studio.setStyle({ align: v as "center" | "left" | "right" })} />
          <div className="flex gap-1.5">
            <SelectRow className="flex-1" label="Highlight" value={style.emphasis ?? "color"} options={[["color", "Colour the word"], ["marker", "Marker behind it"], ["underline", "Swoosh under it"], ["italic", "Italic, in colour"]]} onChange={(v) => studio.setStyle({ emphasis: v as Style["emphasis"] })} />
            <label title="Highlight colour" className={cn("relative grid size-9 flex-none cursor-pointer place-items-center rounded-[15px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
              <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: accent }} />
              <input type="color" aria-label="Highlight colour" value={accent} onChange={(e) => studio.setStyle({ accent: e.target.value }, "accent")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
          </div>
          <SelectRow label="Case" value={style.case ?? "as"} options={[["as", "As typed"], ["upper", "Capitals"]]} onChange={(v) => studio.setStyle({ case: v === "upper" ? "upper" : undefined })} />
          <SelectRow label="Spacing" value={style.tracking === undefined ? "own" : String(style.tracking)} options={[["own", "The face's own"], ["-0.045", "Tight"], ["-0.02", "Snug"], ["0", "Even"], ["0.03", "Open"]]} onChange={(v) => studio.setStyle({ tracking: v === "own" ? undefined : Number(v) })} />
          <SelectRow label="Words" value={style.ink} options={[["auto", "Follow the background"], ["dark", "Dark"], ["light", "Light"]]} onChange={(v) => studio.setStyle({ ink: v as "auto" | "light" | "dark" })} />
        </div>
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">Every face is free to use (SIL Open Font License).</p>
      </Group>
    </>
  );
}

/* ---------- Background ---------- */

function Swatch({ bg, on, onPick }: { bg: Background; on: boolean; onPick: () => void }) {
  return (
    <button type="button" title={bg.name} aria-label={bg.name} aria-pressed={on} onClick={onPick} className={cn("relative aspect-square overflow-hidden rounded-[11px] ring-1 ring-[var(--line-strong)] ring-inset", focus, on && "outline-2 outline-offset-1 outline-foreground")}>
      <Painted deps={[bg.id]} draw={(c) => drawBackgroundPreview(c, bg)} className="rounded-[11px]" />
    </button>
  );
}

/** Every ground, filed by kind, with your own colour at the end of the solids. */
function Grounds({ value, onPick, pro, custom, onCustom, allowInherit }: { value: string | undefined; onPick: (id: string | undefined) => void; pro: boolean; custom: string; onCustom: (hex: string) => void; allowInherit?: boolean }) {
  return (
    <>
      {BG_GROUPS.map((g) => {
        const list = BACKGROUNDS.filter((b) => bgGroup(b) === g);
        return (
          <div key={g} className="mt-4">
            <Sub>{g}</Sub>
            <div className="grid grid-cols-8 gap-1.5">
              {allowInherit && g === "Solids" ? (
                <button type="button" title="Same as the set" aria-label="Same as the set" aria-pressed={value === undefined} onClick={() => onPick(undefined)} className={cn("relative grid aspect-square place-items-center rounded-[11px] border border-dashed border-[var(--line-strong)] text-[10px] text-subtle", focus, value === undefined && "outline-2 outline-offset-1 outline-foreground")}>
                  Set
                </button>
              ) : null}
              {list.map((b) => <Swatch key={b.id} bg={b} on={value === b.id} onPick={() => onPick(b.id)} />)}
              {g === "Solids" ? (
                <label title="Your own colour" className={cn("relative grid aspect-square cursor-pointer place-items-center rounded-[11px] ring-1 ring-[var(--line-strong)] ring-inset focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", value === CUSTOM_BG && "outline-2 outline-offset-1 outline-foreground")} style={{ background: value === CUSTOM_BG ? custom : "conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #32ade6, #5856d6, #ff2d55, #ff3b30)" }}>
                  <input type="color" aria-label="Your own background colour" value={custom} onChange={(e) => { onCustom(e.target.value); onPick(CUSTOM_BG); }} onClick={() => onPick(CUSTOM_BG)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                </label>
              ) : null}
            </div>
          </div>
        );
      })}
    </>
  );
}

function LookTile({ p, on, pro, onClick }: { p: (typeof PRESETS)[number]; on: boolean; pro: boolean; onClick: () => void }) {
  const bg = BACKGROUNDS.find((b) => b.id === p.style.background) ?? BACKGROUNDS[0];
  const f = frameById(p.style.frame);
  const font = fontById(p.style.font as string);
  const accent = p.style.accent ?? DEFAULT_ACCENT;
  const edge = f.kind === "none" ? "transparent" : f.accent ? accent : f.kind === "glass" ? "rgba(255,255,255,0.55)" : f.edge[0];
  const up = p.style.case === "upper";
  return (
    <Tile label={p.name} on={on} onClick={onClick} ratio="aspect-[3/4]">
      <span className="absolute inset-0">
        <Painted deps={[bg.id]} draw={(c) => drawBackgroundPreview(c, bg, p.id)} />
      </span>
      <span className={cn("absolute inset-x-0 top-[9%] text-center text-[19px] leading-none", bg.dark ? "text-[#fff]" : "text-[#141414]")} style={{ fontFamily: font.css, fontWeight: p.style.weight, letterSpacing: "-0.02em" }}>
        A<span style={{ color: accent, fontStyle: p.style.emphasis === "italic" ? "italic" : undefined }}>a</span>
      </span>
      <span className="absolute bottom-[-12%] left-1/2 h-[66%] w-[46%] -translate-x-1/2 rounded-[9px] border-[2.5px]" style={{ background: "#0c0c0d", borderColor: edge, boxShadow: p.style.shadowKind === "hard" ? "3px 3px 0 #141414" : undefined }} />
    </Tile>
  );
}

export function BackgroundTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { project, shot } = studio;
  const { style } = project;
  const [only, setOnly] = useState("All");
  const [scope, setScope] = useState<"set" | "shot">("set");
  const preset = PRESETS.find((p) => Object.entries(p.style).every(([k, v]) => style[k as keyof typeof style] === v));
  // The looks' own faces, so each tile shows its headline in it.
  const [, setLoaded] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(PRESETS.map((p) => loadFace(p.style.font as string))).then(() => live && setLoaded((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  const nameOf = (id: string | undefined) => (id === undefined ? "Same as the set" : id === CUSTOM_BG ? style.custom.toUpperCase() : BACKGROUNDS.find((b) => b.id === id)?.name ?? id);
  return (
    <>
      <Group label="Looks" aside={<span className="text-[12px] text-subtle">{preset?.name ?? "Your own"}</span>}>
        <Chips label="Look groups" value={only} groups={LOOK_GROUPS} onChange={setOnly} />
        {grouped(PRESETS, LOOK_GROUPS, (p) => p.group, only).map(([g, list]) => (
          <div key={g} className="mt-4 first:mt-0">
            {only === "All" ? <Sub>{g}</Sub> : null}
            <div className="grid grid-cols-3 gap-x-2 gap-y-3">
              {list.map((p) => <LookTile key={p.id} p={p} on={preset?.id === p.id} pro={pro} onClick={() => { void loadFace(p.style.font as string); studio.setStyle(p.style); }} />)}
            </div>
          </div>
        ))}
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">A look sets the ground, frame, type and highlight together.</p>
      </Group>
      <Group label="Ground" aside={<span className="text-[12px] text-subtle">{nameOf(scope === "set" ? style.background : shot.background)}</span>}>
        <Seg fill label="Apply to" className="mb-1" value={scope} onChange={setScope} options={[{ id: "set", label: "Every shot" }, { id: "shot", label: `Shot ${studio.index + 1} only` }]} />
        {scope === "set" ? (
          <Grounds value={style.background} pro={pro} custom={style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => id && studio.setStyle({ background: id })} />
        ) : (
          <Grounds value={shot.background} allowInherit pro={pro} custom={style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => studio.setShot(shot.id, { background: id })} />
        )}
      </Group>
    </>
  );
}
