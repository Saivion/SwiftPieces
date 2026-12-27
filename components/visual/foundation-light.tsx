"use client";
import { useEffect, useRef } from "react";
import type { GrainStill } from "@/lib/plan-cover";
import { cn } from "@/lib/cn";

/**
 * The CSS stand-in in Foundation Light's own colours, shown in the server HTML and wherever WebGL2 is
 * missing. The same string as FALLBACK in lib/foundation-light.js, which can't be imported on the server.
 */
const FALLBACK =
  "radial-gradient(120% 90% at 30% 20%, #ffc1d6 0%, transparent 55%), radial-gradient(90% 80% at 80% 70%, #ff0000 0%, transparent 60%), radial-gradient(70% 60% at 20% 90%, #ffc1d6 0%, transparent 60%), linear-gradient(135deg, #ff0000, #4a0a08)";

/**
 * Foundation Light, the SwiftPieces accent ground (Chrome iris in the Pro badge colours, Peach moment,
 * Slow, Whisper), locked by Saivion on 2026-12-15. It replaces the Signature/ember grain on both sites.
 * Fills its positioned parent. `mode="still"` paints one frame (most surfaces); `mode="move"` drifts
 * slowly and is kept for the big closing moments. `seed` shifts the folds so no two surfaces match;
 * the colours never change. `still` shows a pre-painted copy in the server HTML (the pricing cover,
 * lib/plan-cover.ts) until the live frame is ready. Every surface on a page shares one WebGL2 context,
 * in a worker where the browser allows (lib/foundation-light.js); reduced motion shows stills; without WebGL2 the CSS stand-in stays.
 * Kept in step with SwiftPiecesPro components/brand/foundation-light.tsx.
 */
export function FoundationLight({ seed, mode = "still", still, className }: { seed: string; mode?: "still" | "move"; still?: GrainStill; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/lib/foundation-light").then(({ mount }) => {
      if (gone) return;
      // The live frame is drawn in a worker (lib/foundation-light.js), or at the next idle moment where a browser
      // can't; the pre-painted still steps aside only once it is on screen, so there is never a frame with neither.
      // NEXT_PUBLIC_FOUNDATION_LIGHT_WORKER=off draws on the page's own thread, as before.
      stop = mount(el, { mode, seed, worker: process.env.NEXT_PUBLIC_FOUNDATION_LIGHT_WORKER !== "off", onReady: () => { if (still) el.querySelector("img")?.style.setProperty("visibility", "hidden"); } });
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [seed, mode, still]);

  return (
    <div ref={ref} aria-hidden className={cn("foundation-light pointer-events-none absolute inset-0 overflow-hidden", className)} style={{ background: FALLBACK }}>
      {still ? (
        <img src={still.src} alt="" width={still.width} height={still.height} fetchPriority="high" className="absolute inset-0 size-full object-cover" style={{ backgroundImage: `url(${still.placeholder})`, backgroundSize: "cover" }} />
      ) : null}
    </div>
  );
}
