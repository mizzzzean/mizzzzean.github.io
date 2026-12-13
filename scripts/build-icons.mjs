#!/usr/bin/env node
// Makes the web-app icons in icons/ from the brand mark (the orange ◆ on the dark band colour). Dev only; output committed.
//   node scripts/build-icons.mjs
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const out = join(process.cwd(), 'icons'); mkdirSync(out, { recursive: true });
const BAND = '#0F2A20', ORANGE = '#FF5A1F';
// [file, size, diamond size as a share of the icon (maskable keeps it inside the 80% safe circle), rounded corners]
const SET = [['icon-192.png', 192, .44, 0], ['icon-512.png', 512, .44, 0], ['icon-maskable-512.png', 512, .34, 0], ['apple-touch-icon.png', 180, .44, 0], ['favicon-32.png', 32, .56, 6]];
const b = await chromium.launch(); const p = await b.newPage();
for (const [f, n, k, r] of SET) {
  const data = await p.evaluate(([n, k, r, BAND, ORANGE]) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
    x.fillStyle = BAND; x.beginPath(); x.roundRect(0, 0, n, n, r); x.fill();
    const d = n * k / Math.SQRT2;   // the side of the square that becomes the ◆
    x.save(); x.translate(n / 2, n / 2); x.rotate(Math.PI / 4); x.fillStyle = ORANGE; x.fillRect(-d / 2, -d / 2, d, d); x.restore();
    return c.toDataURL('image/png').split(',')[1];
  }, [n, k, r, BAND, ORANGE]);
  writeFileSync(join(out, f), Buffer.from(data, 'base64')); console.log(`icons/${f} ${n}x${n}`);
}
await b.close();
