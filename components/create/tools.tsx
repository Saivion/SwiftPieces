import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { NewBadge } from "@/components/ui/new-badge";
import { SectionIcon } from "@/components/docs/section-icons";
import { display } from "@/components/landing/type";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

/*
 * Create: the tools you use in the browser, on one screen. The title holds the left column; every
 * tool is a tile on the right, the landing's tray and panel, its name in a pill over a hairline
 * drawing of what the tool makes. Open tools wear an ink pill; the newest wears the Pro badge's
 * ember foil; tools still on the way wear a dashed one.
 */

type Status = "live" | "beta" | "new" | "soon";
export type Tool = { id: string; name: string; status: Status; line: string; href?: string; icon: ReactNode };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Ico = ({ children }: { children: ReactNode }) => <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" {...stroke}>{children}</svg>;

export const SCREENSHOTS_PATH = "/create/screenshots";

export const tools: Tool[] = [
  { id: "screenshots", name: "Screenshot Studio", status: "new", href: SCREENSHOTS_PATH, line: "Frame your screens into App Store sets and export every size Apple asks for.", icon: <Ico><rect x="4" y="3" width="7" height="18" rx="2" /><rect x="13" y="3" width="7" height="18" rx="2" /><path d="M6.5 6.5h2M15.5 6.5h2" /></Ico> },
  { id: "playground", name: "Playground", status: "beta", href: "/apps", line: "Remix real App Store screens as SwiftUI, live in the browser.", icon: <SectionIcon kind="playground" tone="text-current" /> },
  { id: "styles", name: "Styles", status: "live", href: "/styles", line: "Pick fonts, colours and corners once and every screen follows.", icon: <SectionIcon kind="style" tone="text-current" /> },
  { id: "icons", name: "App Icons", status: "soon", line: "A one-off app icon made by hand, by TinyPersonas.", icon: <SectionIcon kind="appicon" tone="text-current" /> },
  { id: "shaders", name: "Shader Lab", status: "soon", line: "Tune SwiftUI Metal shaders on a live phone and copy the function.", icon: <Ico><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" opacity=".35" /></Ico> },
  { id: "iconstudio", name: "App Icon Studio", status: "soon", line: "Design your app icon in the browser and export every size Xcode asks for.", icon: <Ico><rect x="4" y="4" width="16" height="16" rx="5" /><path d="M12 8.5v7M8.5 12h7" /></Ico> },
  { id: "springs", name: "Motion Lab", status: "soon", line: "Shape springs and transitions by feel, then copy one line of Swift.", icon: <Ico><path d="M3 18c3 0 4-12 7-12s3 9 5 9 2-4 3-4 2 2 3 2" /></Ico> },
];
const by = (id: string) => tools.find((t) => t.id === id)!;

const tag: Record<Status, ReactNode> = {
  live: null,
  beta: <NewBadge>Beta</NewBadge>,
  new: <NewBadge />,
  soon: <span className="inline-flex h-5 items-center rounded-[8.5px] border border-[var(--line-strong)] px-2 text-[11px] font-medium whitespace-nowrap text-subtle">Soon</span>,
};

/* ---------- the drawing behind each pill ---------- */

const motif = "absolute inset-0 size-full text-[color:var(--line-strong)]";
function Motif({ id }: { id: string }) {
  const p = { ...stroke, strokeWidth: 1 };
  const box = { className: motif, viewBox: "0 0 400 220", preserveAspectRatio: "xMidYMid slice", "aria-hidden": true } as const;
  switch (id) {
    case "playground":
      return <svg {...box} {...p}>{[-1, 0, 1].map((i) => <rect key={i} x={170 + i * 92} y={22 + Math.abs(i) * 18} width="64" height="138" rx="12" transform={`rotate(${i * 8} ${202 + i * 92} 110)`} />)}<path d="M0 196h400" strokeDasharray="2 5" /></svg>;
    case "screenshots":
      return <svg {...box} {...p}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><rect x={-24 + i * 66} y="18" width="54" height="184" rx="9" /><path d={`M${-16 + i * 66} 34h30M${-16 + i * 66} 42h20`} /></g>)}</svg>;
    case "styles":
      return <svg {...box} {...p}>{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={170 - i * 26} y={80 - i * 16} width={60 + i * 52} height={60 + i * 32} rx={10 + i * 10} />)}</svg>;
    case "icons":
      return <svg {...box} {...p}>{Array.from({ length: 24 }, (_, k) => <rect key={k} x={14 + (k % 8) * 48} y={20 + Math.floor(k / 8) * 64} width="38" height="38" rx="11" />)}</svg>;
    case "shaders":
      return <svg {...box} fill="currentColor">{Array.from({ length: 22 * 12 }, (_, k) => { const x = 10 + (k % 22) * 18; const y = 10 + Math.floor(k / 22) * 18; const d = Math.hypot(x - 200, (y - 110) * 1.4); return <circle key={k} cx={x} cy={y} r={Math.max(0.6, 3.6 - d / 40).toFixed(2)} />; })}</svg>;
    case "springs":
      return <svg {...box} {...p}><path d="M0 170C60 170 80 40 140 40s70 110 110 110 50-60 80-60 40 30 70 30" /><path d="M0 110h400" strokeDasharray="2 5" />{[[60, 128], [140, 40], [250, 150], [330, 92]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" />)}</svg>;
    case "iconstudio":
      return <svg {...box} {...p}>{[28, 48, 80, 48, 28].map((s, i, a) => { const x = 56 + a.slice(0, i).reduce((m, n) => m + n + 14, 0); return <rect key={i} x={x} y={110 - s / 2} width={s} height={s} rx={s * 0.24} />; })}<path d="M0 196h400" strokeDasharray="2 5" /></svg>;
  }
  return null;
}

/** A tool's name as a pill, corners about 42% of its height. */
function Pill({ t, big }: { t: Tool; big?: boolean }) {
  const h = big ? "h-[56px] text-[18px]" : "h-[48px] text-[16px]";
  const tile = big ? "size-10 rounded-[17px]" : "size-9 rounded-[15px]";
  if (t.status === "new")
    return (
      <span className={cn("pro-badge relative inline-flex items-center gap-3 rounded-[22px] pr-5 pl-2 font-medium whitespace-nowrap", h)}>
        <span className={cn("grid place-items-center bg-[#fff]/20 text-[#fff]", tile)}>{t.icon}</span>
        {t.name}
      </span>
    );
  if (t.status === "soon")
    return (
      <span className={cn("relative inline-flex items-center gap-3 rounded-[20px] border border-dashed border-[var(--line-strong)] bg-surface-2 pr-5 pl-2 font-medium whitespace-nowrap text-muted", h)}>
        <span className={cn("grid place-items-center bg-surface text-muted", tile)}>{t.icon}</span>
        {t.name}
      </span>
    );
  return (
    <span className={cn("relative inline-flex items-center gap-3 rounded-[20px] bg-foreground pr-5 pl-2 font-medium whitespace-nowrap text-background shadow-[0_10px_24px_-14px_rgb(0_0_0/0.6)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-[1.04]", h)}>
      <span className={cn("grid place-items-center bg-[color-mix(in_srgb,var(--background)_16%,transparent)]", tile)}>{t.icon}</span>
      {t.name}
    </span>
  );
}

function OpenMark() {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-foreground">
      Open
      <svg aria-hidden viewBox="0 0 16 16" className="size-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" {...stroke} strokeWidth={1.8}><path d="M5.5 10.5l5-5M6.5 5.5h4v4" /></svg>
    </span>
  );
}

function Tile({ t, big, className, panel }: { t: Tool; big?: boolean; className?: string; panel: string }) {
  const body = (
    <>
      <div className={cn("panel grid flex-auto place-items-center", panel)}>
        {t.status === "soon" ? (
          /* Not out yet: the art is blurred so it reads as a preview; name, badge and line stay sharp. */
          <div aria-hidden className="absolute inset-0 grid scale-[1.06] place-items-center blur-[6px] select-none">
            <Motif id={t.id} />
            <Pill t={t} big={big} />
          </div>
        ) : (
          <>
            <Motif id={t.id} />
            {t.status === "new" ? <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(60%_80%_at_50%_100%,rgb(242_54_28/0.10),transparent)]" /> : null}
            <Pill t={t} big={big} />
          </>
        )}
      </div>
      <div className="px-3.5 pt-3 pb-2.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.01em] whitespace-nowrap text-foreground">{t.status === "soon" ? <><span aria-hidden className="blur-[5px] select-none">{t.name}</span><span className="sr-only">Unreleased tool</span></> : t.name}{tag[t.status]}</h2>
          {t.href ? <OpenMark /> : null}
        </div>
        <p aria-hidden={t.status === "soon" || undefined} className={cn("mt-1 text-[13.5px] leading-[21px] text-muted sm:line-clamp-1", t.status === "soon" && "blur-[4px] select-none")}>{t.line}</p>
      </div>
    </>
  );
  const cls = cn("tray group flex flex-col", className);
  if (!t.href) return <div className={cls}>{body}</div>;
  return t.href.startsWith("http") ? <a href={t.href} className={cls}>{body}</a> : <Link href={t.href} className={cls}>{body}</Link>;
}

/** The last tile: a dashed outline asking what to build next. */
function Suggest({ panel }: { panel: string }) {
  return (
    <a href={`${site.github}/issues/new?title=${encodeURIComponent("Tool idea: ")}`} className="group flex flex-col rounded-[30px] border border-dashed border-[var(--line-strong)] p-2 transition-colors hover:border-foreground/40">
      <div className={cn("grid flex-auto place-items-center rounded-[23px]", panel)}>
        <span className="inline-flex h-[48px] items-center gap-2 rounded-[20px] border border-[var(--line-strong)] px-5 text-[15px] font-medium whitespace-nowrap text-muted transition-colors group-hover:text-foreground">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" {...stroke}><path d="M8 3v10M3 8h10" /></svg>Suggest a tool
        </span>
      </div>
      <div className="px-3.5 pt-3 pb-2.5">
        <h2 className="text-[16px] font-medium tracking-[-0.01em]">What should we make?</h2>
        <p className="mt-1 text-[13.5px] leading-[21px] text-muted">Tell us the tool you wish you had.</p>
      </div>
    </a>
  );
}

export function CreateTools() {
  // One screen from lg up: three rows of tiles share the window under the bar.
  const row = "h-[150px] lg:h-[clamp(72px,calc((100svh-var(--nav-h)-var(--promo-h,0px)-408px)/3),176px)]";
  return (
    <section className="pt-8 pb-10 lg:pt-12 lg:pb-12">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div className="flex flex-col items-start lg:sticky lg:top-[calc(var(--nav-h)+48px)] lg:self-start">
            <span className="inline-flex h-[34px] items-center gap-2.5 rounded-[14.3px] border border-[var(--line)] bg-surface pr-3.5 pl-3 text-[13px] font-medium text-foreground">
              <span className="relative flex size-[7px]">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-50" data-motion />
                <span className="relative inline-flex size-[7px] rounded-full bg-accent shadow-[0_0_0_3px_rgb(255_0_0/0.2)]" />
              </span>
              Create
              <span aria-hidden className="h-3 w-px bg-[var(--line-strong)]" />
              <span className="text-muted">Tools for SwiftUI apps</span>
            </span>
            <h1 className={cn(display, "mt-5")}>
              Make your app look its best. <span className="text-muted">Creative tools for SwiftUI apps, from remixing screens to shipping App Store shots.</span>
            </h1>
            {/* The title's line under it (2026-12-01, Saivion): what the tools are and how you get them. */}
            <p className="mt-5 max-w-[340px] text-[15px] leading-[24px] text-pretty text-muted">
              Each tool runs in your browser and hands back SwiftUI code or App Store-ready files. Pro includes every tool, now and later.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Tile t={by("screenshots")} big panel={row} className="sm:col-span-2" />
            {["playground", "styles", "icons", "shaders", "iconstudio", "springs"].map((id) => <Tile key={id} t={by(id)} panel={row} />)}
            <Suggest panel={row} />
          </div>
        </div>
      </Container>
    </section>
  );
}
