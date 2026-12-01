"use client";
// The panel's libraries: devices and badges as tiles (Elements), type as ready styles (Text), and the
// set's grounds (Background). Tiles stay quiet: grey trays, white or ink glyphs, colour only where
// the choice is a colour.
import { useRef, useState, type ReactNode } from "react";
import { BACKGROUNDS, CUSTOM_BG, DEFAULT_ACCENT, FONTS, FRAMES, OVERLAYS, PRESETS, WEIGHTS, fontById, newId, type FontId, type FrameId, type Overlay, type OverlayKind, type Style } from "@/lib/screenshots/model";
import { cn } from "@/lib/cn";
import { Group, Icon, ProTag, Range, Seg, SelectRow, TextArea, field, focus } from "./controls";
import { Swatches, swatchOf } from "./panel";
import type { Studio } from "./use-studio";

/** A library tile: a grey tray holding a small drawing, its name under it. */
function Tile({ label, on, pro, onClick, children, title }: { label: string; on?: boolean; pro?: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} title={title ?? label} className={cn("group flex flex-col items-center gap-2 rounded-[18px] text-[12.5px] text-muted", focus)}>
      <span className={cn("relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[16px] bg-surface text-foreground ring-1 ring-[var(--line)] transition-colors group-hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]", on && "outline-2 outline-offset-2 outline-foreground")}>
        {children}
        {pro ? <span className="absolute top-2 right-2"><ProTag show /></span> : null}
      </span>
      <span className={cn("truncate", on && "font-medium text-foreground")}>{label}</span>
    </button>
  );
}

/** Two phones in a frame's finish, as the device tiles show them. */
function Phones({ frame }: { frame: FrameId }) {
  const edge = frame === "natural" ? "#b9b0a4" : frame === "white" || frame === "band" ? "#ecebe7" : frame === "line" ? "currentColor" : frame === "none" ? "transparent" : "#2a2a2d";
  const screen = "color-mix(in srgb, var(--foreground) 14%, var(--surface))";
  const one = (x: number, r: number) => (
    <g transform={`rotate(${r} ${x + 13} 30)`}>
      <rect x={x} y="4" width="26" height="52" rx="6" fill={frame === "line" ? "none" : edge} stroke={frame === "line" ? "currentColor" : "none"} strokeWidth="1.2" />
      <rect x={x + (frame === "none" ? 0 : frame === "band" ? 3 : 1.8)} y={frame === "none" ? 4 : frame === "band" ? 7 : 5.8} width={frame === "none" ? 26 : frame === "band" ? 20 : 22.4} height={frame === "none" ? 52 : frame === "band" ? 46 : 48.4} rx={frame === "none" ? 4 : 4.6} fill={screen} />
      {frame === "none" ? null : <rect x={x + 9.5} y="8" width="7" height="2.2" rx="1.1" fill="#0b0b0c" opacity=".85" />}
    </g>
  );
  return <svg aria-hidden viewBox="0 0 80 60" className="h-[62%] w-auto">{one(10, -6)}{one(44, 6)}</svg>;
}

/** A badge, drawn small and in one ink, as its tile shows it. */
function BadgeGlyph({ kind }: { kind: OverlayKind }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const star = (x: number, y: number, r: number) => {
    const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const d = i % 2 ? r * 0.45 : r; return `${x + d * Math.cos(a)},${y + d * Math.sin(a)}`; }).join(" ");
    return <polygon key={`${x}`} points={pts} fill="currentColor" />;
  };
  // A laurel branch: leaves along an arc that opens toward the middle.
  const leaf = (side: 1 | -1) => (
    <g transform={side === -1 ? "translate(80 0) scale(-1 1)" : undefined}>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI * (0.62 + i * 0.13));
        const x = 40 + 22 * Math.cos(a);
        const y = 27 + 19 * Math.sin(a) * -1;
        const turn = (a * 180) / Math.PI + 90;
        return <ellipse key={i} cx={x} cy={56 - y} rx="2" ry="4.4" fill="currentColor" transform={`rotate(${-turn + 180 + 30} ${x} ${56 - y})`} />;
      })}
    </g>
  );
  const body: Record<OverlayKind, ReactNode> = {
    chip: <><rect x="22" y="20" width="36" height="16" rx="8" fill="currentColor" opacity=".9" /><text x="40" y="31.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--surface)">New</text></>,
    stars: <>{[20, 30, 40, 50, 60].map((x) => star(x, 22, 4.6))}<rect x="24" y="33" width="32" height="2.6" rx="1.3" fill="currentColor" opacity=".45" /></>,
    laurel: <>{leaf(1)}{leaf(-1)}<rect x="31" y="19" width="18" height="2.6" rx="1.3" fill="currentColor" /><rect x="33" y="25" width="14" height="2.6" rx="1.3" fill="currentColor" opacity=".6" /></>,
    review: <><rect x="14" y="12" width="52" height="32" rx="7" {...s} /><path d="M20 20h3.5v4H21q0 2 2.5 3" {...s} />{[30, 35, 40, 45, 50].map((x) => star(x, 21, 2.6))}<rect x="20" y="30" width="40" height="2.4" rx="1.2" fill="currentColor" opacity=".55" /><rect x="20" y="35" width="28" height="2.4" rx="1.2" fill="currentColor" opacity=".55" /></>,
    text: <text x="40" y="36" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor" letterSpacing="-0.5">Aa</text>,
    press: <><rect x="30" y="12" width="20" height="2" rx="1" fill="currentColor" opacity=".45" /><text x="40" y="26" textAnchor="middle" fontSize="8.5" fontFamily="Georgia, serif" fontWeight="700" fill="currentColor">The Paper</text><text x="40" y="35" textAnchor="middle" fontSize="6.5" fontWeight="800" letterSpacing="1" fill="currentColor">DAILY TECH</text><text x="40" y="44" textAnchor="middle" fontSize="7.5" fontFamily="Georgia, serif" fontStyle="italic" fill="currentColor">Morning Post</text></>,
    picture: <><rect x="24" y="14" width="32" height="26" rx="6" {...s} /><circle cx="33" cy="22.5" r="2.6" fill="currentColor" /><path d="m26 37 9-8 6 5 5-4 8 7" {...s} /></>,
  };
  return <svg aria-hidden viewBox="0 0 80 56" className="h-[64%] w-auto">{body[kind]}</svg>;
}

type ElementsView = "devices" | "badges";

export function ElementsTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const [view, setView] = useState<ElementsView>("badges");
  const { project, shot } = studio;
  const { style } = project;
  const overlays = shot.overlays ?? [];
  const setOverlays = (next: Overlay[], key?: string) => studio.setShot(shot.id, { overlays: next.length ? next : undefined }, key);
  const picture = useRef<HTMLInputElement>(null);
  const pictureFor = useRef<string | null>(null);
  const pct = (v: number) => `${v}%`;
  return (
    <>
      <Seg fill label="Elements" value={view} onChange={setView} options={[{ id: "badges", label: "Badges" }, { id: "devices", label: "Devices" }]} />
      {view === "devices" ? (
        <>
          <Group label="Frame" className="mt-5" aside={<span className="text-[12px] text-subtle">{shot.frame ? "This shot has its own" : "Every shot"}</span>}>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5">
              {FRAMES.map((f) => (
                <Tile key={f.id} label={f.name} on={(shot.frame ?? style.frame) === f.id} pro={f.pro && !pro} onClick={() => (shot.frame ? studio.setShot(shot.id, { frame: f.id }) : studio.setStyle({ frame: f.id }))}>
                  <span className="grid size-full place-items-center text-foreground/70"><Phones frame={f.id} /></span>
                </Tile>
              ))}
            </div>
          </Group>
          <Group label="Around it">
            <div className="flex flex-col gap-1.5">
              <SelectRow label="Glow" value={style.glow ?? "none"} options={[["none", "None"], ["soft", "Soft light behind"], ["strong", "Strong light behind"]]} onChange={(v) => studio.setStyle({ glow: v as "none" | "soft" | "strong" })} />
              <SelectRow label="Shadow" value={style.shadow ? "on" : "off"} options={[["on", "Soft"], ["off", "None"]]} onChange={(v) => studio.setStyle({ shadow: v === "on" })} />
            </div>
          </Group>
        </>
      ) : (
        <>
          <Group label="Add to this shot" className="mt-5">
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5">
              {OVERLAYS.map((k) => (
                <Tile key={k.kind} label={k.name} pro={k.pro && !pro} onClick={() => setOverlays([...overlays, { id: newId(), kind: k.kind, text: k.text, sub: k.sub, x: 0.5, y: k.kind === "review" ? 0.62 : 0.5, scale: 1, rotate: 0 }])}>
                  <span className="grid size-full place-items-center text-foreground/80"><BadgeGlyph kind={k.kind} /></span>
                </Tile>
              ))}
            </div>
          </Group>
          <Group label="On this shot" aside={<span className="text-[12px] text-subtle">{overlays.length ? `${overlays.length} on this shot` : "None yet"}</span>}>
            <input ref={picture} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && pictureFor.current) void studio.setPicture(shot.id, pictureFor.current, f); e.target.value = ""; }} />
            {overlays.length ? null : <p className="px-1 text-[12px] leading-[18px] text-subtle">Pick one above. It lands in the middle of the shot; drag it there, or fine-tune it here.</p>}
            {overlays.map((o) => {
              const patch = (p: Partial<Overlay>) => setOverlays(overlays.map((x) => (x.id === o.id ? { ...x, ...p } : x)), `overlay:${o.id}:${Object.keys(p)[0]}`);
              return (
                <div key={o.id} className="mt-2 flex flex-col gap-1.5 rounded-[19px] p-1.5 ring-1 ring-[var(--line)]">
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
        </>
      )}
    </>
  );
}

/** Ready type: a face, a weight and a way to highlight, tried in one tap. */
const TEXT_STYLES: Array<{ id: string; name: string; style: Partial<Style> }> = [
  { id: "clean", name: "Clean", style: { font: "manrope", weight: 700, emphasis: "color", align: "center" } },
  { id: "heavy", name: "Heavy marker", style: { font: "manrope", weight: 800, emphasis: "marker", align: "center" } },
  { id: "native", name: "Native", style: { font: "system", weight: 600, emphasis: "color", align: "center" } },
  { id: "geometric", name: "Geometric", style: { font: "poppins", weight: 600, emphasis: "color", align: "left" } },
  { id: "editorial", name: "Editorial", style: { font: "sourceserif", weight: 600, emphasis: "color", align: "center" } },
  { id: "classic", name: "Classic serif", style: { font: "serif", weight: 700, emphasis: "marker", align: "left" } },
  { id: "friendly", name: "Friendly", style: { font: "fredoka", weight: 600, emphasis: "color", align: "center" } },
  { id: "technical", name: "Technical", style: { font: "mono", weight: 600, emphasis: "color", align: "left" } },
];

export function TextTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { style } = studio.project;
  const accent = style.accent ?? DEFAULT_ACCENT;
  const current = TEXT_STYLES.find((t) => Object.entries(t.style).every(([k, v]) => (style as Record<string, unknown>)[k] === v || (k === "emphasis" && v === "color" && !style.emphasis)));
  return (
    <>
      <Group label="Text styles" aside={<span className="text-[12px] text-subtle">{current?.name ?? "Your own"}</span>}>
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5">
          {TEXT_STYLES.map((t) => {
            const f = fontById(t.style.font as FontId);
            const marker = t.style.emphasis === "marker";
            return (
              <Tile key={t.id} label={t.name} on={current?.id === t.id} pro={f.pro && !pro} onClick={() => studio.setStyle(t.style)}>
                <span className={cn("flex w-full flex-col px-3.5 text-[19px] leading-[1.06] tracking-[-0.02em]", t.style.align === "left" ? "items-start text-left" : "items-center text-center")} style={{ fontFamily: f.css, fontWeight: t.style.weight }}>
                  <span>Made for</span>
                  <span className="relative">
                    {marker ? <span aria-hidden className="absolute inset-x-[-3px] top-[52%] bottom-[2%] rounded-[3px] opacity-35" style={{ background: accent }} /> : null}
                    <span className="relative" style={marker ? undefined : { color: accent }}>you</span>
                  </span>
                </span>
              </Tile>
            );
          })}
        </div>
      </Group>
      <Group label="Fine-tune">
        <div className="flex flex-col gap-1.5">
          <SelectRow label="Font" value={style.font} options={FONTS.map((f) => [f.id, f.pro && !pro ? `${f.name} · Pro` : f.name] as const)} onChange={(v) => studio.setStyle({ font: v as FontId })} />
          <SelectRow label="Weight" value={String(style.weight)} options={WEIGHTS.map((w) => [String(w), { 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Heavy" }[w]] as const)} onChange={(v) => studio.setStyle({ weight: Number(v) as (typeof WEIGHTS)[number] })} />
          <SelectRow label="Align" value={style.align} options={[["center", "Centred"], ["left", "Leading"]]} onChange={(v) => studio.setStyle({ align: v as "center" | "left" })} />
          <div className="flex gap-1.5">
            <SelectRow className="flex-1" label="Highlight" value={style.emphasis ?? "color"} options={[["color", "Colour the word"], ["marker", "Marker behind it"]]} onChange={(v) => studio.setStyle({ emphasis: v as "color" | "marker" })} />
            <label title="Highlight colour" className={cn("relative grid size-9 flex-none cursor-pointer place-items-center rounded-[15px] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent", field)}>
              <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: accent }} />
              <input type="color" aria-label="Highlight colour" value={accent} onChange={(e) => studio.setStyle({ accent: e.target.value }, "accent")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
          </div>
          <SelectRow label="Words" value={style.ink} options={[["auto", "Follow the background"], ["dark", "Dark"], ["light", "Light"]]} onChange={(v) => studio.setStyle({ ink: v as "auto" | "light" | "dark" })} />
        </div>
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">Put a word between *stars* in a headline to highlight it.</p>
      </Group>
    </>
  );
}

export function BackgroundTab({ studio, pro }: { studio: Studio; pro: boolean }) {
  const { project, shot } = studio;
  const { style } = project;
  const preset = PRESETS.find((p) => Object.entries(p.style).every(([k, v]) => style[k as keyof typeof style] === v));
  return (
    <>
      <Group label="Looks" aside={<span className="text-[12px] text-subtle">{preset?.name ?? "Your own"}</span>}>
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5">
          {PRESETS.map((p) => {
            const bg = BACKGROUNDS.find((b) => b.id === p.style.background) ?? BACKGROUNDS[0];
            return (
              <Tile key={p.id} label={p.name} on={preset?.id === p.id} pro={p.pro && !pro} onClick={() => studio.setStyle(p.style)}>
                <span className="absolute inset-0 flex items-end justify-center" style={{ background: swatchOf(bg) }}>
                  <span className="mb-[-14px] h-[72%] w-[36%] rounded-[10px] border-[2.5px]" style={{ background: "#0c0c0d", borderColor: p.style.frame === "white" ? "#ecebe7" : p.style.frame === "natural" ? "#b9b0a4" : p.style.frame === "none" ? "transparent" : "#2a2a2c" }} />
                </span>
              </Tile>
            );
          })}
        </div>
      </Group>
      <Group label="Every shot" aside={<span className="text-[12px] text-subtle">{style.background === CUSTOM_BG ? style.custom.toUpperCase() : BACKGROUNDS.find((b) => b.id === style.background)?.name}</span>}>
        <Swatches value={style.background} pro={pro} custom={style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => id && studio.setStyle({ background: id })} />
        <p className="mt-2 px-1 text-[12px] leading-[18px] text-subtle">Solids and gradients are free. Grains and meshes come with Pro or the Studio add-on.</p>
      </Group>
      <Group label={`Shot ${studio.index + 1} only`} aside={<span className="text-[12px] text-subtle">{shot.background ? "Its own" : "Same as the set"}</span>}>
        <Swatches value={shot.background} allowInherit pro={pro} custom={style.custom} onCustom={(hex) => studio.setStyle({ custom: hex }, "custom")} onPick={(id) => studio.setShot(shot.id, { background: id })} />
      </Group>
      <Group label="Set">
        <button type="button" onClick={() => window.confirm("Start over with the sample set? Your screenshots and words in this browser are replaced.") && studio.reset()} className={cn("flex h-9 w-full items-center justify-between rounded-[15px] px-3.5 text-[13px] text-muted hover:text-foreground", field, focus)}>
          Start over<span className="text-[12px] text-subtle">Back to the sample</span>
        </button>
      </Group>
    </>
  );
}
