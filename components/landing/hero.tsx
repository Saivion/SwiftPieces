import { Container } from "@/components/ui/container";
import { Button, Arrow } from "@/components/ui/button";
import { NewBadge } from "@/components/ui/new-badge";
import { Reveal } from "@/components/effects/reveal";
import { GlassWall } from "@/components/landing/glass-wall";
import { body, display } from "@/components/landing/type";
import { getRegistryIndex } from "@/lib/registry";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";

const count = getRegistryIndex().length;

/** The Games launch, as a quiet line above the claim: the outline New chip and a text link. */
function Announcement({ className }: { className?: string }) {
  return (
    <a href={pro.games} className={cn("group inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-foreground", className)}>
      <NewBadge />
      Introducing SwiftPieces Games
      <Arrow className="size-3.5" />
    </a>
  );
}

function Actions({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      <Button href="/components">Browse components <Arrow /></Button>
      <Button href="/docs/installation" variant="secondary">Install the CLI</Button>
    </div>
  );
}

/**
 * The top of the page, Clear glass (2026-12-16, the C10-Home boards): the claim centred in two tones, one
 * body line, the ink primary beside a glass secondary, and under it the stage, a tray holding a calm wall of
 * whole pieces (GlassWall). No ribbon, glows or colour wall; the hero never crosses the frame's lines.
 * The old ribbon (components/visual/hero-lines.tsx) and the drifting still wall (tiles.tsx HeroTile) stay in the repo.
 */
export function Hero() {
  return (
    <section className="relative">
      <Container>
        <div className="flex flex-col items-center pt-14 pb-12 text-center sm:pt-20">
          <Reveal priority><Announcement /></Reveal>
          <Reveal priority delay={0.1}>
            <h1 className={cn(display, "mx-auto mt-5 max-w-[600px]")}>
              SwiftPieces is a free library of SwiftUI components <span className="text-subtle">for apps worth an App Store feature.</span>
            </h1>
          </Reveal>
          <Reveal priority delay={0.15}>
            <p className={cn(body, "mx-auto mt-4 max-w-[520px]")}>{count} components with motion, haptics and VoiceOver. One Swift file each, added by copy, the CLI or your agent.</p>
          </Reveal>
          <Reveal priority delay={0.2}><Actions className="mt-7 justify-center" /></Reveal>
        </div>
        <Reveal priority delay={0.3} className="rounded-[28px] bg-surface p-2">
          <GlassWall className="h-[360px] sm:h-[460px] lg:h-[524px]" />
        </Reveal>
      </Container>
    </section>
  );
}
