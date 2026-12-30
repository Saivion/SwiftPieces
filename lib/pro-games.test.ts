import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GameCardGrid } from "../components/docs/pro-cards";
import { featuredGames, proGames, proGamesNav } from "./pro-catalog";
import { searchFeatures } from "./search-features";
import { pro } from "./site";

const root = new URL("../public/pro-games/", import.meta.url);

test("each Games card has a gameplay still and all previews belong to listed games", () => {
  const ids = proGames.list.map((game) => game.id);
  assert.deepEqual(readdirSync(root).filter((file) => file.endsWith(".webp")).sort(), ids.map((id) => id + ".webp").sort());
  for (const file of readdirSync(new URL("play/", root))) {
    assert.ok(ids.includes(file.split(".")[0]), file);
  }
});

test("the docs and search link to the same 18 games on Pro", () => {
  assert.equal(new Set(proGames.list.map((game) => game.id)).size, 18);
  const page = renderToStaticMarkup(createElement(GameCardGrid));
  for (const { id } of proGames.list) {
    assert.ok(page.includes(`href="${pro.games}/${id}"`), id);
    assert.ok(page.includes(`src="/pro-games/${id}.webp"`), id);
  }
  const links = searchFeatures.filter((result) => result.url.startsWith(`${pro.games}/`));
  assert.deepEqual(links.map(({ title, url }) => [title, url]), proGamesNav.map(({ title, id }) => [title, `${pro.games}/${id}`]));
});

test("the docs lead with both new batches", () => {
  const wave = ["carve", "lander", "sling", "deck", "crux", "wake", "blackout", "keel", "glide", "pine", "clay"];
  assert.deepEqual(proGamesNav.filter((game) => game.isNew).map((game) => game.id), wave);
  assert.deepEqual(proGamesNav.slice(0, wave.length).map((game) => game.id), wave);
});

test("the homepage keeps Wake, Carve and Lander in the same order as Pro", () => {
  assert.deepEqual(featuredGames.map((game) => game.id), ["wake", "carve", "lander"]);
});

test("each new game has a preview poster and gameplay clip", () => {
  for (const { id } of proGamesNav.filter((game) => game.isNew)) {
    for (const ext of ["webp", "mp4"]) assert.ok(existsSync(new URL(`play/${id}.${ext}`, root)), `${id}.${ext}`);
  }
});
