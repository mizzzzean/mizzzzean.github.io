#!/usr/bin/env node
// Remake the screenshots in docs/preview/ from this branch, in DEMO mode only (sample data in the
// browser; every request that leaves localhost is blocked, so no real users, emails or contacts).
//
//   npm install && npx playwright install chromium
//   node scripts/capture-preview.mjs
//
// Output: docs/preview/<theme>-<size>-<view>.png for theme her|frost, size phone (390×844) | desktop (1440×900):
//   1-landing, 2-list (signed in, grouped by distance), 3-booking (dialog with days picked), 4-post,
//   5-trip (radar sweep), 6-rentals, 7-me, 8-intro (first sign-in), 9-dates (the search card with its calendar open),
//   10-details (a request's 详情 sheet), 11-post-icons (＋ 其他物品 with its icon picker),
//   12-share (the share sheet: the text, copied, and a small poster with a QR code), 13-item (a short link opening an item's sheet).
// Plus <theme>-wide-1-landing.png: the search card at 2560×1440.
// The walkthrough video (walkthrough.mp4 / .gif) is recorded separately (see docs/preview/README.md).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize, sep } from 'node:path';

const root = process.cwd();
const out = join(root, 'docs', 'preview');
mkdirSync(out, { recursive: true });
const cfg = readFileSync(join(root, 'src', 'config.js'), 'utf8');
const demo = cfg.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
if (demo === cfg) throw new Error('SUPABASE_URL line not found in src/config.js; refusing to capture outside DEMO mode');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/src/config.js') { res.writeHead(200, { 'content-type': types['.js'] }); return res.end(demo); }
  const f = normalize(join(root, p));
  if (!f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  wide: { viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 } };
const errors = [];
const browser = await chromium.launch();
for (const theme of ['her', 'frost']) for (const size of Object.keys(SIZES)) {
  const ctx = await browser.newContext(SIZES[size]);
  await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort('blockedbyclient'));
  await ctx.addInitScript(t => { try { if (t === 'frost') localStorage.setItem('bim_theme', 'frost'); } catch {} }, theme);
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(`${theme}-${size}: ${e.message}`));
  const w = ms => page.waitForTimeout(ms);
  const shot = view => page.screenshot({ path: join(out, `${theme}-${size}-${view}.png`) });
  await page.goto(base); await w(1600); await shot('1-landing');
  if (size === 'wide') { await ctx.close(); continue; }   // the wide size is only the search card
  // first sign-in shows the introduction
  await page.goto(base + '#/signin'); await w(400);
  await page.fill('#email', 'rider@example.test'); await page.click('#go'); await w(500); await page.fill('#code', '123456'); await page.click('#go'); await w(1600);
  await page.fill('#inName', 'Rider').catch(() => {}); await page.locator('dialog.intro .avc-t[data-avc]').nth(3).click().catch(() => {}); await w(700); await shot('8-intro');
  await page.locator('dialog.intro .intro-skip').click().catch(() => {}); await w(700);
  // pick a place: the trip mid-sweep, then the grouped list
  await page.goto(base + '#/'); await page.evaluate(() => sessionStorage.clear()); await w(600);
  await page.locator('#where').fill(''); await page.locator('#where').click(); await page.locator('#where').pressSequentially('seattle', { delay: 20 });
  await page.waitForSelector('#whereList .pk-opt'); await page.keyboard.press('Enter'); await w(900);
  const cd = page.locator('#whenCal .wc-d:not([aria-disabled])'); await cd.nth(1).click(); await w(250); await cd.nth(2).click(); await w(700); await shot('9-dates');
  await page.locator('#lpGo').click(); await w(2500); await shot('5-trip');
  await page.waitForFunction(() => !document.getElementById('trip'), null, { timeout: 8000 }); await w(900); await shot('2-list');
  // the share sheet for the card-icon 卡套, then its short link opening the item's sheet
  { const card = page.locator('#list .gc:has(.gc-name:text("卡套"))').first(); if (await card.count()) { await card.locator('[data-share]').click(); await w(1300); await shot('12-share'); await page.keyboard.press('Escape'); await w(600);
      const code = await page.evaluate(() => shortCode(cache.find(l => /卡套/.test(l.pass_product || '')).id)); await page.evaluate(c => { location.hash = '#/i/' + c; }, code);
      await page.waitForSelector('dialog.shi[open]', { timeout: 6000 }).catch(() => {}); await w(900); await shot('13-item'); await page.goBack(); await w(900); } }
  // booking dialog with three days
  await page.locator('[data-book]').first().click(); await w(1000);
  await w(700); await shot('3-booking');   // the dialog opens with the searched days already picked
  await page.keyboard.press('Escape'); await w(600);
  await page.goto(base + '#/rentals'); await w(1200); await shot('6-rentals');
  await page.locator('[data-side="r"]').click(); await w(900); await page.locator('#app .rq .rq-more').first().click(); await w(2600); await shot('10-details');   // its little map loads the outlines first
  await page.keyboard.press('Escape'); await w(600);
  await page.goto(base + '#/me'); await w(1000); await shot('7-me');
  await page.goto(base + '#/new'); await w(1000); await shot('4-post');
  await page.selectOption('#gearSel', 'other'); await w(900);
  await page.evaluate(() => { const e = document.querySelector('#gearSel'); scrollTo(0, scrollY + e.getBoundingClientRect().top - 140); }); await w(700); await shot('11-post-icons');
  await ctx.close();
}
await browser.close(); server.close();
console.log(errors.length ? 'page errors:\n  ' + errors.join('\n  ') : 'no page errors; screenshots in docs/preview/');
process.exit(errors.length ? 1 : 0);
