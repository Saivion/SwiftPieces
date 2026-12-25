"use client";
// The studio's canvas: the whole set in a row, each shot drawn by the export's own renderer at
// screen size. Click selects, dragging a shot by its strip (or the grip in its tools) lifts the whole
// shot and the others slide aside to show where it lands, a dropped image becomes that shot's screenshot, and a
// shot's pieces (device, words, overlays, pop-outs) are moved, sized and turned by hand on it.
import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from "react";
import { MAX_SHOTS, canvasSize, copyOf, layoutById, orientationOf, type DeviceClass, type Project } from "@/lib/screenshots/model";
import { loadFonts, renderShot, shotInput, type Drawable, type Hit } from "@/lib/screenshots/render";
import { cn } from "@/lib/cn";
import { Icon } from "./controls";
import { Pieces } from "./pieces";
import type { StoreRef } from "@/lib/screenshots/templates";
import type { Studio } from "./use-studio";
import { useDeferredPaint } from "./deferred-paint";

/** One shot, drawn at `width` CSS px (times the display's density). */
export function ShotCanvas({ project, index, device, locale, width, imageFor, pictureFor, className, guides, onHits, lazy = false, ready = true }: { project: Project; index: number; device: DeviceClass; locale: string; width: number; imageFor: (i: number, d: DeviceClass) => Drawable | null; pictureFor?: (id: string) => Drawable | null; className?: string; guides?: boolean; /** Where each piece landed, in canvas pixels, and how many of those make a CSS pixel. */ onHits?: (hits: Hit[], k: number, w: number, h: number) => void; /** Paint only once on or near screen (a gallery of many shots): see deferred-paint.ts. */ lazy?: boolean; /** False while the caller is still measuring the width it will settle on: nothing is painted yet. */ ready?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const request = useDeferredPaint(ref, lazy);
  const tell = useRef(onHits);
  tell.current = onHits;
  const size = canvasSize(device, orientationOf(project));
  const height = Math.round((width * size.h) / size.w);
  const shot = project.shots[index];
  const input = shotInput(project, index, device, locale, imageFor, pictureFor);
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let live = true;
    void loadFonts(project.style).then(() => live && setFonts((n) => n + 1));
    return () => {
      live = false;
    };
  }, [project.style.font, project.style.weight]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!ready || !ref.current || width < 8) return;
    request(() => {
      const c = ref.current;
      if (!c) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      const ctx = c.getContext("2d", { alpha: false });
      if (!ctx) return;
      const hits: Hit[] | undefined = tell.current ? [] : undefined;
      renderShot(ctx, { ...input, w, h, guides, hits });
      if (hits) tell.current?.(hits, w / width, w, h);
    });
  }, [width, height, device, shot, project.style, input.copy.title, input.copy.subtitle, input.copy.eyebrow, locale, input.image, input.backImage, input.seed, fonts, pictureFor, guides, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} draggable={false} className={cn("block select-none [-webkit-user-drag:none]", className)} style={{ width, height }} aria-hidden />;
}

const files = (e: DragEvent) => [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith("image/"));

/** A larger cut of an App Store screenshot than the thumbnail the listing data names. */
const larger = (url: string) => url.replace(/\/\d+x\d+bb\.(jpg|png)$/, "/600x1300bb.$1");

export function Stage({ studio, onSelect, original }: { studio: Studio; onSelect?: (id: string) => void; original?: StoreRef }) {
  // The real set, ghosted over ours to line things up against. On screen only: it is never drawn into an export.
  const [ghost, setGhost] = useState<0 | 0.5 | 1>(0);
  const { project, device, locale, selected, imageFor, pictureFor } = studio;
  const compare = original && device === "iphone" ? ghost : 0;
  const setSelected = onSelect ?? studio.setSelected;
  const host = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [over, setOver] = useState<string | null>(null);
  // A shot being reordered: where it started, the slot it would land in, and how far it has travelled.
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dx: number } | null>(null);
  // Just after a drop: the moved shot's leftover offset, and one frame with no transitions, so the
  // new order paints where the eye already sees it and the shot then glides the last bit home.
  const [settle, setSettle] = useState<{ id: string; dx: number } | null>(null);
  const [frozen, setFrozen] = useState(false);
  // The pieces of each shot as last drawn, the one in hand, and whether a gesture is under way.
  const { piece: picked, setPiece: setPicked, hits, noteHits } = studio;
  const held = useRef(false);

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tall enough to read, and never so wide that fewer than two shots show.
  const size = canvasSize(device, orientationOf(project));
  const aspect = size.w / size.h;
  const labelH = 34;
  const shotH = Math.max(aspect > 1 ? 120 : 160, Math.min(box.h - (box.w < 768 ? 136 : 84) - 22 - labelH, ((box.w - 64) / (aspect > 1 ? 1.7 : 3.25) - 20) / aspect, 760));
  const shotW = Math.round(shotH * aspect);
  const gap = 20;
  const step = shotW + gap;

  /** Picks a shot up by its handle. A press that doesn't travel is a click: it selects the shot. */
  const startReorder = (e: ReactPointerEvent, id: string, from: number) => {
    if (e.button !== 0 || !host.current) return;
    e.preventDefault();
    const el = host.current;
    const n = project.shots.length;
    const x0 = e.clientX;
    const s0 = el.scrollLeft;
    let x = x0;
    let started = false;
    let raf = 0;
    const read = () => {
      const dx = x - x0 + (el.scrollLeft - s0);
      return { dx, to: Math.max(0, Math.min(n - 1, from + Math.round(dx / step))) };
    };
    const update = () => setDrag({ id, from, ...read() });
    // Near either edge, the row scrolls under the shot in hand.
    const tick = () => {
      const r = el.getBoundingClientRect();
      const edge = 96;
      const v = x < r.left + edge ? -((r.left + edge - x) / edge) * 16 : x > r.right - edge ? ((x - (r.right - edge)) / edge) * 16 : 0;
      if (v) {
        el.scrollLeft += v;
        update();
      }
      raf = requestAnimationFrame(tick);
    };
    const move = (ev: PointerEvent) => {
      x = ev.clientX;
      if (!started && Math.abs(x - x0) < 4) return;
      if (!started) {
        started = true;
        document.body.style.cursor = "grabbing";
        raf = requestAnimationFrame(tick);
      }
      update();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      cancelAnimationFrame(raf);
      document.body.style.cursor = "";
      if (!started) {
        setSelected(id);
        return;
      }
      const { dx, to } = read();
      setDrag(null);
      if (to === from) return; // The others are already home; the shot slides back into its slot.
      setFrozen(true);
      setSettle({ id, dx: dx - (to - from) * step });
      studio.move(id, to);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setFrozen(false);
          setSettle(null);
        }),
      );
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  /** How far a shot sits from its slot while another is being dragged across the row. */
  const offsetOf = (id: string, i: number) => {
    if (settle?.id === id) return settle.dx;
    if (!drag) return 0;
    if (drag.id === id) return drag.dx;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -step;
    if (drag.to < drag.from && i >= drag.to && i < drag.from) return step;
    return 0;
  };

  // Keep the selected shot in view.
  useEffect(() => {
    host.current?.querySelector<HTMLElement>(`[data-shot="${selected}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [selected]);

  const dropImages = async (e: DragEvent, shotId: string | null) => {
    const dropped = files(e);
    if (!dropped.length) return false;
    e.preventDefault();
    let target = shotId;
    for (const f of dropped) {
      if (!target) {
        if (studio.project.shots.length >= MAX_SHOTS) break;
        target = studio.addShot();
      }
      await studio.setImage(target, f, device);
      target = null;
    }
    return true;
  };

  return (
    <div className="relative size-full">
    {original && device === "iphone" ? (
      <div className="absolute bottom-3 left-3 z-10 flex h-[38px] items-center gap-2 rounded-[16px] bg-surface-2 py-1 pr-1 pl-2 text-[12.5px] shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_28px_-18px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)] max-md:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- the app's own icon, from Apple */}
        <img src={original.icon} alt="" className="size-[22px] rounded-[6.5px] ring-1 ring-black/[0.08]" />
        <span className="text-muted">Compare with the original</span>
        <span role="radiogroup" aria-label="Compare with the original" className="flex h-full items-center gap-0.5 rounded-[12px] bg-surface p-[3px]">
          {([[0, "Off"], [0.5, "Ghost"], [1, "Full"]] as const).map(([v, name]) => (
            <button key={name} type="button" role="radio" aria-checked={ghost === v} onClick={() => setGhost(v)} className={cn("h-full rounded-[9px] px-2.5", ghost === v ? "bg-surface-2 font-medium text-foreground ring-1 ring-[var(--line)]" : "text-muted hover:text-foreground")}>{name}</button>
          ))}
        </span>
      </div>
    ) : null}
    <div
      ref={host}
      className="size-full overflow-x-auto overflow-y-hidden [scrollbar-width:thin]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => void dropImages(e, null)}
    >
      <ol className="mx-auto flex h-full w-max items-center gap-5 px-8 pt-[136px] pb-5 @min-[992px]/stage:pt-[84px]" aria-label="Screenshots">
        {project.shots.map((s, i) => {
          const on = s.id === selected;
          const lifted = drag?.id === s.id;
          const tx = offsetOf(s.id, i);
          return (
            <li
              key={s.id}
              data-shot={s.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(s.id);
              }}
              onDragLeave={() => setOver((o) => (o === s.id ? null : o))}
              onDrop={async (e) => {
                e.stopPropagation();
                setOver(null);
                await dropImages(e, s.id);
              }}
              className={cn("group/shot relative flex flex-none flex-col", lifted && "z-20")}
              style={{ transform: tx ? `translateX(${tx}px)` : undefined, transition: lifted || frozen ? "none" : "transform 280ms cubic-bezier(.2,.8,.2,1)" }}
            >
              <button
                type="button"
                // A press on one of the shot's pieces (or a drag of it) selects the shot but leaves the panel on that piece.
                onClick={() => (picked?.shot === s.id ? studio.setSelected(s.id) : setSelected(s.id))}
                aria-pressed={on}
                draggable={false}
                // A shot's pieces move on the shot: the browser never lifts the picture itself.
                onDragStart={(e) => e.preventDefault()}
                aria-label={`Screenshot ${i + 1}: ${copyOf(project, s.id, locale).title.replace(/\n/g, " ") || layoutById(s.layout).name}`}
                className={cn(
                  "relative block overflow-hidden rounded-[14px] outline-offset-[5px] transition-[outline-color,box-shadow,scale] duration-200 focus-visible:outline-2 focus-visible:outline-accent",
                  "shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-24px_rgb(0_0_0/0.35)] ring-1 ring-[var(--line)]",
                  lifted && "scale-[1.025] shadow-[0_2px_4px_rgb(0_0_0/0.1),0_36px_70px_-24px_rgb(0_0_0/0.55)]",
                  on ? "outline-2 outline-foreground" : "outline-2 outline-transparent hover:outline-[var(--line-strong)]",
                  over === s.id && "outline-accent",
                )}
              >
                <ShotCanvas project={project} index={i} device={device} locale={locale} width={shotW} imageFor={imageFor} pictureFor={pictureFor} guides onHits={(list, k, cw, ch) => noteHits(s.id, list, k, cw, ch)} />
                {hits[s.id] ? (
                  <Pieces
                    shot={s}
                    hits={hits[s.id].list}
                    k={hits[s.id].k}
                    width={shotW}
                    height={Math.round(shotW / aspect)}
                    picked={picked?.shot === s.id ? picked.key : null}
                    onPick={(key) => setPicked(key ? { shot: s.id, key } : null)}
                    onChange={(next, key) => studio.setShot(s.id, next, key)}
                    held={held}
                  />
                ) : null}
                {compare && original?.shots[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the live App Store screenshot, as a tracing reference
                  <img src={larger(original.shots[i])} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" style={{ opacity: compare }} />
                ) : null}
              </button>
              {/* The strip under a shot: its number, and its tools on hover or when selected (never over
                  the shot, where they would sit on the headline). The strip is also the shot's handle: it is
                  picked up here to reorder, never by its picture, where the pieces move. */}
              <div
                onPointerDown={(e) => startReorder(e, s.id, i)}
                title="Drag to reorder"
                className={cn("group/strip relative flex cursor-grab touch-none items-center gap-1.5 px-1 pt-2 text-[12.5px] select-none", lifted && "cursor-grabbing")}
                style={{ height: labelH, width: shotW }}
              >
                <span className={cn("-ml-1 grid w-4 place-items-center text-subtle opacity-0 transition-opacity group-hover/shot:opacity-100", lifted && "opacity-100")}>{Icon.grip}</span>
                <span className={cn("tabular-nums", on ? "text-foreground" : "text-subtle")}>{String(i + 1).padStart(2, "0")}</span>
                <span className={cn("ml-auto truncate text-subtle transition-opacity group-hover/shot:opacity-0 group-focus-within/shot:opacity-0", on && "opacity-0", drag && "!opacity-100", shotW < 140 && "hidden")}>{layoutById(s.layout).name}</span>
                <span
                  onPointerDown={(e) => e.stopPropagation()}
                  className={cn("absolute right-0 bottom-[-1px] flex items-center gap-0.5 opacity-0 transition-opacity group-hover/shot:opacity-100 focus-within:opacity-100 max-md:hidden", on && "opacity-100", drag && "!opacity-0")}
                >
                  {[
                    { label: "Move left", icon: Icon.left, run: () => studio.move(s.id, i - 1), off: i === 0 },
                    { label: "Move right", icon: Icon.right, run: () => studio.move(s.id, i + 1), off: i === project.shots.length - 1 },
                    { label: "New shot after this one", icon: Icon.plusSm, run: () => studio.addShot(s.id), off: project.shots.length >= MAX_SHOTS },
                    { label: "Duplicate", icon: Icon.copy, run: () => studio.duplicate(s.id), off: project.shots.length >= MAX_SHOTS },
                    { label: "Delete", icon: Icon.trash, run: () => studio.remove(s.id), off: project.shots.length <= 1 },
                  ].map((b) => (
                    <button key={b.label} type="button" aria-label={b.label} title={b.label} disabled={b.off} onClick={b.run} className="grid size-7 cursor-pointer place-items-center rounded-[10.5px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:pointer-events-none disabled:opacity-30">
                      {b.icon}
                    </button>
                  ))}
                </span>
              </div>
            </li>
          );
        })}
        {project.shots.length < MAX_SHOTS ? (
          <li className="flex flex-none flex-col">
            <button
              type="button"
              onClick={() => studio.addShot()}
              title="New shot (or drop screenshots here)"
              className="group grid place-items-center rounded-[14px] border border-dashed border-[var(--line-strong)] text-muted transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
              style={{ width: Math.max(112, Math.round(shotW * 0.5)), height: Math.round(shotW / aspect) }}
            >
              <span className="flex flex-col items-center gap-2 text-[13px]">
                <span className="grid size-10 place-items-center rounded-[17px] bg-surface-2 ring-1 ring-[var(--line)] transition-colors group-hover:text-foreground">{Icon.plus}</span>
                New shot
                <span className="text-[12px] tabular-nums text-subtle">{project.shots.length} of {MAX_SHOTS}</span>
              </span>
            </button>
            <div style={{ height: labelH }} />
          </li>
        ) : null}
      </ol>
    </div>
    </div>
  );
}
