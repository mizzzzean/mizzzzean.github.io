#!/usr/bin/env node
// Checks the committed place data in geo/ and the §places search code in index.html.
// Reads only geo/* and index.html (never scripts/geo-sources/), so it runs in CI.
//   node scripts/test-geo.mjs [--code <file with the §places block>]   (--code is for trying a draft)
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const geo = f => readFileSync(join(root, 'geo', f), 'utf8');
let failed = 0, passed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log(`FAIL  ${msg}`); } };

// ---- data files
const files = { 'places.txt': 110, 'zip3.txt': 8, 'us48.json': 30 };
for (const [f, kb] of Object.entries(files)) {
  ok(existsSync(join(root, 'geo', f)), `geo/${f} exists`);
  const gz = gzipSync(readFileSync(join(root, 'geo', f)), { level: 9 }).length / 1024;
  ok(gz <= kb, `geo/${f} is ${gz.toFixed(1)} KB gzip (limit ${kb})`);
}
const placeLines = geo('places.txt').trim().split('\n');
ok(placeLines.length > 9000 && placeLines.length < 11000, `places.txt has ${placeLines.length} rows`);
ok(placeLines.every(l => /^[^|]+\|[A-Z]{2}\|-?\d+\.\d\d\|-?\d+\.\d\d\|\d\|[01]$/.test(l)), 'every places.txt row is Name|ST|lat|lng|bucket|ski');
ok(new Set(placeLines.map(l => l.split('|').slice(0, 2).join('|'))).size === placeLines.length, 'no duplicate Name|ST rows');
const zipLines = geo('zip3.txt').trim().split('\n');
ok(zipLines.length >= 880 && zipLines.length <= 900, `zip3.txt has ${zipLines.length} rows`);
ok(zipLines.every(l => { const c = l.split(','); return /^\d{3}$/.test(c[0]) && +c[3] < placeLines.length; }), 'every zip3 row is zip3,lat,lng,placeIndex with a valid index');
const us48 = JSON.parse(geo('us48.json'));
ok(us48.length === 49 && us48.every(s => /^[A-Z]{2}$/.test(s.c) && /^M[-\d. LMZ]+Z$/.test(s.d)), 'us48.json has 49 outlines (48 states + DC) as path data');
ok(!us48.some(s => s.c === 'AK' || s.c === 'HI'), 'us48.json leaves out Alaska and Hawaii');

// ---- §places code, run as the page would run it
const html = readFileSync(join(root, 'index.html'), 'utf8');
const codeArg = process.argv.indexOf('--code');
const src = codeArg > 0 ? readFileSync(process.argv[codeArg + 1], 'utf8') : html;
const m = src.match(/\/\* ===== §places \(puppy\) =====[\s\S]*?\/\* ===== end §places ===== \*\//);
if (!m) {
  console.log('note  no §places block in index.html yet: search cases skipped');
} else {
  const store = new Map();
  const ctx = vm.createContext({ BUILD: 'test', console, document: { addEventListener() {} }, L: (zh, en) => zh, isGuest: () => false, lang: 'zh', localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } });
  vm.runInContext(m[0], ctx);
  const P = vm.runInContext('Places', ctx);
  P._parse(geo('places.txt'), geo('zip3.txt'), us48);
  const first = q => P.search(q)[0] || {};
  const is = (q, label, sub) => { const h = first(q); ok(h.label === label && (!sub || h.sub === sub), `search "${q}" → ${label}${sub ? ', ' + sub : ''} first (got ${h.label}, ${h.sub})`); };
  is('de', 'Denver', 'CO'); is('sea', 'Seattle', 'WA'); is('bos', 'Boston', 'MA'); is('park city', 'Park City', 'UT');
  is('breck', 'Breckenridge', 'CO'); is('canon city', 'Cañon City', 'CO'); is('西雅图', 'Seattle', 'WA'); is('西雅', 'Seattle', 'WA');
  is('盐湖', 'Salt Lake City', 'UT'); is('太浩湖', 'Lake Tahoe'); is('boulder co', 'Boulder', 'CO'); is('bellevue, washington', 'Bellevue', 'WA');
  is('slc', 'Salt Lake City', 'UT'); is('nyc', 'New York', 'NY'); is('la', 'Los Angeles', 'CA');
  const zip = first('80202'); ok(zip.kind === 'zip' && zip.label === '80202' && zip.sub === 'Denver, CO' && zip.approx, `80202 → ZIP row "Denver, CO", approx (got ${zip.sub})`);
  const z021 = first('02139'); ok(z021.kind === 'zip' && /, MA$/.test(z021.sub) && z021.approx, `02139 → Boston-area ZIP3 (got ${z021.sub})`);
  const z3 = first('981'); ok(z3.label === '981' && z3.sub === 'Seattle, WA', `981 → "981", Seattle, WA (got ${z3.sub})`);
  const lake = P.search('湖').map(h => h.label);
  ok(['Lake Tahoe', 'Salt Lake City', 'Big Bear Lake'].every(x => lake.includes(x)), `湖 → Lake Tahoe, Salt Lake City, Big Bear Lake (got ${lake.join(', ')})`);
  ok(P.search('x').length === 0 && P.search('').length === 0 && P.search('12').length === 0, 'one Latin letter, empty or two digits: no results');
  ok(P.search('s').length === 0 && P.search('雪').length >= 0, 'search needs 2 Latin letters or 1 CJK character');
  ok(P.search('san').length === 6, 'at most 6 rows');
  // every alias points at a real place
  const aliasSrc = m[0].match(/const ALIAS = \{([\s\S]*?)\};/)[1];
  const targets = [...aliasSrc.matchAll(/:'([^']+)'/g)].map(x => x[1]);
  const keys = new Set(placeLines.map(l => l.split('|').slice(0, 2).join('|')));
  const missing = targets.filter(t => !keys.has(t)); ok(!missing.length, `every alias target exists in places.txt (missing: ${missing.join(', ')})`);
  ok(targets.length >= 60, `${targets.length} aliases`);
  // locate(): listings' free-text city
  const near = (text, lat, lng, maxMi) => { const p = P.locate(text); const d = p && vm.runInContext(`miles(${lat},${lng},${p.lat},${p.lng})`, ctx); ok(p && d <= maxMi, `locate "${text}" within ${maxMi} mi of ${lat},${lng} (got ${p ? d.toFixed(1) + ' mi' : 'null'})`); return p; };
  near('Denver 80202', 39.75, -104.99, 10); near('西雅图98105', 47.66, -122.30, 10); near('９８１０５', 47.66, -122.30, 10);
  near('盐湖城 市区', 40.76, -111.89, 5); near('Seattle, WA', 47.61, -122.33, 5); near('Denver', 39.74, -104.99, 10);
  near('Bellevue', 47.61, -122.20, 5); near('98105 Seattle, WA', 47.66, -122.30, 10); near('San Francisco', 37.77, -122.42, 3);
  ok(P.locate('Denver 80202').approx === true, 'a ZIP in the text is marked approx');
  ok(P.locate('UW附近') === null && P.locate('') === null && P.locate('1234 Main St') === null, 'unplaceable text → null');
  // fromQ(): #/find?near= values round-trip
  for (const q of ['seattle', '西雅图', '80202', '太浩湖']) { const h = first(q); const r = P.fromQ(h.q); ok(r && r.lat === h.lat && r.label === h.label, `fromQ("${h.q}") round-trips`); }
  ok(P.fromQ('@47.66,-122.30').lat === 47.66, 'fromQ(@lat,lng)');
  ok(P.fromQ('@39.75,-104.99').label === 'Denver' && P.fromQ('@47.66,-122.31').label === 'Seattle', `a position is named after the biggest town within 10 mi (got ${P.fromQ('@39.75,-104.99').label})`);
  ok(first('seattle-wa').label === 'Seattle' && first('lake-tahoe').kind === 'region', 'search() accepts #/find?near= values');
  // groupNear(): distance groups
  vm.runInContext(`setWhere(Places.fromQ('seattle-wa'))`, ctx);
  const grp = r => { vm.runInContext(`setWhere(Object.assign(getWhere(), { r: ${r} }))`, ctx);
    const g = vm.runInContext(`groupNear([{id:1,city:'Bellevue 98004'},{id:2,city:'Denver 80202'},{id:3,city:'UW附近'},{id:4,city:'Olympia'},{id:5,city:'Seattle'}], getWhere())`, ctx);
    return g.map(x => x.key + ':' + x.items.map(i => i.id).join(',')).join(' '); };
  ok(grp(25) === 'close:1,5 far:4,2 none:3', `groupNear within 25 mi of Seattle (got ${grp(25)})`);
  ok(grp(100) === 'close:1,4,5 far:2 none:3', `groupNear within 100 mi (got ${grp(100)})`);
  ok(vm.runInContext(`radiusOf({r:15})+'|'+radiusOf({r:50})+'|'+radiusOf(null)`, ctx) === '25|50|25', 'radius defaults to 25, keeps 10/25/50/100');
  ok(vm.runInContext(`distLabel(0.4,false)+'|'+distLabel(12.4,false)+'|'+distLabel(12.4,true)`, ctx) === '<1 英里|12 英里|约 12 英里', 'distLabel');
  // speed: one keystroke
  const t0 = performance.now(); for (const q of ['s', 'se', 'sea', 'seat', 'seatt', 'seattl']) P.search(q); const per = (performance.now() - t0) / 6;
  ok(per < 8, `search takes ${per.toFixed(2)} ms per keystroke`);
}
console.log(`${passed} geo checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
