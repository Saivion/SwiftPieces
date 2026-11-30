"use client";
import { NewBadge } from "@/components/ui/new-badge";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { RegistryIndexEntry } from "@/lib/registry-schema";
import { PreviewFrame } from "@/components/previews/frame";
import { PiecePreview } from "@/components/previews";
import { RevealGroup, RevealItem } from "@/components/effects/reveal";
import { piecePath } from "@/lib/registry-paths";
import { cn } from "@/lib/cn";
import { categoryTitle } from "@/lib/categories";
import { isLocked } from "@/lib/advent";

/**
 * Tile shapes for the masonry grid, none wider than the 4:3 stage the pieces are drawn on. A piece
 * keeps its shape across filters and pages because it is picked from its name. In the single phone
 * column every tile is 4:3, since there is nothing to stagger against.
 */
const SHAPES = [
  { aspect: "aspect-[4/3]", ratio: 4 / 3 },
  { aspect: "aspect-[4/3] sm:aspect-square", ratio: 1 },
  { aspect: "aspect-[4/3] sm:aspect-[4/5]", ratio: 4 / 5 },
  { aspect: "aspect-[4/3] sm:aspect-[3/4]", ratio: 3 / 4 },
] as const;
const SHAPE_MIX = [0, 0, 1, 1, 2, 3];

/** Glass pieces paint their own wallpaper edge to edge on the 4:3 stage, so they keep it exactly. */
function shapeOf({ name, category }: RegistryIndexEntry) {
  if (category === "glass") return SHAPES[0];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return SHAPES[SHAPE_MIX[h % SHAPE_MIX.length]];
}

type Spot = { left: number; top: number; width: number };

/**
 * A card's chrome around its preview, in px, so masonry can place cards without measuring them: the
 * tray's padding on every side (`p-1.5`) and the caption row under the preview (`h-10`).
 */
const TRAY_PAD = 6;
const CAPTION = 40;

/**
 * Lays tiles out as masonry: each one drops into the shortest column. Heights come from the known
 * shapes plus the fixed card chrome, so nothing is measured but the container. The column count and
 * gap are read from the grid's own responsive classes, so the breakpoints live in one place. Until
 * this runs (server render, first paint) the same tiles sit in that plain grid, so there is never an
 * empty frame.
 */
function useMasonry(ratios: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ height: number; spots: Spot[] } | null>(null);
  const key = ratios.join();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = "";
    const place = () => {
      const css = getComputedStyle(el);
      const cols = Math.max(1, css.gridTemplateColumns.split(" ").filter(Boolean).length);
      const gap = parseFloat(css.columnGap) || 0;
      const width = el.clientWidth;
      const sig = `${cols}:${width}`;
      if (sig === last) return;
      last = sig;
      const colW = (width - gap * (cols - 1)) / cols;
      const heights = new Array<number>(cols).fill(0);
      const spots = ratios.map((r) => {
        const c = heights.indexOf(Math.min(...heights));
        const spot = { left: c * (colW + gap), top: heights[c], width: colW };
        heights[c] += (colW - TRAY_PAD * 2) / (cols === 1 ? SHAPES[0].ratio : r) + TRAY_PAD * 2 + CAPTION + gap;
        return spot;
      });
      setLayout({ height: Math.max(0, Math.max(...heights) - gap), spots });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
    // `key` stands in for `ratios`, which is a new array on every render.
  }, [key]);
  return { ref, layout };
}

/**
 * One card (Graphite's library card): the live preview on a panel inset in a tray, the name under it
 * with the New badge, or the category, on the right. The whole card is the link and lifts to the
 * raised surface on hover.
 */
export function ComponentCard({ item, style }: { item: RegistryIndexEntry; style?: CSSProperties }) {
  const shape = shapeOf(item);
  // Backgrounds are full-bleed and fill any shape; a 4:3 tile is already the stage's own shape.
  const fill = item.category === "backgrounds" || shape === SHAPES[0];
  return (
    <RevealItem style={style}>
      <Link href={piecePath(item)} className="group relative block rounded-[26px] bg-surface p-1.5 transition-colors duration-200 hover:bg-surface-3">
        <PreviewFrame aspect={shape.aspect} tone={item.category === "backgrounds" ? "black" : "dark"}>
          {fill ? (
            <PiecePreview name={item.name} />
          ) : (
            // Pieces are composed on a 4:3 stage, so they keep one, centred in the tile on the same ground.
            <div className="absolute inset-x-0 top-[calc(50%-37.5cqw)] aspect-[4/3] [container-type:size]">
              <PiecePreview name={item.name} />
            </div>
          )}
        </PreviewFrame>
        {/* A fixed-height caption (CAPTION above), so masonry knows every card's height without measuring. */}
        <span className="flex h-10 items-center justify-between gap-3 px-2.5 pt-1">
          <span className="truncate text-[14px] font-medium text-foreground">{item.title}</span>
          {item.isNew ? <NewBadge /> : <span className="shrink-0 text-[12.5px] text-subtle">{categoryTitle(item.category)}</span>}
        </span>
      </Link>
    </RevealItem>
  );
}

function CardGrid({ items, narrow, bleed }: { items: RegistryIndexEntry[]; narrow?: boolean; bleed?: boolean }) {
  const { ref, layout } = useMasonry(items.map((i) => shapeOf(i).ratio));
  return (
    <div
      ref={ref}
      className={cn(
        "relative grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3",
        !narrow && "xl:grid-cols-4",
        // Edge to edge, the page gets wider than the container, so the grid keeps adding columns.
        bleed && "2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7",
      )} style={layout ? { height: layout.height } : undefined}>
      {/* `contents` makes the tiles the grid's own items, so the reveal group adds no box of its own. */}
      <RevealGroup className="contents" stagger={0.04}>
        {items.map((item, i) => {
          const spot = layout?.spots[i];
          return <ComponentCard key={item.name} item={item} style={spot ? { position: "absolute", left: spot.left, top: spot.top, width: spot.width } : undefined} />;
        })}
      </RevealGroup>
    </div>
  );
}

/**
 * The shared pill both filter groups sit in: Graphite's segmented control, a tray-coloured pill with a
 * hairline. `scroll` lets the category group shrink and scroll; the edge fade appears only while there
 * is more to scroll to, so a pill that fits stays crisp.
 */
export function FilterPill({ children, scroll }: { children: ReactNode; scroll?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!scroll || !el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    el.addEventListener("scroll", check, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener("scroll", check); };
  }, [scroll]);
  return (
    <div
      ref={ref}
      className={cn(
        "flex items-center gap-0.5 rounded-[17px] border border-[var(--line)] bg-surface p-1",
        scroll ? "min-w-0 overflow-x-auto [scrollbar-width:none]" : "shrink-0",
        more && "[mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent)]",
      )}
    >
      {children}
    </div>
  );
}

/**
 * One filter. The active one lifts onto the panel colour in ink, like the navbar's pill items;
 * inactive filters share the muted ink. Graphite keeps red off controls, so All is no longer red;
 * an active New keeps the New badge's pink on its label (`tone="new"`), a small mark of what it is.
 */
export function FilterButton({ label, count, active, tone, onClick }: { label: string; count: number; active: boolean; tone?: "all" | "new"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors",
        active
          ? cn("bg-surface-2 shadow-[0_1px_2px_rgb(0_0_0/0.18)]", tone === "new" ? "text-[var(--new)]" : "text-foreground")
          : "text-muted hover:text-foreground",
      )}
    >
      {label}
      <span className={cn("text-[11.5px] tabular-nums", active ? "text-muted" : "text-subtle")}>{count}</span>
    </button>
  );
}

/**
 * The piece the new wave opens with, first on All and on the New tab; the rest of the wave keeps
 * registry order behind it. Once it is no longer new this does nothing, so it never needs undoing.
 */
const NEW_LEAD = "PictureHeadline";

/**
 * `narrow` caps the grid at three columns, for a docs column rather than the full page. `bleed` lets
 * the cards (only the cards) run past the page container to the window's edges, with a small gutter;
 * the filters stay inside the container.
 */
export function ShowcaseGrid({ items: source, filters = true, limit, narrow, bleed }: { items: RegistryIndexEntry[]; filters?: boolean; limit?: number; narrow?: boolean; bleed?: boolean }) {
  const [cat, setCat] = useState<string>("all");
  // Pieces behind an advent door that is still shut (lib/advent.ts). The page is prerendered with
  // them in, and public/advent-boot.js hides their cards before paint; once mounted they also leave
  // the masonry and the filter counts, or each hidden card would leave a card-sized hole in its column.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const items = useMemo(() => (now === null ? source : source.filter((i) => !isLocked(i.added, now))), [source, now]);
  const fresh = useMemo(() => items.filter((i) => i.isNew).sort((a, b) => Number(b.name === NEW_LEAD) - Number(a.name === NEW_LEAD)), [items]);
  // "New" sits right after "All" while anything is new; it disappears with the last badge.
  const cats = useMemo(() => ["all", ...(fresh.length ? ["new"] : []), ...Array.from(new Set(items.map((i) => i.category)))], [items, fresh]);
  const count = (c: string) => (c === "all" ? items.length : c === "new" ? fresh.length : items.filter((i) => i.category === c).length);
  // On All, the new wave leads the one grid (with its New badges), then everything else in registry order.
  const all = useMemo(() => [...fresh, ...items.filter((i) => !i.isNew)], [items, fresh]);
  const shown = useMemo(() => {
    const f = cat === "all" ? (filters ? all : items) : cat === "new" ? fresh : items.filter((i) => i.category === cat);
    return limit ? f.slice(0, limit) : f;
  }, [cat, items, all, fresh, filters, limit]);

  return (
    <div>
      {filters ? (
        // Two matching pills on one row: the broad views (All, New) on the left, the categories on the
        // right. Same height, padding, radius and states on both sides, so the row reads as one
        // balanced bar. The category pill scrolls inside itself (faded at its edge) when space is short.
        <div className="mb-10 flex items-center justify-between gap-3">
          <FilterPill>
            {cats.filter((c) => c === "all" || c === "new").map((c) => (
              <FilterButton key={c} active={cat === c} tone={c === "new" ? "new" : "all"} label={c === "new" ? "New" : "All"} count={count(c)} onClick={() => setCat(c)} />
            ))}
          </FilterPill>
          <FilterPill scroll>
            {cats.filter((c) => c !== "all" && c !== "new").map((c) => (
              <FilterButton key={c} active={cat === c} label={categoryTitle(c)} count={count(c)} onClick={() => setCat(c)} />
            ))}
          </FilterPill>
        </div>
      ) : null}
      {bleed ? (
        // Out of the container to the window's edges: 50% - 50vw is the container's distance from them.
        <div className="mx-[calc(50%-50vw)] px-4 sm:px-6">
          <CardGrid key={cat} items={shown} bleed />
        </div>
      ) : (
        <CardGrid key={cat} items={shown} narrow={narrow} />
      )}
    </div>
  );
}
