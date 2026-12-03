"use client";
// Home Screen: the icon where it will live, among neighbours, over a wallpaper (one of ours or your
// own). The neighbours are plain stand-ins drawn here, never another app's icon.
import { useEffect, useRef, useState } from "react";
import { WALLPAPERS, wallpaperById } from "@/lib/icon-studio/library";
import { appearanceOf } from "@/lib/icon-studio/model";
import { focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { useBox, viewFrame } from "./stage";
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
  const { doc, images, stamp, rendition } = studio;
  const [ref, box] = useBox<HTMLDivElement>();
  const input = useRef<HTMLInputElement>(null);
  const wall = wallpaperById(doc.preview.wallpaper);
  // The site's theme, for the phone's shadow: the Playground's device wears a lighter one on the light site.
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(!root.classList.contains("light"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  // Only your icon keeps its colour: the neighbours are greyed back so the eye lands on yours.
  // The Playground's phone (packages/builder builder.css, .spp-device): drawn at its own 414 × 868 and scaled to the stage.
  const h = Math.max(200, Math.min(720, box.h - 60));
  const k = h / 868;
  const icon = 64;
  const light = wallpaper ? false : !wall.dark;
  const ink = light ? "#1c1c1e" : "#fff";
  const label = cn("mt-[6px] max-w-full truncate text-center text-[12px] font-medium", light ? "text-[#1c1c1e]" : "text-[#fff] [text-shadow:0_1px_3px_rgb(0_0_0/0.35)]");
  const slot = 5;
  const cells = [...NEIGHBOURS.slice(0, slot), null, ...NEIGHBOURS.slice(slot)];
  const mono = appearanceOf(rendition) === "mono";
  return (
    <div ref={ref} className={viewFrame}>
      <div className="relative flex-none" style={{ width: 414 * k, height: h }}>
        <div
          className={cn("absolute top-0 left-0 h-[868px] w-[414px] origin-top-left rounded-[67px] bg-[#0b0b0c] p-[12px]", dark ? "shadow-[inset_0_0_0_1.5px_#2b2b2e,inset_0_0_0_5px_#0b0b0c,inset_0_0_0_6px_#1d1d20,0_0_0_1px_rgb(0_0_0/.55),0_60px_120px_-48px_rgb(0_0_0/.8),0_24px_40px_-24px_rgb(0_0_0/.45)]" : "shadow-[inset_0_0_0_1.5px_#2b2b2e,inset_0_0_0_5px_#0b0b0c,inset_0_0_0_6px_#1d1d20,0_0_0_1px_rgb(0_0_0/.08),0_60px_110px_-50px_rgb(0_0_0/.45),0_20px_40px_-24px_rgb(0_0_0/.25)]")}
          style={{ transform: `scale(${k})` }}
        >
          <div className="relative size-full overflow-hidden rounded-[55px]" style={{ background: wallpaper ? `center / cover no-repeat url(${wallpaper})` : wall.css }}>
            <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex h-[54px] items-center justify-between pt-[6px] pr-[34px] pl-[48px] text-[17px] font-semibold" style={{ color: ink }}>
              <span className="tabular-nums">9:41</span>
              <span className="flex items-center gap-[6px]">
                <svg viewBox="0 0 18 12" className="h-[12px] w-[18px]" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
                <svg viewBox="0 0 16 12" className="h-[12px] w-[16px]" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.3-1.4A10.5 10.5 0 0 0 8 .3 10.5 10.5 0 0 0 .7 3.2L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.7c1.3 0 2.5.5 3.4 1.3l1.3-1.4A6.8 6.8 0 0 0 8 4a6.8 6.8 0 0 0-4.7 1.8l1.3 1.4c.9-.8 2.1-1.3 3.4-1.3Zm0 3.6c.5 0 .9.2 1.2.5L8 11.7 6.8 10c.3-.3.7-.5 1.2-.5Z" /></svg>
                <svg viewBox="0 0 27 12" className="h-[13px] w-[28px]" fill="none"><rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="19" height="8" rx="2.2" fill="currentColor" /><path d="M24.5 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity="0.45" /></svg>
              </span>
            </div>
            <span aria-hidden className="absolute top-[11px] left-1/2 z-10 -ml-[62px] h-[36px] w-[124px] rounded-[20px] bg-[#000]" />
            <div className="grid grid-cols-4 gap-y-[22px] px-[25px] pt-[82px]">
              {cells.map((n, i) => (
                <div key={i} className={cn("flex flex-col items-center", n && "opacity-45 grayscale")}>
                  {n ? <Neighbour n={n} px={icon} mode={rendition} tint={doc.preview.tint} /> : <IconView doc={doc} images={images} stamp={stamp} rendition={rendition} px={icon} mask="squircle" />}
                  <span className={label} style={{ maxWidth: 84 }}>{n ? n.name : doc.name || "Your app"}</span>
                </div>
              ))}
            </div>
            <div className="absolute inset-x-[14px] bottom-[22px] flex justify-around rounded-[36px] bg-[rgb(255_255_255/0.22)] px-[10px] py-[16px] backdrop-blur-xl">
              <div className="contents [&>*]:opacity-45 [&>*]:grayscale">
              {NEIGHBOURS.slice(7, 11).map((n) => <Neighbour key={n.name} n={n} px={icon} mode={rendition} tint={doc.preview.tint} />)}
              </div>
            </div>
            <span aria-hidden className="absolute bottom-[8px] left-1/2 z-10 -ml-[69px] h-[5px] w-[138px] rounded-[3px] opacity-90" style={{ background: ink }} />
          </div>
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
    </div>
  );
}
