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
      "data:image/webp;base64,UklGRowCAABXRUJQVlA4WAoAAAAgAAAAFwAADgAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggngAAAFAEAJ0BKhgADwA+tUieSackIqEwCADgFolsAJ0AHT+FLLBAuUlXKN3JV8AA9jczgDonrQ2tr8Ap0VI+S/Zq4XXMnaLpfoH/JJ/fZKF2sJnyFdgT0P9WalBbssncSPc6rtNdND11urBEYDJ0Btr5Xc93W/5yxM5biT51ifF0kWNLpw78AbSHUQjYyD0sTUAQ19UsMHIv4C2NBcbAAAAA",
  },
} as const satisfies { seed: string; still: GrainStill };
