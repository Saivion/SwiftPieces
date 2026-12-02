"use client";
// The stage's Canvas view: the icon large, the six renditions under it, and the layers editable in
// place: click one to open it in the panel, drag it to move it, drag its corner to size it.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { boundsOf, hitLayer } from "@/lib/icon-studio/glass/raster";
import { glassSupport } from "@/lib/icon-studio/glass/renderer";
import { wallpaperById } from "@/lib/icon-studio/library";
import { RENDITIONS, appearanceOf, applyVariant, type IconDoc, type Layer } from "@/lib/icon-studio/model";
import { focus } from "@/components/create/controls";
import { cn } from "@/lib/cn";
import { IconView } from "./icon-view";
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
export const viewFrame = "absolute inset-0 flex flex-col items-center overflow-y-auto px-6 pt-[124px] pb-[76px] [scrollbar-width:none] @min-[992px]/stage:pt-[84px] [&>*:first-child]:mt-auto [&>*:last-child]:mb-auto";

/** Apple's icon grid, near enough to place by: the keylines every system icon is drawn on. */
function Grid() {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 0.35, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full text-[#ff0000] opacity-70 mix-blend-difference">
      <g {...s} strokeWidth={1}>
        <rect x="9.5" y="9.5" width="81" height="81" rx="19" />
        <circle cx="50" cy="50" r="40.5" />
        <circle cx="50" cy="50" r="26" />
        <circle cx="50" cy="50" r="16.8" />
        <rect x="24" y="24" width="52" height="52" />
        <path d="M0 50h100M50 0v100M0 0l100 100M100 0 0 100M33.3 0v100M66.7 0v100M0 33.3h100M0 66.7h100" opacity=".55" />
      </g>
    </svg>
  );
}

const frontToBack = (doc: IconDoc): Layer[] => doc.groups.flatMap((g) => g.layers).reverse();

export function Stage({ studio }: { studio: IconStudioState }) {
  const { doc, images, stamp, rendition, fidelity, alive, grid, layer, variant } = studio;
  const [ref, box] = useBox<HTMLDivElement>();
  // Under the icon: the renditions (about 108px with their gap) and, from md, a line of small print.
  const px = Math.max(96, Math.min(440, box.w, box.h - (box.h < 420 ? 112 : 142)));
  const shown = useMemo(() => applyVariant(doc, variant), [doc, variant]);
  const [pointer, setPointer] = useState<[number, number] | null>(null);
  const drag = useRef<{ id: string; mode: "move" | "size"; x: number; y: number; from: Layer["position"] } | null>(null);
  const icon = useRef<HTMLDivElement>(null);
  const mono = appearanceOf(rendition) === "mono";
  const wall = wallpaperById(doc.preview.wallpaper);
  const hidden = layer?.hidden ? (appearanceOf(rendition) === "base" ? layer.hidden.base : layer.hidden[appearanceOf(rendition) as "dark" | "mono"] ?? layer.hidden.base) : false;

  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = icon.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (alive || e.button !== 0) return;
    const [x, y] = at(e);
    const size = (e.target as HTMLElement).dataset.handle === "size";
    const hit = size && layer ? layer : frontToBack(doc).find((l) => hitLayer(l.source, l.position, x, y));
    if (!hit) return studio.selectLayer(null);
    studio.selectLayer(hit.id);
    if (!size) studio.setTab(studio.tab === "mark" || studio.tab === "looks" || studio.tab === "family" ? "arrange" : studio.tab);
    drag.current = { id: hit.id, mode: size ? "size" : "move", x, y, from: hit.position };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const [x, y] = at(e);
    if (alive) return setPointer([Math.max(-1, Math.min(1, x * 2 - 1)), Math.max(-1, Math.min(1, y * 2 - 1))]);
    const d = drag.current;
    if (!d) return;
    if (d.mode === "move") {
      // Close to the centre lines, a layer settles on them.
      const snap = (v: number) => (Math.abs(v) < 0.012 ? 0 : v);
      studio.setLayer(d.id, { position: { ...d.from, x: snap(Math.max(-0.6, Math.min(0.6, d.from.x + x - d.x))), y: snap(Math.max(-0.6, Math.min(0.6, d.from.y + y - d.y))) } }, `drag:${d.id}`);
    } else {
      const c = [0.5 + d.from.x, 0.5 + d.from.y];
      const k = Math.hypot(x - c[0], y - c[1]) / Math.max(0.02, Math.hypot(d.x - c[0], d.y - c[1]));
      studio.setLayer(d.id, { position: { ...d.from, scale: Math.max(0.15, Math.min(3, Number((d.from.scale * k).toFixed(3)))) } }, `drag:size:${d.id}`);
    }
  };
  const up = () => {
    drag.current = null;
  };

  // Alive: the light swings toward the pointer and the layers part in depth.
  const light = useMemo<[number, number] | undefined>(() => {
    if (!alive || !pointer) return undefined;
    const v = [pointer[0] * 0.9, -1 + Math.max(0, pointer[1]) * 0.6];
    const n = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / n, v[1] / n];
  }, [alive, pointer]);
  const parallax = useMemo<[number, number] | undefined>(() => (alive && pointer ? [pointer[0] * -0.022, pointer[1] * -0.022] : undefined), [alive, pointer]);

  const b = layer && studio.selected && !hidden ? boundsOf(layer.position) : null;
  const circle = doc.platforms.circles && !doc.platforms.squares;
  return (
    <div ref={ref} className={viewFrame}>
      <div className="relative grid flex-none place-items-center" style={{ width: px, height: px }}>
        {/* Clear and Tinted are only ever seen over a wallpaper, so they are shown over one. */}
        {mono ? <div aria-hidden className="absolute -inset-7 rounded-[26%] ring-1 ring-[var(--line)] transition-opacity" style={{ background: wall.css }} /> : null}
        <div
          ref={icon}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={() => alive && setPointer(null)}
          className={cn("relative size-full touch-none select-none", alive ? "cursor-crosshair" : "cursor-default")}
          data-testid="icon-stage"
        >
          <IconView doc={shown} images={images} stamp={stamp} rendition={rendition} fidelity={fidelity} px={px} light={light} parallax={parallax} className={cn("block", !mono && "drop-shadow-[0_18px_30px_rgb(0_0_0/0.16)]")} label={`${doc.name}, ${RENDITIONS.find((r) => r.id === rendition)!.name}`} />
          {grid ? <Grid /> : null}
          {b && !alive ? (
            <div aria-hidden className="pointer-events-none absolute rounded-[6px] outline-[1.5px] outline-offset-2 outline-[#ff0000]/80" style={{ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${(b[2] - b[0]) * 100}%`, height: `${(b[3] - b[1]) * 100}%`, transform: layer?.position.rotate ? `rotate(${layer.position.rotate}deg)` : undefined }}>
              <span data-handle="size" className="pointer-events-auto absolute -right-[9px] -bottom-[9px] size-3.5 cursor-nwse-resize rounded-full bg-[#fff] shadow-[0_1px_3px_rgb(0_0_0/0.3)] ring-[1.5px] ring-[#ff0000]" />
            </div>
          ) : null}
        </div>
      </div>

      {/* The six renditions: what the system makes of the icon. Click one to work in it. */}
      <div role="radiogroup" aria-label="Rendition" className={cn("flex flex-none items-start gap-1.5 max-sm:gap-0.5", box.h < 420 ? "mt-4" : "mt-7")}>
        {RENDITIONS.map((r) => {
          const on = rendition === r.id;
          return (
            <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => studio.setRendition(r.id)} title={r.name} className={cn("group flex w-[68px] flex-col items-center gap-1.5 rounded-[16px] px-1 pt-2 pb-1.5 text-[11px] leading-none transition-colors max-sm:w-[52px]", focus, on ? "bg-surface font-medium text-foreground" : "text-subtle hover:text-foreground")}>
              <span className="relative grid size-11 place-items-center max-sm:size-9">
                {r.appearance === "mono" ? <span aria-hidden className="absolute -inset-[3px] rounded-[30%]" style={{ background: wall.css }} /> : null}
                <IconView doc={shown} images={images} stamp={stamp} rendition={r.id} fidelity={fidelity} px={44} className="relative !size-full" label={r.name} />
              </span>
              <span className="whitespace-nowrap">{r.short}</span>
            </button>
          );
        })}
      </div>
      <p className={cn("mt-2.5 flex-none text-center text-[11.5px] text-subtle", box.h < 420 && "hidden")}>
        {glassSupport() === "2d" ? "This browser has no WebGL2, so the glass is drawn plainly: no bending or blur. " : null}
        A preview{circle ? " under Apple Watch's circle" : ""}; the system draws the final icon.
      </p>
    </div>
  );
}
