/**
 * What the click tests (clicks.mjs) do on this site. One entry is one thing a visitor does, on a fresh page, and
 * what must happen then. Ask for what the visitor sees (a name, a count, an address), not for class names, so a
 * redesign doesn't break a test that nothing is wrong with.
 */

/** Thrown because the tests refuse other hosts, not because something is broken. */
export const ignoreErrors = [];

const number = (text) => Number(text.match(/\d+/)?.[0]);

/** Opens the page again as if a release had just gone out, and lets the time pass until it is offered (lib/new-version.ts). */
async function newVersion(page, until) {
  await page.clock.install();
  const { release } = await page.evaluate(() => fetch("/version.json").then((res) => res.json()));
  await page.route("**/version.json", (route) => route.fulfill({ json: { release: release + 1 } }));
  await page.reload();
  const bar = page.getByRole("status").filter({ hasText: "This site has a new version" }).locator("> div");
  await until("a new version isn't offered", async () => {
    await page.clock.fastForward(20 * 60_000);
    return bar.isVisible();
  });
  return bar;
}

export const tests = [
  {
    name: "menu: Explore opens and goes to Components",
    path: "/",
    run: async ({ page, ready, click, visible, at }) => {
      const nav = page.getByRole("navigation", { name: "Primary" });
      await (await ready(nav.getByRole("link", { name: "Explore", exact: true }), "Explore in the menu")).hover();
      const item = nav.getByRole("link", { name: /^Components/ });
      await visible(item, "hovering Explore doesn't open its menu");
      await click(item, "Components in the menu");
      await at("/components", "Components in the menu");
    },
  },
  {
    name: "phone menu: opens, and its links work",
    path: "/",
    phone: true,
    run: async ({ page, click, visible, at }) => {
      await click(page.getByRole("button", { name: "Menu", exact: true }), "the menu button");
      // The menu says it is open with aria-hidden="false". The footer has a Changelog link of its own.
      const link = page.locator('[aria-hidden="false"]').getByRole("link", { name: /^Changelog/ });
      await visible(link, "the menu button doesn't open the menu");
      await click(link, "Changelog in the phone menu");
      await at("/docs/changelog", "Changelog in the phone menu");
    },
  },
  {
    name: "search: opening and closing the dialog keeps the docs in place",
    path: "/docs/installation",
    run: async ({ page, ready, visible, hidden, until }) => {
      await ready(page.getByRole("button", { name: "Search", exact: true }), "the docs search button");
      const sidebar = page.locator("#nd-sidebar");
      await visible(sidebar, "the docs sidebar is missing");
      await page.evaluate(() => window.scrollTo({ top: 320, behavior: "instant" }));
      const position = () => sidebar.evaluate((el) => [window.scrollY, el.getBoundingClientRect().top]);
      const [scroll, top] = await position();
      if (!scroll) throw new Error("the docs did not scroll");
      const stayedPut = async () => {
        const [y, t] = await position();
        return Math.abs(y - scroll) < 1 && Math.abs(t - top) < 1;
      };
      await page.keyboard.press("ControlOrMeta+k");
      const field = page.getByRole("dialog").getByRole("textbox");
      await visible(field, "the keyboard shortcut didn't open search");
      await until("search didn't lock the page", () => page.locator("body[data-scroll-locked]").isVisible());
      if (!(await stayedPut())) throw new Error("the docs moved behind search");
      await page.keyboard.press("Escape");
      await hidden(field, "Escape didn't close search");
      await until("closing search moved the docs", stayedPut);
    },
  },
  {
    name: "search: finds a piece and opens it",
    path: "/",
    run: async ({ page, click, visible, until }) => {
      await click(page.getByRole("button", { name: "Search", exact: true }), "the search button");
      const dialog = page.getByRole("dialog");
      await visible(dialog.getByRole("textbox"), "the search button doesn't open the search");
      await dialog.getByRole("textbox").fill("slide to pay");
      const result = dialog.getByRole("button").filter({ hasText: /slide/i }).first();
      await visible(result, "searching for \"slide to pay\" finds nothing");
      await result.click();
      await until("a search result doesn't open its page", async () => new URL(page.url()).pathname.startsWith("/docs/"));
    },
  },
  {
    name: "components: a category shows that category only",
    path: "/components",
    run: async ({ page, click, until, shown }) => {
      const cards = page.locator('main a[href^="/docs/components/"]');
      const filter = page.getByRole("button", { pressed: false }).filter({ hasText: /^Inputs/ }).first();
      const total = await shown(cards);
      await click(filter, "the Inputs filter");
      const expected = number(await page.getByRole("button", { pressed: true }).filter({ hasText: /^Inputs/ }).first().innerText());
      await until(`the Inputs filter says ${expected}, and another number of cards shows`, async () => (await shown(cards)) === expected && expected < total);
    },
  },
  {
    name: "piece: the Code tab and the copy button",
    path: "/docs/components/controls/slide-to-pay",
    run: async ({ page, click, visible, hidden, until }) => {
      await click(page.getByRole("tab", { name: "Code" }), "the Code tab");
      const code = page.getByRole("tabpanel").filter({ hasText: "import SwiftUI" }).first();
      await visible(code, "the Code tab doesn't show the source");
      await click(page.getByRole("tab", { name: "Preview" }), "the Preview tab");
      await hidden(code, "the Preview tab doesn't put the source away");
      await click(page.getByRole("button", { name: "Copy", exact: true }).first(), "Copy");
      await until("Copy doesn't put the install command on the clipboard", async () => (await page.evaluate(() => navigator.clipboard.readText())).startsWith("npx swiftpieces"));
      await visible(page.getByRole("button", { name: "Copied" }).first(), "Copy doesn't say Copied");
    },
  },
  {
    name: "theme: the button switches light and dark",
    path: "/",
    run: async ({ page, click, until }) => {
      const dark = () => page.evaluate(() => document.documentElement.classList.contains("dark"));
      const before = await dark();
      await click(page.getByRole("button", { name: "Switch light or dark mode" }).first(), "the theme button");
      await until("the theme button doesn't change the theme", async () => (await dark()) !== before);
    },
  },
  {
    name: "new version: offered beside the docs sidebar, and Not now puts it away",
    path: "/docs/introduction",
    run: async ({ page, click, until, hidden }) => {
      const bar = await newVersion(page, until);
      const [offer, whatsNew] = await Promise.all([bar.boundingBox(), page.getByRole("link", { name: "What's new" }).first().boundingBox()]);
      if (!whatsNew || offer.x < whatsNew.x + whatsNew.width) throw new Error("the new version bar covers What's new in the sidebar");
      await click(bar.getByRole("button", { name: "Not now" }), "Not now");
      await hidden(bar, "Not now doesn't put the new version bar away");
    },
  },
  {
    name: "new version on a phone: fits at the bottom left, and Update reloads the page",
    path: "/",
    phone: true,
    run: async ({ page, click, until }) => {
      const bar = await newVersion(page, until);
      const { x, y, width, height } = await bar.boundingBox();
      const { width: right, height: bottom } = page.viewportSize();
      if (x < 0 || x > 24 || x + width > right || y + height > bottom || y + height < bottom - 48) throw new Error(`the new version bar isn't at the bottom left: ${[x, y, width, height].map(Math.round).join(", ")}`);
      const reloaded = page.waitForEvent("load", { timeout: 10_000 }).catch(() => { throw new Error("Update doesn't reload the page"); });
      await click(bar.getByRole("button", { name: "Update" }), "Update");
      await reloaded;
    },
  },
];
