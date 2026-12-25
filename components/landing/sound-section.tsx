"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PreviewFrame } from "@/components/previews/frame";
import { PiecePreview } from "@/components/previews";
import { Switch } from "@/components/previews/pickers";
import { playCue, SoundScope } from "@/components/previews/piece-sound";
import { cn } from "@/lib/cn";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/** A piece in the section, with its whole stills (public/previews/) standing in until the live preview mounts. */
export type SoundPiece = { name: string; title: string; href: string; still: { light: string; dark: string } };

/** How long each piece is the one being heard, before the next takes over; a tap holds a piece longer. */
const TURN = 6800, HELD = 12000;

/**
 * "Pieces you can hear": a big Liquid Switch is the mute button, and under it the liquid glass pieces that have sound
 * built in, each running its live preview. With sound on, one piece at a time is heard (its tile ringed red), taking
 * turns, so the section never turns into noise. Tap a piece to hear it. Browsers start audio only after a tap, so the
 * section opens muted; flipping the switch is the first sound a visitor hears.
 */
export function SoundSection({ pieces }: { pieces: SoundPiece[] }) {
  const [on, setOn] = useState(false);
  const [turn, setTurn] = useState({ index: 0, held: false });

  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => setTurn((t) => ({ index: (t.index + 1) % pieces.length, held: false })), turn.held ? HELD : TURN);
    return () => clearTimeout(id);
  }, [on, turn, pieces.length]);

  const flip = () => {
    playCue(on ? "off" : "on");
    setOn(!on);
  };

  const listen = (index: number) => {
    if (!on) { playCue("on"); setOn(true); }
    setTurn({ index, held: true });
  };

  return (
    <div className="tray">
      <div className="panel flex flex-col gap-6 px-4 pt-6 pb-4 sm:px-6 sm:pt-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Sound"
            onClick={flip}
            className="flex items-center gap-4 rounded-[18px] px-3 py-2 text-[20px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
          >
            <span>Sound</span>
            <Switch on={on} unit={(pt) => `${pt * 1.35}px`} />
          </button>
          <p className="text-[13px] leading-[20px] text-muted" aria-live="polite">
            {on ? "Listening. The piece ringed in red is the one you hear; tap any piece to hear it." : "Turn sound on to hear them. One piece plays at a time."}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {pieces.map((p, i) => {
            const live = on && turn.index === i;
            return (
              <li key={p.name} className="flex min-w-0 flex-col gap-2">
                <button
                  type="button"
                  onClick={() => listen(i)}
                  aria-label={`Hear ${p.title}`}
                  aria-pressed={live}
                  className={cn(
                    "relative block overflow-hidden rounded-[16px] transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40",
                    live ? "ring-2 ring-foreground" : "ring-1 ring-[var(--line)]",
                  )}
                >
                  <PreviewFrame
                    aspect="aspect-[4/3]"
                    className="rounded-none"
                    placeholder={
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element -- static stills until the live preview mounts */}
                        <img src={p.still.light} alt="" width={1200} height={900} loading="lazy" decoding="async" className="hidden size-full object-cover [html.light_&]:block" />
                        {/* eslint-disable-next-line @next/next/no-img-element -- static stills until the live preview mounts */}
                        <img src={p.still.dark} alt="" width={1200} height={900} loading="lazy" decoding="async" className="size-full object-cover [html.light_&]:hidden" />
                      </>
                    }
                  >
                    <SoundScope audible={live}>
                      <PiecePreview name={p.name} />
                    </SoundScope>
                  </PreviewFrame>
                </button>
                <div className="flex items-center justify-between gap-2 px-1">
                  <Link href={p.href} className="truncate text-[13.5px] font-medium hover:underline">{p.title}</Link>
                  <Playing live={live} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Three small red bars that dance while their piece is the one being heard. */
function Playing({ live }: { live: boolean }) {
  return (
    <span aria-hidden className={cn("flex h-3 items-end gap-[2px] transition-opacity duration-200", live ? "opacity-100" : "opacity-0")}>
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="sound-bar w-[3px] rounded-[1px] bg-foreground" style={{ animationDelay: `${delay}ms`, animationPlayState: live ? "running" : "paused" }} />
      ))}
    </span>
  );
}
