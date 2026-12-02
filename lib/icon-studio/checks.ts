// The checks an icon passes before it ships, each with the edit that fixes it. Pure functions of the
// document, so they are tested directly (checks.test.ts) and the same list feeds the stage and the
// export sheet.
import { boundsOf } from "./glass/bounds";
import { MAX_GROUPS, autoMono, contrast, fillMid, hexOf, luminance, mix, needsNewestXcode, rgbOf, solid, studioInUse, type IconDoc, type Layer } from "./model";

export type Check = {
  id: "groups" | "grid" | "small" | "contrast" | "mono" | "baked" | "alpha" | "xcode";
  level: "pass" | "warn" | "fail";
  title: string;
  detail: string;
  /** What the Fix button says, and the document it leaves. */
  fix?: { label: string; apply: (doc: IconDoc) => IconDoc };
};

const mapLayers = (doc: IconDoc, fn: (l: Layer) => Layer): IconDoc => ({ ...doc, groups: doc.groups.map((g) => ({ ...g, layers: g.layers.map(fn) })) });
const layersOf = (doc: IconDoc) => doc.groups.flatMap((g) => g.layers);
const shown = (l: Layer) => !(l.hidden?.base ?? false);

/** Where a mark may sit: inside the grid's outer keyline, clear of the corners the system rounds off. */
const SAFE: [number, number] = [0.08, 0.92];
/** The mark's box at Settings' 29 pt (87 px at 3x) must still be about 30 px across to read. */
const MIN_MARK = 0.34;

export function runChecks(doc: IconDoc): Check[] {
  const out: Check[] = [];
  const layers = layersOf(doc).filter(shown);
  const marks = layers.filter((l) => l.role === "mark");
  const front = marks[marks.length - 1] ?? layers[layers.length - 1];

  // 1. Apple's format holds four groups.
  const groups = doc.groups.filter((g) => g.layers.length).length;
  out.push(groups <= MAX_GROUPS
    ? { id: "groups", level: "pass", title: `${groups} of ${MAX_GROUPS} groups`, detail: "An .icon holds at most four groups of layers." }
    : {
        id: "groups", level: "fail", title: `${groups} groups: the format holds ${MAX_GROUPS}`, detail: "Join the back groups into one. Their layers keep their places and share one glass setting.",
        fix: { label: "Join the back groups", apply: (d) => {
          const g = d.groups.filter((x) => x.layers.length);
          const extra = g.length - MAX_GROUPS;
          if (extra <= 0) return d;
          const merged = { ...g[0], name: g[0].name, layers: g.slice(0, extra + 1).flatMap((x) => x.layers) };
          return { ...d, groups: [merged, ...g.slice(extra + 1)] };
        } },
      });

  // 2. The mark sits inside the grid.
  const off = marks.filter((l) => { const b = boundsOf(l.position); return b[0] < SAFE[0] - 0.001 || b[1] < SAFE[0] - 0.001 || b[2] > SAFE[1] + 0.001 || b[3] > SAFE[1] + 0.001; });
  out.push(!off.length
    ? { id: "grid", level: "pass", title: "The mark sits inside the grid", detail: "Clear of the corners the system rounds off." }
    : {
        id: "grid", level: "warn", title: off.length === 1 ? "The mark runs past the grid" : `${off.length} mark layers run past the grid`, detail: "The system rounds the tile's corners, and the Watch cuts a circle. Parts near the edge get clipped.",
        fix: { label: "Fit to the grid", apply: (d) => mapLayers(d, (l) => {
          if (!off.some((o) => o.id === l.id)) return l;
          const half = 0.26 * l.position.scale;
          const room = 0.5 - SAFE[0];
          const scale = half > room ? l.position.scale * (room / half) : l.position.scale;
          const h = 0.26 * scale;
          const clamp = (v: number) => Math.max(-(room - h), Math.min(room - h, v));
          return { ...l, position: { ...l.position, scale: Number(scale.toFixed(3)), x: Number(clamp(l.position.x).toFixed(3)), y: Number(clamp(l.position.y).toFixed(3)) } };
        }) },
      });

  // 3. Legible at Settings' 29 pt.
  if (front && front.role === "mark") {
    const small = front.position.scale * 0.52 < MIN_MARK;
    out.push(!small
      ? { id: "small", level: "pass", title: "Reads at 29 pt", detail: "The mark is large enough for Settings and notifications." }
      : { id: "small", level: "warn", title: "The mark is small at 29 pt", detail: "In Settings the whole icon is 29 points across. A mark this small turns into a dot.", fix: { label: "Enlarge the mark", apply: (d) => mapLayers(d, (l) => (l.id === front.id ? { ...l, position: { ...l.position, scale: Number((MIN_MARK / 0.52 + 0.04).toFixed(3)) } } : l)) } });
  }

  // 4. The mark stands off what is behind it.
  if (front && front.fill.base !== "artwork") {
    const ink = fillMid(front.fill.base);
    const behindLayer = layers.slice(0, layers.indexOf(front)).reverse().find((l) => l.role !== "mark" && l.fill.base !== "artwork" && overlaps(l, front));
    const ground = fillMid(doc.background.base);
    // A translucent plate shows the tile through it, so the mark is read against the two mixed.
    const through = behindLayer ? doc.groups.find((g) => g.layers.includes(behindLayer))?.translucency.base : undefined;
    const behind = behindLayer && behindLayer.fill.base !== "artwork" ? mix(fillMid(behindLayer.fill.base), ground, through?.on ? Math.min(0.9, through.value) : 0) : ground;
    const ratio = contrast(ink, behind);
    out.push(ratio >= 1.3
      ? { id: "contrast", level: "pass", title: "The mark stands off its ground", detail: `Contrast ${ratio.toFixed(1)} to 1 against what is behind it.` }
      : { id: "contrast", level: "warn", title: "The mark blends into its ground", detail: `Contrast is ${ratio.toFixed(1)} to 1. Glass lowers it further on a device.`, fix: { label: luminance(behind) > 0.4 ? "Make the mark dark" : "Make the mark white", apply: (d) => mapLayers(d, (l) => (l.id === front.id ? { ...l, fill: { ...l.fill, base: solid(luminance(behind) > 0.4 ? "#16181d" : "#ffffff") } } : l)) } });
  }

  // 5. Mono reads without colour: Clear and Tinted are made from it.
  const all = layersOf(doc);
  const greys = layers.map((l) => ({ l, v: rgbOf(fillMid(l.fill.mono ?? autoMono(l.fill.base, all.indexOf(l), all.length)))[0] }));
  const frontGrey = greys[greys.length - 1]?.v ?? 1;
  const merged = greys.some((g, i) => i > 0 && overlaps(g.l, greys[i - 1].l) && Math.abs(g.v - greys[i - 1].v) < 0.08);
  out.push(frontGrey >= 0.8 && !merged
    ? { id: "mono", level: "pass", title: "Mono holds up", detail: "The front layer is near white and overlapping layers keep apart, so Clear and Tinted will read." }
    : {
        id: "mono", level: "warn", title: frontGrey < 0.8 ? "Mono comes out grey" : "Layers merge in Mono", detail: "Clear and Tinted are drawn from the Mono look. A grey front layer goes dull when tinted, and layers sharing a grey become one shape.",
        fix: { label: "Space the greys", apply: (d) => {
          const order = layersOf(d);
          const n = order.length;
          return mapLayers(d, (l) => {
            const depth = n - 1 - order.indexOf(l); // 0 is the front layer
            const v = n <= 1 ? 1 : Math.max(0.42, 1 - depth * Math.min(0.22, 0.58 / (n - 1)));
            return { ...l, fill: { ...l.fill, mono: solid(hexOf(v, v, v)) } };
          });
        } },
      });

  // 6. Baked studio effects against the system's own.
  const use = studioInUse(doc);
  const strong = doc.studio.highlight.base.strength > 1.25 || doc.studio.glow.base.amount > 0.6 || doc.studio.dispersion.base > 0.85;
  if (use.dispersion || use.glow || use.highlight || use.grain) {
    out.push(!strong
      ? { id: "baked", level: "pass", title: "Studio effects are gentle", detail: "Baked effects are static; the system adds its own light on top. At this strength the two sit together." }
      : { id: "baked", level: "warn", title: "Baked effects may fight the system's", detail: "Baked effects are static; the system will add its own on top. Strong highlights or glow can double up on a device.", fix: { label: "Reduce", apply: (d) => ({ ...d, look: undefined, studio: { ...d.studio, highlight: { ...d.studio.highlight, base: { ...d.studio.highlight.base, strength: Math.min(1.15, d.studio.highlight.base.strength) } }, glow: { ...d.studio.glow, base: { ...d.studio.glow.base, amount: Math.min(0.45, d.studio.glow.base.amount) } }, dispersion: { ...d.studio.dispersion, base: Math.min(0.7, d.studio.dispersion.base) } } }) } });
  }

  // 7. App Store Connect turns away PNGs with an alpha channel.
  out.push({ id: "alpha", level: "pass", title: "No alpha in the App Store PNG", detail: "The 1024 PNG and the flat set are written without an alpha channel, full-bleed and square." });

  if (needsNewestXcode(doc)) out.push({ id: "xcode", level: "pass", title: "Needs the newest Xcode", detail: "Refraction and Inside or Outside highlights are read by the newest Xcode and Icon Composer; older versions ignore them." });
  return out;
}

function overlaps(a: Layer, b: Layer) {
  const x = boundsOf(a.position), y = boundsOf(b.position);
  return x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3];
}

export const openChecks = (list: Check[]) => list.filter((c) => c.level !== "pass").length;
