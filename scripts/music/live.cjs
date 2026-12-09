// Live behaviour of the music in headless Chromium (no sound card needed): no AudioContext before a gesture,
// start on the first gesture, tab hidden = paused, mute remembered across reload, first tap on 🎵 = mute, scheduler cost.
//   node scripts/music/live.cjs [file=index.html]      exits 1 if a check fails
const http = require('http');
const { musicSource, chromium, page: mkPage } = require('./src.cjs');
const extra = `let made = 0, ctxs = 0; const oc = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { made++; return oc.call(this); };
window.__made = () => made;
const AC0 = window.AudioContext; window.AudioContext = function (...a) { ctxs++; return new AC0(...a); }; window.AudioContext.prototype = AC0.prototype; window.__ctxs = () => ctxs;
const si = window.setInterval; window.__tick = []; window.setInterval = (f, ms) => si(() => { const t = performance.now(); f(); __tick.push(performance.now() - t); }, ms);`;
const html = mkPage(musicSource(process.argv[2]), extra);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); }).listen(0);
const wait = ms => new Promise(r => setTimeout(r, ms));
const res = []; const ok = (c, m) => res.push(`${c ? 'ok   ' : 'FAIL '} ${m}`);
(async () => {
  const b = await chromium().launch(); const p = await (await b.newContext()).newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await wait(500);
  ok(await p.evaluate(() => __ctxs() === 0 && BIMMusic.state() === 'none'), 'no AudioContext before a gesture');
  ok(await p.evaluate(() => BIMMusic.isOn() && localStorage.getItem('bim_music') === null), 'on by default (no key stored)');
  await p.click('#x'); await wait(1500);
  ok(await p.evaluate(() => BIMMusic.state() === 'running' && __made() > 0), 'first click starts it (state running, notes scheduled)');
  await wait(4000);
  const tick = await p.evaluate(() => { const a = __tick.slice().sort((x, y) => x - y); return { n: a.length, median: a[a.length >> 1], max: a[a.length - 1] }; });
  ok(tick.max < 5, `scheduler tick median ${tick.median.toFixed(2)} ms, max ${tick.max.toFixed(2)} ms`);
  const vis = h => p.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await vis(true); await wait(900);
  const m1 = await p.evaluate(() => __made()); await wait(2000);
  ok(await p.evaluate(m1 => BIMMusic.state() === 'suspended' && __made() === m1, m1), 'tab hidden: suspended, nothing scheduled');
  await vis(false); await wait(1200);
  ok(await p.evaluate(m1 => BIMMusic.state() === 'running' && __made() > m1, m1), 'tab visible again: resumes');
  await p.click('[data-music-btn]'); await wait(300);
  ok(await p.evaluate(() => !BIMMusic.isOn() && JSON.parse(localStorage.getItem('bim_music') || '{}').off === true && document.querySelector('[data-music-btn]').getAttribute('aria-pressed') === 'false'), '🎵 mutes: bim_music={off,v:2}, aria-pressed=false');
  const m2 = await p.evaluate(() => __made()); await wait(1500);
  ok(await p.evaluate(m2 => __made() === m2 && BIMMusic.state() === 'suspended', m2), 'muted: nothing scheduled, context suspended');
  await p.reload(); await p.click('#x'); await wait(1200);
  ok(await p.evaluate(() => !BIMMusic.isOn() && __ctxs() === 0), 'after reload still muted; a click does not start it');
  await p.click('[data-music-btn]'); await wait(1200);
  ok(await p.evaluate(() => BIMMusic.isOn() && BIMMusic.state() === 'running' && localStorage.getItem('bim_music') === null), '🎵 again turns it back on');
  await p.evaluate(() => localStorage.setItem('bim_music', 'off')); await p.reload(); await wait(300);
  ok(await p.evaluate(() => BIMMusic.isOn() && localStorage.getItem('bim_music') === null), "an old-version 'off' is cleared once (back on)");
  ok(await p.evaluate(() => document.querySelector('[data-music-btn]').getAttribute('aria-pressed') === 'false'), 'before any sound the note button is not pressed');
  await p.click('[data-music-btn]'); await wait(1200);
  ok(await p.evaluate(() => BIMMusic.isOn() && BIMMusic.state() === 'running' && __made() > 0 && document.querySelector('[data-music-btn]').getAttribute('aria-pressed') === 'true'), 'a first tap on the note button starts the music (what the hint promises)');
  console.log(res.join('\n'));
  await b.close(); srv.close();
  process.exit(res.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();
