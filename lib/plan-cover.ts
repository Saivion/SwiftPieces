/**
 * The pricing card's cover (Pro and Games, the middle plan), the same on both sites: one fixed
 * seed, so pro.swiftpieces.com and swiftpieces.com show the identical field every time (2026-11-01,
 * Saivion: the pricing effect is one consistent piece, not a new take per page).
 *
 * Since 2026-12-15 the cover is Foundation Light (lib/foundation-light.js), painted ahead of time by SwiftPiecesPro
 * scripts/plan-cover.ts (paintStill at 2x). The cover ships as that still, in the server
 * HTML, so it is complete on the first frame: no CSS stand-in, no canvas arriving late or painted at
 * a mid-animation size. The still is drawn at the cover's desktop size; at any other size the stage
 * paints the same seed live as soon as it mounts (FoundationLight's `still`).
 *
 * Copied from SwiftPiecesPro (lib/brand/plan-cover.ts and public/brand/plan-cover.webp), which makes the
 * still: keep both in step.
 */

export type GrainStill = {
  /** The painted still, at `width` x `height` CSS pixels, 2x. */
  src: string;
  width: number;
  height: number;
  /** A tiny blurred copy, inline, under the still while it decodes. */
  placeholder: string;
};

export const PLAN_COVER = {
  seed: "plans-everything",
  still: {
    src: "/brand/plan-cover.webp",
    width: 397,
    height: 246,
    placeholder:
      "data:image/webp;base64,UklGRpACAABXRUJQVlA4WAoAAAAgAAAAFwAADgAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggogAAAFAEAJ0BKhgADwA+tUieSackIqEwCADgFolsAJ0AHsb6DekXcZ6BEemBCUgA/ZwfAZMqRwqQ7zYCSc+ZT+Jls52SAUr6QgM6ePX4hhrYzXa/JglTNZhA/P/4K8WU/WmxRfH0AXZzoYWqzCbS21UcwNMFZWhlnd4vTJKsGm5MWSdfbp1x7AKGHhAPbPgH3t/PzFdQATP8t8+Uuzjk2b2Zp0AAAA==",
  },
} as const satisfies { seed: string; still: GrainStill };
