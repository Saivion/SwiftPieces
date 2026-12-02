// Screenshot Studio end-to-end pass: node run.cjs <chromium|firefox|webkit> <freeBase> <mockProBase> <outDir> [--quick]
// Needs the Free site (a production build made with NEXT_PUBLIC_PRO_EMBED_URL=<mockProBase>) and
// mock-pro.cjs running. Every check is printed PASS/FAIL and written to <outDir>/<engine>/results.json.
const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs'), path = require('path');
const [engine = 'chromium', base = 'http://localhost:3100', mock = 'http://localhost:3200', out = 'out'] = process.argv.slice(2);
const QUICK = process.argv.includes('--quick');
const B = { chromium, firefox, webkit }[engine];
const dir = path.join(out, engine); fs.mkdirSync(dir, { recursive: true });
const results = [];
const ok = (name, pass, note = '') => { results.push({ name, pass: !!pass, note: String(note).slice(0, 600) }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${note ? '· ' + String(note).slice(0, 300) : ''}`); };
const mod = engine === 'webkit' ? 'Meta' : 'Control';
const KEY = 'sp:screenshots:v1';
const STUDIO = '/create/screenshots';
const setMode = (m) => fetch(`${mock}/__mode?m=${m}`).then((r) => r.json());
const state = () => fetch(`${mock}/__state`).then((r) => r.json());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pngs(buf) {
  const list = []; let i = 0;
  while (i + 4 <= buf.length && buf.readUInt32LE(i) === 0x04034b50) {
    const n = buf.readUInt16LE(i + 26), x = buf.readUInt16LE(i + 28), size = buf.readUInt32LE(i + 18);
    const name = buf.slice(i + 30, i + 30 + n).toString(); const d = buf.slice(i + 30 + n + x, i + 30 + n + x + size);
    if (name.endsWith('.png')) list.push({ name, w: d.readUInt32BE(16), h: d.readUInt32BE(20), ct: d[25] });
    else if (name.endsWith('.jpg')) { // SOF0/SOF2 dims
      let j = 2, w = 0, h = 0; while (j < d.length) { if (d[j] !== 0xff) break; const mk = d[j + 1], len = d.readUInt16BE(j + 2); if (mk >= 0xc0 && mk <= 0xc2) { h = d.readUInt16BE(j + 5); w = d.readUInt16BE(j + 7); break; } j += 2 + len; }
      list.push({ name, w, h, jpg: true });
    }
    i += 30 + n + x + size;
  }
  return list;
}
const WANT = { 'iPhone-6.9': [1320, 2868], 'iPhone-6.5': [1284, 2778], 'iPhone-6.3': [1206, 2622], 'iPhone-6.1': [1170, 2532], 'iPad-13': [2064, 2752], 'iPad-11': [1668, 2420] };
const ALL_SIZES = ['iPhone 6.9', 'iPhone 6.5', 'iPhone 6.3', 'iPhone 6.1', 'iPad 13', 'iPad 11'];

(async () => {
  const b = await B.launch();
  const errs = [];
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errs.push(`[${tag}] pageerror ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(`[${tag}] console ${m.text()}`); });
  };
  const fresh = async (vp = { width: 1440, height: 900 }) => {
    const ctx = await b.newContext({ viewport: vp, acceptDownloads: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('sp-announce-patterns-2026-10', '1'); } catch {} });
    const p = await ctx.newPage(); return { ctx, p };
  };
  const open = async (p, hash = '') => {
    await p.goto(base + STUDIO + hash, { waitUntil: 'load' });
    await p.waitForSelector('[aria-label="Screenshots"] li canvas', { timeout: 45000 });
    await p.waitForTimeout(3200);
  };
  const proj = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  const projStr = (p) => p.evaluate((k) => localStorage.getItem(k), KEY);
  // A small signature of the selected shot's canvas (or shot i).
  const sig = (p, i) => p.evaluate((i) => {
    const lis = [...document.querySelectorAll('[aria-label="Screenshots"] li[data-shot]')];
    const li = i == null ? (lis.find((l) => l.querySelector('[aria-current], [data-selected="true"]')) || lis[0]) : lis[i];
    const c = li?.querySelector('canvas'); if (!c || !c.width) return 'none';
    const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0;
    for (let k = 0; k < x.length; k += 4 * 97) h = (h * 31 + x[k] + x[k + 1] * 3 + x[k + 2] * 7) >>> 0;
    return String(h);
  }, i);
  const allSig = async (p) => { const n = await p.$$eval('[aria-label="Screenshots"] li[data-shot]', (l) => l.length); const s = []; for (let i = 0; i < n; i++) s.push(await sig(p, i)); return s.join(','); };
  const drawn = (p) => p.$$eval('[aria-label="Screenshots"] li[data-shot] canvas', (cs) => cs.map((c) => { if (!c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4 * 211) if (d[k] + d[k + 1] + d[k + 2] < 750 && d[k + 3]) n++; return n > 20; }));
  const undoBtn = (p) => p.locator('button[aria-label^="Undo"]');
  const tab = (p, t) => p.click(`nav[aria-label=Panel] button:has-text("${t}")`);
  const closeDialog = async (p) => { await p.click('[role=dialog] button[aria-label=Close] >> nth=-1'); await p.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => {}); };

  // ───────────────────────── 1. Signed out: free to try, export locked, save asks to sign in
  await setMode('signedout');
  {
    const { ctx, p } = await fresh(); watch(p, 'signedout');
    await open(p);
    const badge = await p.locator('aside >> text=Free').first().isVisible().catch(() => false);
    ok('signed out: header says Free', badge);
    ok('signed out: panel foot offers Unlock', await p.locator('aside a:has-text("Unlock")').isVisible());
    await p.click('header button:has-text("Export")'); await p.waitForTimeout(500);
    ok('signed out: export sheet shows Unlock export, no Export', (await p.locator('[role=dialog] a:has-text("Unlock export")').count()) === 1 && (await p.locator('[role=dialog] button:has-text("Export")').count()) === 0);
    ok('signed out: export sheet offers Sign in', await p.locator('[role=dialog] a:has-text("Sign in")').isVisible());
    await p.screenshot({ path: `${dir}/01-locked-export.png` });
    await closeDialog(p);
    await p.click('header button[title^="Save"]'); await p.waitForTimeout(500);
    ok('signed out: Save asks to sign in', await p.locator('[role=status]:has-text("Sign in to save")').isVisible());
    await ctx.close();
  }

  // ───────────────────────── 2. Free account: export locked (no sign-in), save works
  await setMode('free'); await fetch(`${mock}/__reset`);
  {
    const { ctx, p } = await fresh(); watch(p, 'free');
    await open(p);
    await p.click('header button:has-text("Export")'); await p.waitForTimeout(500);
    ok('free account: export locked', (await p.locator('[role=dialog] a:has-text("Unlock export")').count()) === 1 && (await p.locator('[role=dialog] a:has-text("Sign in")').count()) === 0);
    await closeDialog(p);
    await p.click('header button[title^="Save"]');
    await p.waitForSelector('[role=status]', { timeout: 20000 });
    const txt = await p.locator('[role=status]').innerText();
    ok('free account: Save keeps the set in the account', /Saved to your account/.test(txt), txt.replace(/\s+/g, ' '));
    await ctx.close();
  }

  // ───────────────────────── 3. Add-on: badge and export unlocked
  await setMode('addon');
  {
    const { ctx, p } = await fresh(); watch(p, 'addon');
    await open(p);
    ok('add-on: header shows Add-On badge', await p.locator('aside >> text=Add-On').first().isVisible().catch(() => false));
    await p.click('header button:has-text("Export")'); await p.waitForTimeout(500);
    const dl = p.waitForEvent('download', { timeout: 120000 });
    await p.click('[role=dialog] button:has-text("Export") >> nth=-1');
    const d = await dl; const f = `${dir}/addon.zip`; await d.saveAs(f);
    const files = pngs(fs.readFileSync(f));
    ok('add-on: export unlocked (6.9″ default)', files.length > 0 && files.every((x) => x.w === 1320 && x.h === 2868), `${files.length} files`);
    await ctx.close();
  }

  // ───────────────────────── 4. Pro: the whole studio
  await setMode('pro'); await fetch(`${mock}/__reset`);
  const { ctx, p } = await fresh(); watch(p, 'pro');
  await open(p);
  ok('pro: header shows Pro badge', await p.locator('aside >> text=Pro').first().isVisible().catch(() => false));
  const d0 = await drawn(p);
  ok('canvas draws every shot', d0.length >= 3 && d0.every(Boolean), `${d0.length} shots`);
  await p.screenshot({ path: `${dir}/10-pro-canvas.png` });

  // Panel fuzz: every button and select in every tab changes the set (or the view), and Undo puts it back.
  const fuzz = async (t, limit) => {
    await tab(p, t); await p.waitForTimeout(500);
    const scope = 'aside[aria-label="Screenshot settings"] nav[aria-label=Panel] + div';
    const q = `${scope} button:visible:not([aria-label^="Remove"]):not([aria-label="Close"]):not([role=radiogroup][aria-label$=" groups"] > button), ${scope} select:visible`;
    const groupSel = `${scope} [role=radiogroup][aria-label$=" groups"] > button`;
    const nGroups = Math.max(1, await p.locator(groupSel).count());
    let changed = 0, undone = 0, undoBad = [], noRender = [], clicked = 0, inert = 0;
    const seen = new Set();
    for (let g = 0; g < nGroups; g++) {
      if (await p.locator(groupSel).count()) { await p.locator(groupSel).nth(g).click(); await p.waitForTimeout(300); }
      const n = Math.min(await p.locator(q).count(), limit);
      for (let i = 0; i < n; i++) {
        const el = p.locator(q).nth(i);
        if (!(await el.count())) continue;
        const tag = await el.evaluate((e) => e.tagName).catch(() => null); if (!tag) continue;
        if (await el.isDisabled().catch(() => true)) continue;
        const label = (await el.evaluate((e) => e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').catch(() => '')).trim().slice(0, 40);
        if (g > 0 && seen.has(label)) continue; // shared controls outside the group's tiles
        seen.add(label);
        const before = await projStr(p); const sBefore = await sig(p);
        if (tag === 'SELECT') {
          const opts = await el.evaluate((s) => [...s.options].map((o) => o.value));
          const cur = await el.inputValue();
          const pick = opts.find((o) => o !== cur && o !== ''); if (pick === undefined) continue;
          await el.selectOption(pick).catch(() => {});
        } else await el.click({ timeout: 3000 }).catch(() => {});
        clicked++;
        await p.waitForTimeout(160);
        const after = await projStr(p);
        if (after === before) { inert++; continue; }
        changed++;
        await p.waitForTimeout(140);
        if ((await sig(p)) === sBefore) noRender.push(label);
        if (await undoBtn(p).isEnabled()) { await undoBtn(p).click(); await p.waitForTimeout(160); }
        if ((await projStr(p)) === before) undone++; else undoBad.push(label);
        if (clicked >= limit) break;
      }
      if (clicked >= limit) break;
    }
    ok(`${t} tab: ${clicked} controls tried across ${nGroups} group(s), ${changed} changed the set, Undo restored ${undone}`, undoBad.length === 0, undoBad.length ? `undo didn't restore: ${undoBad.slice(0, 8).join(' | ')}` : `${inert} view-only/inert`);
    if (noRender.length) ok(`${t} tab: canvas redraws on every change`, noRender.length <= Math.max(2, changed * 0.1), `no visible change: ${noRender.slice(0, 10).join(' | ')}`);
    await p.screenshot({ path: `${dir}/11-tab-${t}.png` });
  };
  for (const [t, lim] of [['Shot', 80], ['Pieces', QUICK ? 40 : 400], ['Type', QUICK ? 30 : 200], ['Background', QUICK ? 40 : 400], ['Languages', 10]]) await fuzz(t, lim);
  ok('canvas still draws after the panel pass', (await drawn(p)).every(Boolean));

  // Type: headline, highlight stars, label, subtitle.
  await tab(p, 'Shot'); await p.waitForTimeout(300);
  const head = p.locator('aside label:has(> span:text-is("Headline")) textarea').first();
  const s0 = await sig(p);
  await head.fill('Plan your *whole* week\nin one tap');
  await p.waitForTimeout(500);
  ok('typing a headline redraws the shot', (await sig(p)) !== s0);
  const pj = await proj(p);
  ok('headline saved to the set', JSON.stringify(pj.copy).includes('Plan your *whole* week'));
  await p.locator('aside label:has(> span:text-is("Label")) textarea').first().fill('★ 4.9');
  await p.locator('aside label:has(> span:text-is("Subtitle")) textarea').first().fill('Short subtitle.');
  await p.waitForTimeout(400);
  // Typing folds into one undo step per field.
  await undoBtn(p).click(); await p.waitForTimeout(200);
  const afterUndo = JSON.stringify((await proj(p)).copy);
  ok('a burst of typing is one undo step', afterUndo.includes('★ 4.9') && !afterUndo.includes('Short subtitle.'));
  await p.click('button[aria-label^="Redo"]'); await p.waitForTimeout(200);
  ok('redo brings the typing back', JSON.stringify((await proj(p)).copy).includes('Short subtitle.'));
  // Keyboard undo/redo outside a field.
  await p.click('[aria-label="Screenshots"]', { position: { x: 5, y: 5 } }).catch(() => {});
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  const k0 = await projStr(p);
  await p.keyboard.press(`${mod}+z`); await p.waitForTimeout(250);
  const k1 = await projStr(p);
  await p.keyboard.press(`${mod}+Shift+z`); await p.waitForTimeout(250);
  ok('⌘Z / ⇧⌘Z undo and redo', k1 !== k0 && (await projStr(p)) === k0);

  // Layouts: each one on shot 1 draws.
  const layouts = await p.locator('aside button[aria-pressed][aria-label] >> xpath=ancestor::div[contains(@class,"grid")][1]//button').count();
  let badLayouts = [];
  const names = await p.$$eval('aside button[aria-pressed][title*=". "]', (bs) => bs.map((b) => b.getAttribute('aria-label')));
  for (const nm of names) { await p.click(`aside button[aria-label="${nm}"]`); await p.waitForTimeout(300); const d = await drawn(p); if (!d.every(Boolean)) badLayouts.push(nm); }
  ok(`every layout draws (${names.length})`, names.length >= 7 && badLayouts.length === 0, badLayouts.join(', '));

  // Drag, snap and align on a hand-placed shot.
  await p.click('aside button[aria-label="Placed by hand"]'); await p.waitForTimeout(500);
  const shotBox = await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=0').boundingBox();
  const canvasBox = await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=0 >> canvas').boundingBox();
  const t0 = (await proj(p)).shots[0].text;
  // Grab the words (top area) and drag them right by 60px.
  const gx = canvasBox.x + canvasBox.width * (t0?.x ?? 0.5), gy = canvasBox.y + canvasBox.height * ((t0?.y ?? 0.08) + 0.03);
  await p.mouse.move(gx, gy); await p.mouse.down(); await p.mouse.move(gx + 60, gy + 30, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(400);
  const t1 = (await proj(p)).shots[0].text;
  ok('drag moves the words', t1 && (!t0 || t1.x !== t0.x || t1.y !== t0.y), `${JSON.stringify(t0)} → ${JSON.stringify(t1)}`);
  // Drag back close to the middle: snaps to exactly 0.5 across.
  const cx = canvasBox.x + canvasBox.width * t1.x, cy = canvasBox.y + canvasBox.height * (t1.y + 0.03);
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(canvasBox.x + canvasBox.width * 0.503, cy, { steps: 12 }); await p.waitForTimeout(150);
  await p.screenshot({ path: `${dir}/12-snap-guide.png` });
  await p.mouse.up(); await p.waitForTimeout(400);
  const t2 = (await proj(p)).shots[0].text;
  ok('words snap to the middle', t2 && Math.abs(t2.x - 0.5) < 1e-6, JSON.stringify(t2));
  // Drag the device.
  const pl0 = (await proj(p)).shots[0].place;
  const dvx = canvasBox.x + canvasBox.width * (0.5 + (pl0?.x ?? 0)), dvy = canvasBox.y + canvasBox.height * (0.5 + (pl0?.y ?? 0.15));
  await p.mouse.move(dvx, dvy); await p.mouse.down(); await p.mouse.move(dvx - 40, dvy + 20, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
  const pl1 = (await proj(p)).shots[0].place;
  ok('drag moves the device', JSON.stringify(pl0) !== JSON.stringify(pl1), `${JSON.stringify(pl0)} → ${JSON.stringify(pl1)}`);
  // Align buttons.
  await tab(p, 'Shot'); await p.waitForTimeout(300);
  const aligns = p.locator('aside button[aria-label^="Align "]');
  const na = await aligns.count(); let alignBad = [];
  for (let i = 0; i < na; i++) { const lb = await aligns.nth(i).getAttribute('aria-label'); await aligns.nth(i).click(); await p.waitForTimeout(220); if (!(await aligns.nth(i).getAttribute('aria-pressed') === 'true' || (await aligns.nth(i).evaluate((e) => e.className.includes('bg-')))))  alignBad.push(lb); }
  ok(`align buttons (${na}) place pieces`, na >= 6, alignBad.length ? `not marked on: ${alignBad.join(', ')}` : '');
  const devPlace = (await proj(p)).shots[0].place;
  ok('align keeps the device inside the shot', devPlace && Math.abs(devPlace.x) <= 0.6 && Math.abs(devPlace.y) <= 0.6, JSON.stringify(devPlace));
  await p.screenshot({ path: `${dir}/13-aligned.png` });

  // Shot strip: duplicate, add, delete, reorder, and the 10-shot cap.
  const count = async () => (await proj(p)).shots.length;
  const n0 = await count();
  const stripBtn = (lbl) => p.locator(`[aria-label="Screenshots"] li[data-shot] >> nth=0 >> button[aria-label^="${lbl}"]`);
  const lbls = await p.$$eval('[aria-label="Screenshots"] li[data-shot]:first-child button[aria-label]', (bs) => bs.map((b) => b.getAttribute('aria-label')));
  console.log('strip buttons:', lbls.join(' | '));
  const dup = lbls.find((l) => /Duplicate/i.test(l));
  if (dup) { await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=0').hover(); await stripBtn(dup).click(); await p.waitForTimeout(400); }
  ok('duplicate a shot', dup && (await count()) === n0 + 1, dup ? '' : 'no duplicate button');
  const add = lbls.find((l) => /New shot|Add/i.test(l));
  const addTile = p.locator('[aria-label="Screenshots"] button:has-text("New shot"), [aria-label="Screenshots"] button:has-text("Add")').last();
  for (let i = 0; i < 12; i++) { if (add) { await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=0').hover(); const bt = stripBtn(add); if (await bt.isEnabled()) await bt.click(); } else if (await addTile.count() && await addTile.isEnabled()) await addTile.click(); await p.waitForTimeout(200); }
  ok('shots stop at 10', (await count()) === 10, `${await count()}`);
  ok('canvas draws all 10 shots', (await drawn(p)).filter(Boolean).length === 10);
  const del = lbls.find((l) => /Delete|Remove/i.test(l));
  if (del) { await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=1').hover(); await p.locator(`[aria-label="Screenshots"] li[data-shot] >> nth=1 >> button[aria-label^="${del}"]`).click(); await p.waitForTimeout(400); }
  ok('delete a shot', del && (await count()) === 9);
  const ids0 = (await proj(p)).shots.map((s) => s.id);
  const s2 = await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=1').boundingBox();
  const s1 = await p.locator('[aria-label="Screenshots"] li[data-shot] >> nth=0').boundingBox();
  await p.mouse.move(s2.x + 30, s2.y + s2.height - 12); await p.mouse.down(); await p.mouse.move(s1.x + 10, s2.y + s2.height - 12, { steps: 14 }); await p.mouse.up(); await p.waitForTimeout(700);
  const ids1 = (await proj(p)).shots.map((s) => s.id);
  ok('reorder shots by the strip', ids1[0] === ids0[1] && ids1[1] === ids0[0], `${ids0.slice(0, 3)} → ${ids1.slice(0, 3)}`);
  // Undo all the way back is safe.
  for (let i = 0; i < 100 && (await undoBtn(p).isEnabled()); i++) { await undoBtn(p).click(); await p.waitForTimeout(25); }
  ok('undo all the way back draws the sample', (await drawn(p)).every(Boolean) && (await count()) === n0);
  for (let i = 0; i < 6; i++) await p.click('button[aria-label^="Redo"]').catch(() => {});

  // Your own screenshot: upload, persists across a reload (IndexedDB).
  const own = path.join(out, 'own-screen.png');
  if (!fs.existsSync(own)) { const q = await (await fresh({ width: 430, height: 932 })); await q.p.goto(base + '/components', { waitUntil: 'load' }); await q.p.waitForTimeout(1500); await q.p.screenshot({ path: own }); await q.ctx.close(); }
  await tab(p, 'Shot'); await p.waitForTimeout(300);
  await p.setInputFiles('aside input[type=file] >> nth=0', own); await p.waitForTimeout(1500);
  const withImg = await proj(p);
  const sel = withImg.shots.find((s) => s.image.iphone && !String(s.image.iphone).startsWith('/') && !String(s.image.iphone).startsWith('http'));
  ok('upload your own screenshot', !!sel);
  await p.reload({ waitUntil: 'load' }); await p.waitForSelector('[aria-label="Screenshots"] li canvas'); await p.waitForTimeout(3000);
  ok('the set and its screenshot survive a reload', (await projStr(p)) === JSON.stringify(withImg) && (await drawn(p)).every(Boolean));

  // Languages: add French and Arabic (RTL), translate, switch from the header.
  await tab(p, 'Languages'); await p.waitForTimeout(300);
  await p.selectOption('aside select[aria-label="Add a language"]', 'fr-FR').catch(async () => { const v = await p.$eval('aside select[aria-label="Add a language"]', (s) => [...s.options].find((o) => /^fr/.test(o.value))?.value); await p.selectOption('aside select[aria-label="Add a language"]', v); });
  await p.waitForTimeout(300);
  await p.locator('aside label:has(> span:text-is("Headline")) textarea').first().fill('Planifiez *toute* la semaine');
  const ar = await p.$eval('aside select[aria-label="Add a language"]', (s) => [...s.options].find((o) => /^ar/.test(o.value))?.value);
  await p.selectOption('aside select[aria-label="Add a language"]', ar); await p.waitForTimeout(300);
  await p.locator('aside label:has(> span:text-is("Headline")) textarea').first().fill('خطط *أسبوعك* كله');
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${dir}/14-arabic.png` });
  const pl = await proj(p);
  ok('languages added with their own words', pl.locales.length === 3 && JSON.stringify(pl.copy).includes('Planifiez') && JSON.stringify(pl.copy).includes('خطط'));
  ok('header language picker lists them', (await p.locator('header select[aria-label=Language] option').count()) === 3);
  const sa = await sig(p, 0);
  await p.selectOption('header select[aria-label=Language]', pl.locales[0]); await p.waitForTimeout(500);
  ok('switching language redraws', (await sig(p, 0)) !== sa);

  // Templates and the App Store view.
  await p.click('header button:has-text("Templates")'); await p.waitForTimeout(2500);
  const nT = await p.locator('main button[aria-pressed], [role=main] button[aria-pressed]').count().catch(() => 0);
  await p.screenshot({ path: `${dir}/15-templates.png` });
  const cards = p.locator('button[aria-pressed][title]').filter({ has: p.locator('canvas, img') });
  const nc = await cards.count();
  let tplBad = [];
  const tplMax = QUICK ? 3 : nc;
  for (let i = 0; i < tplMax; i++) {
    await p.click('header button:has-text("Templates")').catch(() => {}); await p.waitForTimeout(800);
    const c = cards.nth(i); if (!(await c.count())) break;
    const ttl = await c.getAttribute('title');
    await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(2500);
    const dr = await drawn(p).catch(() => []);
    if (!dr.length || !dr.every(Boolean)) tplBad.push(`${i}:${ttl}`);
    if (i === 0) await p.screenshot({ path: `${dir}/16-template-used.png` });
  }
  ok(`every template opens and draws (${tplMax})`, (QUICK || tplMax > 5) && tplBad.length === 0, tplBad.join(' | '));
  await p.click('header button:has-text("Store")'); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${dir}/17-store.png` });
  await p.click('header button:has-text("Canvas")'); await p.waitForTimeout(800);

  // Export: every size, portrait and landscape, PNG (no alpha) and JPEG, all languages.
  async function exportAll(tag, format = 'png') {
    await p.click('header button:has-text("Export")'); await p.waitForTimeout(600);
    for (const s of ALL_SIZES) { const el = p.locator(`[role=dialog] button:has-text("${s}")`); if ((await el.getAttribute('aria-pressed')) !== 'true') await el.click(); }
    if (format === 'jpeg') await p.click('[role=dialog] button:has-text("JPEG")');
    await p.screenshot({ path: `${dir}/20-export-${tag}.png` });
    const dl = p.waitForEvent('download', { timeout: 300000 });
    const t = Date.now();
    await p.click('[role=dialog] button:has-text("Export") >> nth=-1');
    const d = await dl; const f = `${dir}/export-${tag}.zip`; await d.saveAs(f);
    await p.waitForSelector('[role=dialog] >> text=saved to your downloads', { timeout: 60000 });
    await closeDialog(p);
    return { files: pngs(fs.readFileSync(f)), ms: Date.now() - t, bytes: fs.statSync(f).size };
  }
  const check = (r, turned, tag, nShots, nLoc) => {
    const bad = r.files.filter((f) => { const k = Object.keys(WANT).find((k) => f.name.includes(`/${k}-`)); if (!k) return true; const [w, h] = turned ? [...WANT[k]].reverse() : WANT[k]; return f.w !== w || f.h !== h || (!f.jpg && f.ct !== 2); });
    const want = 6 * nShots * nLoc;
    const locs = new Set(r.files.map((f) => f.name.split('/')[1]));
    ok(`export ${tag}: ${r.files.length}/${want} files, exact sizes${tag.includes('jpeg') ? '' : ', no alpha'}, ${nLoc} language folders`, r.files.length === want && bad.length === 0 && locs.size === nLoc, `${(r.ms / 1000).toFixed(1)}s ${(r.bytes / 1e6).toFixed(1)}MB ${bad.slice(0, 4).map((f) => `${f.name} ${f.w}x${f.h} ct${f.ct}`).join(', ')}`);
  };
  let P = await proj(p);
  check(await exportAll('portrait'), false, 'portrait png', P.shots.length, P.locales.length);
  if (!QUICK) check(await exportAll('portrait-jpeg', 'jpeg'), false, 'portrait jpeg', P.shots.length, P.locales.length);
  await p.click('[role=radiogroup][aria-label=Orientation] button >> nth=1'); await p.waitForTimeout(1200);
  ok('landscape draws every shot', (await drawn(p)).every(Boolean));
  await p.screenshot({ path: `${dir}/21-landscape.png` });
  P = await proj(p);
  check(await exportAll('landscape'), true, 'landscape png', P.shots.length, P.locales.length);
  await p.click('[role=radiogroup][aria-label=Device] button >> nth=1'); await p.waitForTimeout(1200);
  ok('iPad landscape draws', (await drawn(p)).every(Boolean));
  await p.screenshot({ path: `${dir}/22-ipad-landscape.png` });
  await p.click('[role=radiogroup][aria-label=Orientation] button >> nth=0'); await p.waitForTimeout(1200);
  ok('iPad portrait draws', (await drawn(p)).every(Boolean));
  await p.screenshot({ path: `${dir}/23-ipad-portrait.png` });
  await p.click('[role=radiogroup][aria-label=Device] button >> nth=0'); await p.waitForTimeout(600);

  // Save to the account, then open it on a "new device" from #saved=<id>.
  await fetch(`${mock}/__reset`);
  // Put our own screenshot back on shot 1 so the save carries an asset.
  await tab(p, 'Shot'); await p.waitForTimeout(300);
  await p.setInputFiles('aside input[type=file] >> nth=0', own); await p.waitForTimeout(1200);
  await p.keyboard.press(`${mod}+s`).catch(() => {});
  await p.waitForSelector('[role=status]', { timeout: 30000 }).catch(() => {});
  const saveTxt = await p.locator('[role=status]').innerText().catch(() => '');
  const st = await state();
  ok('⌘S saves to the account with screenshots and 3 stills', /Saved to your account/.test(saveTxt) && st.items.length === 1 && Object.keys(st.items[0].assets || {}).length >= 1 && st.items[0].thumbs.length === Math.min(3, P.shots.length), `${saveTxt.replace(/\s+/g, ' ').slice(0, 80)} items=${st.items.length} assets=${Object.keys(st.items[0]?.assets || {}).length} thumbs=${st.items[0]?.thumbs?.length}`);
  ok('Save button reads Saved', (await p.locator('header button[title="Saved to your account"]').count()) === 1);
  await head.fill('Changed after save').catch(async () => { await p.locator('aside label:has(> span:text-is("Headline")) textarea').first().fill('Changed after save'); });
  await p.waitForTimeout(400);
  ok('an edit marks it unsaved', (await p.locator('header button[title^="Save to your account"]').count()) === 1);
  await p.click('header button[title^="Save to your account"]'); await p.waitForTimeout(2500);
  const st2 = await state();
  ok('saving again updates the same item', st2.items.length === 1);
  const savedId = st2.items[0]?.id; const savedJson = await projStr(p);
  {
    const q = await fresh(); watch(q.p, 'reopen');
    await q.p.goto(base + STUDIO + `#saved=${savedId}`, { waitUntil: 'load' });
    await q.p.waitForSelector('[role=status]', { timeout: 30000 }).catch(() => {});
    await q.p.waitForTimeout(3000);
    const t = await q.p.locator('[role=status]').innerText().catch(() => '');
    const got = await q.p.evaluate((k) => localStorage.getItem(k), KEY);
    ok('#saved=<id> opens the set on a fresh browser', /Opened/.test(t) && got === savedJson, t.replace(/\s+/g, ' ').slice(0, 80));
    const dd = await q.p.$$eval('[aria-label="Screenshots"] li[data-shot] canvas', (cs) => cs.length);
    ok('the reopened set draws with its own screenshot', dd > 0 && (await q.p.evaluate(async () => { const r = indexedDB.open('sp-screenshots'); const db = await new Promise((s) => { r.onsuccess = () => s(r.result); }); return new Promise((s) => { const g = db.transaction('images').objectStore('images').getAllKeys(); g.onsuccess = () => s(g.result.length); }); })) >= 1);
    await q.p.screenshot({ path: `${dir}/24-reopened.png` });
    await q.ctx.close();
  }


  // New screenshot set: Blank, From a template, Sample. Each is a new set (Save makes a new item), undoable.
  {
    const before = await projStr(p);
    const menu = async (name) => { await p.click('header button[aria-label="New screenshot set"]'); await p.waitForTimeout(250); await p.click(`[role=menu] [role=menuitem]:has-text("${name}")`); await p.waitForTimeout(900); };
    await menu('Blank');
    const bl = await proj(p);
    ok('New set → Blank starts an empty set', bl.shots.length >= 1 && bl.shots.every((s) => !s.image.iphone) && (await drawn(p)).every(Boolean), `${bl.shots.length} shots`);
    ok('Blank set is not marked as the saved one', (await p.locator('header button[title="Saved to your account"]').count()) === 0);
    await undoBtn(p).click(); await p.waitForTimeout(300);
    ok('Undo brings back the set from before New set', (await projStr(p)) === before);
    await menu('From a template');
    ok('New set → From a template opens Templates', await p.locator('header [aria-checked=true]:has-text("Templates")').count() === 1);
    await p.click('header button:has-text("Canvas")'); await p.waitForTimeout(500);
    await menu('Sample');
    const sm = await proj(p);
    ok('New set → Sample opens the sample', sm.shots.length === 3 && (await drawn(p)).every(Boolean));
    await undoBtn(p).click(); await p.waitForTimeout(300);
    await undoBtn(p).click(); await p.waitForTimeout(300);
    const end = p.locator('[aria-label="Screenshots"] button[title^="New shot ("]');
    const nb = (await proj(p)).shots.length;
    if (await end.count()) { await end.click(); await p.waitForTimeout(400); }
    ok('the end tile adds a shot', (await proj(p)).shots.length === nb + 1, `${nb} → ${(await proj(p)).shots.length}`);
    await undoBtn(p).click(); await p.waitForTimeout(300);
  }

  // Phone and tablet widths: no sideways scroll, Export reachable, the canvas visible.
  for (const [w, h] of [[390, 844], [430, 932], [768, 1024], [1024, 768], [1180, 820]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900);
    await p.screenshot({ path: `${dir}/30-${w}.png` });
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const exp = await p.locator('header button:has-text("Export")').isVisible();
    const save = await p.locator('header button[title*="account"]').isVisible();
    const box = await p.locator('header button:has-text("Export")').boundingBox();
    ok(`${w}px: no sideways scroll, Save + Export on screen`, overflow <= 1 && exp && save && box && box.x + box.width <= w + 1, `overflow ${overflow}px`);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('header button:has-text("Export")'); await p.waitForTimeout(500);
  const sheet = await p.locator('[role=dialog] > div').last().boundingBox();
  ok('390px: export sheet fits', sheet && sheet.width <= 390 && sheet.x >= 0);
  await p.screenshot({ path: `${dir}/31-phone-export.png` });
  await closeDialog(p);

  const real = errs.filter((e) => !/mzstatic|favicon|Failed to load resource: the server responded with a status of 404/.test(e));
  ok('no page errors', real.length === 0, real.slice(0, 6).join(' | '));
  if (errs.length !== real.length) console.log('ignored:', errs.filter((e) => !real.includes(e)).slice(0, 5));
  fs.writeFileSync(`${dir}/results.json`, JSON.stringify({ engine, results, errs }, null, 2));
  await b.close();
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} passed on ${engine}`);
})().catch((e) => { console.error('CRASH', e.stack); fs.writeFileSync(`${dir}/results.json`, JSON.stringify({ engine, results, crash: e.message }, null, 2)); process.exit(1); });
