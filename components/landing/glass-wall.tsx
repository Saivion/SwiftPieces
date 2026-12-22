"use client";
import { useEffect, useRef, useState } from "react";
import { PiecePreview } from "@/components/previews";
import { useInView } from "@/lib/use-in-view";
import { useSettled } from "@/lib/scroll-idle";
import { cn } from "@/lib/cn";

/**
 * The Free home hero's visual, Clear glass (2026-12-16, the C10-Home boards): a calm wall of whole pieces
 * laid back on the stage, each in its own well, held still (no drifting columns). Nine columns six rows deep,
 * drawn smaller, so the wall fills the stage to its corners (Saivion, 2026-12-22: more than three rows).
 * The pieces are their live web previews, so the wall follows whatever the previews look like; the wells are blank until the
 * stage nears the viewport, never an old still. The whole wall mounts and unmounts at once from the flat
 * stage: each tilted well watching itself (PreviewFrame) left the top corner wells blank although on screen.
 *
 * Read across rows, neighbours differ in kind: lists beside controls beside data.
 */
const WALL = [
  "SwipeActionRow", "LiquidSwitch", "FloatingDock", "ReactionToggle", "SelectMenu", "GuestsPill", "TimeSlotPicker", "NowPlaying", "UndoPill",
  "TaskRow", "QRCode", "SplitStepper", "ScrubChart", "UnitToggle", "Toast", "SlideToPay", "SwatchPicker", "RingBreakdown",
  "DateStrip", "CommitButton", "StatusTimeline", "GlassSegments", "AmountField", "LiveStat", "ReminderPill", "WaveformScrub", "TokenField",
  "ViewToggle", "ActivityHeatmap", "StatusMorph", "DatePill", "NoticeStack", "SizePicker", "Odometer", "PromptChips", "TrackingTabs",
  "InterestChips", "TimerDial", "ConfirmSheet", "ScrubStepper", "WalletStack", "RangeSlider", "GlassQuickAdd", "RelativeTime", "StepTrail",
  "ReorderList", "HoldToConfirm", "DateRangePicker", "ZoomDial", "ChoiceGroup", "PermissionSheet", "TranslateToggle", "SplitButton", "SecureEntry",
];

/** The wall's columns; WALL is read across them, six rows deep. */
const COLS = 9;

/** The wall's tilt: laid back, then turned, as in the boards. */
const TILT = "perspective(3200px) rotateX(48deg) rotateZ(-30deg)";

export function GlassWall({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // On a phone the wall mounts (and unmounts) once a scroll settles, not mid-scroll (lib/scroll-idle.ts).
  const inView = useSettled(useInView(ref, { margin: "20% 0px 20% 0px" }));
  // The grid is wider and taller than the stage, so its corner wells fall outside it; only the wells that
  // reach into the stage mount a preview, so nothing animates where no one can see it.
  const [shown, setShown] = useState<boolean[] | null>(null);
  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const measure = () => {
      const s = stage.getBoundingClientRect();
      setShown([...stage.querySelectorAll("[data-well]")].map((el) => {
        const r = el.getBoundingClientRect();
        return r.right > s.left && r.left < s.right && r.bottom > s.top && r.top < s.bottom;
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden className={cn("relative overflow-hidden rounded-[20px] bg-stage", className)}>
      <div className="absolute top-1/2 left-1/2 size-0 origin-top-left scale-[0.36] sm:scale-[0.5] lg:scale-[0.7]">
        <div className="grid gap-4" style={{ width: COLS * 262 + (COLS - 1) * 16, gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, transform: `translate(-50%, -50%) ${TILT}` }}>
          {WALL.map((name, i) => (
            <div key={name} className="h-[262px] overflow-hidden rounded-[24px] bg-background shadow-[0_0_0_1px_var(--line)]">
              {/* The same stage PreviewFrame draws with tone "clear". */}
              <div data-well className="stage-clear relative isolate size-full overflow-hidden font-normal select-none [container-type:size]">
                {inView && shown?.[i] ? <PiecePreview name={name} /> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
