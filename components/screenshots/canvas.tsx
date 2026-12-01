"use client";
// The studio's canvas: the whole set in a row, each shot drawn by the export's own renderer at
// screen size. Click selects, drag reorders, a dropped image becomes that shot's screenshot, and a
// shot's pieces (device, words, overlays, pop-outs) are moved, sized and turned by hand on it.
import { useEffect, useLayoutEffect, useRef, useState, type DragEvent } from "react";
import { MAX_SHOTS, canvasSize, copyOf, layoutById, type DeviceClass, type Project } from "@/lib/screenshots/model";
import { loadFonts, renderShot, shotInput, type Drawable, type Hit } from "@/lib/screenshots/render";
import { cn } from "@/lib/cn";
import { Icon } from "./controls";
import { Pieces } from "./pieces";
import type { StoreRef } from "@/lib/screenshots/templates";
import type { Studio } from "./use-studio";

/** One shot, drawn at `width` CSS px (times the display's density). */
export function ShotCanvas({ project, index, device, locale, width, imageFor, pictureFor, mark, className, guides, onHits }: { project: Project; index: number; device: DeviceClass; locale: string; width: number; imageFor: (i: number, d: DeviceClass) => Drawable | null; pictureFor?: (id: string) => Drawable | null; mark?: Drawable | null; className?: string; guides?: boolean; /** Where each piece landed, in canvas pixels, and how many of those make a CSS pixel. */ onHits?: (hits: Hit[], k: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tell = useRef(onHits);
  tell.current = onHits;
  const size = canvasSize(device);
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
    const c = ref.current;
    if (!c || width < 8) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const ctx = c.getContext("2d", { alpha: false });
    if (!ctx) return;
    const hits: Hit[] | undefined = tell.current ? [] : undefined;
    renderShot(ctx, { ...input, w, h, mark, guides, hits });
    if (hits) tell.current?.(hits, w / width);
  }, [width, height, device, shot, project.style, input.copy.title, input.copy.subtitle, input.copy.eyebrow, locale, input.image, input.backImage, input.seed, mark, fonts, pictureFor, guides]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const dragging = useRef<string | null>(null);
  // The pieces of each shot as last drawn, the one in hand, and whether a gesture is under way.
  const [hits, setHits] = useState<Record<string, { list: Hit[]; k: number; sig: string }>>({});
  const [picked, setPicked] = useState<{ shot: string; key: string } | null>(null);
  const held = useRef(false);
  const noteHits = (id: string, list: Hit[], k: number) => {
    const sig = JSON.stringify(list.map((x) => [x.key, Math.round(x.cx), Math.round(x.cy), Math.round(x.w), Math.round(x.h), Math.round(x.rotate * 10)])) + k;
    setHits((m) => (m[id]?.sig === sig ? m : { ...m, [id]: { list, k, sig } }));
  };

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
  const size = canvasSize(device);
  const aspect = size.w / size.h;
  const labelH = 34;
  const shotH = Math.max(160, Math.min(box.h - 72 - 22 - labelH, ((box.w - 64) / 3.25 - 20) / aspect, 760));
  const shotW = Math.round(shotH * aspect);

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
      <ol className="mx-auto flex h-full w-max items-center gap-5 px-8 pt-[72px] pb-5" aria-label="Screenshots">
        {project.shots.map((s, i) => {
          const on = s.id === selected;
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
                if (await dropImages(e, s.id)) return;
                const id = dragging.current;
                if (id && id !== s.id) studio.move(id, i);
              }}
              className="group/shot relative flex flex-none flex-col"
            >
              <button
                type="button"
                onClick={() => setSelected(s.id)}
                aria-pressed={on}
                draggable={false}
                // A shot's pieces move on the shot: the browser never lifts the picture itself.
                onDragStart={(e) => e.preventDefault()}
                aria-label={`Screenshot ${i + 1}: ${copyOf(project, s.id, locale).title.replace(/\n/g, " ") || layoutById(s.layout).name}`}
                className={cn(
                  "relative block overflow-hidden rounded-[14px] outline-offset-[5px] transition-[outline-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-accent",
                  "shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-24px_rgb(0_0_0/0.35)] ring-1 ring-[var(--line)]",
                  on ? "outline-2 outline-foreground" : "outline-2 outline-transparent hover:outline-[var(--line-strong)]",
                  over === s.id && "outline-accent",
                )}
              >
                <ShotCanvas project={project} index={i} device={device} locale={locale} width={shotW} imageFor={imageFor} pictureFor={pictureFor} guides onHits={(list, k) => noteHits(s.id, list, k)} />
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
              {/* The shot's own tools, on hover or when it is the selected one. */}
              <div className={cn("absolute top-2 right-2 flex items-center gap-0.5 rounded-[13px] max-md:hidden bg-surface-3 p-[3px] opacity-0 shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)] transition-opacity group-hover/shot:opacity-100 focus-within:opacity-100", on && "opacity-100")}>
                {[
                  { label: "Move left", icon: Icon.left, run: () => studio.move(s.id, i - 1), off: i === 0 },
                  { label: "Move right", icon: Icon.right, run: () => studio.move(s.id, i + 1), off: i === project.shots.length - 1 },
                  { label: "Duplicate", icon: Icon.copy, run: () => studio.duplicate(s.id), off: project.shots.length >= MAX_SHOTS },
                  { label: "Delete", icon: Icon.trash, run: () => studio.remove(s.id), off: project.shots.length <= 1 },
                ].map((b) => (
                  <button key={b.label} type="button" aria-label={b.label} title={b.label} disabled={b.off} onClick={b.run} className="grid size-7 place-items-center rounded-[10.5px] text-muted transition-colors hover:bg-surface hover:text-foreground disabled:pointer-events-none disabled:opacity-30">
                    {b.icon}
                  </button>
                ))}
              </div>
              {/* The strip under a shot is its handle: the shot is picked up here to reorder, never by its picture. */}
              <div
                draggable
                title="Drag to reorder"
                onDragStart={(e) => {
                  dragging.current = s.id;
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/x-shot", s.id);
                  const whole = e.currentTarget.parentElement;
                  if (whole) e.dataTransfer.setDragImage(whole, e.nativeEvent.offsetX, whole.offsetHeight - labelH + e.nativeEvent.offsetY);
                }}
                onDragEnd={() => {
                  dragging.current = null;
                  setOver(null);
                }}
                className="flex cursor-grab items-center justify-between gap-2 px-1 pt-2.5 text-[12.5px] select-none active:cursor-grabbing"
                style={{ height: labelH, width: shotW }}
              >
                <span className={cn("tabular-nums", on ? "text-foreground" : "text-subtle")}>{String(i + 1).padStart(2, "0")}</span>
                <span className="truncate text-subtle">{layoutById(s.layout).name}</span>
              </div>
            </li>
          );
        })}
        {project.shots.length < MAX_SHOTS ? (
          <li className="flex flex-none flex-col">
            <button
              type="button"
              onClick={() => studio.addShot()}
              className="group grid place-items-center rounded-[14px] border border-dashed border-[var(--line-strong)] text-muted transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
              style={{ width: Math.round(shotW * 0.5), height: Math.round(shotW / aspect) }}
            >
              <span className="flex flex-col items-center gap-2 text-[13px]">
                <span className="grid size-10 place-items-center rounded-[17px] bg-surface-2 ring-1 ring-[var(--line)]">{Icon.plus}</span>
                Add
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
