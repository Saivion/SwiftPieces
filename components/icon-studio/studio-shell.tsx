import type { CSSProperties, ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { bar, toolGrid, toolPanel, toolStage } from "@/components/create/tool-ui";
import { cn } from "@/lib/cn";

/** The panel's rail, as panel.tsx draws it: the same glyphs and words, the Mark tab open. */
const RAIL: Array<{ label: string; icon: DuoName }> = [
  { label: "Mark", icon: "pen-nib" },
  { label: "Style", icon: "swatches" },
  { label: "Colour", icon: "palette" },
];
const STYLES = ["Bold", "Soft", "Night", "Plate", "Disc", "Echo", "Clear", "Duo", "Stack", "Pop", "Tilt", "Halo"];
const APPEARANCES = ["Light", "Dark", "Clear", "Tinted"];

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
 * rail and the Mark tab's sections where they will be, and the stage's bars and icon. It
 * also says what the studio does in words, for crawlers and readers without JavaScript. Nothing here
 * is interactive.
 */
export function IconStudioShell() {
  return (
    <div aria-busy="true" className={toolGrid}>
      <div className={toolStage}>
        <div aria-hidden className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
          <div className={cn(bar, "gap-2 px-1.5")}>
            <Sk className="size-9 rounded-[15px]" />
            <Sk className="mr-2 h-3.5 w-[120px] rounded-full @max-[900px]:w-[64px]" />
          </div>
          <div className="mx-auto flex items-center @max-[720px]:hidden">
            <div className={cn(bar, "gap-1 p-1.5")}>
              <Sk className="h-full w-[58px] rounded-[15px]" />
              <div className="w-[112px]" />
            </div>
          </div>
          <div className={cn(bar, "ml-auto gap-1 px-1.5")}>
            <Sk className="size-9 rounded-[15px] opacity-60" />
            <Sk className="size-9 rounded-[15px] opacity-60 @max-[560px]:hidden" />
            <span className="mx-1 h-5 w-px bg-[var(--line)]" />
            <Sk className="size-9 rounded-[15px]" />
            <div className="ml-1 h-9 w-[92px] rounded-[15px] bg-foreground/60" />
          </div>
        </div>
        <div aria-hidden className="absolute inset-0 grid place-items-center px-6 pt-[124px] pb-[84px] @min-[720px]/stage:pt-[84px]">
          <div className="sk sk-ink aspect-square w-[min(440px,calc(100cqw-48px),calc(100cqh-232px))] rounded-[22.37%]" />
        </div>
        <div aria-hidden className="absolute inset-x-4 bottom-4 flex justify-center">
          <div className={cn(bar, "gap-1 p-1.5")}>
            <Sk className="h-full w-[62px] rounded-[15px]" />
            <div className="w-[190px]" />
          </div>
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
            <Section label="Or a letter">
              <div className="flex gap-1.5"><Sk className="h-9 w-[72px] rounded-[15px]" /><Sk className="h-9 flex-1 rounded-[15px]" /></div>
            </Section>
            <Section label="Or a symbol">
              <Sk className="h-9 rounded-[15px]" />
              <div className="mt-2.5 grid grid-cols-5 gap-1">{Array.from({ length: 30 }, (_, i) => <Sk key={i} className="aspect-square rounded-[15px]" />)}</div>
            </Section>
          </div>
        </div>
        <section className="sr-only">
          <p>Turn your logo into a Liquid Glass app icon in your browser: add your logo, a letter or a symbol; pick one of twelve finished styles and a colour; then check it in Light, Dark, Clear and Tinted on a Home Screen and export it for Xcode. Free to try, with a free 1024 px PNG; Xcode files come with Pro or the App Icon Studio add-on. Nothing is uploaded.</p>
          <h2>Styles</h2>
          <ul>{STYLES.map((l) => <li key={l}>{l}</li>)}</ul>
          <h2>Appearances previewed</h2>
          <ul>{APPEARANCES.map((r) => <li key={r}>{r}</li>)}</ul>
          <h2>Exports</h2>
          <ul>
            <li>AppIcon.icon for Icon Composer and Xcode 26 or later, with Default, Dark and Mono (Clear and Tinted) annotations</li>
            <li>AppIcon.appiconset: Default, Dark and Tinted PNGs at 1024 × 1024, no alpha channel</li>
            <li>Every appearance as a PNG, for your site and store page</li>
            <li>A 1024 × 1024 PNG for App Store Connect, free</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
