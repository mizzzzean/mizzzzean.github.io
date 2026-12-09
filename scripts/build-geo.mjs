#!/usr/bin/env node
// Build the place-search data in geo/ (dev only; the site just serves the output files).
// No dependencies; Node >= 20.
//
//   node scripts/build-geo.mjs <elsewhere>/data/destinations.json <elsewhere>/public/geo/map.json
//
// Census inputs, downloaded by hand into scripts/geo-sources/ (git-ignored):
//   sub-est2024.csv              https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv
//   Gaz_places_national.txt      https://www2.census.gov/geo/docs/maps-data/data/gazetteer/Gaz_places_national.zip   (2010; CDP populations)
//   2025_Gaz_zcta_national.txt   https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip
//
// Output (all committed):
//   geo/places.txt    Name|ST|lat|lng|popBucket(0-9)|ski(0/1), biggest first
//   geo/zip3.txt      zip3,lat,lng,placeIndex   (placeIndex = row in places.txt used as the label)
//   geo/us48.json     [{c:'WA', d:'M…Z'}] lower-48 state outlines, x = lng, y = -lat, 2 dp
//   geo/manifest.json sources (sha256), sizes, build date
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'scripts', 'geo-sources');
const OUT = join(root, 'geo');
const [destPath, mapPath] = process.argv.slice(2);
if (!destPath || !mapPath) { console.error('usage: node scripts/build-geo.mjs <destinations.json> <map.json>'); process.exit(1); }
const MIN_POP = 2500;

const read = p => readFileSync(p);
const sources = {
  destinations: destPath, map: mapPath,
  popest: join(SRC, 'sub-est2024.csv'), gaz2010: join(SRC, 'Gaz_places_national.txt'), zcta: join(SRC, '2025_Gaz_zcta_national.txt'),
};
const sha = p => createHash('sha256').update(read(p)).digest('hex');

// Populations: 2024 estimates for incorporated places, 2010 Gazetteer for CDPs (not in the estimates).
const pop = new Map();
for (const line of read(sources.popest).toString('latin1').split('\n').slice(1)) {
  const c = line.split(','); if (c[0] === '162') pop.set(c[1] + c[3], +c[c.length - 1]);
}
const pop10 = new Map();
for (const line of read(sources.gaz2010).toString('latin1').split('\n').slice(1)) {
  const c = line.split('\t'); if (c[1]) pop10.set(c[1], +c[6]);
}
const zcta = new Map(read(sources.zcta).toString('utf8').trim().split('\n').slice(1)
  .map(l => l.split('|')).map(c => [c[0], [+c[6], +c[7]]]));

// Elsewhere's US places. A few ids are legacy airport-style codes.
const LEGACY = { nyc: '3651000', sfo: '0667000', bos: '2507000', lax: '0644000' };
const dest = JSON.parse(read(sources.destinations).toString('utf8'));
let places = dest.filter(r => r[2] === 'United States' && r[4] === 'place').map(r => {
  const g = LEGACY[r[0]] || r[0].slice(3);
  return { n: r[1], s: r[3], a: r[5], o: r[6], p: pop.get(g) || pop10.get(g) || 0 };
});

// Points that are far from the town itself in Elsewhere's data (checked against the Census ZIP points
// and a map). Hand table, rounded to 2 dp.
const OVERRIDE = {
  'San Francisco|CA': [37.77, -122.42], 'Anchorage|AK': [61.22, -149.90], 'Yuma|AZ': [32.69, -114.63],
  'Corpus Christi|TX': [27.80, -97.40], 'Galveston|TX': [29.30, -94.80], 'New Orleans|LA': [29.95, -90.07],
  'Peoria|AZ': [33.58, -112.24], 'Avondale|AZ': [33.44, -112.35], 'Oxnard|CA': [34.20, -119.18], 'Pasco|WA': [46.24, -119.10],
};

// Ski towns that are not Census places, or are too small to pass MIN_POP; the point comes from their ZIP.
const SKI_TOWNS = [
  ['Killington', 'VT', '05751'], ['Stratton', 'VT', '05155'], ['Stowe', 'VT', '05672'], ['Olympic Valley', 'CA', '96146'],
  ['Girdwood', 'AK', '99587'], ['Big Sky', 'MT', '59716'], ['Teton Village', 'WY', '83025'], ['Snowbird', 'UT', '84092'],
  ['Keystone', 'CO', '80435'], ['Copper Mountain', 'CO', '80443'], ['Incline Village', 'NV', '89451'], ['North Conway', 'NH', '03860'],
  ['Snoqualmie Pass', 'WA', '98068'], ['Government Camp', 'OR', '97028'], ['Alta', 'UT', '84092'], ['Brighton', 'UT', '84121'],
  ['Taos Ski Valley', 'NM', '87525'], ['Kings Beach', 'CA', '96143'], ['Stateline', 'NV', '89449'],
];
// Places that get the ski boost in search (ski towns plus resort towns that are ordinary Census places).
const SKI = new Set([...SKI_TOWNS.map(([n, s]) => `${n}|${s}`),
  'Vail|CO', 'Breckenridge|CO', 'Aspen|CO', 'Snowmass Village|CO', 'Steamboat Springs|CO', 'Winter Park|CO', 'Telluride|CO',
  'Crested Butte|CO', 'Frisco|CO', 'Park City|UT', 'Truckee|CA', 'South Lake Tahoe|CA', 'Mammoth Lakes|CA', 'Big Bear Lake|CA',
  'Jackson|WY', 'Whitefish|MT', 'Sun Valley|ID', 'Ketchum|ID', 'Lake Placid|NY']);

// One row per name and state: keep the biggest (some states have two places with one name).
const byKey = new Map();
for (const p of places) { const k = `${p.n}|${p.s}`; const b = byKey.get(k); if (!b || p.p > b.p) byKey.set(k, p); }
places = [...byKey.values()];
const keep = places.filter(p => p.p >= MIN_POP || SKI.has(`${p.n}|${p.s}`));
for (const [n, s, zip] of SKI_TOWNS) {
  if (keep.some(p => p.n === n && p.s === s)) continue;
  const have = byKey.get(`${n}|${s}`); const z = zcta.get(zip);
  if (have) keep.push(have); else if (z) keep.push({ n, s, a: z[0], o: z[1], p: 0 });
  else throw new Error(`no ZIP point for ${n}, ${s} (${zip})`);
}
for (const p of keep) { const o = OVERRIDE[`${p.n}|${p.s}`]; if (o) [p.a, p.o] = o; }
for (const k of Object.keys(OVERRIDE)) if (!keep.some(p => `${p.n}|${p.s}` === k)) throw new Error(`OVERRIDE ${k} is not a kept place`);
keep.sort((x, y) => y.p - x.p || x.n.localeCompare(y.n) || x.s.localeCompare(y.s));
const bucket = n => n ? Math.min(9, Math.max(1, Math.floor(Math.log10(n) * 1.6))) : 0;
const placeRows = keep.map(p => `${p.n}|${p.s}|${p.a.toFixed(2)}|${p.o.toFixed(2)}|${bucket(p.p)}|${SKI.has(`${p.n}|${p.s}`) ? 1 : 0}`);

// ZIP3 point = mean of its ZCTA points. Label = the biggest kept place within 20 mi, else the nearest.
const mi = (a1, o1, a2, o2) => { const r = Math.PI / 180; return 3958.8 * Math.hypot((o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), (a2 - a1) * r); };
const z3 = new Map();
for (const [z, [a, o]] of zcta) { const k = z.slice(0, 3); const m = z3.get(k) || [0, 0, 0]; m[0] += a; m[1] += o; m[2]++; z3.set(k, m); }
const zipRows = [...z3].sort((x, y) => x[0].localeCompare(y[0])).map(([k, [sa, so, n]]) => {
  const a = sa / n, o = so / n; let near = -1, nd = 1e9, big = -1;
  keep.forEach((p, i) => { const d = mi(a, o, p.a, p.o); if (d < nd) { nd = d; near = i; } if (d <= 20 && big < 0) big = i; });   // keep is biggest-first
  return `${k},${a.toFixed(2)},${o.toFixed(2)},${big >= 0 ? big : near}`;
});

// Lower-48 outlines (plus DC), 2 dp, consecutive duplicate points dropped.
const map = JSON.parse(read(sources.map).toString('utf8'));
const ring = r => { let out = '', last = ''; const pts = [];
  for (const [x, y] of r) { const k = `${x.toFixed(2)} ${(-y).toFixed(2)}`; if (k !== last) { pts.push(k); last = k; } }
  if (pts.length < 3) return ''; out = 'M' + pts.join('L') + 'Z'; return out.replace(/(\.\d*?)0+(?=[ LZ])/g, '$1').replace(/\.(?=[ LZ])/g, '').replace(/ -/g, '-'); };
const us48 = map.states.filter(s => !['AK', 'HI'].includes(s.code)).map(s => {
  const polys = s.geometry.type === 'Polygon' ? [s.geometry.coordinates] : s.geometry.coordinates;
  return { c: s.code, d: polys.flatMap(p => p.map(ring)).filter(Boolean).join('') };
});

mkdirSync(OUT, { recursive: true });
const files = { 'places.txt': placeRows.join('\n') + '\n', 'zip3.txt': zipRows.join('\n') + '\n', 'us48.json': JSON.stringify(us48) };
for (const [f, body] of Object.entries(files)) writeFileSync(join(OUT, f), body);
const sizes = Object.fromEntries(Object.entries(files).map(([f, b]) => [f, { raw: Buffer.byteLength(b), gzip: gzipSync(b, { level: 9 }).length }]));
const manifest = {
  built: new Date().toISOString().slice(0, 10), builder: 'scripts/build-geo.mjs',
  sources: Object.fromEntries(Object.entries(sources).map(([k, p]) => [k, { file: p.split(/[\\/]/).pop(), sha256: sha(p) }])),
  urls: {
    popest: 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv',
    gaz2010: 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/Gaz_places_national.zip',
    zcta: 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip',
    destinations: 'Elsewhere data/destinations.json', map: 'Elsewhere public/geo/map.json',
  },
  counts: { places: placeRows.length, zip3: zipRows.length, states: us48.length }, sizes,
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
for (const [f, s] of Object.entries(sizes)) console.log(`geo/${f}: ${(s.raw / 1024).toFixed(1)} KB raw, ${(s.gzip / 1024).toFixed(1)} KB gzip`);
console.log(`${placeRows.length} places, ${zipRows.length} ZIP3 rows, ${us48.length} state outlines`);
