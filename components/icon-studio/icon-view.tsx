"use client";
// One rendition of the icon on a canvas, drawn by the glass renderer. Everything that shows the icon
// (the stage, the rendition strip, Compare, the Home Screen, Sizes, the Looks and Family tiles) is one
// of these, so they can never disagree.
import { memo, useEffect, useRef } from "react";
import { renderIcon, type Mask } from "@/lib/icon-studio/glass/renderer";
import type { Images } from "@/lib/icon-studio/glass/raster";
import { resolve, type Fidelity, type IconDoc, type Rendition } from "@/lib/icon-studio/model";

export type IconViewProps = {
  doc: IconDoc;
  images: Images;
  /** Changes when cached drawings went stale (a face or a picture arrived). */
  stamp?: number;
  rendition?: Rendition;
  fidelity?: Fidelity;
  /** CSS pixels across. */
  px: number;
  mask?: Mask;
  light?: [number, number];
  parallax?: [number, number];
  /** Draws at exactly `px` device pixels (the Sizes view), not `px` × the screen's density. */
  exact?: boolean;
  className?: string;
  label?: string;
};

export const IconView = memo(function IconView({ doc, images, stamp, rendition = "default", fidelity = "studio", px, mask, light, parallax, exact, className, label }: IconViewProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shape: Mask = mask ?? (doc.platforms.circles && !doc.platforms.squares ? "circle" : "squircle");
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || px < 1) return;
    const raf = requestAnimationFrame(() => {
      const dpr = exact ? 1 : Math.min(2, window.devicePixelRatio || 1);
      renderIcon(canvas, resolve(doc, rendition, fidelity), { size: Math.round(px * dpr), mask: shape, images, light, parallax });
    });
    return () => cancelAnimationFrame(raf);
  }, [doc, images, stamp, rendition, fidelity, px, shape, light, parallax, exact]);
  return <canvas ref={ref} role="img" aria-label={label ?? `${doc.name} icon`} className={className} style={{ width: px, height: px }} />;
});
