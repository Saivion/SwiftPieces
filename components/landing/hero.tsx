import { Container } from "@/components/ui/container";
import { Button, Arrow } from "@/components/ui/button";
import { NewBadge } from "@/components/ui/new-badge";
import { Reveal } from "@/components/effects/reveal";
import { HeroTile } from "@/components/landing/tiles";
import { body, display } from "@/components/landing/type";
import { getRegistryIndex } from "@/lib/registry";
import { HeroLines } from "@/components/visual/hero-lines";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";

const count = getRegistryIndex().length;

/** The Games launch, as a quiet line above the claim. */
function Announcement({ className }: { className?: string }) {
  return (
    <a href={pro.games} className={cn("group inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-foreground", className)}>
      <NewBadge className="h-[20px] px-2" />
      Introducing SwiftPieces Games
      <Arrow className="size-3.5" />
    </a>
  );
}

function Actions({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button href="/components" size="sm">Browse components <Arrow /></Button>
      <Button href="/docs/installation" size="sm" variant="secondary">Install the CLI</Button>
    </div>
  );
}

/**
 * The top of the page, in the landing frame: the claim centred, the ribbon of hairlines behind it and
 * the wall of pieces under it, all inside the content edges (Saivion, 2026-12-15: hero visuals never
 * cross the frame's lines), as on pro.swiftpieces.com.
 */
export function Hero() {
  return (
    <section className="relative">
      <Container>
        <div className="relative overflow-x-clip">
          {/* The ribbon of hairlines, the same dense silk as Pro's hero. It starts up behind the promo bar
              and the see-through navbar so it leaves through the top of the window, and it is clipped at
              the content edges so it never crosses the frame. */}
          <HeroLines className="pointer-events-none absolute inset-x-0 -top-[calc(var(--nav-h)+var(--promo-h))] z-0 h-[calc(100%+var(--nav-h)+var(--promo-h))] w-full" />
          <div className="relative z-10 flex flex-col items-center pt-14 pb-10 text-center sm:pt-20 sm:pb-12">
            <Reveal priority><Announcement /></Reveal>
            <Reveal priority delay={0.1}>
              <h1 className={cn(display, "mx-auto mt-5 max-w-[640px]")}>
                SwiftPieces is a free library of SwiftUI components <span className="text-muted">for apps worth an App Store feature.</span>
              </h1>
            </Reveal>
            <Reveal priority delay={0.15}>
              <p className={cn(body, "mx-auto mt-4 max-w-[560px]")}>{count} components with motion, haptics and VoiceOver. One Swift file each, added by copy, the CLI or your agent.</p>
            </Reveal>
            <Reveal priority delay={0.2}><Actions className="mt-7 justify-center" /></Reveal>
          </div>
          <div className="relative z-10"><HeroTile /></div>
        </div>
      </Container>
    </section>
  );
}
