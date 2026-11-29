// Tablet check: touch long-press on the grown-ups gate (portrait), then offline reload via the service worker.
// Usage: GLOBAL_NODE="$(npm root -g)" node tools/touch-offline.mjs <url> <outDir>
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.GLOBAL_NODE, 'playwright'));
const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 800, height: 1280 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForSelector('.gate');
await page.screenshot({ path: path.join(out, 'portrait-home.png') });

const b = await page.locator('.gate').boundingBox();
const cdp = await context.newCDPSession(page);
const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }];
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
await page.waitForTimeout(3300);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
const opened = await page.locator('h1:has-text("Grown-ups")').count();
console.log('touch long-press opened grown-ups area:', opened === 1);
await page.screenshot({ path: path.join(out, 'portrait-parent.png') });

// Short tap must NOT open it.
await page.goto(url);
await page.waitForSelector('.gate');
await page.locator('.gate').tap();
await page.waitForTimeout(400);
console.log('short tap kept it closed:', (await page.locator('h1:has-text("Grown-ups")').count()) === 0);

// Offline: wait for the service worker, then reload with the network off.
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload();
await page.evaluate(() => navigator.serviceWorker.ready);
await context.setOffline(true);
await page.reload();
const ok = await page.waitForSelector('.gate', { timeout: 8000 }).then(() => true).catch(() => false);
console.log('offline reload shows the app:', ok);
// A story book offline: the picture and the recorded voice must come from the cache.
const cachedCount = await page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).length);
console.log('files in the offline cache:', cachedCount);
await page.click('.cat-tile:has-text("Read to me")');
await page.waitForSelector('.book-tile img');
await page.waitForFunction(() => [...document.querySelectorAll('.book-tile img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => {});
const covers = await page.evaluate(() => [...document.querySelectorAll('.book-tile img')].map((i) => i.naturalWidth));
console.log('shelf covers loaded offline:', covers.join(','));
await page.screenshot({ path: path.join(out, 'offline-shelf.png') });
await page.click('.book-tile:has-text("Tug")');
const lit = await page.waitForSelector('.book-text .w.hl', { timeout: 10000 }).then(() => true).catch(() => false);
console.log('offline book read aloud with words lit:', lit);
await page.screenshot({ path: path.join(out, 'offline-book.png') });
await context.setOffline(false);
console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
