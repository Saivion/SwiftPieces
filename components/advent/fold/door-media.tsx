// The real thing for each door, shown big on the open calendar's left page, always moving: the component's
// preview running its flow, or the screen, pattern, template or game's own preview loop. Every loop is a file in
// public/advent/doors/ on both sites (the same files on each), so a door never depends on another host. The deals,
// which have no screen of their own, keep their animated sketch (showcase.tsx).

import { Showcase } from "./showcase";
import versions from "./media-revisions.json";

const DOORS = "/advent/doors";
// Keep posters and both video encodings on the same revision across the two sites.
// SwiftPiecesPro/scripts/advent-preview-loops.mjs generates these from the final files.
const revisions: Record<string, string> = versions;
function preview(id: string, extension: string) {
  const revision = revisions[id];
  return `${DOORS}/${id}.${extension}${revision ? `?v=${revision}` : ""}`;
}

type Media =
  /** A component's preview walking its flow (4:3 on paper), its edges faded into the page's paper. */
  | { card: string[]; poster: string }
  /** A phone screen: its loop, with a still while it loads. */
  | { video: string[]; poster: string };

/** A Free component's live site preview (components/previews on Free, light theme) recorded as a seamless loop.
 *  The poster is the loop's first frame, so nothing jumps when it starts. */
const free = (path: string): Media => {
  const id = path.split("/")[1];
  return { card: [`${DOORS}/${id}.webm`, `${DOORS}/${id}.mp4`], poster: `${DOORS}/${id}.webp` };
};
/** A Pro screen, pattern or template: its live preview on Pro (components/previews/items/<id>.tsx, light tone),
 *  recorded full screen as one seamless pass of its loop. The poster is the first frame. */
const pro = (id: string): Media => ({
  video: [preview(id, "webm"), preview(id, "mp4")],
  poster: preview(id, "webp"),
});
/** A wall of the real thing across the Pro templates (Apple Watch screens, widgets, Live Activities), a seamless
 *  loop on paper like the component cards. */
const wall = (id: string): Media => ({ card: [preview(id, "webm"), preview(id, "mp4")], poster: preview(id, "webp") });
const game = (id: string): Media => ({
  // Pro's public/game-loops/<id>/play.*.
  video: [`${DOORS}/${id}.webm`, `${DOORS}/${id}.mp4`],
  poster: `${DOORS}/${id}.webp`,
});

const MEDIA_FOR: Partial<Record<number, Media>> = {
  1: free("sheets/step-tray"),
  2: pro("camera"),
  3: free("text/flip-countdown"),
  4: game("tangle"),
  5: wall("watch-faces"),
  6: free("controls/split-button"),
  7: pro("photo-editor"),
  8: free("lists/pull-to-search"),
  9: pro("video-editor"),
  10: free("inputs/mention-field"),
  11: pro("gift-card"),
  // A style shows as a screen it was made for: Order Tracking in Airmail; Focus Timer in Rime, then in Polar.
  13: pro("style-airmail"),
  14: pro("app-icon-picker"),
  15: free("lists/reschedule-drag"),
  16: game("dye"),
  17: pro("style-rime-polar"),
  18: free("controls/face-id-button"),
  19: wall("widgets"),
  20: free("lists/undo-pill"),
  21: pro("wishlist"),
  22: pro("gift-app"),
  23: wall("live-activities"),
  25: pro("doors-app"),
};

export const MEDIA_CSS = `
.spa .shot-card{width:108%;aspect-ratio:4/3;flex:none}
.spa .shot-card video{display:block;background:center/cover no-repeat;width:100%;height:100%;object-fit:cover;-webkit-mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent),linear-gradient(transparent,#000 8%,#000 97%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent),linear-gradient(transparent,#000 8%,#000 97%,transparent);mask-composite:intersect}
.spa .shot-phone{height:74%;max-height:460px;margin-top:24px;aspect-ratio:9/19.5;padding:7px;border-radius:44px;background:#141414}
.spa .shot-phone video,.spa .shot-phone img{display:block;width:100%;height:100%;object-fit:cover;border-radius:37px;background:#141414 center/cover no-repeat}
.spa.cover .shot-card{width:100%}
.spa.cover .shot-phone{height:300px}
`;

/** Door `n`'s showcase: its real preview where it has one, otherwise the drawn sketch. */
export function DoorMedia({ n }: { n: number }) {
  const m = MEDIA_FOR[n];
  if (!m) return <Showcase n={n} />;
  if ("card" in m)
    return (
      <div className="shot-card">
        <video poster={m.poster} autoPlay muted loop playsInline preload="auto" style={{ backgroundImage: `url(${m.poster})` }}>
          {m.card.map((src) => (
            <source key={src} src={src} type={src.split("?")[0].endsWith(".webm") ? "video/webm" : "video/mp4"} />
          ))}
        </video>
      </div>
    );
  return (
    <div className="shot-phone">
      <video poster={m.poster} autoPlay muted loop playsInline preload="auto" style={{ backgroundImage: `url(${m.poster})` }}>
        {m.video.map((src) => (
          <source key={src} src={src} type={src.split("?")[0].endsWith(".webm") ? "video/webm" : "video/mp4"} />
        ))}
      </video>
    </div>
  );
}
