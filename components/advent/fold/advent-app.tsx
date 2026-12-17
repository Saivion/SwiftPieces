// SwiftPieces Advent: a countdown to the 25th in 25 doors.
// Inner display: the left page is the countdown (day N of 25, a 25-step track, a live timer to the
// next door, today's drop); the right page is the calendar, five by five. Doors already open show
// their hand-drawn logo (sketch.ts, ink only), today's is ringed, days to come are closed numbered
// doors and the 25th is wrapped as the gift. Nothing crosses the hinge.
// Cover display: today's logo with the day, the track and the timer.
// Tapping an open door opens that drop as its own app; tapping a closed one says when it opens.
// Deep link arg: "<day>" or "<anything>:<day>[:open]", e.g. "9" or "pro:9:open". Day 1-25.

/** What the calendar needs from the phone it runs on: which screen it is on and the deep-link arg. */
export type Os = { display: "cover" | "inner"; arg?: string; mirror?: boolean; wake?: boolean };
import {
  type CSSProperties,
  Fragment,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DoorMedia, MEDIA_CSS } from "./door-media";
import { strokes } from "./sketch";

type Kind = "free" | "pro" | "games" | "skill" | "deal" | "gift";
// Mirrors lib/advent-doors.ts (shortened to fit the Duo).
const D: [Kind, string, string][] = [
  [
    "free",
    "Step Tray",
    "One tray that carries a short flow, resizing between steps.",
  ],
  ["pro", "Camera", "A full camera: lenses, focus, Photo, Square and Video."],
  ["free", "Flip Countdown", "Split-flap digits counting down to a date."],
  ["games", "Tangle", "Drag the pins until nothing crosses."],
  ["pro", "Apple Watch", "Watch screens for all 15 Pro templates."],
  [
    "free",
    "Split Button",
    "A glass Pause button that splits into Resume and Finish.",
  ],
  ["pro", "Photo Editor", "Crop, adjust, filter and mark up, then export."],
  [
    "free",
    "Pull to Search",
    "Pull a list down and a drop of glass becomes the search field.",
  ],
  ["pro", "Video Editor", "Trim, split, speed and titles on a timeline."],
  ["free", "Mention Field", "Type @ and the name becomes a token."],
  ["pro", "Gift Card", "Design a card, add an amount and a note, send it."],
  ["deal", "Add-on deal", "25% off the add-on, Dec 12 to 14."],
  [
    "pro",
    "Airmail",
    "Envelope paper, stamps and the par avion stripe, a new style.",
  ],
  ["pro", "App Icon", "Let people pick an alternate icon, previewed live."],
  ["free", "Reschedule Drag", "Drag an event to a new time."],
  ["games", "Dye", "Dip the cloth. Let the colour spread."],
  ["pro", "Rime and Polar", "Two new styles for the Build Kit."],
  ["free", "Face ID Button", "The frame scans and closes into a check."],
  ["pro", "Widgets", "Small and medium widgets for all 15 Pro templates."],
  ["free", "Undo Pill", "Delete a row and a pill offers it back."],
  ["pro", "Wishlist", "Save, group and share what you want."],
  ["pro", "Giftlist", "A gift and wishlist tracker, the whole app."],
  ["pro", "Live Activities", "Island and Lock Screen for five templates."],
  ["deal", "Christmas deal", "50% off everything, Dec 24 to 26."],
  [
    "gift",
    "Daily Doors App",
    "A daily unlock calendar for any month, free as a template.",
  ],
];

const LABEL: Record<Kind, string> = {
  free: "Free",
  pro: "Pro",
  games: "Games",
  skill: "Agent skill",
  deal: "Deal",
  gift: "Gift",
};
// Short grid labels so nothing truncates under the icon.
const SHORT = [
  "Step Tray",
  "Camera",
  "Flip",
  "Tangle",
  "Watch",
  "Split",
  "Photos",
  "Search",
  "Video",
  "Mention",
  "Gift card",
  "Add-on",
  "Airmail",
  "Icons",
  "Move",
  "Dye",
  "Styles",
  "Face ID",
  "Widgets",
  "Undo",
  "Wishlist",
  "Giftlist",
  "Live",
  "Christmas",
  "Doors",
];
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Door 1 opens at midnight Pacific on December 1 (08:00 UTC); one more every 24 hours. */
const FIRST = Date.UTC(2026, 11, 1, 8);
const DAY_MS = 86_400_000;

/** Today's door, live. 0 before Dec 1. */
function liveDay(now = Date.now()) {
  return now < FIRST ? 0 : Math.min(25, Math.floor((now - FIRST) / DAY_MS) + 1);
}

/** Milliseconds until the next door opens: door 1 before Dec 1, otherwise the next midnight Pacific
 *  (also when a recording pins the day). */
function untilNext(day: number, now = Date.now()) {
  if (day === 0 && now < FIRST) return FIRST - now;
  return DAY_MS - ((((now - FIRST) % DAY_MS) + DAY_MS) % DAY_MS);
}

const two = (n: number) => String(n).padStart(2, "0");
function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86_400);
  const hms = `${two(Math.floor((s % 86_400) / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
  return d ? `${d}d ${hms}` : hms;
}

/** A day in the arg (recordings) wins; otherwise the calendar runs on today's date. */
function parse(arg?: string) {
  const parts = (arg ?? "").split(":");
  // A number pins the day; 0 is the lead-up before December 1.
  const num = parts.filter((p) => /^\d{1,2}$/.test(p)).map(Number)[0];
  const day = num !== undefined ? Math.min(25, num) : liveDay();
  // ":still" is for the pictures of the folded phone on the home pages: no ticking clock to go stale.
  return {
    day,
    open: parts.includes("open") && day > 0,
    still: parts.includes("still"),
  };
}

/** Tells the page around the simulator (swiftpieces.com/advent) which drop to show. */
function announce(day: number) {
  try {
    window.top?.postMessage({ type: "swiftpieces-advent-open", day }, "*");
  } catch {}
}

/** The live countdown, one tick a second. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export const CSS = `
.spa{position:absolute;inset:0;overflow:hidden;font-family:Manrope,-apple-system,system-ui,sans-serif;color:#141414;background:#f5f4f1;font-variant-numeric:tabular-nums}
.spa .ic{position:relative;display:flex;align-items:center;justify-content:center;border-radius:23%;background:#fff;color:#141414;box-shadow:inset 0 0 0 1px rgba(20,20,20,.07);transition:transform .25s}
.spa .ic svg{position:absolute;inset:12%;width:76%;height:76%;overflow:visible}
.spa .ic path{stroke-dasharray:1;stroke-dashoffset:1;opacity:.001;transition:stroke-dashoffset .5s cubic-bezier(.4,0,.2,1) calc(var(--i)*70ms),opacity .01s linear calc(var(--i)*70ms)}
.spa .open path{stroke-dashoffset:0;opacity:1}
.spa .ic .n{position:relative;font-weight:600;color:rgba(20,20,20,.26);transition:opacity .3s}
.spa .open .n{opacity:0}
.spa .shut{background:rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(20,20,20,.06)}
.spa .open.c0{background:#ffc1d6;color:#4a0a08;box-shadow:none}
.spa .open.c1{background:#ff8a5c;color:#2a0605;box-shadow:none}
.spa .open.c2{background:#f2361c;color:#fff;box-shadow:none}
.spa .open.c3{background:#4a0a08;color:#ffc1d6;box-shadow:none}
.spa .gift,.spa .open.g{background:var(--grain) center/cover;color:#fff;box-shadow:none}
.spa .gift .n{color:#fff;font-weight:700;letter-spacing:-.03em}
.spa .app.grain{background:var(--grain) center/cover;color:#fff}
.spa .app.grain .tag{opacity:.75}
.spa .app.grain .dd{opacity:.85}
.spa .app.grain .x{background:rgba(255,255,255,.16);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35);color:#fff}
.spa .app.grain .txt .ic{background:#fff;color:#4a0a08;box-shadow:none}
.spa .app.grain .tt{font-size:38px;letter-spacing:-.03em}
.spa .ic.today,.spa .ic.open.today{box-shadow:0 0 0 3px #f5f4f1,0 0 0 5px var(--ring,#141414)}
.spa .c0{--ring:#ffc1d6}.spa .c1{--ring:#ff8a5c}.spa .c2{--ring:#f2361c}.spa .c3{--ring:#4a0a08}.spa .g{--ring:#f2361c}
.spa .wig{animation:spa-wig .42s}
@keyframes spa-wig{20%{transform:rotate(-7deg)}45%{transform:rotate(6deg)}70%{transform:rotate(-3deg)}}
.spa .home{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1)}
.spa .left{display:flex;flex-direction:column;padding:74px 34px 32px 40px;min-width:0}
.spa .kick{font-size:13px;font-weight:600;opacity:.42}
.spa .big{margin-top:6px;font-size:48px;font-weight:700;letter-spacing:-.04em;line-height:1}
.spa .big em{font-style:normal;opacity:.22}
.spa .track{display:grid;grid-template-columns:repeat(25,1fr);gap:3px;margin-top:26px}
.spa .track i{height:4px;border-radius:2px;background:rgba(20,20,20,.09);transition:background .3s}
.spa .track i.on{background:#141414}
.spa .track i.now{background:#ff0000}
.spa .next{margin-top:14px;min-height:20px;font-size:14px;font-weight:600;color:rgba(20,20,20,.5)}
.spa .next b{color:#141414;font-weight:700}
.spa .clock{flex:1;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:8px 0 20px}
.spa .clock .cap{font-size:13px;font-weight:600;opacity:.42}
.spa .digits{display:flex;align-items:flex-start;gap:6px}
.spa .digits span{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.spa .digits b{font-size:64px;font-weight:600;letter-spacing:-.045em;line-height:.9;font-variant-numeric:tabular-nums}
.spa .digits i{font-style:normal;font-size:11px;font-weight:600;opacity:.4}
.spa .digits .sep{font-size:52px;font-weight:500;line-height:.95;opacity:.18}
.spa .digits.wide b{font-size:46px}
.spa .digits.wide .sep{font-size:38px}
.spa .done{font-size:26px;font-weight:700;letter-spacing:-.03em;line-height:1.15}
.spa .hero{display:flex;align-items:center;gap:14px;padding:14px 18px 14px 14px;border-radius:20px;background:#fff;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer}
.spa .hero .meta{display:flex;flex-direction:column;gap:2px;min-width:0}
.spa .hero .tag{font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;opacity:.45}
.spa .hero .t{font-size:17px;font-weight:700;letter-spacing:-.01em}
.spa .cal{display:grid;grid-template-columns:repeat(5,1fr);align-content:center;gap:16px 0;padding:60px 30px 30px 10px}
.spa .cell{display:flex;flex-direction:column;align-items:center;gap:5px;background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;min-width:0}
.spa .lb{height:16px;line-height:16px;font-size:10.5px;font-weight:600;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;opacity:.62}
.spa .cell.is-today .lb{opacity:1;font-weight:700}
.spa .app{position:absolute;inset:0;background:#f5f4f1;display:flex;align-items:center;justify-content:flex-start;gap:0;opacity:0;transform:scale(.92);pointer-events:none;transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1)}
.spa.in .app{opacity:1;transform:none;pointer-events:auto}
.spa.in .home{opacity:0;transform:scale(1.06)}
.spa .stage{display:grid;place-items:center;width:50%;height:100%}
.spa.cover .stage{width:100%;height:auto;min-height:300px;transform:scale(.82)}
.spa .app .txt{display:flex;flex-direction:column;gap:10px;max-width:320px;padding-left:44px}
.spa.cover .app .txt{padding:0 28px}
.spa .tag{font-size:13px;font-weight:600;opacity:.45}
.spa .tt{font-size:34px;font-weight:700;letter-spacing:-.015em;line-height:1.1}
.spa .dd{font-size:15px;opacity:.68;line-height:1.45}
.spa .x{position:absolute;top:52px;left:28px;height:34px;padding:0 14px;border-radius:14px;border:0;background:#fff;box-shadow:inset 0 0 0 1px rgba(20,20,20,.1);font:700 13px Manrope,system-ui,sans-serif;color:#141414;cursor:pointer}
.spa.cover{background:#fff}
.spa .tear{position:absolute;inset:0;display:flex;flex-direction:column;width:100%;border:0;padding:0;background:#fff;font:inherit;color:#141414;cursor:pointer;text-align:center}
.spa .tear .band{position:relative;flex:0 0 150px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:26px;background:#f2361c;color:#fff;font-size:44px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.spa .tear .band:before,.spa .tear .band:after{content:"";position:absolute;top:26px;width:22px;height:22px;border-radius:50%;background:#7a1208;box-shadow:inset 0 3px 0 rgba(0,0,0,.25)}
.spa .tear .band:before{left:110px}.spa .tear .band:after{right:110px}
.spa .tear .date{flex:1;display:grid;place-items:center;font-size:270px;font-weight:700;letter-spacing:-.07em;line-height:1}
.spa .tear .foot{flex:0 0 120px;display:flex;align-items:center;justify-content:center;border-top:3px dashed rgba(20,20,20,.12);font-size:38px;font-weight:700;letter-spacing:-.02em;color:rgba(20,20,20,.5)}
.spa.cover .app{flex-direction:column;justify-content:center;gap:8px;text-align:center}
.spa.cover .app .txt{align-items:center}
@media (prefers-reduced-motion:reduce){.spa .ic path{transition:none}.spa .wig{animation:none}}`;

type Look = "open" | "shut" | "gift";

function Icon({
  n,
  look,
  size,
  num,
  today,
}: {
  n: number;
  look: Look;
  size: number;
  num: number;
  today?: boolean;
}) {
  const paths = useMemo(() => strokes(n), [n]);
  // About 1.6px at grid size, a touch heavier on the big door, like the changelog sketches.
  const sw = ((1.2 + size * 0.008) * 100) / (size * 0.76);
  return (
    <span
      className={`ic ${look}${look === "open" ? (n === 25 ? " g" : ` c${(n - 1) % 4}`) : ""}${today ? " today" : ""}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths.map((p, i) => (
          <path
            key={`${n}-${i}`}
            d={p.d}
            pathLength={1}
            fill={p.dot ? "currentColor" : "none"}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </svg>
      <span className="n" style={{ fontSize: num }}>
        {n}
      </span>
    </span>
  );
}

const at = (n: number): [Kind, string, string] =>
  D[Math.min(25, Math.max(1, n)) - 1] ?? ["gift", "", ""];

/** The 25-step track: open days ink, today red. */
function Track({ day, drawn }: { day: number; drawn: number }) {
  return (
    <div className="track" aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const n = i + 1;
        const on = n <= Math.min(day, drawn);
        const cls = on && n === day ? "now" : on ? "on" : undefined;
        return <i key={n} className={cls} />;
      })}
    </div>
  );
}


/**
 * Manrope 700's digits in em (advance, ink left, ink right), so the cover's big date can be centred by
 * its ink rather than its box: "1" carries a wide right side bearing and the tight tracking leaves
 * room after the last digit, which pushed numbers like 15 off centre (Saivion, 2026-12-15).
 */
const DIGIT: Record<string, [number, number, number]> = {
  "0": [0.658, 0.07, 0.588], "1": [0.438, 0.06, 0.318], "2": [0.5955, 0.05, 0.5455], "3": [0.5815, 0.04, 0.5215],
  "4": [0.6085, 0.05, 0.5586], "5": [0.586, 0.05, 0.5361], "6": [0.6215, 0.07, 0.5684], "7": [0.5335, 0.04, 0.4835],
  "8": [0.6125, 0.06, 0.5524], "9": [0.6215, 0.0534, 0.5516],
};
function inkShift(text: string, tracking = -0.07) {
  let x = 0, left = 0, right = 0;
  [...text].forEach((ch, i) => {
    const [adv, l, r] = DIGIT[ch] ?? [0.6, 0.05, 0.55];
    if (i === 0) left = x + l;
    right = x + r;
    x += adv + tracking;
  });
  return x / 2 - (left + right) / 2;
}

export function Advent({ os }: { os: Os }) {
  const {
    day,
    open: startOpen,
    still,
  } = useMemo(() => parse(os.arg), [os.arg]);
  const cover = os.display === "cover";
  const now = useNow();
  // On first paint the logos draw themselves in, one after another, up to today, and the track fills.
  const [drawn, setDrawn] = useState(cover || os.mirror ? day : 0);
  // The open app, if any. ":open" in the arg starts on today's app, for recordings.
  const [app, setApp] = useState<number | null>(startOpen ? day : null);
  // A closed door that was just tapped: it wiggles and the countdown page says when it opens.
  const [poked, setPoked] = useState<number | null>(null);
  useEffect(() => {
    if (app !== null) announce(app);
  }, [app]);
  // Tells the page around the simulator the calendar is on screen, so it can show the phone past its boot.
  useEffect(() => {
    try {
      window.top?.postMessage({ type: "swiftpieces-advent-ready" }, "*");
    } catch {}
  }, []);
  useEffect(() => {
    // The inner screen draws its doors in once it is showing (`wake`), not while it is still unfolding.
    if (cover || os.mirror || os.wake === false) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setDrawn(i);
      if (i >= day) clearInterval(id);
    }, 110);
    return () => clearInterval(id);
  }, [cover, os.mirror, os.wake, day]);
  useEffect(() => {
    if (poked === null) return;
    const t = setTimeout(() => setPoked(null), 2600);
    return () => clearTimeout(t);
  }, [poked]);

  const next = untilNext(day, now);
  const opensOn = (n: number) => {
    const d = new Date(FIRST + (n - 1) * DAY_MS);
    return `${WEEKDAY[d.getUTCDay()]}, Dec ${n}`;
  };
  const look = (n: number): Look =>
    n <= day && n <= drawn ? "open" : n === 25 ? "gift" : "shut";
  const cell = (n: number, size: number) => {
    const ready = n <= day;
    const label = ready ? SHORT[n - 1] : "";
    return (
      <button
        type="button"
        key={n}
        className={`cell${ready ? "" : " later"}${n === day ? " is-today" : ""}${poked === n ? " wig" : ""}`}
        onClick={() => (ready ? setApp(n) : setPoked(n))}
        aria-label={
          ready ? `Day ${n}: ${at(n)[1]}` : `Day ${n}, opens ${opensOn(n)}`
        }
      >
        <Icon
          n={n}
          look={look(n)}
          size={size}
          num={Math.round(size * 0.32)}
          today={n === day && ready}
        />
        <span className="lb">{label}</span>
      </button>
    );
  };

  const shown = app ?? Math.max(1, day);
  const [kind, title, desc] = at(shown);
  const view = (
    <div className={`app${shown === 25 ? " grain" : ""}`} aria-hidden={app === null}>
      <button type="button" className="x" onClick={() => setApp(null)}>
        Done
      </button>
      <div className="stage">{app !== null && <DoorMedia n={shown} />}</div>
      <div className="txt">
        <Icon
          n={shown}
          look={app !== null ? "open" : "shut"}
          size={56}
          num={18}
        />
        <span className="tag">
          Day {shown} · {LABEL[kind]}
        </span>
        <div className="tt">{title}</div>
        <div className="dd">{desc}</div>
      </div>
    </div>
  );

  const headline =
    day === 0 ? (
      <>
        Starts <em>Dec 1</em>
      </>
    ) : (
      <>
        Day {day} <em>of 25</em>
      </>
    );
  // One line under the track: when the next door opens, or what a tapped closed door is waiting for.
  const next_ =
    poked !== null ? (
      <>
        Door {poked} opens{" "}
        <b>{poked === day + 1 ? `in ${clock(next)}` : opensOn(poked)}</b>
      </>
    ) : day === 25 ? (
      <>All 25 doors are open.</>
    ) : (
      <>
        Next: {day + 1 === 25 ? "the gift" : `door ${day + 1}`},{" "}
        <b>{opensOn(day + 1)}</b>
      </>
    );
  // The live countdown to the next midnight Pacific, the page's centrepiece.
  const secs = Math.max(0, Math.floor(next / 1000));
  const parts: [number, string][] = [
    ...(secs >= 86_400
      ? ([[Math.floor(secs / 86_400), "days"]] as [number, string][])
      : []),
    [Math.floor((secs % 86_400) / 3600), "hours"],
    [Math.floor((secs % 3600) / 60), "min"],
    [secs % 60, "sec"],
  ];
  const countdown =
    day === 25 ? (
      <div className="clock">
        <span className="cap">December 25</span>
        <div className="done">Thanks for counting down with us.</div>
      </div>
    ) : (
      <div
        className="clock"
        role="timer"
        aria-label={`Next door in ${clock(next)}`}
      >
        <span className="cap">
          {day + 1 === 25 ? "The gift opens in" : `Door ${day + 1} opens in`}
        </span>
        <div
          className={`digits${parts.length > 3 ? " wide" : ""}`}
          aria-hidden="true"
        >
          {parts.map(([v, unit], i) => (
            <Fragment key={unit}>
              {i > 0 ? <span className="sep">:</span> : null}
              <span>
                <b>{two(v)}</b>
                <i>{unit}</i>
              </span>
            </Fragment>
          ))}
        </div>
      </div>
    );
  const nextLine = (
    <div className="next" aria-live="polite">
      {next_}
    </div>
  );

  if (cover) {
    // The cover: a desk-calendar page with today's date. It is shown small and turned away in the
    // corner, so it holds only three big things: the month, the day and one short line.
    const shownDay = Math.max(1, day);
    return (
      <div className={`spa cover${app !== null ? " in" : ""}`}>
        <button
          type="button"
          className={`tear${poked === 1 ? " wig" : ""}`}
          onClick={() => (day > 0 ? setApp(day) : setPoked(1))}
          aria-label={day ? `Advent day ${day} of 25: ${at(day)[1]}` : "Door 1 opens December 1"}
        >
          <span className="band" aria-hidden="true">
            December
          </span>
          <span className="date"><span style={{ transform: `translateX(${inkShift(String(shownDay)).toFixed(3)}em)` }}>{shownDay}</span></span>
          <span className="foot">
            {day === 0 ? "Advent starts" : day === 25 ? "Merry Christmas" : `Advent · Day ${day}`}
          </span>
        </button>
        {view}
      </div>
    );
  }

  // Inner display: the countdown on the left page, the calendar on the right.
  const days = Array.from({ length: 25 }, (_, i) => i + 1);
  const [hk, ht] = at(Math.max(1, day));
  return (
    <div className={`spa${app !== null ? " in" : ""}`}>
      <div className="home">
        <div className="left">
          <span className="kick">SwiftPieces Advent</span>
          <div className="big">{headline}</div>
          <Track day={day} drawn={drawn} />
          {nextLine}
          {countdown}
          {day > 0 ? (
            <button
              type="button"
              className="hero"
              disabled={day === 0}
              onClick={() => day > 0 && setApp(day)}
              aria-label={
                day ? `Open today's door: ${ht}` : "Door 1 opens December 1"
              }
            >
              <Icon
                n={Math.max(1, day)}
                look={day && drawn >= day ? "open" : "shut"}
                size={56}
                num={20}
              />
              <span className="meta">
                <span className="tag">
                  {day ? `Today · ${LABEL[hk]}` : "Opens Dec 1"}
                </span>
                <span className="t">{day ? ht : "Door 1"}</span>
              </span>
            </button>
          ) : null}
        </div>
        <div className="cal">{days.map((n) => cell(n, 50))}</div>
      </div>
      {view}
    </div>
  );
}
