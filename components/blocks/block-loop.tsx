"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** How long a loop must stay off screen before its unfinished download is dropped, so a card at the edge of the window, or one scrolled past and straight back, keeps its stream. */
const RELEASE_AFTER_MS = 400;

/** Whether the whole loop is already buffered, so releasing it would only throw away bytes it already has. */
function fullyBuffered(v: HTMLVideoElement): boolean {
  const d = v.duration;
  if (!Number.isFinite(d) || d <= 0) return false;
  for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= 0.1 && v.buffered.end(i) >= d - 0.1) return true;
  return false;
}

/** Stop a video's download: with no source the request ends and nothing is kept. */
function release(v: HTMLVideoElement) {
  v.removeAttribute("src");
  v.load();
}

/**
 * A Pro block in motion, where Free can't run Pro's preview: its still, with one pass of its live loop over it
 * (public/pro-blocks/<id>.webp, .webm and .mp4, recorded from Pro's own card stage by Pro's
 * scripts/block-loops.ts). The loop starts on the still's frame and ends on it again, so it repeats without a
 * seam and fades in over the still without a jump.
 *
 * The video loads only when it first plays, and it plays only on screen in a visible tab, once the motion
 * gate has opened (components/motion-gate.tsx) and never under Reduce Motion. Paused, it rewinds and hands
 * back to the still, which is also what paints first, what search and screen readers get, and all that shows
 * without JavaScript.
 *
 * Pausing a video does not stop its download, and neither does unmounting it (PreviewFrame unmounts cards far
 * off screen). Loops scrolled past before they finished loading kept streaming while the visitor looked at
 * other cards; on a slow line two dozen of them starved the stills and loops actually on screen. So a loop
 * that has been off screen for RELEASE_AFTER_MS and is not fully buffered lets go of its source (the still is
 * showing by then, so nothing visible changes), and an unmounted one always does. Back on screen the source
 * returns and the loop plays from its start, as it always has after a pause. A fully buffered loop is never
 * released. The source is set from script (webm where the browser plays it, else mp4, as <source> would
 * choose); without JavaScript the still is all that shows, as before.
 */
export function BlockLoop({ still, loop, alt, eager = false, fit = "cover" }: { still: string; loop: string; alt: string; eager?: boolean; fit?: "cover" | "contain" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const src = video.canPlayType("video/webm") ? `${loop}.webm` : `${loop}.mp4`;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    let open = Boolean(document.documentElement.dataset.motion);
    let releaseTimer = 0;
    const sync = () => {
      window.clearTimeout(releaseTimer);
      if (onScreen && open && !reduce.matches && !document.hidden) {
        if (!video.getAttribute("src")) video.src = src;
        void video.play().catch(() => {});
        return;
      }
      if (!video.paused) video.pause();
      if (!onScreen) {
        releaseTimer = window.setTimeout(() => {
          // Nothing to cancel if it never started loading; nothing to gain if it already has every byte.
          if (!video.getAttribute("src") || fullyBuffered(video) || (video.readyState === 0 && video.networkState !== video.NETWORK_LOADING)) return;
          release(video);
        }, RELEASE_AFTER_MS);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    }, { threshold: 0.2 });
    io.observe(video);
    const gate = () => {
      open = true;
      sync();
    };
    window.addEventListener("sp:motion", gate, { once: true });
    reduce.addEventListener("change", sync);
    // The browser pauses video in a hidden tab and, for a video started from script, never resumes it.
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(releaseTimer);
      io.disconnect();
      window.removeEventListener("sp:motion", gate);
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
      release(video);
    };
  }, [loop]);
  const media = cn("absolute inset-0 size-full", fit === "cover" ? "object-cover" : "object-contain");
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static still; next/image would re-encode it per width for no gain */}
      <img src={still} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={media} />
      <video
        ref={ref}
        aria-hidden
        muted
        loop
        playsInline
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={(e) => {
          if (e.currentTarget.getAttribute("src")) e.currentTarget.currentTime = 0;
          setPlaying(false);
        }}
        className={cn(media, "transition-opacity duration-300", playing ? "opacity-100" : "opacity-0")}
      />
    </>
  );
}
