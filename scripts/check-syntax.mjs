#!/usr/bin/env node
// Pull every inline <script> out of index.html and run `node --check` on it.
// One syntax error in the inline script leaves the whole site blank.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const file = process.argv[2] || 'index.html';
const html = readFileSync(file, 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'bim-syntax-'));
let n = 0, bad = 0;
for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const attrs = m[1];
  if (/\bsrc\s*=/.test(attrs) || /type\s*=\s*["']?(application\/ld\+json|text\/template)/i.test(attrs)) continue;
  n++;
  const line = html.slice(0, m.index).split('\n').length;
  // Pad with blank lines so node's line numbers match index.html.
  const out = join(dir, `script${n}.${/type\s*=\s*["']?module/i.test(attrs) ? 'mjs' : 'js'}`);
  writeFileSync(out, '\n'.repeat(line - 1) + m[2]);
  try { execFileSync(process.execPath, ['--check', out], { stdio: 'pipe' }); console.log(`ok    inline script #${n} (index.html line ${line})`); }
  catch (e) { bad++; console.log(`FAIL  inline script #${n} (index.html line ${line})\n${String(e.stderr).replace(out, file)}`); }
}
if (!n) { console.log('FAIL  no inline <script> found'); process.exit(1); }
// Inline styles: only a few dynamic ones are allowed (design system: utilities instead of style="").
// Limit 7 until the sign-in markup drops its 4 static ones (then 3: the trip's dynamic opacity, fill and start opacity).
const STYLE_MAX = 7, styles = (html.match(/style="/g) || []).length;
if (styles > STYLE_MAX) { bad++; console.log(`FAIL  ${styles} inline style="" attributes (max ${STYLE_MAX}); use the utility classes`); }
else console.log(`ok    ${styles} inline style="" attributes (max ${STYLE_MAX})`);
process.exit(bad ? 1 : 0);
