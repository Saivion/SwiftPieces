import Link from "next/link";
import { DoorLogo } from "@/components/advent/door-logo";
import { DOORS, kindLabel, type Door } from "@/lib/advent-doors";
import { cn } from "@/lib/cn";

const FREE = "https://swiftpieces.com";
const PRO = "https://pro.swiftpieces.com";

/** Where a door goes from this site: its drop, on whichever site it lives, or its own card here. */
function doorHref(door: Door, site: "free" | "pro"): string {
  if (!door.href) return `#day-${door.day}`;
  if (door.href.startsWith("http")) return door.href;
  return door.site === site
    ? door.href
    : `${door.site === "free" ? FREE : PRO}${door.href}`;
}

const tile =
  "relative flex aspect-square flex-col rounded-[22px] border border-line bg-surface p-3 sm:p-4";

/**
 * The 25 doors. Every door is prerendered twice, open (`data-door`) and still shut
 * (`data-door-lock`); public/advent-boot.js shows the right one before paint, so the calendar opens a
 * door at midnight Pacific without a deploy. Shut doors show only their number.
 */
export function AdventCalendar({ site }: { site: "free" | "pro" }) {
  return (
    <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3.5">
      {DOORS.map((door) => (
        <li key={door.day} id={`day-${door.day}`} className="scroll-mt-28">
          <Link
            href={doorHref(door, site)}
            data-door={door.day}
            className={cn(
              tile,
              "group text-foreground transition-transform duration-300 ease-out hover:-translate-y-0.5",
            )}
          >
            <span className="text-[12px] leading-none font-semibold text-muted tabular-nums">
              {door.day}
            </span>
            <DoorLogo day={door.day} className="mx-auto my-auto w-[58%]" />
            <span className="truncate text-[13px] leading-[18px] font-semibold sm:text-[14px]">
              {door.title}
            </span>
            <span className="truncate text-[11.5px] leading-[16px] text-muted">
              {kindLabel[door.kind]}
            </span>
          </Link>
          <div
            data-door-lock={door.day}
            className={cn(tile, "items-start justify-start")}
            aria-label={`Day ${door.day}, opens December ${door.day}`}
          >
            <span className="text-[12px] leading-none font-semibold text-muted tabular-nums">
              {door.day}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
