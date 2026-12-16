"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DOORS, kindLabel, type Door } from "@/lib/advent-doors";
import { adventDay, unlockAt } from "@/lib/advent";
import { SHORT, strokes } from "@/lib/advent-icons";
import { cn } from "@/lib/cn";
import { useDesktop } from "./use-desktop";
import { LazyFoldStage as DuoStage } from "./lazy-fold-stage";
import { useParked } from "./use-parked";


const FREE = "https://swiftpieces.com";
const PRO = "https://pro.swiftpieces.com";

/** Where a door's drop lives, from this site: the other site's drops link across. */
function hrefFor(door: Door, site: "free" | "pro") {
  if (!door.href) return undefined;
  if (door.href.startsWith("http") || door.site === site) return door.href;
  return `${door.site === "free" ? FREE : PRO}${door.href}`;
}

/** An open door's tile, as in the app's grid: Clear glass tray tiles with an ink glyph (no candy ramp), door 25 on the ember. */
export const TILE = [
  "bg-surface text-foreground",
  "bg-surface text-foreground",
  "bg-surface text-foreground",
  "bg-surface text-foreground",
];
const RING = ["var(--foreground)", "var(--foreground)", "var(--foreground)", "var(--foreground)"];
export const EMBER = "url(/brand/plan-cover.webp) center / cover";

/** A door's hand-drawn logo (lib/advent-icons.ts), as on the Duo. */
export function DoorIcon({ day }: { day: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-[13%] size-[74%] overflow-visible" fill="none" stroke="currentColor" strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round">
      {strokes(day).map((p, i) => (
        <path key={i} d={p.d} fill={p.dot ? "currentColor" : "none"} />
      ))}
    </svg>
  );
}

const at = (day: number) => unlockAt(`2026-12-${String(day).padStart(2, "0")}`)!;
const two = (n: number) => String(n).padStart(2, "0");

/** The cover gift with a door's number on its tag (advent/duo/advent-gift.css in Pro). */
export function Gift({ day, className = "w-[200px] sm:w-[240px] lg:w-[260px]" }: { day: number; className?: string }) {
  return (
    <div className={cn("relative [filter:hue-rotate(-14deg)_saturate(0.82)_brightness(1.06)]", className)}>
      {/* The ribbon turned from pure red toward Foundation Light's rose (Clear glass: no #ff0000), tag number included. */}
      <img src="/advent/gift.webp" alt="" width={305} height={300} className="block w-full" />
      <span
        aria-hidden
        className={cn(
          "absolute grid place-items-center font-medium text-[#fff]",
          day >= 10 ? "text-[17px] tracking-[-0.05em] sm:text-[21px]" : "text-[20px] tracking-[-0.03em] sm:text-[25px]",
        )}
        style={{ left: "64.3%", top: "84.3%", width: "22.3%", height: "20%", transform: "translate(-50%, -50%) rotate(-2deg)" }}
      >
        {day}
      </span>
    </div>
  );
}

/**
 * The /advent page under its title: today's door large, December as a small grid beside it, and the
 * calendar on the iPhone Duo under them. Everything here follows the visitor's clock, so it renders after
 * mount; before Dec 1 it counts down to door 1.
 */
export function AdventToday({ site }: { site: "free" | "pro" }) {
  const [now, setNow] = useState<number | null>(null);
  /** A long-hidden tab unloads the live Duo (use-parked.ts); it boots again on return. */
  const parked = useParked();
  const desktop = useDesktop();
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const day = now === null ? null : adventDay(now);
  const door = day ? DOORS[day - 1] : undefined;
  const next = day !== null && day < 25 ? day + 1 : null;
  const left = next && now !== null ? Math.max(0, at(next) - now) : 0;
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  const href = door ? hrefFor(door, site) : undefined;

  return (
    <div className="tray grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      {/* Today's door. */}
      <div className="panel grid items-center gap-8 p-6 sm:grid-cols-2 sm:p-8">
        <div className="grid aspect-[4/3] place-items-center self-stretch rounded-[18px] bg-surface sm:aspect-auto sm:min-h-[300px]">
          {day !== null ? <Gift day={day || 1} /> : null}
        </div>
        <div className={cn("transition-opacity duration-500", day === null ? "opacity-0" : "opacity-100")}>
          {door ? (
            <>
              <p className="text-[13px] text-muted">
                {day === 25 && now !== null && now >= at(25) + 86_400_000 ? "Door 25" : "Today"} · {kindLabel[door.kind]}
              </p>
              <h2 className="mt-1.5 text-[24px] leading-tight font-medium tracking-[-0.02em]">{door.title}</h2>
              <p className="mt-2 text-[14.5px] text-muted">{door.line}</p>
              {href ? (
                <Link href={href} className="btn-solid mt-6 inline-flex h-11 items-center rounded-[18px] px-5 text-[14.5px] font-medium">
                  Open {door.title}
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-[13px] text-muted">Door 1 · {kindLabel[DOORS[0].kind]}</p>
              <h2 className="mt-1.5 text-[24px] leading-tight font-medium tracking-[-0.02em]">Opens December 1</h2>
              <p className="mt-2 text-[14.5px] text-muted">At midnight Pacific, then a new door every night until the 25th.</p>
            </>
          )}
          {next ? (
            <p className="mt-6 text-[13px] text-muted tabular-nums">
              Door {next} opens in{" "}
              <span className="font-medium text-foreground">
                {two(h)}:{two(m)}:{two(s)}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {/* December. */}
      <div className="panel p-5 sm:p-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[15px] font-medium">December</h2>
          <span className="text-[13px] text-muted">{day ? `${day} open` : "25 doors"}</span>
        </div>
        <ol className="grid grid-cols-5 gap-x-2.5 gap-y-3.5">
          {DOORS.map((d) => {
            const open = day !== null && d.day <= day;
            const today = d.day === day;
            const to = open ? hrefFor(d, site) : undefined;
            const label = open ? `Door ${d.day}: ${d.title}` : `Door ${d.day}, opens December ${d.day}`;
            const tile = open ? (
              <span
                className={cn(
                  "relative block aspect-square rounded-[23%] transition-transform duration-300 group-hover:-translate-y-0.5",
                  d.day === 25 ? "text-[#0a0a0a]" : TILE[(d.day - 1) % 4],
                )}
                style={{
                  ...(d.day === 25 ? { background: EMBER } : null),
                  ...(today ? { boxShadow: `0 0 0 2.5px var(--surface-2), 0 0 0 4.5px ${RING[(d.day - 1) % 4]}` } : null),
                }}
              >
                <DoorIcon day={d.day} />
              </span>
            ) : (
              <span className="grid aspect-square place-items-center rounded-[23%] text-[13.5px] font-medium text-muted/60 tabular-nums ring-1 ring-[var(--line)] ring-inset [background:repeating-linear-gradient(135deg,transparent_0_6px,var(--line)_6px_7px)]">
                {d.day}
              </span>
            );
            const caption = (
              <span className={cn("mt-1 block truncate text-center text-[11.5px] leading-tight", today ? "font-medium text-foreground" : open ? "text-muted" : "invisible")}>
                {today ? "Today" : open ? SHORT[d.day - 1] : "\u00a0"}
              </span>
            );
            return (
              <li key={d.day}>
                {to ? (
                  <Link href={to} className="group block" aria-label={label} title={d.title}>
                    {tile}
                    {caption}
                  </Link>
                ) : (
                  <span className="block" aria-label={label}>
                    {tile}
                    {caption}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* The calendar app on the iPhone Duo, waiting in the corner. */}
      <div className="panel grid items-center gap-6 p-6 max-md:hidden sm:p-8 lg:col-span-2 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-[13px] text-muted">The calendar app</p>
          <h2 className="mt-1.5 text-[22px] leading-tight font-medium tracking-[-0.02em]">Every door, on iPhone Duo</h2>
          <p className="mt-2 max-w-[520px] text-[14.5px] text-muted">
            The same calendar, running live in the simulator. On door 25 the app itself is yours.
          </p>
        </div>
        {parked || !desktop ? <div className="h-11" /> : <DuoStage site={site} />}
      </div>
    </div>
  );
}
