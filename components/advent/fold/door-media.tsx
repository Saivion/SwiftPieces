// The real thing for each door, shown big on the open calendar's left page: the component's preview still
// from swiftpieces.com, or the screen, pattern, template or game's own preview loop. Absolute URLs, so the
// same calendar works on both sites. Doors with nothing to show yet (deals, styles, watch, widgets) keep
// their drawn sketch (showcase.tsx).

import { Showcase } from "./showcase";

const FREE = "https://swiftpieces.com/previews";
const MEDIA = "https://media.swiftpieces.com/pro";
const PRO = "https://pro.swiftpieces.com";

type Media =
  /** A component's preview still (4:3 on paper), its edges faded into the page's paper. */
  | { card: string }
  /** A phone screen: its loop, with a still while it loads. */
  | { video: string; poster: string };

const free = (path: string): Media => ({
  card: `${FREE}/${path}/${path.split("/")[1]}-light.webp`,
});
const pro = (id: string): Media => ({
  video: `${MEDIA}/${id}.webm`,
  poster: `${MEDIA}/${id}.png`,
});
const game = (id: string): Media => ({
  video: `${PRO}/game-loops/${id}/play.mp4`,
  poster: `${PRO}/game-loops/${id}/play.webp`,
});

const MEDIA_FOR: Partial<Record<number, Media>> = {
  1: free("sheets/step-tray"),
  2: pro("camera"),
  3: free("text/flip-countdown"),
  4: game("tangle"),
  6: free("controls/split-button"),
  7: pro("photo-editor"),
  8: free("lists/pull-to-search"),
  9: pro("video-editor"),
  10: free("inputs/mention-field"),
  11: pro("gift-card"),
  14: pro("app-icon-picker"),
  15: free("lists/reschedule-drag"),
  16: game("dye"),
  18: free("controls/face-id-button"),
  20: free("lists/undo-pill"),
  21: pro("wishlist"),
  22: pro("gift-app"),
  25: pro("doors-app"),
};

export const MEDIA_CSS = `
.spa .shot-card{width:108%;aspect-ratio:4/3;flex:none}
.spa .shot-card img{display:block;width:100%;height:100%;object-fit:cover;-webkit-mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent),linear-gradient(transparent,#000 8%,#000 97%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent),linear-gradient(transparent,#000 8%,#000 97%,transparent);mask-composite:intersect}
.spa .shot-phone{height:86%;max-height:520px;aspect-ratio:9/19.5;padding:7px;border-radius:44px;background:#141414}
.spa .shot-phone video,.spa .shot-phone img{display:block;width:100%;height:100%;object-fit:cover;border-radius:37px;background:#141414}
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
        {/* biome-ignore lint/performance/noImgElement: inside the calendar's shadow root, from the other site */}
        <img src={m.card} alt="" decoding="async" draggable={false} />
      </div>
    );
  return (
    <div className="shot-phone">
      <video src={m.video} poster={m.poster} autoPlay muted loop playsInline preload="auto" />
    </div>
  );
}
