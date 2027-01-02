"use client";
import { Activity, createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { PiecePreview as SharedPiecePreview } from "@/components/previews";
import { usePreviewMount } from "@/components/previews/frame";
import { useInView } from "@/lib/use-in-view";
import { Parallax, Tilt } from "@/components/sections/stage";
import { cn } from "@/lib/cn";
import { PreviewSlot } from "@/components/previews/placeholder";
import { isWebKit } from "@/components/previews/piece-liquid";
import { LEAN } from "@/components/previews/lean";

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

/**
 * How near the window the wall has to be for its pieces to play, as a share of the window's height (2026-12-26).
 * Past it the mounted wall is parked (React's Activity, hidden): each preview keeps its DOM and its state, but its
 * timers and frame loops stop and it is taken out of rendering (display: none), so it costs nothing while away.
 * Brought back, each piece carries on from the step it was on (a scripted loop starts its script again from there;
 * CSS loops start again), all before it is back on screen. The margin is a little wider than the one at which the
 * browser starts painting the wall again (CLOSE in previews/frame.tsx), so it is always playing by then.
 */
const PLAY = "25% 0px 25% 0px";

/**
 * How many parked wells wake per frame when the wall comes back (2026-12-26). Waking all of them in one go was one
 * long frame on a slow phone; a few at a time, the wells that reach lowest on the stage (the edge that comes back into
 * view first) leading, keeps each frame short. The first mount still starts every well at once.
 */
const WAKE = 6;

/**
 * The CSS transition and animation events React listens for at the page's root (2026-12-30). The wall's pieces start
 * and end some 1,600 transitions and animations a second, and React took each one through its own event system twice
 * (capture and bubble), walking from the element up to the root to look for an onTransitionEnd or the like, of which
 * the previews have none (lib/preview-motion-events.test.ts keeps it so). That was about a fifth of the wall's script
 * time. `useQuietMotionEvents` stops them at the window before they reach React; nothing on the page draws differently.
 */
const MOTION_EVENTS = ["transitionrun", "transitionstart", "transitionend", "transitioncancel", "animationstart", "animationend", "animationiteration"] as const;
/** The two the WebKit glass sync listens for on the pieces' own elements (useGlassSync, previews/piece-liquid.tsx). */
const GLASS_SYNC_EVENTS: readonly string[] = ["transitionrun", "animationstart"];

function useQuietMotionEvents(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const stage = ref.current;
    if (!stage || !LEAN) return;
    const stopInside = (e: Event) => { if (e.target instanceof Node && stage.contains(e.target)) e.stopPropagation(); };
    const stopHere = (e: Event) => e.stopPropagation();
    // On WebKit the glass sync has to hear two of them on the wells' own elements, so those two are stopped only as
    // they leave the wall, which still spares React's bubble pass.
    const webkit = isWebKit();
    const early = MOTION_EVENTS.filter((t) => !(webkit && GLASS_SYNC_EVENTS.includes(t)));
    const late = MOTION_EVENTS.filter((t) => webkit && GLASS_SYNC_EVENTS.includes(t));
    for (const t of early) window.addEventListener(t, stopInside, true);
    for (const t of late) stage.addEventListener(t, stopHere);
    return () => {
      for (const t of early) window.removeEventListener(t, stopInside, true);
      for (const t of late) stage.removeEventListener(t, stopHere);
    };
  }, [ref]);
}

/** Whether a well's piece plays now, by the piece's name; GlassWall gives it. Outside a wall every piece plays. */
const WallPlaying = createContext<(name: string) => boolean>(() => true);
const WALL_INDEX = new Map(WALL.map((name, i) => [name, i]));

/**
 * A well's piece: the shared PiecePreview, parked (React's Activity, hidden) while the wall says so (WallPlaying).
 * It keeps the shared component's name, so the wells' markup below stays the plain preview it was.
 */
function PiecePreview({ name }: { name: string }) {
  const playing = useContext(WallPlaying)(name);
  return (
    <Activity mode={playing ? "visible" : "hidden"}>
      <SharedPiecePreview name={name} />
    </Activity>
  );
}

export function GlassWall({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // The wall mounts, keeps its place and unmounts on the same terms as every other preview.
  const { inView, close } = usePreviewMount(ref);
  useQuietMotionEvents(ref);
  // One observer for the whole wall, not one per well: mounted but well out of sight, the previews sit parked instead of
  // running their loops for no one. Anything on screen, or about to be, always plays.
  const playing = useInView(ref, { margin: PLAY });
  // How many wells are awake, in `rank` order. A fresh mount starts every well at once, as before; only waking a parked
  // wall goes a few wells a frame (WAKE).
  const [awake, setAwake] = useState(Infinity);
  const parked = useRef(false);
  const [rank, setRank] = useState<number[]>([]);
  const ranked = useRef(0);
  useEffect(() => {
    if (!inView) {
      parked.current = false;
      setAwake(Infinity);
      return;
    }
    if (!playing) {
      parked.current = true;
      setAwake(0);
      return;
    }
    if (!parked.current) {
      setAwake(Infinity);
      return;
    }
    let n = 0;
    let frame = 0;
    const wake = () => {
      n += WAKE;
      if (n < ranked.current) {
        setAwake(n);
        frame = requestAnimationFrame(wake);
      } else {
        parked.current = false;
        setAwake(Infinity);
      }
    };
    wake();
    return () => cancelAnimationFrame(frame);
  }, [playing, inView]);
  // The grid is wider and taller than the stage, so its corner wells fall outside it; only the wells that
  // reach into the stage, drift included, mount a preview, so nothing animates where no one can see it.
  const [shown, setShown] = useState<boolean[] | null>(null);
  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const measure = () => {
      const s = stage.getBoundingClientRect();
      const rects = [...stage.querySelectorAll("[data-well]")].map((el) => el.getBoundingClientRect());
      const shownNow = rects.map((r) => r.right > s.left - DRIFT && r.left < s.right + DRIFT && r.bottom > s.top - DRIFT && r.top < s.bottom + DRIFT);
      setShown(shownNow);
      // Wake order among the mounted wells: the ones that reach lowest on the stage first.
      const order = rects.map((r, i) => [r.bottom, i] as const).filter(([, i]) => shownNow[i]).sort((a, b) => b[0] - a[0]);
      const next: number[] = [];
      order.forEach(([, i], k) => { next[i] = k; });
      ranked.current = order.length;
      setRank(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);
  // A well plays while the wall plays and its turn to wake has come (rank, awake).
  const wellPlaying = (name: string) => playing && (rank[WALL_INDEX.get(name) ?? 0] ?? 0) < awake;
  return (
    <Tilt className={cn("relative overflow-hidden rounded-[20px] bg-stage", className)}>
      <WallPlaying value={wellPlaying}>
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
      </WallPlaying>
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
