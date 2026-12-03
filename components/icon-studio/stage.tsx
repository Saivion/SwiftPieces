"use client";
// The stage's Icon view: the icon, large, in the appearance picked along the bottom. Nothing on it is
// dragged or selected; the panel's three steps are the whole of the editing.
import { useEffect, useRef, useState } from "react";
import { glassSupport } from "@/lib/icon-studio/glass/renderer";
import { wallpaperById } from "@/lib/icon-studio/library";
import { appearanceOf } from "@/lib/icon-studio/model";
import { cn } from "@/lib/cn";
import { IconView } from "./icon-view";
import { APPEARANCES } from "./panel";
import type { IconStudioState } from "./use-studio";

/** The room a view has between the stage's bars: its box less its padding, measured. */
export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const s = getComputedStyle(el);
      setBox({ w: el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h: el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) });
    };
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
}

/** The view's frame: clear of the bars over the stage's top edge and the bar along its bottom. */
/* Centred while it fits; on a short stage (a phone) it scrolls from the top instead of clipping. */
export const viewFrame = "absolute inset-0 flex flex-col items-center overflow-y-auto px-6 pt-[124px] pb-[84px] [scrollbar-width:none] @min-[720px]/stage:pt-[84px] [&>*:first-child]:mt-auto [&>*:last-child]:mb-auto";

export function Stage({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp, rendition } = studio;
  const [ref, box] = useBox<HTMLDivElement>();
  const mono = appearanceOf(rendition) === "mono";
  // Clear and Tinted are only ever seen over a wallpaper, so they sit on one, and the icon gives it room.
  const px = Math.max(96, Math.min(440, box.w - (mono ? 56 : 0), box.h - (mono ? 56 : 24)));
  const wall = wallpaperById(doc.preview.wallpaper);
  return (
    <div ref={ref} className={viewFrame}>
      <div className="relative grid flex-none place-items-center" style={{ width: px, height: px }}>
        {mono ? <div aria-hidden className="absolute -inset-7 rounded-[26%] ring-1 ring-[var(--line)]" style={{ background: wall.css }} /> : null}
        <IconView doc={doc} images={images} stamp={stamp} rendition={rendition} px={px} className={cn("relative block", !mono && "drop-shadow-[0_18px_30px_rgb(0_0_0/0.16)]")} label={`${doc.name}, ${APPEARANCES.find((a) => a.id === rendition)?.label ?? "Light"}`} />
      </div>
      {glassSupport() === "2d" ? <p className="mt-6 flex-none text-center text-[11.5px] text-subtle">This browser has no WebGL2, so the glass is drawn plainly here. Your export is unaffected.</p> : null}
    </div>
  );
}
