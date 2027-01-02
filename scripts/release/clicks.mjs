#!/usr/bin/env node
/**
 * Click tests: opens a running copy of the site in a real browser and uses it: the menu, the search, the filters,
 * the copy buttons. A page can answer 200 with every script in place and still have a button that does nothing;
 * smoke.mjs can't see that and this can. What is clicked, and what must happen, is in site-clicks.mjs.
 *
 *   node scripts/release/clicks.mjs --base http://127.0.0.1:8788
 *   node scripts/release/clicks.mjs --base https://example.com --header "Name: value" --only "phone menu"
 *
 * The browser is Chromium from npm (@sparticuz/chromium), which brings the few system libraries it needs, so it runs
 * wherever `npm ci` does on Linux: GitHub Actions and Cloudflare's build machines. A Mac uses its Google Chrome.
 * CHROME, the path of another one, wins over both.
 *
 * Only GET requests to the site itself get through: no analytics, no sign-in service, nothing counted, submitted or
 * bought. So it is safe against production.
 */
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tests, ignoreErrors } from "./site-clicks.mjs";

const DESKTOP = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const WAIT_MS = 10_000;
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Starts the browser: `CHROME`, then Google Chrome on a Mac, then the one from npm with its own copies of NSS and expat. */
export async function openBrowser() {
  const { chromium: playwright } = await import("playwright-core");
  const installed = process.env.CHROME ?? (process.platform === "darwin" ? MAC_CHROME : null);
  if (installed && existsSync(installed)) return playwright.launch({ executablePath: installed });
  if (installed || process.platform !== "linux") throw new Error(`The click tests need a Chrome${installed ? `, and there is none at ${installed}` : ""}. Set CHROME to the path of one`);
  const { default: chromium, inflate } = await import("@sparticuz/chromium");
  const bin = resolve(import.meta.dirname, "../../node_modules/@sparticuz/chromium/bin");
  const [executablePath, libraries] = await Promise.all([chromium.executablePath(bin), inflate(join(bin, "al2023.tar.br"))]);
  return playwright.launch({
    executablePath,
    // Not the package's own flags: they switch web security off, and a test must not pass because of that. No WebGL
    // either: drawn by the processor, the shader backgrounds took most of it and made every test several times slower.
    args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"],
    env: { ...process.env, LD_LIBRARY_PATH: [join(libraries, "lib"), process.env.LD_LIBRARY_PATH].filter(Boolean).join(":") },
  });
}

/** Playwright's own explanation in one line: the last thing it was waiting for, such as what covers the button. */
function reason(error) {
  const lines = error.message.split("\n").map((line) => line.replace(/^\s*(-|\d+ ×)\s*/, "").trim()).filter(Boolean);
  return [lines[0], lines.slice(1).findLast((line) => /intercepts|not stable|not visible|not enabled|outside|detached/.test(line))].filter(Boolean).join(" ").slice(0, 300);
}

/** What a test gets besides the page. Every wait ends in an error that says what didn't happen. */
export function helpers(page, waitMs = WAIT_MS) {
  const until = async (what, read) => {
    const deadline = Date.now() + waitMs;
    for (;;) {
      let why = "";
      if (await read().catch((error) => void (why = ` (${reason(error)})`))) return;
      if (Date.now() > deadline) throw new Error(what + why);
      await page.waitForTimeout(100);
    }
  };
  /** Until React has put its handlers on the element: a click before that does nothing, on a good page too. */
  const ready = async (locator, what) => {
    await until(`${what} isn't on the page, or never became clickable`, async () =>
      (await locator.isVisible()) && locator.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactProps$"))));
    return locator;
  };
  return {
    until,
    ready,
    click: async (locator, what) => {
      await ready(locator, what);
      await locator.click({ timeout: waitMs }).catch((error) => {
        throw new Error(`${what} can't be clicked (${reason(error)})`);
      });
    },
    visible: (locator, what) => until(what, () => locator.isVisible()),
    hidden: (locator, what) => until(what, async () => !(await locator.isVisible())),
    /** How many of these a visitor can see: CSS that hides nothing, or everything, is what this catches. */
    shown: (locator) => locator.evaluateAll((els) => els.filter((el) => el.checkVisibility()).length),
    at: (path, what) => until(`${what} doesn't open ${path}`, async () => new URL(page.url()).pathname === path),
  };
}

async function attempt(browser, test, { base, headers, waitMs }) {
  const errors = [];
  const context = await browser.newContext({
    viewport: test.phone ? PHONE : DESKTOP,
    ...(test.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}),
    reducedMotion: "reduce",
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 SwiftPieces-Release-Check/1.0",
  });
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
    const origin = new URL(base).origin;
    await context.route("**/*", (route) => {
      const request = route.request();
      if (new URL(request.url()).origin !== origin || !["GET", "HEAD"].includes(request.method())) return route.abort();
      // The version override goes on every request to this site, the scripts included, and to no other host.
      return route.continue({ headers: { ...request.headers(), ...headers } });
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => {
      const text = `${error.name}: ${error.message}`;
      if (!ignoreErrors.some((re) => re.test(text))) errors.push(text.split("\n")[0].slice(0, 200));
    });
    const res = await page.goto(base + test.path, { waitUntil: "load", timeout: 30_000 });
    if (res?.status() !== 200) throw new Error(`${test.path} is ${res?.status()}`);
    await test.run({ page, ...helpers(page, waitMs) });
    if (errors.length) throw new Error(`the page threw ${[...new Set(errors)].join("; ")}`);
    return null;
  } catch (error) {
    const thrown = errors.length && !error.message.startsWith("the page threw") ? ` (the page threw ${[...new Set(errors)].join("; ")})` : "";
    return error.message.split("\n")[0] + thrown;
  } finally {
    await context.close();
  }
}

/**
 * Runs every test, each in a browser window of its own, and once more when it fails: twice is broken.
 * @param {{ base: string, headers?: Record<string, string>, only?: string, width?: number, waitMs?: number, browser?: import("playwright-core").Browser, list?: any[] }} options
 * @returns {Promise<{ ok: boolean, ran: number, failures: string[] }>}
 */
export async function clicks({ base, headers = {}, only, width = 2, waitMs, browser: given, list = tests }) {
  const chosen = list.filter((t) => !only || t.name.includes(only));
  // A typo in --only, or an emptied list, must not read as a pass.
  if (!chosen.length) return { ok: false, ran: 0, failures: ["no click tests to run"] };
  const browser = given ?? (await openBrowser());
  const failures = [];
  const queue = [...chosen];
  try {
    await Promise.all(Array.from({ length: width }, async () => {
      for (let test = queue.shift(); test; test = queue.shift()) {
        const options = { base: base.replace(/\/$/, ""), headers, waitMs };
        const problem = (await attempt(browser, test, options)) && (await attempt(browser, test, options));
        if (problem) failures.push(`${test.name}: ${problem}`);
      }
    }));
  } finally {
    if (!given) await browser.close();
  }
  return { ok: failures.length === 0, ran: chosen.length, failures };
}

export function reportClicks(result, where) {
  console.log(`Click tests on ${where}: ${result.ran}`);
  for (const line of result.failures) console.error(`  FAIL ${line}`);
  console.log(result.ok ? "  passed" : `  ${result.failures.length} problem(s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
  const [base] = all("base");
  if (!base) {
    console.error("usage: clicks.mjs --base <url> [--header 'Name: value'] [--only 'part of a name']");
    process.exit(2);
  }
  const headers = Object.fromEntries(all("header").map((h) => [h.slice(0, h.indexOf(":")).trim(), h.slice(h.indexOf(":") + 1).trim()]));
  const result = await clicks({ base, headers, only: all("only")[0] });
  reportClicks(result, base);
  process.exit(result.ok ? 0 : 1);
}
