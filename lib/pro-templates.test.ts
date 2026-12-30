import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { GET } from "../app/api/search/route";
import { ProCardGrid, proCards } from "../components/docs/pro-cards";
import { ProGallery } from "../components/sections/pro-landing";
import { proCardSrc, proCatalog } from "./pro-catalog";
import { pro } from "./site";

const wave = ["index-app", "spool-app", "ridge-app", "wear-app"];
const cards = proCards("template");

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
    assert.ok(gallery.includes(`src="${proCardSrc(id)}"`), id);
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
