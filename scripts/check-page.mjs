#!/usr/bin/env node
// Load the page in DEMO mode (SUPABASE_URL emptied, data stays in the browser) at phone and
// desktop sizes and fail on any page error or console error. Every request that leaves
// localhost is blocked, so nothing ever reaches her Supabase project.
// Screenshots go to test-results/page/.
//
// Usage: npm install && npx playwright install chromium && node scripts/check-page.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = process.cwd();
const outDir = join(root, 'test-results', 'page');
mkdirSync(outDir, { recursive: true });

// The DEMO copy of src/config.js: same file with SUPABASE_URL set to ''.
const original = readFileSync(join(root, 'src', 'config.js'), 'utf8');
const demoConfig = original.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
if (demoConfig === original) { console.log("FAIL  could not find `const SUPABASE_URL = '...';` in src/config.js"); process.exit(1); }

const types = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain', '.png': 'image/png', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/src/config.js') { res.writeHead(200, { 'content-type': types['.js'] }); return res.end(demoConfig); }
  const f = normalize(join(root, p));
  if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// Pages to open, as a guest. Add routes here when new screens appear.
const ROUTES = [
  ['home', '/'],
  // landing search: type, pick with the keyboard, land on the list (signed out, so the guest fallback)
  ['search', '/', async page => { await page.locator('#where').click(); await page.locator('#where').pressSequentially('sea', { delay: 30 });
    await page.waitForSelector('#whereList .pk-opt'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(3000); }],
  ['find', '/#/find?near=seattle-wa'],
  ['signin', '/#/signin'],
  ['rentals', '/#/rentals'],   // signed out: goes to sign-in
  ['me', '/#/me'],             // signed out: goes to sign-in
  ['privacy', '/#/privacy'],
];
const SIZES = [['phone', 390, 844], ['desktop', 1440, 900]];

const browser = await chromium.launch();
let failures = 0;
for (const [sizeName, width, height] of SIZES) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const supabaseHits = [];
  await context.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    if (/\.supabase\.co\b/.test(url)) supabaseHits.push(url);
    return route.abort('blockedbyclient');   // fonts, Supabase, anything outside: blocked
  });
  for (const [routeName, path, action] of ROUTES) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(`page error: ${e.message}`));
    page.on('console', m => {
      if (m.type() !== 'error') return;
      const src = m.location()?.url || '';
      // A blocked outside request logs "Failed to load resource"; that is our blocking, not a bug.
      if (/Failed to load resource/.test(m.text()) && src && !src.startsWith(base)) return;
      if (/Failed to load resource: net::ERR_BLOCKED_BY_CLIENT/.test(m.text())) return;
      errors.push(`console error: ${m.text()}${src ? ` (${src})` : ''}`);
    });
    try {
      await page.goto(base + path, { waitUntil: 'load' });
      await page.waitForTimeout(1200);   // let the first render and timers settle
      if (action) { await action(page); await page.waitForTimeout(1200); }
      const bodyText = (await page.locator('body').innerText()).trim();
      if (bodyText.length < 20) errors.push('page is (almost) blank');
      await page.screenshot({ path: join(outDir, `${routeName}-${sizeName}.png`), fullPage: true });
    } catch (e) { errors.push(`load failed: ${e.message}`); }
    const label = `${routeName} at ${width}x${height}`;
    if (errors.length) { failures++; console.log(`FAIL  ${label}\n      ${errors.join('\n      ')}`); }
    else console.log(`ok    ${label}`);
    await page.close();
  }
  if (supabaseHits.length) { failures++; console.log(`FAIL  ${sizeName}: DEMO page tried to reach Supabase (blocked): ${supabaseHits[0]}`); }
  await context.close();
}
await browser.close();
server.close();
console.log(`screenshots in ${outDir}`);
process.exit(failures ? 1 : 0);
