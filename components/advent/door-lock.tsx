import type { ReactNode } from "react";
import Link from "next/link";

/**
 * A page behind an advent door (lib/advent.ts). It is prerendered whole, so the door opens on time
 * without a deploy: public/advent-boot.js hides the page (`data-door`) until its day and hides this
 * notice (`data-door-lock`) from that day on. Anything that hands out source or a download is
 * checked on the server as well (getOpenItem).
 */
export function DoorLock({
  door,
  children,
}: {
  door: number | null;
  children: ReactNode;
}) {
  if (!door) return <>{children}</>;
  return (
    <>
      <section
        data-door-lock={door}
        className="mx-auto flex min-h-[60vh] max-w-[560px] flex-col items-center justify-center px-4 py-24 text-center"
      >
        <p className="text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">
          Advent · Day {door}
        </p>
        <h1 className="mt-3 text-[32px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance sm:text-[40px]">
          This one opens on December {door}.
        </h1>
        <p className="mt-3 text-[15px] leading-[24px] text-muted">
          Every door opens at midnight Pacific.
        </p>
        <Link
          href="/advent"
          className="mt-7 inline-flex h-11 items-center rounded-[18px] bg-foreground px-5 text-[14.5px] font-semibold text-background"
        >
          See the calendar
        </Link>
      </section>
      <div data-door={door} className="contents">
        {children}
      </div>
    </>
  );
}
