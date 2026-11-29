// What each piece is called in a search box. The display names describe the experience
// ("Swipe Deck"); people search for the thing ("swiftui swipeable card stack"). A piece page's
// title and meta description pair the two, so the page reads as the brand and ranks as the query.
import type { RegistryIndexEntry } from "@/lib/registry-schema";
import { site } from "@/lib/site";
import { snippet } from "@/lib/seo";

/** Plain search phrase per piece, Title Case, without "SwiftUI". Keep each under ~32 characters. */
export const searchPhrase: Record<string, string> = {
  AssistantOrb: "Siri-Style AI Orb",
  PromptChips: "AI Prompt Suggestion Chips",
  SourceStack: "AI Answer Sources and Citations",
  StreamingReply: "Streaming AI Chat Reply",
  ThinkingState: "AI Thinking Indicator",
  ThoughtOrb: "AI Status Orb",
  Silk: "Metal Shader Background",
  TouchGrid: "Interactive Dot Grid Background",
  FlipCard: "3D Flip Card",
  MotionCard: "Device Tilt Card",
  ParallaxCard: "Parallax Image Card",
  SwipeDeck: "Swipeable Card Stack",
  WalletStack: "Wallet Pass Stack with QR Code",
  CommitButton: "Async Loading Button",
  ElasticButton: "Animated Button Style",
  FanStack: "Avatar Stack",
  HoldToConfirm: "Press and Hold Button",
  LiquidSwitch: "Custom Toggle Switch",
  LevelPicker: "Stepped Slider",
  TimerDial: "Circular Timer Dial",
  LiveStat: "Stat Tile with Sparkline",
  Odometer: "Rolling Number Animation",
  RingBreakdown: "Interactive Donut Chart",
  ScrubChart: "Interactive Line Chart",
  ActivityHeatmap: "Streak Calendar Heatmap",
  RangeLens: "Chart Range Selector",
  OutcomeScreen: "Success and Error Screen",
  RatingScrub: "Star Rating Control",
  ReactionToggle: "Animated Like Button",
  SkeletonLoader: "Skeleton Loading Shimmer",
  StatusMorph: "Loading to Checkmark Animation",
  GlassActionMenu: "Liquid Glass Action Menu",
  GlassSegments: "Liquid Glass Segmented Control",
  GlassSurface: "Liquid Glass Surface",
  AmountField: "Currency Input Field",
  DateRangePicker: "Date Range Picker",
  ExpandingTrack: "Custom Slider",
  FilterRail: "Filter Chips Bar",
  ChoiceGroup: "Radio Buttons and Checkboxes",
  SwatchPicker: "Color Swatch Picker",
  TimeSlotPicker: "Time Slot Picker for Booking",
  DateStrip: "Horizontal Week Date Picker",
  InterestChips: "Multi-Select Chips",
  FormField: "Floating Label Text Field",
  RangeSlider: "Range Slider with Two Thumbs",
  ScrubStepper: "Custom Stepper",
  SecureEntry: "Password Strength Field",
  TokenField: "Token Field for Tags",
  AddressField: "Address Field with Autocomplete",
  SignaturePad: "Signature Pad for Forms",
  LocationPicker: "Map Location Picker",
  DepthCarousel: "Paging Carousel",
  PagedList: "Infinite Scroll List",
  FollowScroll: "Chat Scroll with New Messages Pill",
  DragSelectGrid: "Drag to Select Photo Grid",
  StatusTimeline: "Order Status Timeline",
  SwipeActionRow: "Custom Swipe Actions",
  TaskRow: "Swipeable To-Do Row",
  PhotoViewer: "Pinch to Zoom Photo Viewer",
  StoryStrip: "Stories Progress Bar",
  AttachmentTray: "Photo Attachment Picker",
  LinkPreview: "Link Preview Card",
  PhotoCropper: "Image Cropper",
  WaveformScrub: "Audio Waveform Player",
  VoiceRecorder: "Hold to Record Voice Message",
  NowPlaying: "Mini Player to Full Player",
  DragToDismiss: "Drag to Dismiss Gesture",
  FloatingDock: "Floating Tab Bar",
  StretchHeader: "Stretchy Header",
  TrackingTabs: "Paging Tabs",
  IndexScrubber: "A to Z Section Index",
  ScrollIsland: "Floating Table of Contents",
  StepTrail: "Step Progress Indicator",
  PageDots: "Animated Page Control",
  ConfirmSheet: "Confirmation Bottom Sheet",
  PermissionSheet: "Permission Request Sheet",
  Toast: "Toast Notification with Undo",
  SpotlightTour: "Onboarding Coach Marks",
  NoticeStack: "Notification Stack",
  ExpandableText: "Expandable Read More Text",
  GlassText: "Liquid Glass Text Effect",
  TextReveal: "Animated Text Reveal",
  PictureHeadline: "Headline with Inline Images",
  SelectMenu: "Dropdown Select Menu",
  ZoomDial: "Camera Zoom Dial",
  ReorderList: "Drag to Reorder List",
  SizePicker: "Size Picker for Shops",
  UnitToggle: "Unit Conversion Toggle",
  ViewToggle: "List and Grid View Toggle",
  QRCode: "QR Code Generator",
  ReadAlongText: "Read-Along Text Highlighting",
  SmartText: "Smart Text Links and Mentions",
  MatchHighlight: "Search Match Highlight",
  TextDiff: "Text Diff Changes View",
  RelativeTime: "Relative Time Ago Label",
  TranslateToggle: "Translate Text Button",
  Snapshot: "View Snapshot and Share Image",
  MapExpand: "Expandable Map Card",
  DatePill: "Date Picker Pill",
  GuestsPill: "Guest Count Picker",
  ReminderPill: "Remind Me Later Picker",
  SlideToPay: "Slide to Pay Button",
  SplitStepper: "Split the Bill Stepper",
  FlipCountdown: "Flip Clock Countdown Timer",
  StepTray: "Multi-Step Bottom Sheet",
  SplitButton: "Pause Resume Finish Button",
  PullToSearch: "Pull Down to Search List",
  SortReflow: "Animated List Sorting for SwiftUI",
  UndoPill: "Undo Delete Button for Lists",
  FilterReflow: "Animated Search Filter for Lists",
  PinToTop: "Pin to Top for SwiftUI Lists",
  DoneSinks: "Checklist Rows that Sink When Done",
  InlineAdd: "Inline Add Row for SwiftUI Lists",
  SectionFold: "Collapsible List Sections for SwiftUI",
  Regroup: "Animated List Grouping for SwiftUI",
  MentionField: "@Mention Text Field",
  RescheduleDrag: "Drag to Reschedule Calendar Events",
  FaceIDButton: "Face ID Sign In Button",
};

/** Lowercases a phrase for use mid-sentence, keeping proper nouns and acronyms as written. */
function sentenceCase(phrase: string): string {
  return phrase
    .toLowerCase()
    .replace(/\bai\b/g, "AI")
    .replace(/\bmetal\b/g, "Metal")
    .replace(/liquid glass/g, "Liquid Glass")
    .replace(/\bsiri\b/g, "Siri")
    .replace(/\b3d\b/g, "3D");
}

/** Search phrase for a piece, falling back to its display name. */
export function piecePhrase(item: Pick<RegistryIndexEntry, "name" | "title">): string {
  return searchPhrase[item.name] ?? item.title;
}

/**
 * The piece page's <title>: "Swipe Deck: SwiftUI Swipeable Card Stack". The layout template adds
 * " — SwiftPieces" when the whole thing still fits a result title; otherwise it is left off.
 */
export function pieceTitle(item: Pick<RegistryIndexEntry, "name" | "title">): { title: string; absolute: boolean } {
  const phrase = piecePhrase(item);
  const title = phrase.toLowerCase() === item.title.toLowerCase() ? `${item.title}: SwiftUI Component` : `${item.title}: SwiftUI ${phrase}`;
  return { title, absolute: `${title} — ${site.name}`.length > 64 };
}

/**
 * The meta description: what it is and for which iOS first, then the piece's own description,
 * cut at a word boundary. "Free SwiftUI swipeable card stack for iOS 17+. A gesture-driven…"
 */
export function pieceDescription(item: Pick<RegistryIndexEntry, "name" | "title" | "description" | "minIOSVersion">): string {
  const lead = `Free SwiftUI ${sentenceCase(piecePhrase(item))} for iOS ${item.minIOSVersion.replace(/\.0$/, "")}+.`;
  return snippet(`${lead} ${item.description}`, 155, { cut: true });
}
