import { Container } from "@/components/ui/container";
import { Button, Arrow } from "@/components/ui/button";
import { Reveal } from "@/components/effects/reveal";
import { FoundationLight } from "@/components/visual/foundation-light";
import { sectionBody } from "@/components/sections/feature-row";
import { pro } from "@/lib/site";
import { getRegistryIndex } from "@/lib/registry";
import { cn } from "@/lib/cn";

/**
 * The close of the library pages (components, a hub, blocks), the same shape as the landing's close band
 * (Clear glass): Foundation Light under its pale veil, ink type, an ink primary beside a glass secondary.
 */
export function CTA() {
  return (
    <section className="relative pt-12 pb-24 sm:pt-[68px] sm:pb-[136px]">
      <Container>
        <Reveal>
          <div className="grain-ink relative isolate flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-[28px] px-6 py-16 text-center">
            {/* Foundation Light, moving slowly under ink type (.grain-ink, app/globals.css). */}
            <FoundationLight seed="library-cta" mode="move" className="-z-10" />
            <h2 className="mx-auto max-w-[640px] text-[26px] leading-[1.2] font-normal tracking-[-0.02em] text-balance sm:text-[30px] lg:text-[32px] lg:tracking-[-0.025em]">
              Ready to build something better?
            </h2>
            <p className={cn("mx-auto mt-3 max-w-[520px]", sectionBody)}>
              {getRegistryIndex().length} pieces, one file each, yours to keep. Start with the
              library or see what the whole app looks like.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <Button href="/docs/components">
                Get started <Arrow />
              </Button>
              <Button href={pro.home} variant="secondary">
                Explore Pro <Arrow />
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
