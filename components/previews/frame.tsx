"use client";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useInView } from "@/lib/use-in-view";
import { PreviewSlot } from "@/components/previews/placeholder";
import { isLite, useSettled } from "@/lib/scroll-idle";
import { cn } from "@/lib/cn";

/** How far outside the window a preview mounts, and how far it can go before it unmounts, as a share of the window's height. */
const CLOSE = "20% 0px 20% 0px";
const MOUNT = "60% 0px 60% 0px";
const KEEP = "150% 0px 150% 0px";
const MOUNT_LITE = "50% 0px 50% 0px";
const KEEP_LITE = "120% 0px 120% 0px";

/** Whether the previews on this stage should be mounted (`inView`), and whether it is on screen or nearly so (`close`). */
export function usePreviewMount(ref: RefObject<HTMLElement | null>): { inView: boolean; close: boolean } {
  // Phones keep fewer previews alive at once.
  const [lite] = useState(isLite);
  const near = useInView(ref, { margin: lite ? MOUNT_LITE : MOUNT });
  const kept = useInView(ref, { margin: lite ? KEEP_LITE : KEEP });
  const was = useRef(false);
  was.current = near || (was.current && kept);
  // On a phone the preview mounts (and unmounts) once a scroll settles, not mid-scroll (lib/scroll-idle.ts).
  const inView = useSettled(was.current);
  // Mounted but not yet close: the preview keeps its place in its loop, and the browser skips its style, layout and paint.
  const close = useInView(ref, { margin: CLOSE });
  return { inView, close };
}

/**
 * Preview stage. Children mount only while near the viewport so canvases and
 * timers never run far off-screen. Aspect stays fixed so grids never reflow.
 * A preview mounts a full screen before it scrolls into view and stays mounted until it is well past
 * (2026-12-20): mounting at the edge of the window meant every piece was seen starting its loop from
 * the top as it arrived, and started over again after a short scroll away and back.
 * `clear` drops the ground entirely, for stages drawn straight onto a dashed frame (the landing visuals).
 * The stage is a size container, so previews can scale with `cqw`/`cqh` between the 330 px grid card and the 560 px docs header.
 * Clear glass (2026-12-16): text is regular (400) unless a piece asks for medium (500); no semibold or bold.
 */
export function PreviewFrame({
  children,
  className,
  aspect = "aspect-[4/3]",
  tone = "dark",
  placeholder,
}: {
  children: ReactNode;
  className?: string;
  aspect?: string;
  tone?: "dark" | "black" | "light" | "clear";
  /** Shown until the live preview mounts, and in the server HTML: a still of the preview (a piece page's own image). */
  placeholder?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { inView, close } = usePreviewMount(ref);
  return (
    <div
      ref={ref}
      style={inView && !close ? { contentVisibility: "hidden" } : undefined}
      className={cn("relative isolate overflow-hidden rounded-[var(--radius)] font-normal select-none [container-type:size]", aspect, (tone === "dark" || tone === "black") && "stage-ground", tone === "light" && "bg-[#f0f0f0] text-black", tone === "clear" && "stage-clear", className)}
    >
      {inView ? <PreviewSlot value={{ placeholder: placeholder ?? null, ref }}>{children}</PreviewSlot> : (placeholder ?? null)}
    </div>
  );
}

export function Center({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("absolute inset-0 flex items-center justify-center p-6", className)}>{children}</div>;
}
