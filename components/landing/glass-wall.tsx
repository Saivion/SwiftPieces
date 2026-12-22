import { PreviewFrame } from "@/components/previews/frame";
import { PiecePreview } from "@/components/previews";
import { Parallax, Tilt } from "@/components/sections/stage";
import { cn } from "@/lib/cn";

/**
 * The Free home hero's visual, Clear glass (2026-12-16, the C10-Home boards): a calm wall of whole pieces
 * laid back on the stage, each in its own well, held still (no drifting columns). The pieces are their
 * live web previews, so the wall follows whatever the previews look like; each well is blank until its
 * preview mounts near the viewport (PreviewFrame), never an old still.
 *
 * Read across rows, neighbours differ in kind: lists beside controls beside data.
 */
const WALL = [
  "SwipeActionRow", "LiquidSwitch", "FloatingDock", "ReactionToggle", "SelectMenu", "GuestsPill",
  "TaskRow", "QRCode", "SplitStepper", "ScrubChart", "UnitToggle", "Toast",
  "DateStrip", "CommitButton", "StatusTimeline", "GlassSegments", "AmountField", "LiveStat",
  "ViewToggle", "ActivityHeatmap", "StatusMorph",
];

/** The wall's tilt: laid back, then turned, as in the boards. */
const TILT = "perspective(3200px) rotateX(48deg) rotateZ(-30deg)";

export function GlassWall({ className }: { className?: string }) {
  return (
    <Tilt className={cn("relative overflow-hidden rounded-[20px] bg-stage", className)}>
      {/* The wall drifts against the pointer, as the agent scene's phone does. */}
      <Parallax depth={-18} className="absolute inset-0">
      <div aria-hidden className="absolute top-1/2 left-1/2 size-0 origin-top-left scale-[0.5] sm:scale-[0.72] lg:scale-100">
        <div className="grid w-[1940px] grid-cols-7 gap-4" style={{ transform: `translate(-50%, -50%) ${TILT}` }}>
          {WALL.map((name) => (
            <div key={name} className="h-[262px] overflow-hidden rounded-[24px] bg-background shadow-[0_0_0_1px_var(--line)]">
              <PreviewFrame aspect="" tone="clear" className="size-full rounded-none">
                <PiecePreview name={name} />
              </PreviewFrame>
            </div>
          ))}
        </div>
      </div>
      </Parallax>
    </Tilt>
  );
}
