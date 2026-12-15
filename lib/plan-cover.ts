/**
 * The pricing card's cover (Pro and Games, the middle plan), the same on both sites: one fixed
 * seed, so pro.swiftpieces.com and swiftpieces.com show the identical field every time (2026-11-01,
 * Saivion: the pricing effect is one consistent piece, not a new take per page).
 *
 * Since 2026-12-15 the cover is Foundation Light (lib/foundation-light.js), painted ahead of time with
 * paintStill(397, 246, { seed: "plans-everything" }) at 2x. The cover ships as that still, in the server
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
      "data:image/webp;base64,UklGRp4CAABXRUJQVlA4WAoAAAAgAAAAFwAADgAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggsAAAAJAEAJ0BKhgADwA+0VSjS6gkoyGwCAEAGglsAJ0BjIDtkn0xr4sT1fAVTARcAAD2Niompdl0SfMVAgHxZyz+klYq3Sqblp9p/hMRz/L5I/NYqHrc8W7G7Jnh2ha3gLmv/SC8r4lrS1rEKQQrEPgMC2ilqPubtIf7MGXen9WMEA3Jc22MKKiE6lv247cgQRal9QzXedDcCfobJ5NkqdCFDaMA7/M+vYEhnu5T8OwEXAAA",
  },
} as const satisfies { seed: string; still: GrainStill };
