"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { answeredRelease, askRelease, CHECK_MS, isSettled, rememberAnswer, track, type Seen } from "@/lib/new-version";

// Same component in swiftpieces.com and pro.swiftpieces.com (components/layout/new-version.tsx): keep them in step.

const ring = "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * "This site has a new version", at the bottom left of a page that was open when a release went live. How it knows is in
 * lib/new-version.ts. The page only ever reloads when the visitor presses Update.
 *
 * A reload loses what isn't saved, so it stays away from the paths in `quiet` (studios, sign-in, the account) and from
 * any page the visitor has typed or picked something on, until they go to another page.
 *
 * It rides in the layout's own bundle instead of loading on demand: once a release is out, the old build's files are
 * gone from the server, so code fetched at that moment would be a 404.
 */
export function NewVersion({ release, quiet }: { release: number; quiet: string[] }) {
  const pathname = usePathname();
  /** The newer release on offer, or 0. */
  const [offer, setOffer] = useState(0);
  const [edited, setEdited] = useState(false);
  const [updating, setUpdating] = useState(false);
  const answered = useRef(0);

  useEffect(() => {
    // Not in development, and not in the Pro page that swiftpieces.com frames out of sight (/embed/session).
    if (!release || process.env.NODE_ENV !== "production" || window.top !== window) return;
    answered.current = answeredRelease();
    let seen: Seen = null;
    let asked = Date.now();
    const check = async () => {
      // Half, so that coming back to the tab asks at once, and a timer that fires a moment early still does.
      if (document.visibilityState !== "visible" || Date.now() - asked < CHECK_MS / 2) return;
      asked = Date.now();
      const answer = await askRelease();
      if (answer === null) return;
      seen = track(release, seen, answer, Date.now());
      setOffer(isSettled(seen, Date.now()) ? seen.release : 0);
    };
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [release]);

  useEffect(() => {
    setEdited(false);
    const onInput = () => setEdited(true);
    document.addEventListener("input", onInput, true);
    return () => document.removeEventListener("input", onInput, true);
  }, [pathname]);

  const answer = () => {
    answered.current = offer;
    rememberAnswer(offer);
  };
  const later = () => {
    answer();
    setOffer(0);
  };
  const update = () => {
    answer();
    setUpdating(true);
    window.location.reload();
  };

  const shown = updating || (offer > answered.current && !edited && !quiet.some((path) => pathname.startsWith(path)));
  return (
    // Always on the page, so a screen reader announces what appears in it. In the docs it starts past the sidebar,
    // whose last row (What's new) sits in this corner.
    <div
      role="status"
      onKeyDown={(e) => e.key === "Escape" && !updating && later()}
      className="pointer-events-none fixed bottom-4 left-4 z-[35] max-w-[calc(100vw-2rem)] sm:bottom-6 sm:left-6 md:[[data-docs]_&]:left-[calc(var(--docs-canvas-l)+12px)] print:hidden"
    >
      {shown ? (
        <div className="sp-enter glass pointer-events-auto flex items-center gap-1 rounded-[20px] p-1.5 pl-4">
          <p className="mr-2.5 text-[13.5px] font-medium tracking-[-0.01em] text-foreground">This site has a new version</p>
          <button type="button" onClick={update} aria-busy={updating} className={cn(ring, "btn-solid h-9 rounded-[14px] px-3.5 text-[13.5px] font-medium")}>
            {updating ? "Updating…" : "Update"}
          </button>
          <button type="button" onClick={later} aria-label="Not now" className={cn(ring, "flex size-9 shrink-0 items-center justify-center rounded-[14px] text-subtle transition-colors hover:bg-fill hover:text-foreground")}>
            <svg aria-hidden viewBox="0 0 16 16" className="ai ai-close size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}
