import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/effects/reveal";
import {
  Statement,
  statementGap,
  statementSection,
} from "@/components/ui/statement";
import { AdventCalendar } from "@/components/advent/calendar";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "SwiftPieces Advent",
  description:
    "The SwiftPieces advent: 25 doors through December, one a day at midnight Pacific. Free SwiftUI components, Pro screens and flows, games, Apple Watch apps, widgets and a few gifts.",
  path: "/advent",
});

/** The advent calendar: one door a day, Dec 1 to 25 (lib/advent-doors.ts, lib/advent.ts). */
export default function AdventPage() {
  return (
    <section className={cn("relative pb-28 md:pb-40", statementSection)}>
      <Container>
        <Reveal>
          <Statement quiet="One door a day through December, at midnight Pacific. Free pieces, Pro screens, games and a few gifts.">
            The SwiftPieces advent.
          </Statement>
        </Reveal>
        <div className={statementGap}>
          <AdventCalendar site="free" />
        </div>
      </Container>
    </section>
  );
}
