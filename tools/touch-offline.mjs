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
await context.setOffline(false);
console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
