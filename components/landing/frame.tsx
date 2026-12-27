import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { MoreLink } from "@/components/landing/link";
import { body as bodyType, heading } from "@/components/landing/type";
import { cn } from "@/lib/cn";
import { GridStars } from "@/components/landing/grid-stars";
import { Tilt } from "@/components/sections/stage";
import { RootFlag } from "@/components/layout/root-flag";

/**
 * The landing frame, the same system as pro.swiftpieces.com (Saivion's Grid pick, 2026-12-15): two
 * hairlines at the content edges run the whole page, a mirrored 100px grid fills the gutters only, and
 * shooting stars run along the lines (grid-stars.tsx). Inside the content edges the page stays clear: only tiles, flush
 * from edge to edge. Desktop only; phones get the plain page. The lines live in app/globals.css
 * (.landing-frame).
 */
/**
 * The colour travelling along the grid, scattered (Saivion, 2026-12-15: "ensure it's random"): small
 * glows in the ribbon's colours drift up or down each gutter at their own column, size, speed and start,
 * seen only through the mosaic's lines. Drawn from a fixed seed per side so server and client agree and
 * the two gutters never mirror each other.
 */
const GLOW_COLOURS = ["#ff0000", "#ff0000", "#ff0000", "#ffc1d6", "#ff0000", "#ff0000"];
function glows(seed: number, count: number) {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => {
    const size = Math.round(240 + rnd() * 280);
    const duration = Math.round(14 + rnd() * 22);
    return {
      left: `${Math.round(rnd() * 90)}%`,
      size,
      duration,
      delay: -Math.round(rnd() * duration),
      up: rnd() < 0.4,
      colour: GLOW_COLOURS[i % GLOW_COLOURS.length],
    };
  });
}
// Few and faint (Saivion, 2026-12-15: "less of that"): the shooting stars (grid-stars.tsx) lead.
const GLOWS = { l: glows(0x51f7, 5), r: glows(0x9e3b, 5) };

function Glow({ side }: { side: "l" | "r" }) {
  return (
    <i className="landing-glow">
      {GLOWS[side].map((g, i) => (
        <b
          key={i}
          data-up={g.up ? "" : undefined}
          style={{ left: g.left, width: g.size, height: g.size, animationDuration: `${g.duration}s`, animationDelay: `${g.delay}s`, ["--glow" as string]: g.colour }}
        />
      ))}
    </i>
  );
}

export function LandingFrame({ children, className }: { children: ReactNode; className?: string }) {
  // Clear glass (2026-12-16): the frame is plain gutter hairlines only (.landing-frame::before). The mosaic,
  // its glows and the shooting stars (Glow, GridStars) are no longer drawn; their code stays.
  // `data-landing` on <html>: the frame's rules for body and main read it (app/globals.css).
  return (
    <>
      <RootFlag flag="landing" />
      <div className={cn("landing-frame relative isolate", className)}>{children}</div>
    </>
  );
}

/** Kept for the retired gutter mosaic (see LandingFrame). */
export function LandingGutters() {
  return (
    <>
      <div aria-hidden className="landing-gutters">
        <i className="landing-gutter" data-side="l"><i className="landing-fill" /><Glow side="l" /></i>
        <i className="landing-gutter" data-side="r"><i className="landing-fill" /><Glow side="r" /></i>
        <GridStars />
      </div>
      <div aria-hidden className="landing-rails"><i className="landing-probe" /></div>
    </>
  );
}

/** One landing band: the site container, 104px above (the Clear glass section rhythm). */
export function Band({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("relative scroll-mt-24 pt-20 sm:pt-[104px]", className)}>
      <Container>{children}</Container>
    </section>
  );
}

/** A section's head, centred: the section title (lead dark, the rest muted), a sentence and a link. */
export function LandingHead({ title, muted, body, action, id, className }: { title: ReactNode; muted?: ReactNode; body?: ReactNode; action?: { label: string; href: string }; id?: string; className?: string }) {
  return (
    <Reveal className={cn("mx-auto mb-10 flex max-w-[680px] flex-col items-center text-center", className)}>
      <h2 id={id} className={heading}>
        {title}{muted ? <> <span className="text-subtle">{muted}</span></> : null}
      </h2>
      {body ? <p className={cn("mt-3.5 max-w-[520px]", bodyType)}>{body}</p> : null}
      {action ? <MoreLink href={action.href} className="mt-5">{action.label}</MoreLink> : null}
    </Reveal>
  );
}

/**
 * A bento tile (Clear glass tray + well): the tray colour, radius 28, no ring and no shadow; its visual in a well.
 * It tracks the pointer like the agent scene (Saivion, 2026-12-22: "this same hover effect" on every landing
 * card), so `Parallax` layers inside drift with it.
 */
export function Tile({ children, className, href }: { children: ReactNode; className?: string; href?: string }) {
  return <Tilt href={href} className={cn("group relative flex min-w-0 flex-col overflow-hidden rounded-[28px] bg-surface", className)}>{children}</Tilt>;
}

/** The well inside a tile: white (the page's darkest step in dark), radius 20, inset 8px by the tray. */
export function Well({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("relative m-2 mb-0 flex min-h-0 flex-1 overflow-hidden rounded-[20px] bg-surface-2", className)}>{children}</div>;
}

/** A tile's caption under its well, on the tray: the name 15/500 ink and one 13px line in Text 2. */
export function Caption({ title, line, className }: { title: ReactNode; line: ReactNode; className?: string }) {
  return (
    <div className={cn("px-5 pt-4 pb-5", className)}>
      <p className="text-[15px] font-medium tracking-[-0.01em]">{title}</p>
      <p className="mt-1 text-[13px] leading-[19px] text-pretty text-muted">{line}</p>
    </div>
  );
}
