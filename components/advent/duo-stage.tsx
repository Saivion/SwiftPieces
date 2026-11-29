"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DOORS, kindLabel } from "@/lib/advent-doors";
import { adventDay } from "@/lib/advent";

/** Doan Labs' hosted iPhone Duo simulator (github.com/doan-labs/duo). */
const SIMULATOR = "https://duo.doan-labs.com/device/";
/** Where the simulator loads the advent app from (advent/duo/README.md): this origin in dev, Pro in production. */
const APP_ORIGIN =
  process.env.NEXT_PUBLIC_ADVENT_APP_ORIGIN ?? "https://pro.swiftpieces.com";
const APP_ID = "com.swiftpieces.advent";
const FREE = "https://swiftpieces.com";
const PRO = "https://pro.swiftpieces.com";

/**
 * The advent itself: the calendar app running in the real iPhone Duo simulator, opened flat. Every door,
 * logo and showcase happens inside the device. When a door is opened there, the app tells this page
 * which one (postMessage `swiftpieces-advent-open`), and the line under the device links to that drop.
 */
export function DuoStage({ site }: { site: "free" | "pro" }) {
  const [day, setDay] = useState<number | null>(null);
  const [today, setToday] = useState(0);
  useEffect(() => {
    setToday(adventDay());
    const on = (e: MessageEvent) => {
      const d = (e.data as { type?: string; day?: unknown } | null) ?? null;
      if (
        d?.type === "swiftpieces-advent-open" &&
        typeof d.day === "number" &&
        Number.isInteger(d.day)
      )
        setDay(d.day);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  const src = `${SIMULATOR}?${new URLSearchParams({ dev: APP_ORIGIN, app: APP_ID, deg: "180", yaw: "0", hud: "0" })}`;
  // Only a door that is open today links anywhere, whatever the frame says.
  const door = day && day >= 1 && day <= today ? DOORS[day - 1] : undefined;
  const href = door?.href
    ? door.href.startsWith("http") || door.site === site
      ? door.href
      : `${door.site === "free" ? FREE : PRO}${door.href}`
    : undefined;

  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-[#f5f4f1] sm:aspect-[16/10]">
        <iframe
          src={src}
          title="The SwiftPieces advent, running in the iPhone Duo simulator"
          className="absolute inset-0 size-full border-0"
          allow="fullscreen"
        />
      </div>
      <div
        className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-3 text-[14.5px]"
        aria-live="polite"
      >
        {door ? (
          <>
            <span>
              <span className="text-muted">
                Day {door.day} · {kindLabel[door.kind]} ·{" "}
              </span>
              <span className="font-semibold">{door.title}</span>
              <span className="text-muted"> {door.line}</span>
            </span>
            {href ? (
              <Link
                href={href}
                className="inline-flex h-10 items-center rounded-[17px] bg-foreground px-4 font-semibold text-background"
              >
                Open {door.title}
              </Link>
            ) : null}
          </>
        ) : (
          <span className="text-muted">
            {today
              ? "Tap a door in the Duo to open it. A new one opens every midnight Pacific."
              : "The first door opens December 1 at midnight Pacific."}
          </span>
        )}
      </div>
    </div>
  );
}
