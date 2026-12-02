import type { CSSProperties, ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { bar, toolGrid, toolPanel, toolStage } from "@/components/create/tool-ui";
import { cn } from "@/lib/cn";

/** The panel's rail, as panel.tsx draws it: the same glyphs and words, the Mark tab open. */
const RAIL: Array<{ label: string; icon: DuoName }> = [
  { label: "Mark", icon: "pen-nib" },
  { label: "Arrange", icon: "stack" },
  { label: "Glass", icon: "drop" },
  { label: "Looks", icon: "swatches" },
  { label: "Modes", icon: "moon-stars" },
  { label: "Family", icon: "cards-three" },
];

const ARRANGEMENTS = ["Centered", "Offset pair", "Stack of three", "Lens", "Petals", "Plate", "Corner badge"];
const LOOKS = ["Frosted", "Clear stack", "Lens", "Petals", "Ink", "Chromatic", "Solid classic", "Monochrome"];
const RENDITIONS = ["Default", "Dark", "Clear", "Clear dark", "Tinted", "Tinted dark"];

function Sk({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn("sk", className)} style={style} />;
}

function Section({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-0">
      <div className="mb-2.5 flex h-5 items-center justify-between gap-3 px-1">
        {typeof label === "string" ? <h2 className="text-[13px] font-medium text-foreground/55">{label}</h2> : label}
      </div>
      {children}
    </section>
  );
}

/**
 * The studio as the server draws it, while the live one loads: the same frame, with the panel's
 * rail and the Mark tab's sections where they will be, and the canvas's bars, icon and rendition
 * strip. It also says what the studio does in words, for crawlers and readers without JavaScript.
 * Nothing here is interactive.
 */
export function IconStudioShell() {
  return (
    <div aria-busy="true" className={toolGrid}>
      <div className={toolStage}>
        <div aria-hidden className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
          <div className={cn(bar, "gap-2 px-1.5")}>
            <Sk className="size-9 rounded-[15px]" />
            <Sk className="h-3.5 w-[120px] rounded-full @max-[1100px]:w-[80px]" />
            <span className="mx-0.5 h-5 w-px bg-[var(--line)]" />
            <Sk className="mr-1 h-3.5 w-9 rounded-full" />
          </div>
          <div className="mx-auto flex items-center gap-3 @max-[960px]:hidden">
            <div className={cn(bar, "gap-1 p-1.5")}>
              <Sk className="h-full w-[76px] rounded-[15px]" />
              <div className="w-[84px]" />
              <div className="w-[108px]" />
              <div className="w-[58px]" />
            </div>
          </div>
          <div className={cn(bar, "ml-auto gap-1 px-1.5")}>
            <Sk className="size-9 rounded-[15px] opacity-60" />
            <Sk className="size-9 rounded-[15px] opacity-60 @max-[900px]:hidden" />
            <span className="mx-1 h-5 w-px bg-[var(--line)]" />
            <Sk className="h-9 w-[72px] rounded-[15px]" />
            <div className="ml-1 h-9 w-[92px] rounded-[15px] bg-foreground/60" />
          </div>
        </div>
        {/* The icon, then its six renditions. */}
        <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center px-6 pt-[136px] pb-[76px] @min-[992px]/stage:pt-[84px]">
          <div className="sk sk-ink aspect-square w-[min(440px,calc(100cqw-80px),calc(100cqh-290px))] rounded-[22.37%]" />
          <div className="mt-7 flex gap-1.5">
            {RENDITIONS.map((r) => (
              <div key={r} className="flex w-[68px] flex-col items-center gap-1.5 px-1 pt-2 pb-1.5 max-sm:w-[52px]">
                <Sk className="size-11 rounded-[22.37%] max-sm:size-9" />
                <Sk className="h-2 w-9 rounded-full opacity-60" />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-4 bottom-4 flex items-end justify-between">
          <div className={cn(bar, "gap-1 p-1.5")}>
            <Sk className="h-full w-[96px] rounded-[15px]" />
            <div className="w-[150px] max-md:w-[80px]" />
          </div>
          <div className={cn(bar, "px-3.5")}><Sk className="h-3 w-[86px] rounded-full" /></div>
        </div>
      </div>
      <aside className={`${toolPanel} overflow-hidden`}>
        <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
          <span className="flex-none [&_img]:size-[22px]"><LogoMark /></span>
          <h1 className="min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-[-0.03em]">App Icon Studio</h1>
          <Sk className="h-5 w-10 rounded-[8.5px]" />
        </div>
        <div aria-hidden className="flex min-h-0 flex-1 max-lg:flex-col">
          <div className="flex flex-none gap-1 px-3 pb-3 max-lg:overflow-hidden lg:w-[76px] lg:flex-col lg:border-r lg:border-[var(--line)] lg:px-0 lg:pt-1">
            {RAIL.map((t, i) => (
              <div key={t.label} className={cn("relative flex flex-none flex-col items-center gap-2 py-3 text-[11px] leading-none max-lg:min-w-[64px]", i === 0 ? "duo-on font-medium text-foreground" : "text-subtle opacity-70")}>
                {i === 0 ? <span className="absolute rounded-full bg-foreground max-lg:bottom-0 max-lg:left-1/2 max-lg:h-[3px] max-lg:w-6 max-lg:-translate-x-1/2 lg:top-1/2 lg:-right-px lg:h-7 lg:w-[3px] lg:-translate-y-1/2 lg:rounded-r-none" /> : null}
                <DuoIcon name={t.icon} className="size-[22px]" />
                {t.label}
              </div>
            ))}
          </div>
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden px-4 pb-5 lg:pt-1">
            <Section label={<><Sk className="h-3 w-[64px] rounded-full" /><Sk className="h-2.5 w-[72px] rounded-full opacity-70" /></>}>
              <div className="flex items-center gap-3 rounded-[18px] bg-surface p-2">
                <Sk className="size-[58px] flex-none rounded-[14px] bg-surface-2 ring-1 ring-[var(--line)]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="h-3 w-[52%] rounded-full bg-foreground/[.08]" />
                  <span className="h-2.5 w-[86%] rounded-full bg-foreground/[.05]" />
                </div>
              </div>
            </Section>
            <Section label="Monogram">
              <div className="flex gap-1.5"><Sk className="h-9 w-[72px] rounded-[15px]" /><Sk className="h-9 flex-1 rounded-[15px]" /></div>
              <Sk className="mt-1.5 h-9 rounded-[15px]" />
            </Section>
            <Section label="Scenes">
              <div className="grid grid-cols-4 gap-1.5">{Array.from({ length: 12 }, (_, i) => <Sk key={i} className="aspect-square rounded-[15px]" />)}</div>
            </Section>
            <Section label="Glyphs">
              <Sk className="h-9 rounded-[15px]" />
              <div className="mt-2.5 grid grid-cols-6 gap-1">{Array.from({ length: 24 }, (_, i) => <Sk key={i} className="aspect-square rounded-[15px]" />)}</div>
            </Section>
          </div>
        </div>
        <section className="sr-only">
          <p>Make a Liquid Glass app icon in your browser: bring a logo, pick a glyph or type a monogram, place it on Apple's grid with an arrangement, dress it in a glass look, check it in every appearance and on a Home Screen, and export an Icon Composer file for Xcode. Free to try, with a free 1024 px PNG; Xcode files come with Pro or the App Icon Studio add-on. Nothing is uploaded.</p>
          <h2>Arrangements</h2>
          <ul>{ARRANGEMENTS.map((a) => <li key={a}>{a}</li>)}</ul>
          <h2>Looks</h2>
          <ul>{LOOKS.map((l) => <li key={l}>{l}</li>)}</ul>
          <h2>Appearances previewed</h2>
          <ul>{RENDITIONS.map((r) => <li key={r}>{r}</li>)}</ul>
          <h2>Exports</h2>
          <ul>
            <li>AppIcon.icon for Icon Composer and Xcode 26 or later, with Default, Dark and Mono (Clear and Tinted) annotations</li>
            <li>AppIcon.icon with the studio's effects baked into image layers</li>
            <li>AppIcon.appiconset: Default, Dark and Tinted PNGs at 1024 × 1024, no alpha channel</li>
            <li>Alternate icon families with a SwiftUI picker</li>
            <li>A 1024 × 1024 PNG for App Store Connect, free</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
