#!/usr/bin/env node
// Remake the pictures in docs/preview/ from this branch, in DEMO mode only (sample data in the
// browser; every request that leaves localhost is blocked, so no real users, emails or contacts).
//
//   npm install && npx playwright install chromium
//   FFMPEG=/path/to/ffmpeg node scripts/capture-preview.mjs      (ffmpeg with libx264 + gif, for the video)
//
// Output: docs/preview/<theme>-<size>-<view>.png for theme her|frost, size phone|desktop,
// view 1-signin|2-list|3-detail|4-post; walkthrough.mp4 (phone, ≤30 s) and walkthrough.gif.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync, statSync, readdirSync, rmSync, renameSync } from 'node:fs';
import { join, extname, normalize, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const out = join(root, 'docs', 'preview');
mkdirSync(out, { recursive: true });

const html = readFileSync(join(root, 'index.html'), 'utf8');
const demo = html.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
if (demo === html) throw new Error('SUPABASE_URL line not found; refusing to capture outside DEMO mode');

const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/index.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(demo); }
  const f = normalize(join(root, p));
  if (!f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': { '.png': 'image/png', '.txt': 'text/plain' }[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };
const pause = (page, ms = 700) => page.waitForTimeout(ms);
const errors = [];

async function newContext(browser, size, theme, extra = {}) {
  const ctx = await browser.newContext({ ...SIZES[size], ...extra });
  await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort('blockedbyclient'));
  await ctx.addInitScript(t => { try { if (t === 'frost') localStorage.setItem('bim_theme', 'frost'); } catch {} }, theme);
  return ctx;
}
function watch(page, label) {
  page.on('pageerror', e => errors.push(`${label}: ${e.message}`));
}
async function signIn(page) {
  await page.fill('#email', 'rider@example.test');
  await page.click('#go'); await pause(page);
  await page.fill('#code', '123456');
  await page.click('#go'); await pause(page, 1200);
}
async function openDetail(page) {
  const b = page.locator('[data-book]').first();
  await b.scrollIntoViewIfNeeded(); await b.click(); await pause(page, 900);
  // Keep the opened card in view.
  await page.locator('[data-book]').first().evaluate(el => (el.closest('.tk') || el).scrollIntoView({ block: 'start' }));
  await page.evaluate(() => window.scrollBy(0, -12)); await pause(page, 300);
}

const browser = await chromium.launch();
for (const theme of ['her', 'frost']) {
  for (const size of Object.keys(SIZES)) {
    const ctx = await newContext(browser, size, theme);
    const page = await ctx.newPage(); watch(page, `${theme}-${size}`);
    const shot = async view => page.screenshot({ path: join(out, `${theme}-${size}-${view}.png`) });
    await page.goto(base); await pause(page, 1200);
    await shot('1-signin');
    await signIn(page);
    await page.evaluate(() => window.scrollTo(0, 0)); await shot('2-list');
    await openDetail(page); await shot('3-detail');
    await page.goto(base + '#/new'); await pause(page, 1200); await shot('4-post');
    await ctx.close();
  }
}

// Walkthrough video on the phone size: sign in, browse, open a listing, switch to Frost, post form.
const vidDir = join(out, '.video-tmp'); rmSync(vidDir, { recursive: true, force: true });
const vctx = await newContext(browser, 'phone', 'her', { deviceScaleFactor: 1, recordVideo: { dir: vidDir, size: { width: 390, height: 844 } } });
const vp = await vctx.newPage(); watch(vp, 'video');
await vp.goto(base); await pause(vp, 1500);
await vp.locator('#email').pressSequentially('rider@example.test', { delay: 45 }); await pause(vp, 400);
await vp.click('#go'); await pause(vp, 900);
await vp.locator('#code').pressSequentially('123456', { delay: 90 }); await pause(vp, 300);
await vp.click('#go'); await pause(vp, 1800);
await vp.mouse.wheel(0, 500); await pause(vp, 1000); await vp.mouse.wheel(0, -500); await pause(vp, 800);
await openDetail(vp); await pause(vp, 1800);
await vp.evaluate(() => window.scrollTo(0, 0)); await pause(vp, 600);
await vp.click('[data-theme-btn]'); await pause(vp, 2000);
await vp.mouse.wheel(0, 400); await pause(vp, 1200); await vp.evaluate(() => window.scrollTo(0, 0)); await pause(vp, 600);
await vp.goto(base + '#/new'); await pause(vp, 2200);
await vp.mouse.wheel(0, 500); await pause(vp, 1400);
await vctx.close();
await browser.close();
server.close();

const webm = readdirSync(vidDir).find(f => f.endsWith('.webm'));
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
try {
  const mp4 = join(out, 'walkthrough.mp4'), gif = join(out, 'walkthrough.gif');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', join(vidDir, webm), '-t', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4]);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', join(vidDir, webm), '-t', '30', '-vf',
    'fps=6,scale=260:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif]);
  rmSync(vidDir, { recursive: true, force: true });
  for (const f of [mp4, gif]) console.log(`${f.slice(root.length + 1)}  ${(statSync(f).size / 1e6).toFixed(2)} MB`);
} catch (e) {
  renameSync(join(vidDir, webm), join(out, 'walkthrough.webm')); rmSync(vidDir, { recursive: true, force: true });
  console.log(`ffmpeg not usable (${e.message.split('\n')[0]}); kept docs/preview/walkthrough.webm. Set FFMPEG=/path/to/ffmpeg.`);
}
console.log(`${readdirSync(out).filter(f => f.endsWith('.png')).length} screenshots in docs/preview/`);
if (errors.length) { console.log('page errors:\n  ' + errors.join('\n  ')); process.exit(1); }
