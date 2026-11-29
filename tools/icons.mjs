import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.GLOBAL_NODE, 'playwright'));
const proj = process.argv[2];
const { iconSvg } = await import(pathToFileURL(path.join(proj, 'src/art.js')).href);
const font = '/assets/fonts/andika-700.woff2';
const browser = await chromium.launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.goto('http://localhost:5179/manifest.webmanifest');
  await page.setContent(`<style>@font-face{font-family:Andika;src:url(${font});font-weight:700}html,body{margin:0}</style>${iconSvg(size)}`);
  await page.evaluate(async () => { await document.fonts.load('700 34px Andika'); await document.fonts.ready; });
  await page.screenshot({ path: path.join(proj, `assets/icons/icon-${size}.png`), omitBackground: false });
}
await browser.close();
console.log('icons done');
