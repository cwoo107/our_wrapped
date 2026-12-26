#!/usr/bin/env node
// Screenshot a page with the locally installed Chrome, for visual checks during development.
//
//   node scripts/shot.mjs <url> <out.png> [--size 390x844] [--wait 4000] [--at 500,1500,4000] [--full] [--reduced]
//
// --wait   ms to wait after load before the shot (default 3500)
// --at     comma-separated ms offsets: takes one shot per offset, written as out-<ms>.png (overrides --wait)
// --full   full-page screenshot
// --reduced  emulate prefers-reduced-motion
// Console errors, warnings and page errors are printed to stderr; exit code 2 if any error was seen.
import { chromium } from 'playwright-core';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node scripts/shot.mjs <url> <out.png> [--size WxH] [--wait ms] [--at a,b,c] [--full] [--reduced]');
  process.exit(1);
}
const opt = (name, fallback) => {
  const i = rest.indexOf(`--${name}`);
  return i === -1 ? fallback : rest[i + 1];
};
const [width, height] = opt('size', '1440x900').split('x').map(Number);
const wait = Number(opt('wait', '3500'));
const at = opt('at', null)?.split(',').map(Number);
const full = rest.includes('--full');
const reduced = rest.includes('--reduced');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 2,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
  hasTouch: width < 600,
});
const page = await context.newPage();
let errors = 0;
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') {
    if (m.type() === 'error') errors++;
    console.error(`[console.${m.type()}] ${m.text()}`);
  }
});
page.on('pageerror', (e) => {
  errors++;
  console.error(`[pageerror] ${e.message}`);
});

await page.goto(url, { waitUntil: 'load' });
if (at) {
  let elapsed = 0;
  for (const ms of at) {
    await page.waitForTimeout(Math.max(0, ms - elapsed));
    elapsed = ms;
    const file = out.replace(/\.png$/, `-${ms}.png`);
    await page.screenshot({ path: file, fullPage: full });
    console.log(file);
  }
} else {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: out, fullPage: full });
  console.log(out);
}
const overflow = await page.evaluate(() => ({
  x: document.documentElement.scrollWidth > window.innerWidth,
  y: document.documentElement.scrollHeight > window.innerHeight,
}));
console.log(`page overflow: horizontal=${overflow.x} vertical=${overflow.y}`);
await browser.close();
process.exit(errors ? 2 : 0);
