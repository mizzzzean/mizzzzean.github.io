#!/usr/bin/env node
// Web-app checks (DEMO mode, outside requests blocked): manifest and icons, the service worker registers and only
// handles same-origin requests, Chrome's installability check, and the install card's timing and platforms.
// Screenshots go to test-results/pwa/.
import { chromium, devices } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = process.cwd(), out = join(root, 'test-results', 'pwa'); mkdirSync(out, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) fails++; };
// ---- manifest + icons (no browser needed)
const man = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
ok(man.name && man.short_name && man.start_url === './' && man.scope === './' && man.display === 'standalone' && /^#[0-9A-F]{6}$/i.test(man.theme_color) && /^#[0-9A-F]{6}$/i.test(man.background_color), 'manifest: name, short_name, start_url ./, scope ./, standalone, colours');
const png = f => { const b = readFileSync(join(root, f)); return b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
for (const ic of man.icons) { const s = existsSync(join(root, ic.src)) && png(ic.src); ok(s && `${s[0]}x${s[1]}` === ic.sizes, `icon ${ic.src} ${ic.sizes} ${ic.purpose}`); }
ok(man.icons.some(i => i.sizes === '192x192') && man.icons.some(i => i.sizes === '512x512') && man.icons.some(i => i.purpose === 'maskable'), 'icons: 192, 512 and maskable');
const html = readFileSync(join(root, 'index.html'), 'utf8');
ok(/rel="manifest" href="manifest.webmanifest"/.test(html) && /rel="apple-touch-icon" href="icons\/apple-touch-icon.png"/.test(html) && png('icons/apple-touch-icon.png')?.[0] === 180, 'index.html links the manifest and the 180 px apple-touch-icon');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
ok(/u\.origin !== self\.location\.origin/.test(sw) && /req\.method !== 'GET'/.test(sw) && /version\\\.txt/.test(sw), 'sw.js handles only same-origin GETs (Supabase, auth and fonts go to the network) and skips version.txt');

// ---- browser checks
const original = readFileSync(join(root, 'src', 'config.js'), 'utf8');
const demoConfig = original.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  if (p === '/src/config.js') { res.writeHead(200, { 'content-type': types['.js'] }); return res.end(demoConfig); }
  const f = normalize(join(root, p)); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}`;   // localhost: a secure context, so the service worker can register
const browser = await chromium.launch();
const ctxOf = async (opts = {}, init) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); if (init) await c.addInitScript(init); return c; };
const old = () => { try { localStorage.setItem('bim_first', String(Date.now() - 3 * 60000)); } catch {} };   // the first visit was 3 minutes ago
async function search(p){ await p.goto(base + '/#/'); await p.waitForSelector('#where'); await p.fill('#where', 'Seattle'); await p.waitForSelector('#whereList .pk-opt'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.click('#lpGo'); await p.waitForFunction(() => !document.getElementById('trip') && location.hash.startsWith('#/find'), null, { timeout: 10000 }); await p.waitForTimeout(1600); }
const card = p => p.evaluate(() => { const c = document.querySelector('.pwa'); return c ? { kind: c.dataset.kind, text: c.innerText.replace(/\s+/g, ' '), go: !!c.querySelector('[data-pwa-go]'), steps: !!c.querySelector('.pwa-steps') } : null; });
const fakePrompt = () => { addEventListener('load', () => setTimeout(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); }, 100)); };

// 1. service worker + installability (Chrome's own check)
{ const c = await ctxOf({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '/'); const reg = await p.evaluate(() => navigator.serviceWorker.ready.then(r => r.active ? r.active.state : 'none')); ok(reg === 'activated', `service worker registers and activates (${reg})`);
  await p.reload(); await p.waitForTimeout(800); ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'after a reload the service worker controls the page');
  const keys = await p.evaluate(async () => (await (await caches.open('bim-shell-v1')).keys()).map(r => r.url)); ok(keys.length > 3 && keys.every(u => u.startsWith(base)) && !keys.some(u => /version\.txt/.test(u)), `cache holds only same-origin files (${keys.length}, no version.txt)`);
  const cdp = await c.newCDPSession(p); const ie = await cdp.send('Page.getInstallabilityErrors'); const am = await cdp.send('Page.getAppManifest');
  ok(!ie.installabilityErrors.length && !(am.errors || []).length, `Chrome installability: ${ie.installabilityErrors.length ? JSON.stringify(ie.installabilityErrors) : 'no errors'}; manifest parse errors: ${(am.errors || []).length}`);
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await c.close(); }

// 2. first visit: no card, even after a search
{ const c = await ctxOf({}, fakePrompt); const p = await c.newPage(); await search(p); ok(!(await card(p)), 'first visit, first minute: no card after a search'); await c.close(); }

// 3. Android-style (install prompt) on the 2nd visit after a search; the button calls the browser prompt
for (const theme of ['her', 'frost']) {
  const c = await ctxOf({}, theme); await c.addInitScript(old); await c.addInitScript(fakePrompt); await c.addInitScript(t => { if (t === 'frost') localStorage.setItem('bim_theme', 'frost'); localStorage.setItem('bim_visits', '1'); }, theme);
  const p = await c.newPage(); await search(p); const k = await card(p);
  ok(k && k.kind === 'prompt' && k.go && /下次找雪具点一下就到/.test(k.text), `${theme}: 2nd visit + search → card "${k && k.text}"`);
  await p.screenshot({ path: join(out, `${theme}-390-android.png`) });
  if (theme === 'her') { await p.click('[data-pwa-go]'); await p.waitForTimeout(400); const s = await p.evaluate(() => ({ prompted: window.__prompted, st: BIMInstall.state(), gone: !document.querySelector('.pwa') }));
    ok(s.prompted && s.st.done && s.gone, '「装到手机上」 opens the browser prompt; accepted → never again'); }
  await c.close();
}
// 4. iOS steps (after a booking request), both themes
for (const theme of ['her', 'frost']) {
  const c = await ctxOf({ ...devices['iPhone 13'] }); await c.addInitScript(old); await c.addInitScript(t => { if (t === 'frost') localStorage.setItem('bim_theme', 'frost'); }, theme);
  const p = await c.newPage(); await p.goto(base + '/#/signin'); await p.fill('#email', 'rider@example.test'); await p.click('#go'); await p.fill('#code', '123456'); await p.click('#go'); await p.waitForTimeout(1200);
  const sk = p.locator('dialog.intro .intro-skip'); if (await sk.count()) await sk.click(); await p.goto(base + '/#/find?near=seattle-wa'); await p.waitForSelector('#list .gc'); await p.waitForTimeout(600);
  await p.evaluate(async () => { const l = cache.find(x => (x.available_days || []).length && !x.is_mine); await api.book(l.id, [l.available_days[0]], '去 Stevens Pass'); });
  await p.waitForTimeout(1400); const k = await card(p);
  ok(k && k.kind === 'ios' && k.steps && !k.go && /对方回复了打开就能看/.test(k.text), `${theme}: iOS, after a booking request → steps "${k && k.text}"`);
  await p.screenshot({ path: join(out, `${theme}-390-ios.png`) }); await c.close();
}
// 5. WeChat: a one-line hint only; 6. installed: nothing
{ const c = await ctxOf({ ...devices['iPhone 13'], userAgent: devices['iPhone 13'].userAgent + ' MicroMessenger/8.0.50' }); await c.addInitScript(old); await c.addInitScript(() => localStorage.setItem('bim_visits', '1'));
  const p = await c.newPage(); await search(p); const k = await card(p);
  ok(k && k.kind === 'wechat' && !k.go && !k.steps && /在浏览器打开/.test(k.text), `WeChat: hint only "${k && k.text}"`); await p.screenshot({ path: join(out, 'her-390-wechat.png') }); await c.close(); }
{ const c = await ctxOf({ ...devices['iPhone 13'] }); await c.addInitScript(old); await c.addInitScript(() => { localStorage.setItem('bim_visits', '1'); Object.defineProperty(navigator, 'standalone', { value: true }); });
  const p = await c.newPage(); await search(p); ok(!(await card(p)) && !(await p.evaluate(() => BIMInstall.allowed())), 'already installed (standalone): no card'); await c.close(); }
// 7. 「以后再说」: 7 days; after the second time, never
{ const c = await ctxOf({ ...devices['iPhone 13'] }); await c.addInitScript(old); const p = await c.newPage(); await p.goto(base + '/#/find'); await p.waitForTimeout(800);
  await p.evaluate(() => BIMInstall.nudge('search')); await p.waitForSelector('.pwa'); await p.click('[data-pwa-later]'); await p.waitForTimeout(500);
  let s = await p.evaluate(() => ({ st: BIMInstall.state(), allowed: BIMInstall.allowed() }));
  ok(s.st.n === 1 && Math.abs(s.st.until - Date.now() - 7 * 864e5) < 60000 && !s.allowed, `以后再说 once → snoozed 7 days (n=${s.st.n})`);
  await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('bim_install')); v.until = Date.now() - 1000; localStorage.setItem('bim_install', JSON.stringify(v)); });
  ok(await p.evaluate(() => BIMInstall.allowed()), 'after the 7 days it may show again');
  await p.evaluate(() => BIMInstall.nudge('search')); await p.waitForSelector('.pwa'); await p.click('[data-pwa-later]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('bim_install')); v.until = Date.now() - 1000; localStorage.setItem('bim_install', JSON.stringify(v)); });
  s = await p.evaluate(() => ({ st: BIMInstall.state(), allowed: BIMInstall.allowed() })); ok(s.st.n === 2 && !s.allowed, '以后再说 twice → never again, even after the snooze');
  await c.close(); }
await browser.close(); server.close();
console.log(fails ? `${fails} web-app check(s) failed` : 'web-app checks passed; screenshots in test-results/pwa/');
process.exit(fails ? 1 : 0);
