// Output level over time while live (headless Chromium): fade-in after the first click, mute, unmute, mute mid-fade.
// Taps everything that reaches the speakers into an AnalyserNode and prints the peak per 250 ms in dBFS.
//   node scripts/music/live-fade.cjs [file=index.html]
const http = require('http');
const { musicSource, chromium, page: mkPage } = require('./src.cjs');
const extra = `const oc = AudioNode.prototype.connect; window.__log = [];
AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode) { const c = this.context, an = c.createAnalyser(); an.fftSize = 2048; oc.call(this, an);
  const buf = new Float32Array(2048); setInterval(() => { an.getFloatTimeDomainData(buf); let p = 0; for (const v of buf) p = Math.max(p, Math.abs(v)); __log.push([+c.currentTime.toFixed(2), p]); }, 40); }
  return oc.call(this, d, ...r); };`;
const html = mkPage(musicSource(process.argv[2]), extra);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); }).listen(0);
const wait = ms => new Promise(r => setTimeout(r, ms));
const db = v => (20 * Math.log10(Math.max(v, 1e-9))).toFixed(1);
(async () => {
  const b = await chromium().launch(); const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  const mark = async l => p.evaluate(l => __log.push([l]), l);
  await p.click('#x'); await mark('click (start)'); await wait(6000);
  await p.click('[data-music-btn]'); await mark('🎵 mute'); await wait(1200);
  await p.click('[data-music-btn]'); await mark('🎵 unmute'); await wait(800);
  await p.click('[data-music-btn]'); await mark('🎵 mute mid fade-in'); await wait(1000);
  const log = await p.evaluate(() => __log);
  let bin = null, peak = 0, all = 0; const lines = [];
  const flush = () => { if (bin !== null) lines.push(`${bin.toFixed(2)}s  ${db(peak)} dBFS`); };
  for (const e of log) {
    if (e.length === 1) { flush(); bin = null; lines.push(`-- ${e[0]}`); continue; }
    const k = Math.floor(e[0] * 4) / 4; all = Math.max(all, e[1]);
    if (k !== bin) { flush(); bin = k; peak = 0; } peak = Math.max(peak, e[1]);
  }
  flush();
  console.log(lines.join('\n')); console.log('overall live sample peak', db(all), 'dBFS');
  await b.close(); srv.close();
})();
