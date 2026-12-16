import type { CSSProperties, ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { DuoIcon, type DuoName } from "@/components/icons/duo";
import { bar, toolGrid, toolPanel, toolStage } from "@/components/create/tool-ui";
import { LAYOUTS, SIZES } from "@/lib/screenshots/model";
import { cn } from "@/lib/cn";

/** The panel's rail, as panel.tsx draws it: the same glyphs and words, the Shot tab open. */
const RAIL: Array<{ label: string; icon: DuoName }> = [
  { label: "Shot", icon: "device-mobile" },
  { label: "Pieces", icon: "shapes" },
  { label: "Type", icon: "text-aa" },
  { label: "Background", icon: "palette" },
  { label: "Languages", icon: "globe" },
];

/** A shot's width on the canvas, as canvas.tsx works it out for an iPhone portrait set: about a third of the stage, at most 760px tall. */
const SHOT_W = "min(calc((100cqw - 64px) / 3.25 - 20px), 349px)";

/** A placeholder in the tray colour, catching the shared sweep of light. */
function Sk({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn("sk", className)} style={style} />;
}

/** A section of the Shot tab as controls.tsx's Group lays it out: its name over its fields. */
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

/** A text field's name over its box, like TextArea. */
function Field({ label, h }: { label: string; h: number }) {
  return (
    <div>
      <span className="mb-1.5 block px-1 text-[12px] text-subtle">{label}</span>
      <Sk className="rounded-[15px]" style={{ height: h }} />
    </div>
  );
}

/**
 * The studio as the server draws it, while the live one loads: the same frame, with the panel's
 * rail and the Shot tab's sections where they will be, placeholders where the set's own values go,
 * and the canvas's bars and shots. It also says what the studio does in words for crawlers and
 * readers without JavaScript. Nothing here is interactive.
 */
export function StudioShell() {
  const portraitLayouts = LAYOUTS.filter((l) => !l.landscape).length;
  return (
    <div aria-busy="true" className={toolGrid}>
      <div className={toolStage}>
        {/* The canvas's header: name, device and view, then undo, save and export. */}
        <div aria-hidden className="@container absolute inset-x-4 top-4 z-10 flex items-center gap-3">
          <div className={cn(bar, "gap-2 px-1.5")}>
            <Sk className="size-9 rounded-[15px]" />
            <Sk className="h-3.5 w-[150px] rounded-full @max-[1100px]:w-[96px]" />
            <span className="mx-0.5 h-5 w-px bg-[var(--line)]" />
            <Sk className="mr-1 h-3.5 w-12 rounded-full" />
          </div>
          <div className="mx-auto flex items-center gap-3 @max-[960px]:hidden">
            <div className={cn(bar, "gap-1 p-1.5")}>
              <Sk className="h-full w-[84px] rounded-[15px] @max-[1180px]:w-9" />
              <div className="w-[60px] @max-[1180px]:w-9" />
              <span className="mx-0.5 h-5 w-px bg-[var(--line)]" />
              <Sk className="h-full w-9 rounded-[15px]" />
              <div className="w-9" />
            </div>
            <div className={cn(bar, "gap-1 p-1.5")}>
              <Sk className="h-full w-[76px] rounded-[15px]" />
              <div className="w-[88px]" />
              <div className="w-[52px]" />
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
        {/* The shots, each with its number and layout under it, then the new-shot slot, sized the way
            the canvas sizes them: never so wide that fewer than about three show. */}
        <div aria-hidden className="size-full overflow-hidden">
          <div className="mx-auto flex h-full w-max items-center gap-5 px-8 pt-[136px] pb-5 @min-[992px]/stage:pt-[84px]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-none flex-col" style={{ width: SHOT_W }}>
                <div className="sk sk-ink relative aspect-[1320/2868] max-h-[calc(100cqh-140px)] w-full overflow-hidden rounded-[14px]">
                  {/* A ghost of the starter layouts: headline over the device, then under it. */}
                  <div className={cn("absolute left-1/2 flex w-[62%] -translate-x-1/2 flex-col items-center gap-2", i === 1 ? "top-[78%]" : "top-[8%]")}>
                    <span className="h-2.5 w-full rounded-full bg-foreground/[.07]" />
                    <span className="h-2.5 w-[66%] rounded-full bg-foreground/[.07]" />
                    <span className="mt-1 h-1.5 w-[58%] rounded-full bg-foreground/[.05]" />
                  </div>
                  <div className={cn("absolute left-1/2 aspect-[1/2.05] w-[76%] -translate-x-1/2 rounded-[16%/7.8%] ring-[3px] ring-foreground/[.06] ring-inset", i === 1 ? "-top-[3%]" : "top-[22%]")} />
                </div>
                <div className="flex h-[34px] items-center gap-1.5 px-1 pt-2">
                  <span className="text-[12.5px] tabular-nums text-subtle/70">{String(i + 1).padStart(2, "0")}</span>
                  <Sk className="sk-ink ml-auto h-2.5 w-[72px] rounded-full" />
                </div>
              </div>
            ))}
            <div className="flex flex-none flex-col" style={{ width: SHOT_W }}>
              <div className="grid aspect-[1320/2868] w-full place-items-center rounded-[14px] border border-dashed border-[var(--line-strong)] opacity-70">
                <span className="size-10 rounded-[17px] bg-surface-2 ring-1 ring-[var(--line)]" />
              </div>
              <div className="h-[34px]" />
            </div>
          </div>
        </div>
      </div>
      <aside className={`${toolPanel} overflow-hidden`}>
        <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
          <span className="flex-none [&_img]:size-[22px]"><span className="logo-ink contents"><LogoMark /></span></span>
          <h1 className="min-w-0 flex-1 truncate text-[15.5px] font-medium tracking-[-0.03em]">Screenshot Studio</h1>
          <Sk className="h-5 w-10 rounded-[8.5px]" />
        </div>
        <div aria-hidden className="flex min-h-0 flex-1 max-lg:flex-col">
          {/* The rail, Shot open, with its ink marker on the panel's edge. */}
          <div className="flex flex-none gap-1 px-3 pb-3 max-lg:overflow-hidden lg:w-[76px] lg:flex-col lg:border-r lg:border-[var(--line)] lg:px-0 lg:pt-1">
            {RAIL.map((t, i) => (
              <div key={t.label} className={cn("relative flex flex-none flex-col items-center gap-2 py-3 text-[11px] leading-none max-lg:min-w-[64px]", i === 0 ? "duo-on font-medium text-foreground" : "text-subtle opacity-70")}>
                {i === 0 ? <span className="absolute rounded-full bg-foreground max-lg:bottom-0 max-lg:left-1/2 max-lg:h-[3px] max-lg:w-6 max-lg:-translate-x-1/2 lg:top-1/2 lg:-right-px lg:h-7 lg:w-[3px] lg:-translate-y-1/2 lg:rounded-r-none" /> : null}
                <DuoIcon name={t.icon} className="size-[22px]" />
                {t.label}
              </div>
            ))}
          </div>
          {/* The Shot tab: the screenshot, its words, its layout, the device. */}
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden px-4 pb-5 lg:pt-1">
            <Section label={<><Sk className="h-3 w-[92px] rounded-full" /><Sk className="h-2.5 w-10 rounded-full opacity-70" /></>}>
              <div className="flex items-center gap-3 rounded-[18px] bg-surface p-2">
                <Sk className="h-[72px] w-[46px] flex-none rounded-[9px] bg-surface-2 ring-1 ring-[var(--line)]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="h-3 w-[58%] rounded-full bg-foreground/[.08]" />
                  <span className="h-2.5 w-[82%] rounded-full bg-foreground/[.05]" />
                </div>
              </div>
            </Section>
            <Section label="Words">
              <div className="flex flex-col gap-2.5">
                <Field label="Label" h={40} />
                <Field label="Headline" h={60} />
                <Field label="Subtitle" h={40} />
              </div>
              <Sk className="mt-3 ml-1 h-2.5 w-[64%] rounded-full opacity-60" />
              <div className="mt-3 flex gap-1.5">
                {[0, 1].map((i) => <Sk key={i} className="h-9 flex-1 rounded-[15px]" />)}
              </div>
            </Section>
            <Section label="Layout">
              <div className="grid grid-cols-4 gap-1.5">
                {Array.from({ length: portraitLayouts }, (_, i) => (
                  <Sk key={i} className={cn("h-[66px] rounded-[15px]", i === 0 && "outline-2 outline-foreground/25")} />
                ))}
              </div>
              <Sk className="mt-2.5 ml-1 h-2.5 w-[38%] rounded-full opacity-60" />
            </Section>
            <Section label="Device">
              <div className="flex flex-col gap-1.5">
                {[0, 1, 2].map((i) => <Sk key={i} className="h-9 rounded-[15px]" />)}
              </div>
            </Section>
          </div>
        </div>
        <section className="sr-only">
          <p>Make App Store screenshots in your browser: drop in your screens, write a headline, pick a layout and a background, and export portrait or landscape at the exact sizes App Store Connect asks for. Free to try; export with Pro or the Studio add-on. Nothing is uploaded.</p>
          <h2>Layouts</h2>
          <ul>{LAYOUTS.map((l) => <li key={l.id}>{l.name}: {l.hint}</li>)}</ul>
          <h2>Export sizes</h2>
          <ul>{SIZES.map((s) => <li key={s.id}>{s.label}, {s.w} × {s.h} px (landscape {s.h} × {s.w}). {s.note}</li>)}</ul>
        </section>
      </aside>
    </div>
  );
}
