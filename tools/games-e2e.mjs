// Plays one round of every Words and Numbers game, the "I can read" shelf and a story book's talk questions,
// on a fresh profile with no setup (what a first-time visitor sees). Usage:
// GLOBAL_NODE="$(npm root -g)" node tools/games-e2e.mjs <url> <outDir>
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.GLOBAL_NODE, 'playwright'));
const [url = 'http://localhost:5179/', out = 'games-e2e'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await context.addInitScript(() => { if (window.speechSynthesis) speechSynthesis.speak = (u) => setTimeout(() => u.onend && u.onend(), 5); });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
const visible = async (sel) => (await page.locator(sel).count()) > 0;

// Play whatever screen is showing until the round's star appears.
async function playToStar(name) {
  for (let step = 0; step < 400; step++) {
    if (await visible('text=Well done!') && await visible('button:has-text("Play again")')) return true;
    if (await visible('.race-cell.next')) { await page.locator('.race-cell.next').first().click(); continue; }
    if (await visible('.race-track') && await visible('button:has-text("Roll"):not([disabled])')) { await page.click('button:has-text("Roll")'); continue; }
    const counts = page.locator('.count-thing:not(.counted)');
    if (await counts.count()) { await counts.first().click(); continue; }
    const tiles = page.locator('.build-tile:not([disabled])');
    if (await tiles.count()) { await tiles.nth(step % (await tiles.count())).click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(60); continue; }
    const choice = page.locator('.choice:not([disabled]):not(.dim)');
    if (await choice.count()) { await choice.first().click(); await page.waitForTimeout(120); continue; }
    const order = page.locator('.order-card:not(.used) .order-pick');
    if (await order.count()) { await order.nth(step % (await order.count())).click(); await page.waitForTimeout(80); continue; }
    const go = page.locator('button.btn.ok:visible, button.btn.go:visible:not([disabled]):not(:has-text("Play again"))');
    if (await go.count()) { await go.first().click(); continue; }
    await page.waitForTimeout(150);
  }
  console.log('• stuck in', name); await shot('stuck-' + name); return false;
}

await page.goto(url);
await page.waitForSelector('.cat-tile');
await shot('01-home-fresh');
console.log('• home tiles:', (await page.locator('.cat-name').allTextContents()).join(', '));
for (const cat of ['Words', 'Numbers']) {
  await page.click(`.cat-tile:has-text("${cat}")`);
  await page.waitForSelector('.game-tile');
  await shot(`02-${cat}`);
  const names = await page.locator('.game-name').allTextContents();
  const done = [];
  for (const n of names) {
    await page.click(`.game-tile:has-text("${n}")`);
    await page.waitForTimeout(300);
    if (!(await visible('.exit'))) { await page.waitForTimeout(500); }
    await shot(`03-${cat}-${n.replace(/\W+/g, '-')}`);
    if (await playToStar(n)) done.push(n);
    await page.click('button:has-text("Play again")');
    await page.waitForSelector('.game-tile');
  }
  console.log(`• ${cat}: played ${done.length}/${names.length}: ${done.join(', ')}`);
  await page.click('.shelf-top button');
  await page.waitForSelector('.cat-tile');
}
await page.click('.cat-tile:has-text("I can read")');
await page.waitForSelector('.game-tile');
const stories = await page.locator('.game-name').allTextContents();
console.log('• I can read: stories offered:', stories.join(', '));
await page.locator('.game-tile').first().click();
console.log('• first story played to the end:', await playToStar('story'));
await page.click('button:has-text("Play again")');
await page.click('.shelf-top button');
await page.click('.cat-tile:has-text("Read to me")');
await page.click('.book-tile:has-text("Pip")');
for (let i = 0; i < 10; i++) await page.click('button[aria-label="Next page"]');
await page.click('button:has-text("Talk about it")');
await page.waitForSelector('.prompt.talk');
await shot('05-talk');
console.log('• talk question:', await page.textContent('.prompt.talk'));
console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
await browser.close();
