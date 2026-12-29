"use client";
import dynamic from "next/dynamic";
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { PreviewSlot } from "./placeholder";

/**
 * Web-equivalent animated previews of pieces, keyed by Swift type name, each loaded on demand (one chunk per file below). Not next/dynamic: previews only
 * ever mount in the browser (PreviewFrame and the home wall render nothing for them on the server),
 * and a next/dynamic component with SSR has no Suspense boundary of its own, so one whose chunk
 * hadn't arrived suspended the page above it. On the home page React then held every other update
 * and started over each time one of the ~35 wall chunks landed, one after another: at 4x CPU about
 * 6 s of back-to-back render work before anything committed (10WH round 12). A Suspense boundary per
 * preview fixed that on a fast phone but not on a busy one: React never expires Suspense retries, so
 * with the main thread full of running previews the remaining wells stayed blank. So a preview loads
 * its chunk in an effect and renders once it's in, as an ordinary update; nothing suspends.
 */
const loaders: Record<string, () => Promise<ComponentType>> = {
  TextReveal: () => import("./text").then((m) => m.TextRevealPreview),
  PictureHeadline: () => import("./picture-headline").then((m) => m.PictureHeadlinePreview),
  GlassText: () => import("./text").then((m) => m.GlassTextPreview),
  Silk: () => import("./backgrounds").then((m) => m.SilkPreview),
  TouchGrid: () => import("./backgrounds").then((m) => m.TouchGridPreview),
  GlassSurface: () => import("./glass").then((m) => m.GlassSurfacePreview),
  GlassActionMenu: () => import("./glass").then((m) => m.GlassActionMenuPreview),
  GlassSegments: () => import("./glass").then((m) => m.GlassSegmentsPreview),
  GlassModeBar: () => import("./glass").then((m) => m.GlassModeBarPreview),
  GlassQuickAdd: () => import("./glass").then((m) => m.GlassQuickAddPreview),
  ElasticButton: () => import("./controls").then((m) => m.ElasticButtonPreview),
  CommitButton: () => import("./controls").then((m) => m.CommitButtonPreview),
  HoldToConfirm: () => import("./controls").then((m) => m.HoldToConfirmPreview),
  FanStack: () => import("./controls").then((m) => m.FanStackPreview),
  TimerDial: () => import("./controls").then((m) => m.TimerDialPreview),
  ExpandingTrack: () => import("./inputs").then((m) => m.ExpandingTrackPreview),
  ScrubStepper: () => import("./inputs").then((m) => m.ScrubStepperPreview),
  FilterRail: () => import("./inputs").then((m) => m.FilterRailPreview),
  SecureEntry: () => import("./inputs").then((m) => m.SecureEntryPreview),
  FlipCard: () => import("./cards").then((m) => m.FlipCardPreview),
  ParallaxCard: () => import("./cards").then((m) => m.ParallaxCardPreview),
  MotionCard: () => import("./cards").then((m) => m.MotionCardPreview),
  SwipeDeck: () => import("./cards").then((m) => m.SwipeDeckPreview),
  SwipeActionRow: () => import("./lists").then((m) => m.SwipeActionRowPreview),
  DepthCarousel: () => import("./lists").then((m) => m.DepthCarouselPreview),
  TaskRow: () => import("./lists").then((m) => m.TaskRowPreview),
  StatusTimeline: () => import("./lists").then((m) => m.StatusTimelinePreview),
  StretchHeader: () => import("./navigation").then((m) => m.StretchHeaderPreview),
  TrackingTabs: () => import("./navigation").then((m) => m.TrackingTabsPreview),
  FloatingDock: () => import("./navigation").then((m) => m.FloatingDockPreview),
  Toast: () => import("./sheets").then((m) => m.ToastPreview),
  ConfirmSheet: () => import("./sheets").then((m) => m.ConfirmSheetPreview),
  PermissionSheet: () => import("./sheets").then((m) => m.PermissionSheetPreview),
  ReactionToggle: () => import("./feedback").then((m) => m.ReactionTogglePreview),
  RatingScrub: () => import("./feedback").then((m) => m.RatingScrubPreview),
  StatusMorph: () => import("./feedback").then((m) => m.StatusMorphPreview),
  SkeletonLoader: () => import("./feedback").then((m) => m.SkeletonLoaderPreview),
  OutcomeScreen: () => import("./feedback").then((m) => m.OutcomeScreenPreview),
  DragToDismiss: () => import("./motion").then((m) => m.DragToDismissPreview),
  ScrubChart: () => import("./data").then((m) => m.ScrubChartPreview),
  RingBreakdown: () => import("./data").then((m) => m.RingBreakdownPreview),
  LiveStat: () => import("./data").then((m) => m.LiveStatPreview),
  Odometer: () => import("./data").then((m) => m.OdometerPreview),
  StreamingReply: () => import("./ai").then((m) => m.StreamingReplyPreview),
  ThinkingState: () => import("./ai").then((m) => m.ThinkingStatePreview),
  PromptChips: () => import("./ai").then((m) => m.PromptChipsPreview),
  SourceStack: () => import("./ai").then((m) => m.SourceStackPreview),
  PhotoViewer: () => import("./media").then((m) => m.PhotoViewerPreview),
  StoryStrip: () => import("./media").then((m) => m.StoryStripPreview),
  AssistantOrb: () => import("./ai").then((m) => m.AssistantOrbPreview),
  ThoughtOrb: () => import("./ai").then((m) => m.ThoughtOrbPreview),
  RangeSlider: () => import("./range-slider").then((m) => m.RangeSliderPreview),
  DateRangePicker: () => import("./date-range-picker").then((m) => m.DateRangePickerPreview),
  TokenField: () => import("./token-field").then((m) => m.TokenFieldPreview),
  AmountField: () => import("./amount-field").then((m) => m.AmountFieldPreview),
  FormField: () => import("./form-field").then((m) => m.FormFieldPreview),
  ExpandableText: () => import("./expandable-text").then((m) => m.ExpandableTextPreview),
  PagedList: () => import("./paged-list").then((m) => m.PagedListPreview),
  IndexScrubber: () => import("./index-scrubber").then((m) => m.IndexScrubberPreview),
  DragSelectGrid: () => import("./drag-select-grid").then((m) => m.DragSelectGridPreview),
  AttachmentTray: () => import("./attachment-tray").then((m) => m.AttachmentTrayPreview),
  FollowScroll: () => import("./follow-scroll").then((m) => m.FollowScrollPreview),
  AddressField: () => import("./address-field").then((m) => m.AddressFieldPreview),
  SignaturePad: () => import("./signature-pad").then((m) => m.SignaturePadPreview),
  LinkPreview: () => import("./link-preview").then((m) => m.LinkPreviewPreview),
  PhotoCropper: () => import("./photo-cropper").then((m) => m.PhotoCropperPreview),
  LocationPicker: () => import("./location-picker").then((m) => m.LocationPickerPreview),
  SpotlightTour: () => import("./spotlight-tour").then((m) => m.SpotlightTourPreview),
  ActivityHeatmap: () => import("./activity-heatmap").then((m) => m.ActivityHeatmapPreview),
  ScrollIsland: () => import("./scroll-island").then((m) => m.ScrollIslandPreview),
  StepTrail: () => import("./step-trail").then((m) => m.StepTrailPreview),
  WaveformScrub: () => import("./waveform-scrub").then((m) => m.WaveformScrubPreview),
  VoiceRecorder: () => import("./voice-recorder").then((m) => m.VoiceRecorderPreview),
  NowPlaying: () => import("./now-playing").then((m) => m.NowPlayingPreview),
  WalletStack: () => import("./wallet-stack").then((m) => m.WalletStackPreview),
  NoticeStack: () => import("./notice-stack").then((m) => m.NoticeStackPreview),
  RangeLens: () => import("./range-lens").then((m) => m.RangeLensPreview),
  LiquidSwitch: () => import("./pickers").then((m) => m.LiquidSwitchPreview),
  PageDots: () => import("./pickers").then((m) => m.PageDotsPreview),
  ChoiceGroup: () => import("./pickers").then((m) => m.ChoiceGroupPreview),
  SwatchPicker: () => import("./pickers").then((m) => m.SwatchPickerPreview),
  TimeSlotPicker: () => import("./pickers").then((m) => m.TimeSlotPickerPreview),
  LevelPicker: () => import("./pickers").then((m) => m.LevelPickerPreview),
  DateStrip: () => import("./pickers").then((m) => m.DateStripPreview),
  InterestChips: () => import("./pickers").then((m) => m.InterestChipsPreview),
  SelectMenu: () => import("./everyday").then((m) => m.SelectMenuPreview),
  ZoomDial: () => import("./everyday").then((m) => m.ZoomDialPreview),
  ReorderList: () => import("./everyday").then((m) => m.ReorderListPreview),
  SizePicker: () => import("./everyday").then((m) => m.SizePickerPreview),
  UnitToggle: () => import("./everyday").then((m) => m.UnitTogglePreview),
  ViewToggle: () => import("./everyday").then((m) => m.ViewTogglePreview),
  QRCode: () => import("./everyday").then((m) => m.QRCodePreview),
  ReadAlongText: () => import("./everyday").then((m) => m.ReadAlongTextPreview),
  RelativeTime: () => import("./everyday").then((m) => m.RelativeTimePreview),
  SmartText: () => import("./everyday").then((m) => m.SmartTextPreview),
  MatchHighlight: () => import("./everyday").then((m) => m.MatchHighlightPreview),
  TextDiff: () => import("./everyday").then((m) => m.TextDiffPreview),
  TranslateToggle: () => import("./everyday").then((m) => m.TranslateTogglePreview),
  Snapshot: () => import("./moving").then((m) => m.SnapshotPreview),
  MapExpand: () => import("./moving").then((m) => m.MapExpandPreview),
  DatePill: () => import("./pills").then((m) => m.DatePillPreview),
  GuestsPill: () => import("./pills").then((m) => m.GuestsPillPreview),
  ReminderPill: () => import("./pills").then((m) => m.ReminderPillPreview),
  SlideToPay: () => import("./aura").then((m) => m.SlideToPayPreview),
  SplitStepper: () => import("./aura").then((m) => m.SplitStepperPreview),
  FlipCountdown: () => import("./advent").then((m) => m.FlipCountdownPreview),
  StepTray: () => import("./advent-a2").then((m) => m.StepTrayPreview),
  SplitButton: () => import("./advent-a2").then((m) => m.SplitButtonPreview),
  PullToSearch: () => import("./advent-a2").then((m) => m.PullToSearchPreview),
  SortReflow: () => import("./sort-reflow").then((m) => m.SortReflowPreview),
  UndoPill: () => import("./advent-b").then((m) => m.UndoPillPreview),
  FilterReflow: () => import("./filter-reflow").then((m) => m.FilterReflowPreview),
  PinToTop: () => import("./pin-to-top").then((m) => m.PinToTopPreview),
  DoneSinks: () => import("./done-sinks").then((m) => m.DoneSinksPreview),
  InlineAdd: () => import("./inline-add").then((m) => m.InlineAddPreview),
  SectionFold: () => import("./section-fold").then((m) => m.SectionFoldPreview),
  Regroup: () => import("./regroup").then((m) => m.RegroupPreview),
  MentionField: () => import("./advent-a3").then((m) => m.MentionFieldPreview),
  RescheduleDrag: () => import("./advent-a3").then((m) => m.RescheduleDragPreview),
  FaceIDButton: () => import("./advent-a3").then((m) => m.FaceIDButtonPreview),
};

/** One Picture Headline sticker on its own (the landing's floating mascot), from the preview's own chunk. */
export const PictureSticker = dynamic(() => import("./picture-headline").then((m) => m.PictureSticker));

/** Previews already loaded in this page, so a remount (scrolling back to a stage) renders at once. */
const loaded = new Map<string, ComponentType>();
const loading = new Map<string, Promise<ComponentType>>();
/** Chunks asked for that haven't arrived (or failed) yet. */
let inflight = 0;

function load(name: string): Promise<ComponentType> {
  let pending = loading.get(name);
  if (!pending) {
    pending = loaders[name]().then((C) => {
      loaded.set(name, C);
      return C;
    });
    // A failed chunk (offline) is asked for again on the next mount.
    pending.catch(() => loading.delete(name));
    loading.set(name, pending);
    inflight++;
    pending.then(settle, settle);
  }
  return pending;
}

function settle() {
  inflight--;
}

/**
 * Previews whose chunk is in wait here for their turn to mount. The home wall's ~35 chunks arrive
 * together, and mounting them in one render was a single 1.3 s task at 4x CPU (about 40 ms a preview),
 * long enough to block a tap. So each turn mounts as many as fit in its budget, by the measured cost
 * of a mount: 10 ms at first (one preview at a time on a slow phone, several on a fast one), doubling
 * every half second the oldest preview has waited, so none waits more than about 3 s (by then a turn
 * takes them all, as develop did). When the browser is idle, a turn takes the idle time it is given.
 * Previews on screen go first. Once no chunk is still on its way, a turn gets at least 80 ms, so the
 * last few previews don't trail one by one behind the wall (on a fast phone, several in one turn).
 */
type Job = { mount: () => void; el: Element | null; visible: boolean; since: number };
const waiting: Job[] = [];
/** Budget of a turn when the browser isn't idle: BASE_BUDGET_MS, doubled every DOUBLE_MS the oldest preview has waited. */
const BASE_BUDGET_MS = 10;
const DOUBLE_MS = 500;
/** Least budget of a turn once no chunk is still on its way, so the last previews don't trail behind one by one. */
const TAIL_BUDGET_MS = 80;
/** Measured cost of mounting one preview, in ms (a running average of the turns so far). */
let cost = 16;
/** The turn whose mounts haven't committed yet. */
let turn: { at: number; count: number; fallback: ReturnType<typeof setTimeout> } | null = null;
let ticking = false;
let idling = false;
let observer: IntersectionObserver | null = null;
const jobOf = new Map<Element, Job>();

function watch(job: Job) {
  if (!job.el || typeof IntersectionObserver === "undefined") return;
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const job = jobOf.get(entry.target);
      if (job) job.visible = entry.isIntersecting;
    }
  });
  jobOf.set(job.el, job);
  observer.observe(job.el);
}

function unwatch(job: Job) {
  if (!job.el || jobOf.get(job.el) !== job) return;
  jobOf.delete(job.el);
  observer?.unobserve(job.el);
}

/** Mounts the next previews that fit in `budget` ms (at least one): on-screen ones first, then the oldest. */
function take(budget: number) {
  if (turn || !waiting.length) return;
  waiting.sort((a, b) => Number(b.visible) - Number(a.visible) || a.since - b.since);
  if (!inflight) budget = Math.max(budget, TAIL_BUDGET_MS);
  const jobs = waiting.splice(0, Math.max(1, Math.floor(budget / cost)));
  turn = { at: performance.now(), count: jobs.length, fallback: setTimeout(endTurn, 100) };
  for (const job of jobs) {
    unwatch(job);
    job.mount();
  }
}

/** A turn's previews committed (or a turn never did): learn its cost and go on. */
function endTurn(committedAt?: number) {
  if (!turn) return;
  clearTimeout(turn.fallback);
  if (committedAt !== undefined) cost = Math.min(200, Math.max(2, (cost + (committedAt - turn.at) / turn.count) / 2));
  turn = null;
  schedule();
}

function tick() {
  ticking = false;
  const oldest = waiting.reduce((at, job) => Math.min(at, job.since), Infinity);
  take(BASE_BUDGET_MS * 2 ** (Math.max(0, performance.now() - oldest) / DOUBLE_MS));
  schedule();
}

function idle(deadline: IdleDeadline) {
  idling = false;
  take(deadline.timeRemaining());
  schedule();
}

function schedule() {
  if (turn || !waiting.length) return;
  if (!ticking) {
    ticking = true;
    setTimeout(tick, 0);
  }
  if (!idling && typeof requestIdleCallback === "function") {
    idling = true;
    requestIdleCallback(idle);
  }
}

function enqueue(job: Job) {
  waiting.push(job);
  watch(job);
  schedule();
}

function dequeue(job: Job) {
  const at = waiting.indexOf(job);
  if (at !== -1) waiting.splice(at, 1);
  unwatch(job);
}

export function PiecePreview({ name }: { name: string }) {
  const known = Object.hasOwn(loaders, name);
  const Ready = loaded.get(name);
  const [shownName, setShownName] = useState(() => (Ready ? name : null));
  const shown = shownName === name;
  const { placeholder, ref } = useContext(PreviewSlot);
  // Set when this preview's turn came, until its mount commits.
  const queued = useRef(false);
  useEffect(() => {
    if (!known || shown) return;
    let live = true;
    const job: Job = {
      mount: () => {
        if (!live) return;
        queued.current = true;
        setShownName(name);
      },
      el: ref?.current ?? null,
      visible: false,
      since: 0,
    };
    const queue = () => {
      if (!live) return;
      job.since = performance.now();
      enqueue(job);
    };
    // Offline: try again once the connection is back (the frame keeps its still or stays empty meanwhile).
    const retry = () => void load(name).then(queue, () => window.addEventListener("online", retry, { once: true }));
    if (loaded.has(name)) queue();
    else retry();
    return () => {
      live = false;
      window.removeEventListener("online", retry);
      dequeue(job);
    };
  }, [name, known, shown, ref]);
  useLayoutEffect(() => {
    if (shown && queued.current) {
      queued.current = false;
      endTurn(performance.now());
    }
  }, [shown]);
  if (!known) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-mono text-sm text-muted">{name}</span>
      </div>
    );
  }
  // Until its chunk is in, the frame keeps showing what it showed before the preview mounted: its
  // still (PreviewFrame's placeholder), or nothing.
  return shown && Ready ? <Ready /> : <>{placeholder}</>;
}
