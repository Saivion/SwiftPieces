"use client";
// Sizes: the icon at the pixels it is really shown at, from the App Store down to a notification,
// so thin parts that vanish are seen before they ship.
import { useMemo } from "react";
import { applyVariant } from "@/lib/icon-studio/model";
import { viewFrame } from "./canvas";
import { IconView } from "./icon-view";
import type { IconStudioState } from "./use-studio";

/** Where each size is seen, in device pixels on a 3x iPhone unless said otherwise. */
export const SIZES: Array<{ px: number; where: string; pt: string }> = [
  { px: 180, where: "Home Screen", pt: "60 pt @3x" },
  { px: 120, where: "Spotlight", pt: "40 pt @3x" },
  { px: 87, where: "Settings", pt: "29 pt @3x" },
  { px: 60, where: "Notification", pt: "20 pt @3x" },
  { px: 40, where: "Spotlight, iPad", pt: "40 pt @1x" },
  { px: 29, where: "Settings, iPad", pt: "29 pt @1x" },
  { px: 16, where: "Mac list", pt: "16 pt @1x" },
];

export function Sizes({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp, rendition, fidelity, variant } = studio;
  const shown = useMemo(() => applyVariant(doc, variant), [doc, variant]);
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return (
    <div className={viewFrame}>
      <div className="flex max-w-full flex-wrap items-end justify-center gap-x-7 gap-y-6">
        <figure className="flex flex-col items-center">
          <IconView doc={shown} images={images} stamp={stamp} rendition={rendition} fidelity={fidelity} px={256} />
          <figcaption className="mt-3 text-center text-[12.5px] leading-[18px] text-muted">App Store<span className="block text-subtle">1024 px, shown at 256</span></figcaption>
        </figure>
        {SIZES.map((s) => (
          <figure key={s.px} className="flex flex-col items-center">
            {/* Drawn at exactly this many device pixels, then shown one to one. */}
            <span style={{ width: s.px / dpr, height: s.px / dpr }} className="grid place-items-center [&>canvas]:!size-full">
              <IconView doc={shown} images={images} stamp={stamp} rendition={rendition} fidelity={fidelity} px={s.px} exact />
            </span>
            <figcaption className="mt-3 text-center text-[12.5px] leading-[18px] text-muted">{s.where}<span className="block text-subtle tabular-nums">{s.px} px · {s.pt}</span></figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-8 max-w-[440px] text-center text-[12.5px] leading-[19px] text-subtle">Each one is drawn at its real pixel size. If the mark blurs or a layer disappears at 29 pt, make it larger or simpler.</p>
    </div>
  );
}
