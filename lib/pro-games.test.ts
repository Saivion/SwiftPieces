import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { featuredGames, proGames, proGamesNav } from "./pro-catalog";

const root = new URL("../public/pro-games/", import.meta.url);

test("each Games card has a gameplay still and all previews belong to listed games", () => {
  const ids = proGames.list.map((game) => game.id);
  assert.deepEqual(readdirSync(root).filter((file) => file.endsWith(".webp")).sort(), ids.map((id) => id + ".webp").sort());
  for (const file of readdirSync(new URL("play/", root))) {
    assert.ok(ids.includes(file.split(".")[0]), file);
  }
});

test("the docs lead with the new games and the home page uses their captures", () => {
  const wave = ["carve", "crux", "deck", "lander", "sling", "wake"];
  assert.deepEqual(proGamesNav.slice(0, wave.length).map((game) => game.id).sort(), wave);
  assert.deepEqual(featuredGames.map((game) => game.id), ["wake", "carve", "lander"]);
  for (const id of wave) {
    for (const ext of ["webp", "mp4"]) assert.ok(existsSync(new URL(`play/${id}.${ext}`, root)), id);
  }
});
