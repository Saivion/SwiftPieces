/**
 * The 25 doors of the December 2026 advent, the same list on swiftpieces.com and pro.swiftpieces.com.
 * `site` is where the drop lives; the calendar on the other site links across to it. `href` is filled
 * in as each drop merges; until then a door opens onto its card on the calendar.
 */
export type DoorKind =
  | "free"
  | "pro"
  | "template"
  | "games"
  | "watch"
  | "widgets"
  | "skill"
  | "deal"
  | "gift";

export type Door = {
  day: number;
  kind: DoorKind;
  site: "free" | "pro";
  title: string;
  line: string;
  href?: string;
};

export const kindLabel: Record<DoorKind, string> = {
  free: "Free component",
  pro: "Pro",
  template: "Pro template",
  games: "Games",
  watch: "Apple Watch",
  widgets: "Widgets",
  skill: "Agent skill",
  deal: "Deal",
  gift: "Gift",
};

export const DOORS: Door[] = [
  {
    day: 1,
    kind: "free",
    site: "free",
    title: "Step Tray",
    line: "One tray that carries a short flow, resizing on a spring between steps.",
    href: "/docs/components/sheets/step-tray",
  },
  {
    day: 2,
    kind: "pro",
    site: "pro",
    title: "Camera",
    line: "A full AVFoundation camera: real lenses, tap to focus with an exposure sun, Photo, Square and Video, and review.",
    href: "/library/screens/camera",
  },
  {
    day: 3,
    kind: "free",
    site: "free",
    title: "Flip Countdown",
    line: "Split-flap digits counting down to a date.",
    href: "/docs/components/text/flip-countdown",
  },
  {
    day: 4,
    kind: "games",
    site: "pro",
    title: "Tangle",
    line: "Drag the pins until nothing crosses.",
    href: "/games/tangle",
  },
  {
    day: 5,
    kind: "watch",
    site: "pro",
    title: "Apple Watch for every template",
    line: "31 watch screens across all 15 Pro templates, fed by each app's own snapshot.",
    href: "/library/templates",
  },
  {
    day: 6,
    kind: "free",
    site: "free",
    title: "Split Button",
    line: "A glass Pause button that splits into Resume and Finish.",
    href: "/docs/components/controls/split-button",
  },
  {
    day: 7,
    kind: "pro",
    site: "pro",
    title: "Photo Editor",
    line: "Crop, Adjust, Filters and Markup with undo, non-destructive edits and full-resolution export, plus four photo patterns.",
    href: "/library/screens/photo-editor",
  },
  {
    day: 8,
    kind: "free",
    site: "free",
    title: "Pull to Search",
    line: "Pull a list down and a drop of glass becomes the search field.",
    href: "/docs/components/lists/pull-to-search",
  },
  {
    day: 9,
    kind: "pro",
    site: "pro",
    title: "Video Editor",
    line: "A timeline editor: trim, split at the playhead, 0.5× to 4× speed and titles, exported to MP4.",
    href: "/library/screens/video-editor",
  },
  {
    day: 10,
    kind: "free",
    site: "free",
    title: "Mention Field",
    line: "Type @ and a glass list of people grows from the caret; the name becomes a token.",
    href: "/docs/components/inputs/mention-field",
  },
  {
    day: 11,
    kind: "pro",
    site: "pro",
    title: "Gift Card",
    line: "Pick an amount, design the card, send it and redeem it.",
    href: "/library/patterns/gift-card",
  },
  {
    day: 12,
    kind: "deal",
    site: "pro",
    title: "Add-on deal",
    line: "25% off the add-on, Dec 12 to 14.",
  },
  {
    day: 13,
    kind: "pro",
    site: "pro",
    title: "Airmail style",
    line: "Envelope paper, perforated stamps and the par avion stripe, a new Pro style.",
    href: "/docs/build-kit/styles/airmail",
  },
  {
    day: 14,
    kind: "pro",
    site: "pro",
    title: "App Icon",
    line: "Let people pick an alternate app icon, previewed live on a Home Screen row.",
    href: "/library/patterns/app-icon-picker",
  },
  {
    day: 15,
    kind: "free",
    site: "free",
    title: "Reschedule Drag",
    line: "Hold and drag a calendar event, snapping to quarter hours.",
    href: "/docs/components/lists/reschedule-drag",
  },
  {
    day: 16,
    kind: "games",
    site: "pro",
    title: "Dye",
    line: "Dip the cloth. Let the colour spread.",
    href: "/games/dye",
  },
  {
    day: 17,
    kind: "pro",
    site: "pro",
    title: "Rime and Polar styles",
    line: "Two new styles: frosted greys with hoarfrost, and a blue-black night with aurora curtains.",
    href: "/docs/build-kit/styles/rime",
  },
  {
    day: 18,
    kind: "free",
    site: "free",
    title: "Face ID Button",
    line: "The Face ID frame draws, scans and closes into a check.",
    href: "/docs/components/controls/face-id-button",
  },
  {
    day: 19,
    kind: "widgets",
    site: "pro",
    title: "Widgets for every template",
    line: "Small and medium Home Screen widgets for all 15 Pro templates, drawn from the same snapshot.",
    href: "/library/templates",
  },
  {
    day: 20,
    kind: "free",
    site: "free",
    title: "Undo Pill",
    line: "Delete a row and a pill offers it back, one modifier on any List.",
    href: "/docs/components/lists/undo-pill",
  },
  {
    day: 21,
    kind: "pro",
    site: "pro",
    title: "Wishlist",
    line: "Save, group and share what you want, for any occasion.",
    href: "/library/patterns/wishlist",
  },
  {
    day: 22,
    kind: "template",
    site: "pro",
    title: "Giftlist",
    line: "A gift and wishlist tracker for every occasion, the whole app.",
    href: "/library/templates/gift-app",
  },
  {
    day: 23,
    kind: "pro",
    site: "pro",
    title: "Live Activities in five templates",
    line: "Pulse, Stillwater, Sprig, Atelier and Wayfare on the Lock Screen and in the Dynamic Island.",
    href: "/library/templates",
  },
  {
    day: 24,
    kind: "deal",
    site: "pro",
    title: "Christmas deal",
    line: "50% off everything, Dec 24 to 26.",
  },
  {
    day: 25,
    kind: "gift",
    site: "pro",
    title: "Daily Doors App",
    line: "A daily unlock calendar for any month, free as a template.",
    href: "/library/templates/doors-app",
  },
];
