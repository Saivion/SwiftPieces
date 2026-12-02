"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Arrow, buttonClass } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { DoorIcon, EMBER, Gift, TILE } from "@/components/advent/advent-today";
import { adventDay, unlockAt } from "@/lib/advent";
import { DOORS, kindLabel } from "@/lib/advent-doors";
import { cn } from "@/lib/cn";

/** Bump the key when a new announcement replaces this one, so everyone sees the next one once. */
const SEEN_FLAG = "sp-announce-advent-2026-12";
/** How long after a page settles before the card comes up, so it never fights the first paint. */
const DELAY_MS = 1400;
/** The card stops once door 25 has had its day: Dec 26, midnight Pacific. */
const UNTIL = unlockAt("2026-12-25")! + 86_400_000;

/**
 * The advent announcement: once per visitor, a card over the page that sends people to /advent. Graphite's
 * shape: a tray holding a panel, today's gift (its tag carries today's door) on a quiet dot field with
 * today's open door dealt out on its left and tomorrow's, still shut, on its right; the mark, one
 * statement line, one sentence naming today's door, then an ink pill and a quiet "Maybe later". It reads
 * the visitor's clock after mount, shows only Dec 1 to 25, and never on /advent itself, where the doors are
 * the page. Dismissed (any way) means gone, remembered in this browser only.
 */
export function AdventAnnouncement() {
  const pathname = usePathname();
  const [day, setDay] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const quiet = pathname.startsWith("/advent");
  const open = day > 0;

  useEffect(() => {
    if (quiet) return;
    const now = Date.now();
    const d = adventDay(now);
    if (d === 0 || now >= UNTIL) return;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_FLAG) === "1";
    } catch {}
    if (seen) return;
    const t = setTimeout(() => setDay(d), DELAY_MS);
    return () => clearTimeout(t);
  }, [quiet]);

  const close = () => {
    try {
      localStorage.setItem(SEEN_FLAG, "1");
    } catch {}
    setLeaving(true);
    setTimeout(() => {
      setDay(0);
      setLeaving(false);
    }, 220);
  };

  // While open: Escape closes, the page under it holds still, and focus moves into the card (onto the
  // dialog itself, so no button wears a focus ring before anyone has pressed a key; Tab reaches them).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    dialog.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = was;
    };
  }, [open]);

  if (!open) return null;

  const door = DOORS[day - 1];
  const next = day < 25 ? day + 1 : null;
  const tile = "announce-tile absolute top-[58px] size-[84px] sm:top-[66px] sm:size-[96px]";

  return (
    <div className={cn("announce fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center sm:p-6", leaving && "announce-out")}>
      {/* The page under it, dimmed and softened; a click outside the card closes it. */}
      <button type="button" aria-label="Close" tabIndex={-1} onClick={close} className="announce-backdrop absolute inset-0 cursor-default bg-[#000]/45 backdrop-blur-[6px]" />

      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="announce-title" className="announce-card tray relative w-full max-w-[520px] outline-none">
        <div className="panel">
          {/* ------------------------------------------------ Stage: today's door, the gift, tomorrow's door */}
          <div className="relative h-[210px] overflow-hidden rounded-[17px] bg-surface sm:h-[236px]">
            <div aria-hidden className="absolute inset-0">
              <div className="dot-field dot-field-soft absolute inset-0" />
              <div className="dot-field absolute inset-0" />
            </div>
            <div aria-hidden className="absolute inset-x-0 top-0 flex justify-center">
              {/* Today's door, open: its colour and hand-drawn logo, as on the calendar. */}
              <span
                className={cn(tile, "rounded-[23%] shadow-[var(--shadow-float)]", day === 25 ? "text-[#fff]" : TILE[(day - 1) % 4])}
                style={{ ...(day === 25 ? { background: EMBER } : null), "--x": "-150%", "--y": "10px", "--r": "-9deg", animationDelay: "210ms" } as CSSProperties}
              >
                <DoorIcon day={day} />
              </span>
              {/* Tomorrow's door, still shut. */}
              {next ? (
                <span
                  className={cn(tile, "grid place-items-center rounded-[23%] bg-surface-2 text-[22px] font-semibold text-muted/70 tabular-nums shadow-[var(--shadow-float)] ring-1 ring-[var(--line-strong)] ring-inset [background-image:repeating-linear-gradient(135deg,transparent_0_7px,var(--line)_7px_8px)]")}
                  style={{ "--x": "150%", "--y": "10px", "--r": "9deg", animationDelay: "210ms" } as CSSProperties}
                >
                  {next}
                </span>
              ) : null}
              <div className="announce-tile absolute top-6 z-10 sm:top-7" style={{ animationDelay: "120ms" }}>
                <Gift day={day} className="w-[172px] sm:w-[196px]" />
              </div>
            </div>
            {/* The stage fades into the panel under it, so the gift reads as rising out of the copy. */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-b from-transparent to-[var(--surface-2)]" />
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-4 right-4 z-20 grid size-9 place-items-center rounded-full border border-[var(--line-strong)] bg-surface-3/90 text-muted backdrop-blur-sm transition-colors hover:text-foreground"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>

          {/* ------------------------------------------------ Copy */}
          <div className="px-5 pt-3 pb-5 sm:px-7 sm:pb-7">
            <p className="flex items-center gap-2 text-[14px] font-medium text-foreground">
              <LogoMark className="size-5" />
              Advent Calendar
            </p>
            <h2 id="announce-title" className="mt-4 text-[26px] leading-[1.1] font-normal tracking-[-0.03em] text-balance sm:text-[30px]">A new door every night until the 25th.</h2>
            <p className="mt-3 text-[15px] leading-[25px] text-pretty text-muted">
              Free components, Pro screens and flows, games, watch apps and a few gifts. Door {day} is open: {door.title} ({kindLabel[door.kind]}).
            </p>
            <div className="mt-6 flex gap-2.5">
              {/* Going to the calendar counts as seen, like closing. */}
              <Link href="/advent" onClick={close} className={buttonClass("primary", "md", "flex-1")}>
                Open the calendar <Arrow />
              </Link>
              <Button variant="secondary" onClick={close}>Maybe later</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
