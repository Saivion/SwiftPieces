"use client";
import { useEffect, useRef, useState } from "react";
import { PiecePreview } from "@/components/previews";
import { PreviewSlot } from "@/components/previews/placeholder";
import { usePreviewMount } from "@/components/previews/frame";
import { Parallax, Tilt } from "@/components/sections/stage";
import { cn } from "@/lib/cn";

/**
 * The Free home hero's visual, Clear glass (2026-12-16, the C10-Home boards): a calm wall of whole pieces
 * laid back on the stage, each in its own well, held still (no drifting columns). Ten columns eight rows deep,
 * drawn smaller, so the wall fills the stage to its corners (Saivion, 2026-12-22: more than three rows;
 * 2026-12-26: the 9 by 6 grid left the top-left corner bare). Corner wells outside the stage never mount.
 * The pieces are their live web previews, so the wall follows whatever the previews look like; the wells are blank until the
 * stage nears the viewport, never an old still. The whole wall mounts and unmounts at once from the flat
 * stage: each tilted well watching itself (PreviewFrame) left the top corner wells blank although on screen.
 *
 * Read across rows, neighbours differ in kind: lists beside controls beside data.
 */
const WALL = [
  "GlassModeBar", "FlipCard", "StreamingReply", "ElasticButton", "PagedList", "FilterRail", "StoryStrip", "PinToTop", "RatingScrub", "LinkPreview",
  "SwipeActionRow", "LiquidSwitch", "FloatingDock", "ReactionToggle", "SelectMenu", "GuestsPill", "TimeSlotPicker", "NowPlaying", "UndoPill", "FanStack",
  "TaskRow", "QRCode", "SplitStepper", "ScrubChart", "UnitToggle", "Toast", "SlideToPay", "SwatchPicker", "RingBreakdown", "SkeletonLoader",
  "DateStrip", "CommitButton", "StatusTimeline", "GlassSegments", "AmountField", "LiveStat", "ReminderPill", "WaveformScrub", "TokenField", "FormField",
  "ViewToggle", "ActivityHeatmap", "StatusMorph", "DatePill", "NoticeStack", "SizePicker", "Odometer", "PromptChips", "TrackingTabs", "ExpandingTrack",
  "InterestChips", "TimerDial", "ConfirmSheet", "ScrubStepper", "WalletStack", "RangeSlider", "GlassQuickAdd", "RelativeTime", "StepTrail", "StepTray",
  "ReorderList", "HoldToConfirm", "DateRangePicker", "ZoomDial", "ChoiceGroup", "PermissionSheet", "TranslateToggle", "SplitButton", "SecureEntry", "GlassActionMenu",
  "MotionCard", "InlineAdd", "FlipCountdown", "AttachmentTray", "SortReflow", "StretchHeader", "DoneSinks", "PhotoViewer", "AssistantOrb", "MapExpand",
];

/** The wall's columns; WALL is read across them, eight rows deep. */
const COLS = 10;

/** The wall's tilt: laid back, then turned, as in the boards. */
const TILT = "perspective(3200px) rotateX(48deg) rotateZ(-30deg)";

/** How far the wall drifts against the pointer at the stage's edge, in px. */
const DRIFT = 18;

export function GlassWall({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // The wall mounts, keeps its place and unmounts on the same terms as every other preview.
  const { inView, close } = usePreviewMount(ref);
  // The grid is wider and taller than the stage, so its corner wells fall outside it; only the wells that
  // reach into the stage, drift included, mount a preview, so nothing animates where no one can see it.
  const [shown, setShown] = useState<boolean[] | null>(null);
  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const measure = () => {
      const s = stage.getBoundingClientRect();
      setShown([...stage.querySelectorAll("[data-well]")].map((el) => {
        const r = el.getBoundingClientRect();
        return r.right > s.left - DRIFT && r.left < s.right + DRIFT && r.bottom > s.top - DRIFT && r.top < s.bottom + DRIFT;
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);
  return (
    <Tilt className={cn("relative overflow-hidden rounded-[20px] bg-stage", className)}>
      <div ref={ref} aria-hidden className="absolute inset-0" style={inView && !close ? { contentVisibility: "hidden" } : undefined}>
        {/* The wall drifts against the pointer, as the agent scene's phone does. */}
        <Parallax depth={-DRIFT} className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 size-0 origin-top-left scale-[0.36] sm:scale-[0.5] lg:scale-[0.7]">
            <div className="grid gap-4" style={{ width: COLS * 262 + (COLS - 1) * 16, gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, transform: `translate(-50%, -50%) ${TILT}` }}>
              {WALL.map((name, i) => (
                <div key={name} className="h-[262px] overflow-hidden rounded-[24px] bg-background shadow-[0_0_0_1px_var(--line)]">
                  {/* The same stage PreviewFrame draws with tone "clear". Each well is its own layer (will-change), so the
                      browser lays out the wall's few hundred moving parts per well instead of across the whole tilted
                      wall: building layers took about 3.5x less time each frame (2026-12-27). */}
                  <Well name={name} show={inView && Boolean(shown?.[i])} />
                </div>
              ))}
            </div>
          </div>
        </Parallax>
      </div>
    </Tilt>
  );
}

/** One well. It tells its preview where it is, so wells on screen mount first (components/previews/index.tsx). */
function Well({ name, show }: { name: string; show: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} data-well className="stage-clear relative isolate size-full overflow-hidden font-normal select-none [container-type:size] will-change-transform">
      {show ? (
        <PreviewSlot value={{ placeholder: null, ref }}>
          <PiecePreview name={name} />
        </PreviewSlot>
      ) : null}
    </div>
  );
}
