import { Arrow, Button } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { proPlans } from "@/lib/pro-catalog";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";
import { ICON_STUDIO_PUBLIC } from "@/lib/icon-studio/release";

/** The creative tools as Pro lists them (SwiftPiecesPro lib/product.ts `tools` and `comingTools`). */
const LIVE = [
  { id: "studio", name: "Screenshot Studio", href: "/create/screenshots" },
  { id: "playground", name: "Playground", href: "/playground" },
  ...(ICON_STUDIO_PUBLIC ? [{ id: "iconstudio", name: "App Icon Studio", href: "/create/app-icons" }] : []),
];
const COMING = [
  ...(ICON_STUDIO_PUBLIC ? [] : [{ id: "iconstudio", name: "App Icon Studio" }]),
  { id: "shaders", name: "Shader Lab" },
  { id: "motion", name: "Motion Lab" },
];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** Each tool's glyph, as /create draws it. */
const GLYPH: Record<string, React.ReactNode> = {
  studio: <><rect x="4" y="3" width="7" height="18" rx="2" /><path d="M13 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5z" /><path d="M6.5 6.5h2M15.5 6.5h2" /></>,
  playground: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M10 9l5 3-5 3z" /></>,
  shaders: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" opacity=".35" /></>,
  motion: <path d="M3 18c3 0 4-12 7-12s3 9 5 9 2-4 3-4 2 2 3 2" />,
  iconstudio: <><rect x="4" y="4" width="16" height="16" rx="5" /><path d="M12 8.5v7M8.5 12h7" /></>,
};

/** Spine heights, a little uneven like books on a shelf, and the live spines' marigold paper. */
const HEIGHTS = [210, 190, 200, 180, 196];
const PAPER = ["#fff3b8", "#ffd8a0", "#ffe6ac"];
const COUNT = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];

/** The shelf: live tools in marigold paper with their price, the tools on the way as empty dashed slots. */
export function Shelf() {
  const spines = [...LIVE.map((t) => ({ ...t, live: true })), ...COMING.map((t) => ({ ...t, live: false, href: undefined }))];
  return (
    <ul aria-label="Creative tools: live and on the way" className="flex items-end gap-1.5 border-b-[6px] border-[var(--line)] sm:gap-2.5">
      {spines.map((t, i) => {
        const body = (
          <>
            {/* Not out yet: glyph and name are blurred like the /create tiles; "Soon" stays sharp. */}
            <svg aria-hidden viewBox="0 0 24 24" className={cn("size-[22px]", !t.live && "blur-[4px]")} {...stroke}>{GLYPH[t.id]}</svg>
            <span aria-hidden={!t.live || undefined} className={cn("rotate-180 text-[13.5px] whitespace-nowrap [writing-mode:vertical-rl]", !t.live && "blur-[5px] select-none")}>{t.name}</span>
            {!t.live && <span className="sr-only">Unreleased tool</span>}
            <span className="text-[11px] font-medium">{t.live ? `$${proPlans.tool}` : "Soon"}</span>
          </>
        );
        const cls = cn("flex w-[50px] flex-none flex-col items-center justify-between rounded-t-[16px] rounded-b-[4px] py-3.5 sm:w-[88px]", t.live ? "font-medium text-[#141414] transition-transform duration-300 hover:-translate-y-1.5" : "border-[1.5px] border-b-0 border-dashed border-[var(--line-strong)] font-medium text-subtle");
        return (
          <li key={t.id} style={{ height: HEIGHTS[i % HEIGHTS.length] }} className="flex">
            {t.live ? <a href={t.href} className={cls} style={{ background: PAPER[i % PAPER.length] }} aria-label={`${t.name}, $${proPlans.tool} add-on: open it`}>{body}</a> : <span className={cls}>{body}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The Create suite under the plans, as Pro's pricing shows it (SwiftPiecesPro components/blocks/create-tools.tsx,
 * "Shelf of spines"): Pro includes every creative tool; anyone else unlocks one for $29, or every tool, the
 * empty slots too, for the Creative Suite at today's price, which rises as tools land. Checkout happens on
 * Pro, so each button opens Pro's pricing at its Create band.
 */
export function CreateTools({ className }: { className?: string }) {
  const all = LIVE.length + COMING.length;
  return (
    <div id="create" className={cn("glass grid scroll-mt-24 items-center gap-x-10 gap-y-6 rounded-[22px] p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_260px]", className)}>
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[18px] leading-tight font-medium tracking-[-0.015em]">Creative Suite<ProBadge tone="addon" size="sm" label="Add-on" /></p>
        <p className="mt-2 max-w-[560px] text-[14px] leading-5 text-muted">
          Every creative tool, now and later. Pro, Pro and Games, and Team include them all. On its own, a tool is ${proPlans.tool}, once, for life. Every tool is free to try here. Exporting from Screenshot Studio comes with its add-on, the suite or Pro.
        </p>
        <ul aria-label="Creative tools: live and on the way" className="mt-4 flex flex-wrap gap-2">
          {LIVE.map((t) => <li key={t.id}><a href={t.href} className="chip transition-colors hover:text-foreground">{t.name} · ${proPlans.tool}</a></li>)}
          {/* Not out yet: the name is blurred as on Pro's suite card; "Soon" stays sharp. */}
          {COMING.map((t) => (
            <li key={t.id} className="flex items-center"><span className="chip-outline gap-1.5 text-subtle"><span className="sr-only">Unreleased tool, </span><span aria-hidden className="blur-[4px] select-none">{t.name}</span>Soon</span></li>
          ))}
        </ul>
      </div>
      <div>
        <p className="flex items-baseline gap-2">
          <span className="text-[34px] leading-none font-normal tracking-[-0.03em] tabular-nums">${proPlans.suite}</span>
          <span className="text-[14px] text-subtle tabular-nums line-through decoration-1">${proPlans.suiteFull}</span>
        </p>
        <p className="mt-2 text-[13px] leading-5 text-subtle">Today&apos;s price for all {COUNT[all] ?? all}. It rises as each tool lands; yours never does. Own one already? ${proPlans.suite - proPlans.tool} for you.</p>
        <Button href={pro.create} size="md" className="mt-4 w-full">Get the suite <Arrow /></Button>
      </div>
    </div>
  );
}
