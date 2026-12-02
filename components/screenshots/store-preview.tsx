"use client";
// The set as the App Store shows it: the search result first (only the first three screenshots, at
// a size where a headline is a few points tall), then the product page's row. Screenshot tools
// stop at the canvas; this is where the set is actually judged. The store follows the site's theme,
// as the App Store follows the phone's.
import type { ReactNode } from "react";
import { canvasSize, copyOf, localeName, orientationOf } from "@/lib/screenshots/model";
import { unitOf } from "@/lib/screenshots/render";
import { cn } from "@/lib/cn";
import { ShotCanvas } from "./canvas";
import type { Studio } from "./use-studio";

// The App Store's own greys and blue, light and dark.
const ink = "text-[#0b0b0c] dark:text-[#f5f5f7]";
const grey = "text-[#8a8a8e] dark:text-[#98989f]";
const hair = "bg-black/[0.08] dark:bg-white/[0.1]";
const sheet = "rounded-[26px] bg-[#fff] ring-1 ring-black/[0.06] dark:bg-[#0b0b0c] dark:ring-white/[0.08]";

export function StorePreview({ studio }: { studio: Studio }) {
  const { project, device, locale, imageFor, pictureFor } = studio;
  const size = canvasSize(device, orientationOf(project));
  const ipad = device === "ipad";
  const name = project.name.trim() || "Your app";
  // In search, three portrait screenshots share the card's width (two on iPad); a landscape one fills it alone.
  const land = size.w > size.h;
  const cardW = 342;
  const thumbW = land ? cardW : ipad ? Math.floor((cardW - 8) / 2) : Math.floor((cardW - 2 * 8) / 3);
  const first = project.shots.slice(0, land ? 1 : ipad ? 2 : 3);
  const longest = Math.max(...first.map((s) => Math.max(...copyOf(project, s.id, locale).title.replace(/\*/g, "").split("\n").map((l) => l.length))));
  // The headline's size in points at this width (the renderer's 41 units of 1000, before any shrink).
  const pt = Math.round(((thumbW * size.h) / size.w) * (ipad ? 0.044 : 0.041) * (land ? unitOf(size.w, size.h, device) / (size.h / 1000) : 1) * 10) / 10;
  const n = project.shots.length;
  const checks = [
    { ok: pt >= 5.5, text: pt >= 5.5 ? `Headlines read at ${pt}pt in search` : `Headlines are only ${pt}pt in search: fewer, bigger words` },
    { ok: longest <= 16, text: longest <= 16 ? `Longest line, ${longest} characters` : `Longest line is ${longest} characters, aim for 16` },
    { ok: n >= 3, text: n >= 3 ? land ? `${n} screenshots, the first carries the pitch` : `${n} screenshots, the first ${first.length} carry the pitch` : "Add at least three screenshots to fill the row" },
  ];

  return (
    <div className="size-full overflow-y-auto px-4 pt-[144px] pb-4 @min-[992px]/stage:pt-[92px] [scrollbar-width:thin]">
      {/* Edge to edge with the header bars above, so the page lines up with them. */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-2 pt-2">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.025em]">App Store</h2>
            <p className="mt-1 text-[13.5px] text-muted">Search shows the first {first.length === 1 ? "one" : first.length}. Your page shows all {n}{project.locales.length > 1 ? `, in ${localeName(locale)}` : ""}.</p>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Checks">
            {checks.map((c) => (
              <li key={c.text} className="flex h-9 items-center gap-2 rounded-[15px] bg-surface-2 pr-3.5 pl-2 text-[12.5px] text-muted ring-1 ring-[var(--line)]">
                <Mark ok={c.ok} />
                <span className={c.ok ? undefined : "text-foreground"}>{c.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 grid items-stretch gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <Tray label="Search result" hint="Where most people decide">
            <div className={cn(sheet, "mx-auto w-full max-w-[374px] px-4 pt-4 pb-4")}>
              <div className={cn("flex h-9 items-center gap-2 rounded-[11px] bg-[#f2f2f4] px-2.5 text-[14px] dark:bg-[#1f1f22]", grey)}>
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
                <span className={cn("truncate", ink)}>{name.toLowerCase()}</span>
              </div>
              {/* Ours among other results, as it actually sits in a list: the neighbours quiet, ours lit. */}
              <Neighbour app={NEIGHBOURS[0]} thumbW={thumbW} ratio={size.h / size.w} count={first.length} cut="top" />
              <div className="relative -mx-2 mt-5 rounded-[18px] p-2 ring-2 ring-[#0a7aff] dark:ring-[#3b9cff]">
                <span className="absolute -top-2.5 left-3 rounded-full bg-[#0a7aff] px-2 py-px text-[10.5px] font-semibold tracking-[0.02em] text-[#fff] dark:bg-[#3b9cff]">Your app</span>
                <div className="flex items-center gap-3">
                  <AppIcon name={name} className="size-[58px] rounded-[13px] text-[24px]" />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[15.5px] font-semibold tracking-[-0.01em]", ink)}>{name}</span>
                    <span className={cn("block truncate text-[13px]", grey)}>Your subtitle goes here</span>
                    <Stars className="mt-0.5" />
                  </span>
                  <GetButton />
                </div>
                <div className="mt-3.5 flex gap-2">
                  {first.map((s) => (
                    <span key={s.id} className="overflow-hidden rounded-[10px] ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
                      <ShotCanvas project={project} index={project.shots.indexOf(s)} device={device} locale={locale} width={thumbW} imageFor={imageFor} pictureFor={pictureFor} />
                    </span>
                  ))}
                </div>
              </div>
              <Neighbour app={NEIGHBOURS[1]} thumbW={thumbW} ratio={size.h / size.w} count={first.length} cut="bottom" />
            </div>
          </Tray>

          <Tray label="Product page" hint={n > 3 ? "Swipe the row" : undefined}>
            <div className={cn(sheet, "min-w-0 overflow-hidden py-5")}>
              <div className="flex items-center gap-4 px-5">
                <AppIcon name={name} className="size-[84px] rounded-[19px] text-[34px]" />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[20px] leading-[25px] font-semibold tracking-[-0.02em]", ink)}>{name}</span>
                  <span className={cn("block truncate text-[14px]", grey)}>Your subtitle goes here</span>
                  <span className="mt-2.5 flex items-center gap-3">
                    <span className="grid h-[30px] place-items-center rounded-full bg-[#0a7aff] px-5 text-[14.5px] font-bold text-[#fff]">Get</span>
                    <span className={cn("text-[11px] leading-[13px]", grey)}>In-App<br />Purchases</span>
                  </span>
                </span>
              </div>
              <div className={cn("mx-5 mt-4 h-px", hair)} />
              <dl className="grid grid-cols-3 px-2 py-2.5 text-center">
                {[
                  ["1.2K ratings", "4.8", <Stars key="s" className="justify-center" />],
                  ["Ages", "4+", "Years old"],
                  ["Chart", "No. 12", "Productivity"],
                ].map(([k, v, f], i) => (
                  <div key={i} className={cn("flex flex-col items-center gap-0.5 px-2", i > 0 && "border-l border-black/[0.08] dark:border-white/[0.1]")}>
                    <dt className={cn("text-[10.5px] font-medium tracking-[0.04em] uppercase", grey)}>{k}</dt>
                    <dd className={cn("text-[19px] leading-[24px] font-semibold tracking-[-0.02em] opacity-80", ink)}>{v}</dd>
                    <dd className={cn("text-[11.5px]", grey)}>{f}</dd>
                  </div>
                ))}
              </dl>
              <div className={cn("mx-5 mb-4 h-px", hair)} />
              <div className="overflow-x-auto px-5 [scrollbar-width:none]">
                <div className="flex w-max gap-2.5 pr-5">
                  {project.shots.map((s, i) => (
                    <span key={s.id} className="overflow-hidden rounded-[16px] ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
                      <ShotCanvas project={project} index={i} device={device} locale={locale} width={land ? 420 : ipad ? 300 : 214} imageFor={imageFor} pictureFor={pictureFor} />
                    </span>
                  ))}
                </div>
              </div>
              <p className={cn("mt-3.5 flex items-center gap-1.5 px-5 text-[12.5px]", grey)}>
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">{ipad ? <rect x="2.5" y="2" width="11" height="12" rx="2" /> : <rect x="4.5" y="1.5" width="7" height="13" rx="2" />}</svg>
                {ipad ? "iPad" : "iPhone"}
              </p>
            </div>
          </Tray>
        </div>
      </div>
    </div>
  );
}

/** One of the two places, on a quiet tray of the studio's own surface. */
function Tray({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-[24px] bg-surface-2 p-3 ring-1 ring-[var(--line)]">
      <header className="flex h-9 items-center justify-between gap-3 px-2.5">
        <h3 className="text-[13px] font-medium">{label}</h3>
        {hint ? <span className="text-[12.5px] text-subtle">{hint}</span> : null}
      </header>
      <div className="flex flex-1 flex-col pt-1">{children}</div>
    </section>
  );
}

/** Made-up apps for the rows around yours: a name, a tint, and blank screenshots. Never a real app. */
const NEIGHBOURS = [
  { name: "Daybook", sub: "Plans, notes and habits", tint: ["#c9d6ff", "#e8ecff"], icon: "#5b6cff" },
  { name: "Tally Habits", sub: "Small steps, every day", tint: ["#ffd9c7", "#fff0e8"], icon: "#ff7a45" },
];

/** Another result, its screenshots cut short and quiet, so yours reads as one in a list. */
function Neighbour({ app, thumbW, ratio, count, cut }: { app: (typeof NEIGHBOURS)[number]; thumbW: number; ratio: number; count: number; cut: "top" | "bottom" }) {
  const shown = Math.round(thumbW * ratio * (cut === "top" ? 0.34 : 0.42));
  const head = (
    <div className="flex items-center gap-3">
      <span aria-hidden className="size-[58px] flex-none rounded-[13px]" style={{ background: app.icon }} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[15.5px] font-semibold tracking-[-0.01em]", ink)}>{app.name}</span>
        <span className={cn("block truncate text-[13px]", grey)}>{app.sub}</span>
        <Stars className="mt-0.5" />
      </span>
      <GetButton />
    </div>
  );
  const thumbs = (
    <div className="mt-3.5 flex items-start gap-2 overflow-hidden" style={{ height: shown }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="flex flex-none flex-col items-center gap-[6%] overflow-hidden rounded-[10px] pt-[12%]" style={{ width: thumbW, height: thumbW * ratio, background: `linear-gradient(180deg, ${app.tint[0]}, ${app.tint[1]})` }}>
          <span className="h-[3.5%] w-[62%] rounded-full bg-black/[0.16]" />
          <span className="h-[2.5%] w-[40%] rounded-full bg-black/[0.1]" />
          <span className="mt-[6%] h-full w-[70%] rounded-t-[14px] bg-[#fff]/70 dark:bg-[#fff]/40" />
        </span>
      ))}
    </div>
  );
  return (
    <div aria-hidden className={cn("opacity-45 grayscale select-none [mask-image:linear-gradient(to_top,transparent,#000_55%)]", cut === "top" ? "mt-4" : "mt-5")}>
      {head}
      {thumbs}
    </div>
  );
}

function AppIcon({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden className={cn("grid flex-none place-items-center bg-[#141414] font-semibold text-[#fff] ring-1 ring-black/[0.06] dark:bg-[#f5f5f7] dark:text-[#0b0b0c]", className)}>{(name[0] ?? "A").toUpperCase()}</span>;
}

function GetButton() {
  return <span className="grid h-[30px] flex-none place-items-center rounded-full bg-[#efeff0] px-5 text-[14.5px] font-bold text-[#0a7aff] dark:bg-[#232326] dark:text-[#3b9cff]">Get</span>;
}

function Stars({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-[1.5px] text-[#8a8a8e] dark:text-[#98989f]", className)} aria-label="Rated 4.8 of 5">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} aria-hidden viewBox="0 0 12 12" className="size-[10px]" fill="currentColor"><path d="m6 .9 1.55 3.25 3.55.45-2.6 2.45.66 3.52L6 8.86 2.84 10.57l.66-3.52L.9 4.6l3.55-.45Z" /></svg>
      ))}
    </span>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <span aria-label={ok ? "Good" : "Worth a look"} className={cn("grid size-5 flex-none place-items-center rounded-full text-[#fff]", ok ? "bg-[#2fb86a]" : "bg-[#ff9f0a]")}>
      {ok ? (
        <svg aria-hidden viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 8.5 2.5 2.5L12 5.5" /></svg>
      ) : (
        <svg aria-hidden viewBox="0 0 16 16" className="size-3" fill="currentColor"><rect x="7" y="3.5" width="2" height="6" rx="1" /><circle cx="8" cy="12" r="1.1" /></svg>
      )}
    </span>
  );
}
