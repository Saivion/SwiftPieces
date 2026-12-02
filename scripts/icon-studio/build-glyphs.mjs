// Builds the App Icon Studio glyph library: public/icon-studio/glyphs.json.
// Glyphs are Phosphor Icons, Fill weight (MIT, https://phosphoricons.com): filled shapes, as Apple's
// guidance for layered icons asks, and never SF Symbols (their licence forbids app icons). No brand
// marks. Run: `npm pack @phosphor-icons/core`, unpack it, then
//   node scripts/icon-studio/build-glyphs.mjs <path-to-unpacked-package>
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const pkg = resolve(process.argv[2] ?? "node_modules/@phosphor-icons/core");
const { icons } = createRequire(import.meta.url)(join(pkg, "dist/index.umd.js"));
const meta = new Map(icons.map((i) => [i.name, i]));

/** The shelf: what an app icon is usually made of, grouped the way the panel's chips read. */
const SHELF = {
  Shapes: "circle square triangle hexagon octagon pentagon diamond star star-four heart drop moon sun lightning fire flame sparkle asterisk asterisk-simple cube cylinder sphere polygon infinity plus x check seal shield crown flower flower-lotus flower-tulip leaf clover spiral wave-sine waves circles-three circles-four squares-four diamonds-four hexagon star-of-david peace yin-yang",
  Nature: "tree tree-evergreen tree-palm plant cactus mountains cloud cloud-sun cloud-moon cloud-rain cloud-lightning cloud-snow snowflake rainbow wind tornado umbrella planet globe-hemisphere-west shooting-star meteor campfire butterfly bird cat dog fish fish-simple paw-print bug bone feather acorn carrot orange-slice cherries pepper grains avocado egg shrimp horse rabbit cow",
  Objects: "house house-line buildings bed bathtub armchair lamp lightbulb key lock lock-open bell alarm clock hourglass timer watch camera film-strip film-reel microphone headphones speaker-high music-note music-notes guitar piano-keys vinyl-record television radio game-controller puzzle-piece dice-five gift balloon confetti cake cookie coffee beer-stein wine martini fork-knife hamburger pizza ice-cream popcorn bowl-food cooking-pot knife backpack briefcase suitcase handbag wallet coin coins piggy-bank money bank credit-card shopping-bag shopping-cart storefront tag ticket barcode package basket t-shirt sneaker eyeglasses sunglasses umbrella-simple pencil pen-nib paint-brush paint-bucket palette scissors ruler compass-tool eraser book book-open books notebook newspaper bookmark bookmark-simple folder file envelope paper-plane paper-plane-tilt chat-circle chat-teardrop chats megaphone phone device-mobile laptop desktop watch calculator calendar calendar-blank calendar-check note notepad clipboard push-pin paperclip magnet flashlight wrench hammer screwdriver gear nut toolbox trash broom bucket plug battery-full cpu robot rocket rocket-launch flask atom dna microscope test-tube pill first-aid heartbeat stethoscope syringe tooth brain eye hand hand-heart thumbs-up hand-waving handshake footprints barbell bicycle person-simple-run person-simple-walk person-simple-swim soccer-ball basketball football baseball tennis-ball volleyball golf trophy medal target flag flag-banner flag-checkered",
  Travel: "airplane airplane-tilt airplane-takeoff car taxi bus train tram boat sailboat anchor lighthouse map-pin map-trifold compass globe globe-simple signpost road-horizon tent binoculars island parachute gas-pump steering-wheel jeep truck van motorcycle scooter moped train-simple lifebuoy bridge",
  Symbols: "house-simple user users user-circle smiley smiley-wink smiley-sticker mask-happy ghost skull alien detective baby crown-simple gem diamond sketch-logo fingerprint qr-code hash at percent currency-dollar currency-btc currency-eur chart-bar chart-line chart-pie chart-donut trend-up pulse gauge sliders faders funnel stack stack-simple layout grid-four rows columns kanban list list-checks check-circle check-square x-circle plus-circle minus-circle question info warning prohibit power play pause stop record skip-forward shuffle repeat microphone-stage wifi-high bluetooth cloud-arrow-up cloud-check download upload share-network link translate text-aa text-t quotes code terminal brackets-curly database hard-drives shield-check shield-star lock-key eye-closed magic-wand sparkle lightning-slash sun-horizon moon-stars sun-dim thermometer drop-half flame swatches eyedropper crop selection-all cursor cursor-click hand-pointing hand-fist hand-peace hands-clapping hands-praying heart-half heart-break heart-straight star-half star-and-crescent cross church mosque synagogue",
};

const out = [];
const seen = new Set();
const missing = [];
for (const [group, names] of Object.entries(SHELF)) {
  for (const name of names.split(/\s+/)) {
    if (seen.has(name)) continue;
    const m = meta.get(name);
    if (!m || m.categories.includes("brands") || name.endsWith("-logo")) { missing.push(name); continue; }
    const svg = readFileSync(join(pkg, "assets/fill", `${name}-fill.svg`), "utf8");
    const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((x) => x[1]).join("");
    if (!d) { missing.push(name); continue; }
    seen.add(name);
    out.push({ id: name, name: name.replace(/-/g, " "), group, tags: m.tags.filter((t) => !t.startsWith("*")).slice(0, 8).join(" "), d });
  }
}
writeFileSync("public/icon-studio/glyphs.json", JSON.stringify({ source: "Phosphor Icons (Fill), MIT", viewBox: 256, glyphs: out }));
console.log(`${out.length} glyphs`, missing.length ? `skipped: ${missing.join(", ")}` : "");
