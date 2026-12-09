// Digital level of the music: render offline in headless Chromium, report sample peak, true peak (4x oversampled),
// RMS and the loudest 400 ms. Dev-only. Nothing is played aloud.
//   node scripts/music/measure.cjs [seconds=20] [file=index.html] [--wav out.wav] [--check]
//   --check: render 5 s and fail unless the true peak is at most -18 dBFS (cap 0.952 x 0.12 = -18.8 dBFS; target about -20).
const fs = require('fs');
const { musicSource, chromium } = require('./src.cjs');
const args = process.argv.slice(2), flag = f => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const check = args.includes('--check'); if (check) args.splice(args.indexOf('--check'), 1);
const wavOut = flag('--wav');
const num = args.find(a => /^\d+(\.\d+)?$/.test(a)), FILE = args.find(a => a !== num);
const DUR = check ? 5 : Number(num || 20);

(async () => {
  const browser = await chromium().launch();
  const page = await browser.newPage();
  await page.goto('about:blank');
  await page.addScriptTag({ content: musicSource(FILE) + '\nwindow.BIMMusic = BIMMusic;' });
  const r = await page.evaluate(async ([DUR, wantWav]) => {
    const t0 = performance.now(); const buf = await BIMMusic.renderOffline(DUR); const renderMs = performance.now() - t0;
    const sr = buf.sampleRate, ch = [buf.getChannelData(0), buf.getChannelData(1)];
    const db = v => 20 * Math.log10(Math.max(v, 1e-12));
    let pk = 0; for (const x of ch) for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
    const OS = 4, HALF = 24, taps = [];                    // true peak: 4x windowed-sinc interpolation (BS.1770 style)
    for (let p = 0; p < OS; p++) { const h = []; for (let k = -HALF + 1; k <= HALF; k++) { const tt = k - p / OS; const s = tt === 0 ? 1 : Math.sin(Math.PI * tt) / (Math.PI * tt); h.push(s * (0.5 + 0.5 * Math.cos(Math.PI * tt / HALF))); } taps.push(h); }
    let tp = pk;
    for (const x of ch) for (let i = HALF; i < x.length - HALF; i++) for (let p = 1; p < OS; p++) { let a = 0; const h = taps[p]; for (let k = 0; k < h.length; k++) a += h[k] * x[i + HALF - 1 - k]; tp = Math.max(tp, Math.abs(a)); }
    const x = ch[0], rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
    let mmax = 0; const W = Math.round(0.4 * sr); for (let i = 0; i + W < x.length; i += Math.round(0.1 * sr)) mmax = Math.max(mmax, rms(i, i + W));
    let wav = null;
    if (wantWav) {
      const n = x.length, ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab); let o = 0;
      const ws = s => { for (const c of s) dv.setUint8(o++, c.charCodeAt(0)); };
      ws('RIFF'); dv.setUint32(o, 36 + n * 4, true); o += 4; ws('WAVEfmt '); dv.setUint32(o, 16, true); o += 4; dv.setUint16(o, 1, true); o += 2; dv.setUint16(o, 2, true); o += 2;
      dv.setUint32(o, sr, true); o += 4; dv.setUint32(o, sr * 4, true); o += 4; dv.setUint16(o, 4, true); o += 2; dv.setUint16(o, 16, true); o += 2; ws('data'); dv.setUint32(o, n * 4, true); o += 4;
      for (let i = 0; i < n; i++) for (const c of ch) { dv.setInt16(o, Math.round(Math.max(-1, Math.min(1, c[i])) * 32767), true); o += 2; }
      let bin = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); wav = btoa(bin);
    }
    return { seconds: DUR, sampleRate: sr, renderMs, loopSeconds: BIMMusic.LOOP, cap_dBFS: db(BIMMusic.CAP), capWithLimiter_dBFS: db(0.952 * BIMMusic.CAP),
      samplePeak_dBFS: db(pk), truePeak_dBTP: db(tp), rms_dBFS: db(rms(0, x.length)), rmsAfterFadeIn_dBFS: db(rms(Math.min(x.length - 1, Math.round(2.1 * sr)), x.length)),
      loudest400ms_dBFS: db(mmax), wav };
  }, [DUR, !!wavOut]);
  if (wavOut) fs.writeFileSync(wavOut, Buffer.from(r.wav, 'base64'));
  delete r.wav;
  console.log(JSON.stringify(r, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v, 1));
  await browser.close();
  if (check) { const ok = r.truePeak_dBTP <= -18; console.log(`${ok ? 'ok   ' : 'FAIL '} renderOffline(5) true peak ${r.truePeak_dBTP.toFixed(2)} dBTP (limit -18)`); process.exit(ok ? 0 : 1); }
})();
