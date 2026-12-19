// Plays all three TV time games on an iPhone held sideways (WebKit) and in Chromium.
// Usage: GLOBAL_NODE="$(npm root -g)" node tools/tv-e2e.mjs <url> <outDir>
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(path.join(process.env.GLOBAL_NODE, 'playwright'));
const [url = 'http://localhost:5179/', out = 'tv-e2e'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
let failed = false;
const check = (label, ok) => { console.log(ok ? 'ok  ' : 'FAIL', label); failed ||= !ok; };

for (const [name, type] of [['webkit', webkit], ['chromium', chromium]]) {
  const browser = await type.launch();
  const context = await browser.newContext(devices['iPhone 14 landscape']);
  const page = await context.newPage();
  const errors = [];
  await context.addInitScript(() => {
    window.__played = 0;
    window.__tapPlays = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (window.event?.type === 'click') window.__tapPlays++; this.onplaying = () => { this.addEventListener('ended', () => { window.__played++; }, { once: true }); this.onplaying = null; }; return play.call(this); };
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => page.screenshot({ path: path.join(out, `${name}-${n}.png`) });
  const count = (sel) => page.locator(sel).count();
  const vp = page.viewportSize();
  // A touch from one point to another, as pointer events (the same ones a finger sends).
  const swipe = (x1, y1, x2, y2) => page.evaluate(([x1, y1, x2, y2]) => {
    const el = document.elementFromPoint(x1, y1);
    const at = (t, x, y) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y }));
    at('pointerdown', x1, y1); at('pointerup', x2, y2);
  }, [x1, y1, x2, y2]);
  const heard = (n) => page.waitForFunction((n) => window.__played >= n, n, { timeout: 12000 }).then(() => true).catch(() => false);
  const next = () => swipe(vp.width * 0.8, vp.height / 2, vp.width * 0.2, vp.height / 2);
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await swipe(b.x + b.width / 2, b.y + b.height / 2, b.x + b.width / 2, b.y + b.height / 2); };

  await page.goto(url);
  await page.click('.cat-tile:has-text("TV time")');
  await page.waitForSelector('.tv-tile');
  await shot('menu');
  check(`${name}: sound is started inside the TV time tap itself`, (await page.evaluate(() => window.__tapPlays)) === 1);

  await page.click('.tv-tile:has-text("Find it")');
  const target = async () => {
    const ask = await page.textContent('.tv-ask');
    return page.evaluate(async (ask) => (await import('./src/tv/data.js')).ITEMS.find((i) => i.find === ask).id, ask);
  };
  for (let r = 0; r < 8; r++) {
    const id = await target();
    if (r === 0) {
      await shot('find');
      check(`${name}: the question is heard to the end`, await heard(1));
      await tap(`.tv-card:not([data-id="${id}"])`);
      check(`${name}: wrong picture does not solve`, (await count('.tv-card.found')) === 0);
    }
    await tap(`.tv-card[data-id="${id}"]`);
    if (r === 0) {
      check(`${name}: right picture is marked`, (await count('.tv-card.found')) === 1);
      check(`${name}: praise and the answer both play after one tap`, await heard((await page.evaluate(() => window.__played)) + 2));
      await shot('found');
    }
    await next();
  }
  check(`${name}: Find it ends after 8`, (await count('.tv-done')) === 1);
  await next();

  await page.click('.tv-tile:has-text("Move like it")');
  await shot('move');
  for (let r = 0; r < 8; r++) { await tap('.tv-move .tv-ask'); await next(); }
  check(`${name}: Move like it ends after 8`, (await count('.tv-done')) === 1);
  await next();

  await page.click('.tv-tile:has-text("hiding")');
  await tap('.tv-cover');
  check(`${name}: a tap uncovers one square`, (await count('.tv-cover.off')) === 1);
  await shot('hide');
  await swipe(vp.width / 2, vp.height * 0.2, vp.width / 2, vp.height * 0.75);
  check(`${name}: swipe down shows it`, (await count('.tv-cover.off')) === 9);
  await shot('revealed');
  for (let r = 0; r < 6; r++) await next();
  check(`${name}: Who's hiding ends after 6`, (await count('.tv-done')) === 1);
  await next();

  await swipe(5, 5, 5, 5); // a short touch on the hidden corner must not leave
  check(`${name}: still in TV time`, (await count('.tv-menu')) === 1);
  await page.click('.tv-menu .btn');
  check(`${name}: Home leaves TV time`, (await count('.cat-tile')) === 5);
  check(`${name}: no page errors ${errors.join(' | ')}`, errors.length === 0);
  await browser.close();
}
process.exit(failed ? 1 : 0);
