#!/usr/bin/env node
// Makes the web-app icons in icons/: an orange mountain with a cream snow cap on pine green (Ian 2026-12-14 picked this over the ◆ on the near-black band colour). Dev only; output committed.
//   node scripts/build-icons.mjs
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const out = join(process.cwd(), 'icons'); mkdirSync(out, { recursive: true });
const BG = '#1E4D3A', ORANGE = '#FF5A1F', CREAM = '#FAF0DA';
// The mark in a 100-unit box: two peaks, 72 units wide, centred on (50, 53).
const PEAKS = 'M14 72 L40 34 L52 50 L60 40 L86 72Z', CAP = 'M40 34 L33 44 L37 47 L40 43 L44 48 L47 45Z';
// [file, size, mark width as a share of the icon (maskable keeps it inside the 80% safe circle), rounded corners]
const SET = [['icon-192.png', 192, .62, 0], ['icon-512.png', 512, .62, 0], ['icon-maskable-512.png', 512, .48, 0], ['apple-touch-icon.png', 180, .62, 0], ['favicon-32.png', 32, .8, 6]];
const b = await chromium.launch(); const p = await b.newPage();
for (const [f, n, k, r] of SET) {
  const data = await p.evaluate(([n, k, r, BG, ORANGE, CREAM, PEAKS, CAP]) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
    x.fillStyle = BG; x.beginPath(); x.roundRect(0, 0, n, n, r); x.fill();
    const s = n * k / 72; x.translate(n / 2 - 50 * s, n / 2 - 53 * s); x.scale(s, s);
    x.fillStyle = ORANGE; x.fill(new Path2D(PEAKS));
    if (n >= 64) { x.fillStyle = CREAM; x.fill(new Path2D(CAP)); }   // the snow cap is too small to read at 32 px
    return c.toDataURL('image/png').split(',')[1];
  }, [n, k, r, BG, ORANGE, CREAM, PEAKS, CAP]);
  writeFileSync(join(out, f), Buffer.from(data, 'base64')); console.log(`icons/${f} ${n}x${n}`);
}
await b.close();
