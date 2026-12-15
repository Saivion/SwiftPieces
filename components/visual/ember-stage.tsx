import { FoundationLight } from "@/components/visual/foundation-light";
import type { GrainStill } from "@/lib/plan-cover";
import { cn } from "@/lib/cn";

/**
 * The accent ground under white type, as on SwiftPieces Pro (components/previews/ember-stage.tsx). Since
 * 2026-12-15 it is Foundation Light (components/visual/foundation-light.tsx), which replaced the
 * Signature/ember grain. Fills its positioned parent, under the content. `move` is for the big closing
 * moments only; everything else is a still. `still` shows a pre-painted copy at once (the pricing card,
 * lib/plan-cover.ts).
 */
export function EmberStage({ seed, move = false, still, className }: { seed: string; move?: boolean; still?: GrainStill; className?: string }) {
  return (
    <div aria-hidden className={cn("ember-stage", className)}>
      <FoundationLight seed={seed} mode={move ? "move" : "still"} still={still} />
    </div>
  );
}
