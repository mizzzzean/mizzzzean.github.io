#!/usr/bin/env node
// Check every inline <script> in index.html and every .js file under src/ with `node --check`.
// One syntax error leaves the whole site blank.
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, existsSync } from 'node:fs';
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
  const out = join(dir, `script${n}.${/type\s*=\s*["']?module/i.test(attrs) ? 'mjs' : 'js'}`);
  writeFileSync(out, '\n'.repeat(line - 1) + m[2]);
  try { execFileSync(process.execPath, ['--check', out], { stdio: 'pipe' }); console.log(`ok    inline script #${n} (${file} line ${line})`); }
  catch (e) { bad++; console.log(`FAIL  inline script #${n} (${file} line ${line})\n${String(e.stderr).replace(out, file)}`); }
}

function walkJs(d) {
  const out = [];
  if (!existsSync(d)) return out;
  for (const ent of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, ent.name);
    if (ent.isDirectory()) out.push(...walkJs(p));
    else if (ent.name.endsWith('.js') || ent.name.endsWith('.mjs')) out.push(p);
  }
  return out.sort();
}

const srcFiles = walkJs('src');
let allSource = html;
for (const sf of srcFiles) {
  n++;
  allSource += '\n' + readFileSync(sf, 'utf8');
  try { execFileSync(process.execPath, ['--check', sf], { stdio: 'pipe' }); console.log(`ok    ${sf}`); }
  catch (e) { bad++; console.log(`FAIL  ${sf}\n${String(e.stderr)}`); }
}

if (!n) { console.log('FAIL  no scripts found'); process.exit(1); }
// Inline styles: only a few dynamic ones are allowed (design system: utilities instead of style="").
// The 3 allowed are the trip's dynamic opacity, fill and start opacity.
const STYLE_MAX = 3, styles = (allSource.match(/style="/g) || []).length;
if (styles > STYLE_MAX) { bad++; console.log(`FAIL  ${styles} inline style="" attributes (max ${STYLE_MAX}); use the utility classes`); }
else console.log(`ok    ${styles} inline style="" attributes (max ${STYLE_MAX})`);
process.exit(bad ? 1 : 0);
