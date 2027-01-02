import { DuoIcon, type DuoName } from "@/components/icons/duo";

/**
 * A section's 18px two-tone glyph (components/icons/duo.tsx, Phosphor Duotone in the A2 greys). Each
 * keeps the one motion it had as line art (the .ai-* classes in app/globals.css), played on the whole
 * glyph when its link or row is pointed at, focused or becomes current.
 */
const KINDS = {
  components: { icon: "squares-four", motion: "ai-pop" },
  blocks: { icon: "rows", motion: "ai-lift" },
  screens: { icon: "device-mobile", motion: "ai-tilt" },
  templates: { icon: "app-window", motion: "ai-drop" },
  flows: { icon: "flow-arrow", motion: "ai-nudge" },
  games: { icon: "game-controller", motion: "ai-lift" },
  ads: { icon: "megaphone-simple", motion: "ai-tilt" },
  appicon: { icon: "image-square", motion: "ai-pop" },
  iconstudio: { icon: "pen-nib", motion: "ai-tilt" },
  agent: { icon: "sparkle", motion: "ai-twinkle" },
  free: { icon: "gift", motion: "ai-lift" },
  collections: { icon: "folders", motion: "ai-lift" },
  docs: { icon: "book-open-text", motion: "ai-tilt" },
  changelog: { icon: "clock-counter-clockwise", motion: "ai-spin" },
  mcp: { icon: "terminal-window", motion: "ai-pop" },
  playground: { icon: "pencil-ruler", motion: "ai-tilt" },
  style: { icon: "palette", motion: "ai-lift" },
  library: { icon: "circles-four", motion: "ai-pop" },
  compare: { icon: "scales", motion: "ai-tilt" },
  guides: { icon: "compass", motion: "ai-spin" },
  sponsors: { icon: "heart", motion: "ai-beat" },
} satisfies Record<string, { icon: DuoName; motion?: string }>;

/**
 * Bare glyph. Fumadocs supplies the icon container in the section switcher, so this must not add its
 * own box. The greys come from .duo; `on` marks it current where the row has no aria-current. A
 * `tone` with "accent" tints both tones in that colour (Sponsors); other tones are kept for callers
 * but the greys win, so every list reads the same.
 */
export function SectionIcon({ kind, tone = "", on }: { kind: keyof typeof KINDS; tone?: string; on?: boolean }) {
  const { icon, motion } = KINDS[kind] as { icon: DuoName; motion?: string };
  const tint = tone.includes("accent");
  return <DuoIcon name={icon} className={`ai m-px block size-[18px] overflow-visible ${motion ?? ""} ${tint ? `duo-tint ${tone}` : ""} ${on ? "duo-on" : ""}`} />;
}

/** Section name with a quiet count (or a short word such as "Pro"). */
export function TabTitle({ label, count }: { label: string; count: number | string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      {label}
      <span className="text-[11.5px] font-normal text-subtle">{count}</span>
    </span>
  );
}
