import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import { MoreLink } from "@/components/landing/link";
import { body as bodyType, heading } from "@/components/landing/type";
import { cn } from "@/lib/cn";

/**
 * The landing frame, the same system as pro.swiftpieces.com (Saivion's Grid pick, 2026-12-15): two
 * hairlines at the content edges run the whole page, a mirrored 100px grid fills the gutters only, and
 * a few lasers travel along the lines. Inside the content edges the page stays clear: only tiles, flush
 * from edge to edge. Desktop only; phones get the plain page. The lines live in app/globals.css
 * (.landing-frame).
 */
/**
 * The colour travelling along the grid, scattered (Saivion, 2026-12-15: "ensure it's random"): small
 * glows in the ribbon's colours drift up or down each gutter at their own column, size, speed and start,
 * seen only through the mosaic's lines. Drawn from a fixed seed per side so server and client agree and
 * the two gutters never mirror each other.
 */
const GLOW_COLOURS = ["#f2361c", "#ff4a3a", "#d4a0e6", "#c4f6ee", "#ff4a3a", "#d4a0e6"];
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
const GLOWS = { l: glows(0x51f7, 16), r: glows(0x9e3b, 16) };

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
  return (
    <div className={cn("landing-frame relative isolate", className)}>
      <div aria-hidden className="landing-gutters">
        <i className="landing-gutter" data-side="l"><Glow side="l" /></i>
        <i className="landing-gutter" data-side="r"><Glow side="r" /></i>
      </div>
      <div aria-hidden className="landing-rails">
        <i className="landing-laser" style={{ left: "var(--lf-l)", animationDuration: "9s" }} />
        <i className="landing-laser" style={{ left: "var(--lf-r)", animationDuration: "11s", animationDelay: "-4s", ["--laser" as string]: "#ff005c" }} />
        <i className="landing-laser" style={{ left: "var(--lf-ol)", animationDuration: "13s", animationDelay: "-7s", ["--laser" as string]: "#ffc1d6" }} />
        <i className="landing-laser" style={{ left: "var(--lf-or)", animationDuration: "10s", animationDelay: "-2s", ["--laser" as string]: "#ff4a3a" }} />
      </div>
      {children}
    </div>
  );
}

/** One landing band: the site container, half the section gap above and below. */
export function Band({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("relative scroll-mt-24 py-12 sm:py-[68px]", className)}>
      <Container>{children}</Container>
    </section>
  );
}

/** A section's head, centred: the section title (lead dark, the rest muted), a sentence and a link. */
export function LandingHead({ title, muted, body, action, id, className }: { title: ReactNode; muted?: ReactNode; body?: ReactNode; action?: { label: string; href: string }; id?: string; className?: string }) {
  return (
    <Reveal className={cn("mx-auto mb-10 flex max-w-[680px] flex-col items-center text-center sm:mb-12", className)}>
      <h2 id={id} className={heading}>
        {title}{muted ? <> <span className="text-muted">{muted}</span></> : null}
      </h2>
      {body ? <p className={cn("mt-4 max-w-[560px]", bodyType)}>{body}</p> : null}
      {action ? <MoreLink href={action.href} className="mt-5">{action.label}</MoreLink> : null}
    </Reveal>
  );
}

/** A bento tile: the tray colour with a hairline ring, its visual in a well (the panel colour). */
export function Tile({ children, className, href }: { children: ReactNode; className?: string; href?: string }) {
  const cls = cn("landing-tile group relative flex min-w-0 flex-col overflow-hidden rounded-[22px] bg-surface", className);
  if (!href) return <div className={cls}>{children}</div>;
  return href.startsWith("http") ? <a href={href} className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}

/** The inset well a tile shows its visual in: the panel colour every piece still was captured on. */
export function Well({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("relative m-2 mb-0 flex min-h-0 flex-1 overflow-hidden rounded-[16px] bg-surface-2", className)}>{children}</div>;
}

/** A tile's caption under its well: a short title and one line. */
export function Caption({ title, line, className }: { title: ReactNode; line: ReactNode; className?: string }) {
  return (
    <div className={cn("px-6 pt-4 pb-6", className)}>
      <p className="text-[15px] font-medium tracking-[-0.01em]">{title}</p>
      <p className="mt-1 text-[14px] leading-[21px] text-pretty text-muted">{line}</p>
    </div>
  );
}
