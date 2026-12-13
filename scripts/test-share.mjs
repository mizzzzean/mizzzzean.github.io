#!/usr/bin/env node
// Share v2 checks in DEMO mode (every outside request blocked):
// - both posters, both themes: the QR code decodes (jsQR) after the whole poster is scaled to 300 px wide, and gives the short link;
//   the poster's height is exactly its content (no empty areas);
// - one tap on 分享: phone with file sharing → the system share sheet gets 1 PNG + the text; inside WeChat → the long-press
//   poster; desktop → a download; the text is copied each time;
// - the receiver: a fresh visitor opening /#/i/<code> lands on the item's sheet (no intro, radar or music hint), and back
//   closes the sheet to the list.
// Writes test-results/share/ (posters, the 300 px copies, screenshots and decode.log).
import { chromium, devices } from 'playwright';
import jsQR from 'jsqr';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = process.cwd(), out = join(root, 'test-results', 'share'); mkdirSync(out, { recursive: true });
const original = readFileSync(join(root, 'src', 'config.js'), 'utf8');
const demoConfig = original.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
if (demoConfig === original) { console.log('FAIL  SUPABASE_URL line not found in src/config.js'); process.exit(1); }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  if (p === '/src/config.js') { res.writeHead(200, { 'content-type': types['.js'] }); return res.end(demoConfig); }
  const f = normalize(join(root, p)); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
let fails = 0; const log = []; const ok = (c, m) => { const s = (c ? 'ok    ' : 'FAIL  ') + m; console.log(s); log.push(s); if (!c) fails++; };
const browser = await chromium.launch();
const block = ctx => ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
async function signIn(page){ await page.goto(base + '/#/signin'); await page.fill('#email', 'rider@example.test'); await page.click('#go'); await page.fill('#code', '123456'); await page.click('#go');
  await page.waitForTimeout(1200); const sk = page.locator('dialog.intro .intro-skip'); if (await sk.count()) await sk.click(); await page.waitForTimeout(400); }

// ---- posters: decode at 300 px, height == content ----
for (const theme of ['her', 'frost']) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } }); await block(ctx);
  await ctx.addInitScript(t => { try { if (t === 'frost') localStorage.setItem('bim_theme', 'frost'); } catch {} }, theme);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await signIn(page);
  // Frost: with this weekend's dates set, so the list poster says 这周末
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const sat = new Date(); while (sat.getDay() !== 6 && sat.getDay() !== 0) sat.setDate(sat.getDate() + 1); if (sat.getDay() === 0) sat.setDate(sat.getDate() - 1);
  const sun = new Date(sat); sun.setDate(sat.getDate() + 1); const fromD = new Date(Math.max(sat, new Date(new Date().toDateString())));
  await page.goto(base + '/#/find?near=seattle-wa' + (theme === 'frost' ? `&from=${ymd(fromD)}&to=${ymd(sun)}` : '')); await page.waitForSelector('#list .gc'); await page.waitForTimeout(800);
  await page.evaluate(() => { sh2Warm(cache); }); await page.waitForTimeout(600);
  const res = await page.evaluate(() => {
    const pick = [cache.find(l => l.pass_brand === 'other' && l.item_icon), cache.find(l => l.pass_brand === 'snowboard'), cache.find(l => !(l.available_days || []).length) || cache.find(l => l.pass_brand === 'goggles')].filter(Boolean);
    const shrink = c => { const w = 300, h = Math.round(c.height * w / c.width), s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
      return { w, h, data: Array.from(x.getImageData(0, 0, w, h).data), png: s.toDataURL('image/png'), full: c.toDataURL('image/png') }; };
    const items = pick.map(l => { const p = drawItemPoster(l); return { kind: 'item-' + (l.item_icon || l.pass_brand), url: p.url, version: p.version, height: p.height, used: p.used, ...shrink(p.canvas) }; });
    const lp = drawListPoster(lastFindBase.length ? lastFindBase : cache);
    items.push({ kind: 'list', url: lp.url, version: lp.version, height: lp.height, used: lp.used, title: lp.title.line1 + ' ' + lp.title.line2, ...shrink(lp.canvas) });
    return items;
  });
  for (const r of res) {
    writeFileSync(join(out, `${theme}-${r.kind}.png`), Buffer.from(r.full.split(',')[1], 'base64'));
    writeFileSync(join(out, `${theme}-${r.kind}-300.png`), Buffer.from(r.png.split(',')[1], 'base64'));
    const code = jsQR(Uint8ClampedArray.from(r.data), r.w, r.h);
    ok(code && code.data === r.url, `${theme} ${r.kind}: QR v${r.version} decodes at ${r.w}x${r.h} → ${code ? code.data : 'nothing'}`);
    if (r.kind === 'list' && theme === 'frost') ok(/^这周末 /.test(r.title), `frost list with this weekend's dates: title "${r.title}"`);
    ok(r.used === r.height, `${theme} ${r.kind}: poster height ${r.height} = content ${r.used} (no empty space)${r.title ? ` · "${r.title}"` : ''}`);
  }
  ok(!errs.length, `${theme}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}

// ---- the short code: UUIDs become 22 characters and come back ----
{ const ctx = await browser.newContext(); await block(ctx); const page = await ctx.newPage(); await page.goto(base + '/'); await page.waitForTimeout(500);
  const r = await page.evaluate(() => { const u = '3f2b8c1e-9a7d-4e21-b0c4-5d6e7f809a1b'; const c = shortCode(u); return { c, back: idsFromCode(c), demo: shortCode('3nkcfso13ub1was9o2qf1y') }; });
  ok(r.c.length === 22 && r.back.includes('3f2b8c1e-9a7d-4e21-b0c4-5d6e7f809a1b') && r.demo === '3nkcfso13ub1was9o2qf1y', `short code: UUID → ${r.c} (22 chars) and back; other ids unchanged`);
  await ctx.close(); }

// ---- one tap: phone share sheet, WeChat poster, desktop download ----
const stub = () => { window.__shared = []; window.__copied = [];
  navigator.canShare = d => !!(d && d.files && d.files.length);
  navigator.share = d => { window.__shared.push({ files: (d.files || []).map(f => [f.name, f.type, f.size]), text: d.text || '' }); return Promise.resolve(); };
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); } catch {} };
for (const [name, opts] of [['phone', { ...devices['iPhone 13'] }], ['wechat', { ...devices['iPhone 13'], userAgent: devices['iPhone 13'].userAgent + ' MicroMessenger/8.0.50 NetType/WIFI Language/zh_CN' }], ['desktop', { viewport: { width: 1440, height: 900 } }]]) {
  const ctx = await browser.newContext({ ...opts, acceptDownloads: true }); await block(ctx); await ctx.addInitScript(stub);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await signIn(page); await page.goto(base + '/#/find?near=seattle-wa'); await page.waitForSelector('#list .gc [data-share]'); await page.waitForTimeout(600);
  let taps = 0; const dl = name === 'desktop' ? page.waitForEvent('download', { timeout: 4000 }).catch(() => null) : null;
  await page.locator('#list .gc [data-share]').first().click(); taps++; await page.waitForTimeout(700);
  const st = await page.evaluate(() => ({ shared: window.__shared, copied: window.__copied, poster: !!document.querySelector('.shp img'), last: sh2Last, toast: document.getElementById('toast').textContent }));
  if (name === 'phone') ok(st.shared.length === 1 && st.shared[0].files.length === 1 && st.shared[0].files[0][1] === 'image/png' && /#\/i\//.test(st.shared[0].text) && st.copied.length === 1, `phone: ${taps} tap → system share sheet with 1 PNG (${st.shared[0]?.files[0]?.[2]} bytes) + text; text copied; toast "${st.toast}"`);
  if (name === 'wechat') { ok(st.poster && !st.shared.length && st.copied.length === 1, `WeChat: ${taps} tap → full-screen poster to long-press; text copied; toast "${st.toast}"`); await page.screenshot({ path: join(out, 'wechat-poster.png') }); }
  if (name === 'desktop') { const d = await dl; ok(d && /\.png$/.test(d.suggestedFilename()) && st.copied.length === 1, `desktop: ${taps} tap → download ${d ? d.suggestedFilename() : 'none'} + text copied`); }
  // the list
  if (name === 'phone') { await page.evaluate(() => { window.__shared = []; }); await page.locator('#fsumShare').click(); await page.waitForTimeout(700);
    const s2 = await page.evaluate(() => window.__shared); ok(s2.length === 1 && s2[0].files.length === 1 && /#\/find\?near=/.test(s2[0].text), `phone: 分享清单 → 1 PNG + text with the list link`); }
  ok(!errs.length, `${name}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}

// ---- the receiver: a fresh visitor opens the short link ----
for (const who of ['guest', 'signed-in']) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 } }); await block(ctx); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  // DEMO ids are made per browser: open the site once to seed it, read an id, then wipe everything except the seed (a fresh visitor)
  await page.goto(base + '/'); await page.waitForTimeout(600);
  const id = await page.evaluate(async () => { const l = (await api.listGuest()).find(x => x.pass_brand === 'other' && x.item_icon) || (await api.listGuest())[0]; return String(l.id); });
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (!/^snowpass_demo/.test(k)) localStorage.removeItem(k); sessionStorage.clear(); });
  if (who === 'signed-in') await signIn(page);
  const t0 = Date.now(); await page.goto(base + '/#/i/' + id);
  const sheet = await page.waitForSelector('dialog.shi[open]', { timeout: 6000 }).then(() => true, () => false); const ms = Date.now() - t0;
  await page.waitForTimeout(700);
  const st = await page.evaluate(() => ({ hash: location.hash, trip: !!document.getElementById('trip'), intro: !!document.querySelector('dialog.intro'), fromShare: document.documentElement.classList.contains('from-share'),
    hint: getComputedStyle(document.querySelector('[data-music-btn]'), '::before').opacity, title: document.querySelector('dialog.shi h2')?.textContent, cta: document.querySelector('#shiGo, dialog.shi .dlg-foot .btn.or')?.textContent }));
  ok(sheet && !st.trip && !st.intro && st.fromShare && st.hint === '0', `${who}: /#/i/<id> → item sheet "${st.title}" in ${ms} ms (0 taps after the link), no radar, no intro, no music hint; button "${st.cta}"`);
  await page.screenshot({ path: join(out, `receiver-${who}-1-sheet.png`) });
  if (who === 'guest') { await page.click('#shiGo'); await page.waitForTimeout(600); const h = await page.evaluate(() => location.hash);
    ok(/^#\/signin\?next=%23%2Fi%2F/.test(h), `guest: 登录后预约 → sign-in that returns to the short link (${h})`); await page.goBack(); await page.waitForTimeout(400); await page.goBack(); await page.waitForTimeout(400); await page.goto(base + '/#/i/' + id); await page.waitForSelector('dialog.shi[open]'); }
  else { await page.click('#shiGo'); const bk = await page.waitForSelector('dialog.bkd[open]', { timeout: 3000 }).then(() => true, () => false);
    ok(bk, 'signed-in: 预约 in the sheet opens the booking dialog'); await page.screenshot({ path: join(out, `receiver-${who}-3-booking.png`) }); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await page.goto(base + '/#/i/' + id); await page.waitForSelector('dialog.shi[open]'); }
  await page.goBack(); await page.waitForTimeout(900);
  const back = await page.evaluate(() => ({ hash: location.hash, open: !!document.querySelector('dialog.shi[open]'), list: document.querySelectorAll('#list .gc').length }));
  ok(!back.open && back.list > 0 && /^#\/find\?item=/.test(back.hash), `${who}: back closes the sheet to the list (${back.list} cards, ${back.hash})`);
  await page.screenshot({ path: join(out, `receiver-${who}-2-back.png`) });
  ok(!errs.length, `${who}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close(); server.close();
writeFileSync(join(out, 'decode.log'), log.join('\n') + '\n');
console.log(fails ? `${fails} share check(s) failed` : 'share checks passed; posters and log in test-results/share/');
process.exit(fails ? 1 : 0);
