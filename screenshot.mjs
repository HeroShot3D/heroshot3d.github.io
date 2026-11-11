// Usage: node screenshot.mjs [file=index.html] [width=1440] [--sections]
// Saves a full-page screenshot to screenshots/<name>-<width>.png.
// With --sections, also captures each <header>, <section>, <footer> individually.
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { resolve, basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const sections = args.includes('--sections');
const [file = 'index.html', widthArg = '1440'] = args.filter(a => !a.startsWith('--'));
const width = Number(widthArg);
const name = basename(file, extname(file));

mkdirSync('screenshots', { recursive: true });

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
// Scroll through so scroll-triggered reveals fire, then return to top
await page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
  window.scrollTo(0, 0);
});
await new Promise(r => setTimeout(r, 1800));

const full = `screenshots/${name}-${width}.png`;
await page.screenshot({ path: full, fullPage: true });
console.log(full);

if (sections) {
  const els = await page.$$('header, section, footer');
  for (const [i, el] of els.entries()) {
    const out = `screenshots/${name}-${width}-section-${i + 1}.png`;
    await el.screenshot({ path: out });
    console.log(out);
  }
}

await browser.close();
