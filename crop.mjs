// Usage: node crop.mjs <image> <outPrefix> <y0>:<y1> [<y0>:<y1> ...] [--x=x0:x1]
// Crops horizontal bands from an image (full-resolution pixels) using headless Chrome.
import puppeteer from 'puppeteer';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [img, prefix, ...rest] = process.argv.slice(2);
const xArg = rest.find(a => a.startsWith('--x='));
const bands = rest.filter(a => !a.startsWith('--')).map(b => b.split(':').map(Number));
const data = 'data:image/png;base64,' + readFileSync(img).toString('base64');
mkdirSync(dirname(prefix) || '.', { recursive: true });

const browser = await puppeteer.launch();
const page = await browser.newPage();
const { w, h } = await page.evaluate(src => new Promise(r => {
  const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.src = src;
}), data);
await page.setViewport({ width: w, height: 1000 });
await page.setContent(`<style>*{margin:0}img{display:block}</style><img src="${data}">`);
const [x0, x1] = xArg ? xArg.slice(4).split(':').map(Number) : [0, w];
for (const [y0, y1] of bands) {
  const out = `${prefix}-${y0}-${y1}.png`;
  await page.screenshot({ path: out, clip: { x: x0, y: y0, width: x1 - x0, height: Math.min(y1, h) - y0 }, captureBeyondViewport: true });
  console.log(out);
}
await browser.close();
