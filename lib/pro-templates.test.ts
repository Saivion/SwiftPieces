import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { GET } from "../app/api/search/route";
import { ProCardGrid, proCards } from "../components/docs/pro-cards";
import { ProGallery, TryFirst } from "../components/sections/pro-landing";
import { proCardSrc, proCatalog, proMediaSrc } from "./pro-catalog";
import cardIndex from "./pro-card-index.json";
import { searchFeatures } from "./search-features";
import { pro } from "./site";

const wave = ["index-app", "spool-app", "ridge-app", "wear-app"];
const cards = proCards("template");

test("every public screen and flow has its own search result and complete card metadata", () => {
  const screens = proCards("screen");
  const flows = proCards("flow");
  assert.equal(screens.length, cardIndex.screens);
  assert.ok(screens.length <= proCatalog.screens);
  assert.equal(Object.values(proCatalog.buildKit).reduce((a, b) => a + b, 0), proCatalog.buildKit.total * 2);
  const urls = new Map(searchFeatures.map((entry) => [entry.url, entry]));
  for (const { id, category, summary, type } of [...screens, ...flows]) {
    assert.ok(category && summary.trim(), id);
    const url = `${type === "flow" ? pro.flows : pro.screens}/${id}`;
    assert.equal(urls.get(url)?.description, summary, id);
  }
  for (const { id, app } of proCatalog.templateApps) {
    if (cards.find((card) => card.id === id)?.free) continue;
    assert.ok(flows.some((card) => card.category === app), app);
  }
  for (const { id, kind, screens, steps } of flows) {
    assert.ok(kind && screens && steps && steps >= screens, id);
  }
  assert.deepEqual(proCatalog.flows, {
    total: flows.length,
    onboarding: flows.filter((c) => c.kind === "Onboarding").length,
    core: flows.filter((c) => c.kind === "Core Journey").length,
    account: flows.filter((c) => c.kind === "Profile And Settings").length,
  });
});

test("the Pro gallery uses decorative skeletons and keeps direct links for screens, flows and templates", () => {
  const gallery = renderToStaticMarkup(createElement(ProGallery));
  assert.doesNotMatch(gallery, /<img\b|\/pro-cards\//);
  for (const [segment, id] of [[pro.templates, "index-app"], [pro.screens, "wallet-stack"], [pro.flows, "sprig-cook-tonight"], [pro.flows, "wayfare-book-a-stay"]]) {
    const card = gallery.split(`href="${segment}/${id}"`)[1]?.split("</a>")[0];
    assert.ok(card?.includes('aria-hidden="true"'), id);
    assert.equal(card.match(/h-\[150px\]/g)?.length, segment === pro.flows ? 3 : 1, id);
    assert.ok(gallery.includes(`href="${segment}/${id}" aria-hidden="true" tabindex="-1"`), id);
  }
  const overview = renderToStaticMarkup(createElement(TryFirst));
  for (const src of ["/pro-library/screens.webp", proCardSrc("sprig-cook-tonight"), proCardSrc("index-app")]) assert.ok(overview.includes(src), src);
});

test("each preview URL reflects the current file contents", () => {
  for (const path of Object.keys(cardIndex.revisions)) {
    const image = readFileSync(new URL(`../public${path}`, import.meta.url));
    const hash = createHash("sha256").update(image).digest("hex").slice(0, 12);
    assert.equal(proMediaSrc(path), `${path}?v=${hash}`, path);
  }
  for (const { id } of [...cards, ...proCards("screen"), ...proCards("flow")]) {
    assert.match(proCardSrc(id), /\.webp\?v=[a-f0-9]{12}$/, id);
  }
});

test("the new Pro templates each list three flows with steps beyond the open preview", () => {
  const flows = proCards("flow");
  const grid = renderToStaticMarkup(createElement(ProCardGrid, { type: "flow" }));
  assert.equal(flows.length, proCatalog.flows.total);
  assert.equal(new Set(flows.map(({ id }) => id)).size, flows.length);
  const { onboarding, core, account } = proCatalog.flows;
  assert.equal(onboarding + core + account, flows.length);
  assert.equal(proCatalog.presets.total, cards.filter(({ free }) => !free).length * 3);
  for (const { app } of proCatalog.templateApps.filter(({ id }) => wave.includes(id))) {
    const journeys = flows.filter(({ category }) => category === app);
    assert.equal(journeys.length, 3, app);
    for (const { id, steps } of journeys) {
      assert.ok(steps && steps > 3, id);
      assert.ok(grid.includes(`href="${pro.flows}/${id}"`), id);
    }
  }
});

test("Explore Pro lists one direct link per app and shows the newest templates first", () => {
  const page = renderToStaticMarkup(createElement(ProCardGrid, { type: "template" }));
  assert.equal(cards.length, proCatalog.templates);
  assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
  const newest = cards.filter((card) => card.isNew).map((card) => card.id);
  if (newest.length) assert.deepEqual(newest, wave);
  const allowed = new Set(["id", "title", "type", "category", "summary", "isNew", "free"]);
  for (const card of cards) {
    assert.ok(Object.keys(card).every((field) => allowed.has(field)), card.id);
  }
  for (const { id } of proCatalog.templateApps) {
    assert.ok(page.includes(`href="${pro.templates}/${id}"`), id);
    assert.ok(page.includes(`src="${proCardSrc(id)}"`), id);
  }
  const doors = page.split(`href="${pro.templates}/doors-app"`)[1].split("</a>")[0];
  assert.ok(doors.includes(">Free</span>"));
});

test("the new template cards decode at the full 16:10 preview size", async () => {
  const gallery = renderToStaticMarkup(createElement(ProGallery));
  for (const id of wave) {
    assert.ok(gallery.includes(`href="${pro.templates}/${id}"`), id);
    const file = fileURLToPath(new URL(`../public/pro-cards/${id}.webp`, import.meta.url));
    const { info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width * 10, info.height * 16, id);
    assert.ok(info.width >= 1000, id);
  }
});

test("site search finds each new template by app name and purpose", async () => {
  for (const { id, app, kind } of proCatalog.templateApps.filter((item) => wave.includes(item.id))) {
    for (const query of [app, kind]) {
      const response = await GET(new Request(`https://swiftpieces.com/api/search?query=${encodeURIComponent(query)}`));
      assert.equal(response.status, 200);
      const results = await response.json() as { url: string }[];
      assert.ok(results.some((result) => result.url === `${pro.templates}/${id}`), query);
    }
  }
});

test("every docs card uses the current cover and the right capture dimensions", async () => {
  for (const type of ["screen", "flow", "template"] as const) {
    const grid = renderToStaticMarkup(createElement(ProCardGrid, { type }));
    for (const { id } of proCards(type)) {
      assert.ok(grid.includes(`src="${proCardSrc(id)}"`), id);
      const { width, height } = await sharp(fileURLToPath(new URL(`../public/pro-cards/${id}.webp`, import.meta.url))).metadata();
      assert.deepEqual([width, height], type === "screen" ? [720, 718] : [1200, 750], id);
    }
  }
});
