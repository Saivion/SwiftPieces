"use client";
// Compare: all six renditions side by side, the way Settings and the Home Screen will show the icon.
import { useMemo } from "react";
import { wallpaperById } from "@/lib/icon-studio/library";
import { RENDITIONS, applyVariant } from "@/lib/icon-studio/model";
import { focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { useBox, viewFrame } from "./canvas";
import { IconView } from "./icon-view";
import type { IconStudioState } from "./use-studio";

const NOTE: Record<string, string> = {
  default: "Light mode",
  dark: "Dark mode",
  "clear-light": "From the Mono look",
  "clear-dark": "From the Mono look",
  "tinted-light": "Mono, in the tint",
  "tinted-dark": "Mono, in the tint",
};

export function Compare({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp, fidelity, variant } = studio;
  const [ref, box] = useBox<HTMLDivElement>();
  const cols = box.w < 560 && box.h > 560 ? 2 : 3;
  const rows = 6 / cols;
  const px = Math.max(56, Math.min(190, (box.w - (cols - 1) * 20) / cols - 40, (box.h - 24 - (rows - 1) * 16) / rows - 88));
  const shown = useMemo(() => applyVariant(doc, variant), [doc, variant]);
  const wall = wallpaperById(doc.preview.wallpaper);
  return (
    <div ref={ref} className={viewFrame}>
      <div className="grid gap-x-5 gap-y-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, auto))` }}>
        {RENDITIONS.map((r) => {
          const on = studio.rendition === r.id;
          const mono = r.appearance === "mono";
          return (
            <button key={r.id} type="button" aria-pressed={on} onClick={() => { studio.setRendition(r.id); studio.setView("canvas"); }} title={`Work in ${r.name}`} className={cn("group flex flex-col items-center rounded-[26px] p-5 pb-3.5 transition-colors max-md:p-2.5 max-md:pb-2", focus, on ? "bg-surface" : "hover:bg-surface")}>
              <span className="relative grid place-items-center" style={{ width: px, height: px }}>
                {mono ? <span aria-hidden className="absolute -inset-3 rounded-[24%]" style={{ background: wall.css }} /> : null}
                <IconView doc={shown} images={images} stamp={stamp} rendition={r.id} fidelity={fidelity} px={px} className="relative" label={r.name} />
              </span>
              <span className="mt-5 text-[13.5px] font-medium text-foreground">{r.name}</span>
              <span className="mt-0.5 text-[12px] text-subtle">{NOTE[r.id]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
