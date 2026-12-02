"use client";
// Home Screen: the icon where it will live, among neighbours, over a wallpaper (one of ours or your
// own). The neighbours are plain stand-ins drawn here, never another app's icon.
import { useMemo, useRef } from "react";
import { WALLPAPERS, wallpaperById } from "@/lib/icon-studio/library";
import { appearanceOf, applyVariant } from "@/lib/icon-studio/model";
import { focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { useBox, viewFrame } from "./canvas";
import { IconView } from "./icon-view";
import type { IconStudioState } from "./use-studio";

/** Stand-in neighbours: a tile colour and a simple shape, in the look each rendition gives real icons. */
const NEIGHBOURS: Array<{ name: string; from: string; to: string; d: string }> = [
  { name: "Notes", from: "#ffe27a", to: "#f7b500", d: "M30 34h40v6H30zM30 47h40v6H30zM30 60h26v6H30z" },
  { name: "Maps", from: "#7be0a6", to: "#1fae6b", d: "M50 24c-11 0-19 8-19 19 0 14 19 33 19 33s19-19 19-33c0-11-8-19-19-19zm0 26a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" },
  { name: "Music", from: "#ff8fa3", to: "#ff2d55", d: "M62 26v36a9 9 0 1 1-6-8V36l-14 4v26a9 9 0 1 1-6-8V34z" },
  { name: "Weather", from: "#8ecbff", to: "#2f86f6", d: "M38 66a13 13 0 0 1 1-26 17 17 0 0 1 32 6 10 10 0 0 1-2 20z" },
  { name: "Clock", from: "#3a3a3f", to: "#111113", d: "M50 24a26 26 0 1 0 0 52 26 26 0 0 0 0-52zm3 28H38v-6h9V32h6z" },
  { name: "Mail", from: "#7fb6ff", to: "#1f6bff", d: "M26 34h48v32H26zM26 34l24 18 24-18" },
  { name: "Photos", from: "#ffffff", to: "#e9e9ee", d: "M50 26l8 16 16 8-16 8-8 16-8-16-16-8 16-8z" },
  { name: "Health", from: "#ffffff", to: "#f1f1f4", d: "M50 72S26 58 26 42a13 13 0 0 1 24-7 13 13 0 0 1 24 7c0 16-24 30-24 30z" },
  { name: "Wallet", from: "#4a4a50", to: "#17171a", d: "M26 36h48v8H26zM26 48h48v18H26z" },
  { name: "Books", from: "#ffb36b", to: "#ff7a1a", d: "M28 30h20v40H28zM52 30h20v40H52z" },
  { name: "Fitness", from: "#1c1c1e", to: "#000000", d: "M50 24a26 26 0 1 0 0 52 26 26 0 0 0 0-52zm0 10a16 16 0 1 1 0 32 16 16 0 0 1 0-32z" },
];

function Neighbour({ n, px, mode, tint }: { n: (typeof NEIGHBOURS)[number]; px: number; mode: "default" | "dark" | "clear-light" | "clear-dark" | "tinted-light" | "tinted-dark"; tint: string }) {
  const glyphLight = n.from === "#ffffff" ? "#ff375f" : "#ffffff";
  const style =
    mode === "default" ? { background: `linear-gradient(180deg, ${n.from}, ${n.to})`, color: glyphLight }
    : mode === "dark" ? { background: "linear-gradient(180deg, #2f3036, #101013)", color: n.from === "#ffffff" || n.to === "#000000" || n.to.startsWith("#1") ? "#f2f2f4" : n.from }
    : mode === "clear-light" ? { background: "rgb(255 255 255 / 0.34)", color: "#ffffff", backdropFilter: "blur(14px) saturate(1.4)" }
    : mode === "clear-dark" ? { background: "rgb(20 20 26 / 0.5)", color: "#f4f5f8", backdropFilter: "blur(14px) saturate(1.3)" }
    : mode === "tinted-light" ? { background: `linear-gradient(180deg, color-mix(in srgb, ${tint} 70%, #fff), color-mix(in srgb, ${tint} 88%, #000))`, color: "#ffffff" }
    : { background: "linear-gradient(180deg, #2c2d33, #0b0b0e)", color: `color-mix(in srgb, ${tint} 82%, #fff)` };
  return (
    <span aria-hidden className="block rounded-[22.37%] shadow-[inset_0_1px_0_rgb(255_255_255/0.28),inset_0_-1px_0_rgb(0_0_0/0.12)]" style={{ width: px, height: px, ...style, WebkitBackdropFilter: (style as { backdropFilter?: string }).backdropFilter }}>
      <svg viewBox="0 0 100 100" className="size-full" fill="currentColor" stroke="currentColor" strokeWidth="0" strokeLinejoin="round"><path d={n.d} fillRule="evenodd" /></svg>
    </span>
  );
}

export function HomePreview({ studio, wallpaper, onWallpaper }: { studio: IconStudioState; /** Your own wallpaper, kept for this visit only. */ wallpaper: string | null; onWallpaper: (url: string | null) => void }) {
  const { doc, images, stamp, rendition, fidelity, variant } = studio;
  const [ref, box] = useBox<HTMLDivElement>();
  const input = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => applyVariant(doc, variant), [doc, variant]);
  const wall = wallpaperById(doc.preview.wallpaper);
  // A phone's worth of Home Screen: four across, as tall as the stage allows.
  const h = Math.max(220, Math.min(660, box.h - 64));
  const w = Math.min(box.w, h * 0.52);
  const icon = Math.round(w * 0.152);
  const gap = (w - icon * 4) / 5;
  const light = wallpaper ? false : !wall.dark;
  const label = cn("mt-1.5 max-w-full truncate text-center font-medium", light ? "text-[#1c1c1e]" : "text-[#fff] [text-shadow:0_1px_3px_rgb(0_0_0/0.35)]");
  const slot = 5;
  const cells = [...NEIGHBOURS.slice(0, slot), null, ...NEIGHBOURS.slice(slot)];
  const mono = appearanceOf(rendition) === "mono";
  return (
    <div ref={ref} className={viewFrame}>
      <div className="relative flex-none overflow-hidden rounded-[13%/6.6%] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45)] ring-1 ring-[var(--line-strong)]" style={{ width: w, height: h, background: wallpaper ? `center / cover no-repeat url(${wallpaper})` : wall.css }}>
        <div className="flex justify-between px-[9%] pt-[5.5%] text-[11px] font-semibold" style={{ color: light ? "#1c1c1e" : "#fff", fontSize: Math.max(9, w * 0.042) }}><span>9:41</span><span aria-hidden className="h-[0.9em] w-[1.9em] rounded-[0.3em] border border-current opacity-80" /></div>
        <div className="grid grid-cols-4" style={{ padding: `${gap * 1.1}px ${gap / 2}px 0`, rowGap: gap * 0.7 }}>
          {cells.map((n, i) => (
            <div key={i} className="flex flex-col items-center" style={{ fontSize: Math.max(8, icon * 0.19) }}>
              {n ? <Neighbour n={n} px={icon} mode={rendition} tint={doc.preview.tint} /> : <IconView doc={shown} images={images} stamp={stamp} rendition={rendition} fidelity={fidelity} px={icon} mask="squircle" />}
              <span className={label} style={{ maxWidth: icon * 1.35 }}>{n ? n.name : doc.name || "Your app"}</span>
            </div>
          ))}
        </div>
        <div className="absolute inset-x-[4.5%] bottom-[3%] flex justify-around rounded-[26%/100%] bg-[rgb(255_255_255/0.22)] backdrop-blur-xl" style={{ padding: gap * 0.55, borderRadius: icon * 0.42 }}>
          {NEIGHBOURS.slice(7, 11).map((n) => <Neighbour key={n.name} n={n} px={icon} mode={rendition} tint={doc.preview.tint} />)}
        </div>
      </div>
      <div className="mt-5 flex flex-none items-center gap-2">
        {WALLPAPERS.map((x) => (
          <button key={x.id} type="button" title={`${x.name} wallpaper`} aria-label={`${x.name} wallpaper`} aria-pressed={!wallpaper && wall.id === x.id} onClick={() => { onWallpaper(null); studio.setPreview({ wallpaper: x.id }); }} className={cn("size-8 rounded-[13px] ring-1 ring-[var(--line-strong)] ring-inset", focus, !wallpaper && wall.id === x.id && "outline-2 outline-offset-2 outline-foreground")} style={{ background: x.css }} />
        ))}
        <button type="button" onClick={() => input.current?.click()} className={cn("ml-1 inline-flex h-8 items-center rounded-[13px] bg-surface px-3 text-[12.5px] font-medium text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--surface))]", focus, wallpaper && "outline-2 outline-offset-2 outline-foreground")}>Your wallpaper</button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/heic" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onWallpaper(URL.createObjectURL(f)); e.target.value = ""; }} />
        {mono ? (
          <label title="The tint Tinted icons are shown in" className={cn("relative ml-1 inline-flex h-8 cursor-pointer items-center gap-2 rounded-[13px] bg-surface pr-3 pl-2 text-[12.5px] font-medium text-foreground focus-within:outline-2 focus-within:outline-accent")}>
            <span className="size-4 rounded-full ring-1 ring-[var(--line-strong)] ring-inset" style={{ background: doc.preview.tint }} />Tint
            <input type="color" aria-label="Tint" value={doc.preview.tint} onChange={(e) => studio.setPreview({ tint: e.target.value }, "tint")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          </label>
        ) : null}
      </div>
      <p className="mt-2.5 text-[11.5px] text-subtle">Your wallpaper stays in this browser and is never saved. The neighbours are stand-ins.</p>
    </div>
  );
}
