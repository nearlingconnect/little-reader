import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.GLOBAL_NODE, 'playwright'));
const URL0 = process.argv[4] || 'http://localhost:5179/'; const proj = process.argv[2]; const out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const log = (...a) => console.log('•', ...a);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
await context.addInitScript(() => {
  // Headless Chromium has no speech engine: end utterances immediately.
  if (window.speechSynthesis) speechSynthesis.speak = (u) => setTimeout(() => u.onend && u.onend(), 5);
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
const PLAY = 'button:has-text("Let\'s play!")';

await page.goto(URL0);
await page.waitForSelector('text=Hello!');
await shot('01-home-empty');
const hold = async () => { const b = await page.locator('.gate').boundingBox(); await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); await page.waitForTimeout(3200); await page.mouse.up(); };
await hold();
await page.waitForSelector('h1:has-text("Grown-ups")');
log('parent gate opened after 3 s hold');
await shot('02-parent');

await page.click('.tile:has-text("About him")');
await page.fill('input.text', 'Sam');
await page.setInputFiles('input[type=file]', path.join(proj, 'assets/icons/icon-512.png'));
await page.waitForSelector('.thumb.big img');
await page.click('button:has-text("Save")');
await page.waitForSelector('h1:has-text("Grown-ups")');
for (const name of ['Mummy', 'Granny']) {
  await page.click('.tile:has-text("Family and friends")');
  await page.click('text=+ Add a person');
  await page.fill('input.text', name);
  await page.setInputFiles('input[type=file]', path.join(proj, 'assets/icons/icon-192.png'));
  await page.waitForSelector('.thumb.big img');
  await page.click('button:has-text("Save")');
  await page.waitForSelector(`.list-row:has-text("${name}")`);
  await page.click('text=← Grown-ups');
}
await page.click('.tile:has-text("His vehicles")');
await page.click('text=+ Add a vehicle');
await page.fill('input.text', 'digger');
await page.selectOption('select', 'yellow');
await page.click('button:has-text("Save")');
await page.waitForSelector('.list-row:has-text("digger")');
await shot('03-vehicles');
await page.click('text=← Grown-ups');
log('setup: name, 2 people with photos, 1 vehicle saved');

await page.click('text=← Back to play');
await page.waitForSelector('text=Hello, Sam!');
await shot('04-home-ready');
await page.click(PLAY);
await page.click('button:has-text("Start")');
for (let i = 0; i < 9; i++) await page.click('button:has-text("✓ Read it")'); // 8 words + Phase 3 sentence
await shot('05-placement-sentence');
await page.click('button:has-text("Not yet")'); // Phase 4 sentence
await page.click('.choice:has-text("34")');
await page.waitForSelector('.choice:has-text("87")');
await page.click('.choice:has-text("87")');
await page.click('.choice:has-text("68")');
await page.waitForSelector('text=All set');
await shot('06-placement-result');
log('placement result:', (await page.textContent('.stage')).replace(/\s+/g, ' ').slice(0, 160));
await page.click('button:has-text("Done")');

await page.click(PLAY);
let steps = 0; const seen = new Set();
while (steps++ < 400) {
  if (await page.locator('text=All done!').count()) break;
  const cls = (await page.locator('.stage').first().getAttribute('class').catch(() => '')) || '';
  if (cls.includes('interlude')) { await page.waitForTimeout(300); continue; }
  if (cls.includes('story') && !seen.has('s') && await page.locator('.story-text').count()) { seen.add('s'); await shot('08-story-page'); }
  if (!seen.has('q') && await page.locator('.choice').count()) { seen.add('q'); await shot('09-question'); }
  if (!seen.has('m') && await page.locator('.seq, .garage, .race').count()) { seen.add('m'); await shot('10-maths'); }
  if (steps === 2) await shot('07-card');
  const ok = page.locator('button.btn.ok:visible');
  const go = page.locator('button.btn.go:visible');
  const choice = page.locator('.choice:not([disabled]):not(.dim)');
  const order = page.locator('.order-card:not(.used) .order-pick');
  const fin = page.locator('button:has-text("Finished")');
  if (await ok.count()) { seen.add(cls.includes('story') ? 'story page' : 'card'); await ok.first().click(); }
  else if (await go.count()) { seen.add('story title'); await go.first().click(); }
  else if (await order.count()) { if (!seen.has('order')) await shot('09b-order'); seen.add('order'); const n = await order.count(); await order.nth(steps % n).click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(120); }
  else if (await choice.count()) { seen.add('choice'); await choice.first().click(); await page.waitForTimeout(150); }
  else if (await fin.count()) { seen.add('song'); await fin.click(); }
  else await page.waitForTimeout(200);
}
await page.waitForSelector('text=All done!', { timeout: 5000 });
await shot('11-done');
log('session finished in', steps, 'steps; screens:', [...seen].filter((s) => s.length > 1).join(', '));

// Story books: shelf, a few pages, a tapped word, then home.
await page.goto(URL0);
await page.click('.cat-tile:has-text("Read to me")');
await page.waitForSelector('.book-tile');
await shot('12-shelf');
log('story books on the shelf:', await page.locator('.book-tile').count());
await page.click('.book-tile:has-text("Rosie")');
await page.waitForSelector('.book-text');
await page.waitForSelector('.book-text .w.hl', { timeout: 8000 }).catch(() => {});
await shot('13-book-page');
const hl = await page.locator('.book-text .w.hl').count();
await page.locator('.book-text .w').nth(2).click();
for (let i = 0; i < 10; i++) await page.click('button[aria-label="Next page"]');
await page.waitForSelector('text=The End');
await shot('14-the-end');
const voiceHits = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.includes('/assets/voice/')).length);
log('book read to The End; voice files fetched:', voiceHits, '; word lit while reading:', hl > 0);
await page.click('button:has-text("Another book")');
await page.waitForSelector(".shelf-top");
await page.click(".shelf-top button");
await page.waitForSelector(PLAY);
log("back home from the shelf");

await hold();
await page.click('.tile:has-text("Progress and levels")');
await page.waitForSelector('table.sessions');
log('progress rows:', (await page.locator('table.sessions tr').count()) - 1, '| chips:', await page.locator('.chip').count());
await shot('12-progress');
await page.click('text=← Grown-ups');

await page.click('.tile:has-text("Printables")');
const tiles = (await page.locator('.tile').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
for (let i = 0; i < tiles.length; i++) {
  await page.locator('.tile').nth(i).click();
  await page.waitForSelector('.print-root');
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: path.join(out, `print-${i + 1}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  log(`print-${i + 1}`, tiles[i], '→ sheets:', await page.locator('.sheet').count());
  await page.click('text=← Printables');
}
await page.click('text=← Grown-ups');

await page.click('.tile:has-text("Backup")');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Save backup")')]);
const backupPath = path.join(out, 'backup.json');
await dl.saveAs(backupPath);
const b = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
log('backup:', dl.suggestedFilename(), '| people:', b.data.stores.people.length, '| photo blob:', !!b.data.stores.people[0].photo?.__blob, '| sessions:', b.data.kv.sessions.length);
const before = await page.evaluate(() => window.littleReader.state.people.map((p) => [p.name, p.photo?.size]));
await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('little-reader'); q.onsuccess = q.onerror = q.onblocked = r; }));
await page.reload();
await page.waitForSelector('h1');
log('after wipe, home says:', (await page.textContent('h1')).trim());
await hold();
await page.click('.tile:has-text("Backup")');
await page.click('button:has-text("Restore from a backup file")');
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('button:has-text("Tap again")')]);
await chooser.setFiles(backupPath);
await page.waitForSelector('text=Hello, Sam!', { timeout: 10000 });
const after = await page.evaluate(() => window.littleReader.state.people.map((p) => [p.name, p.photo?.size]));
log('people before:', JSON.stringify(before), '| after restore:', JSON.stringify(after), '| match:', JSON.stringify(before) === JSON.stringify(after));
await shot('13-restored');
console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
await browser.close();
