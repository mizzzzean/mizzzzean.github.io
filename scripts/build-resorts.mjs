#!/usr/bin/env node
// Build geo/resorts.json: about 220 US ski resorts (dev only; the site serves the output file).
// No dependencies; Node >= 20.
//
//   node scripts/build-resorts.mjs            uses the cached downloads in scripts/geo-sources/ (git-ignored), fetching what is missing
//   node scripts/build-resorts.mjs --fetch    downloads them again
//
// Sources (public):
//   Wikipedia "List of ski areas and resorts in the United States": the per-state lists and the location maps (label, lat, lon)
//   the linked Wikipedia articles: primary coordinates and article length (length = how well known, for choosing)
//   Wikidata P625 for articles without coordinates on Wikipedia
// Chinese names are a hand table below (well-known resorts only; others show the English name).
//
// Output geo/resorts.json: [{n, z?, s, a, o, k?}] n = English name, z = Chinese name, s = state code, a/o = lat/lng (3 dp),
// k = other names to search by (the article title when it differs). Biggest first.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'scripts', 'geo-sources');
const FETCH = process.argv.includes('--fetch');
const UA = { 'User-Agent': 'bim-geo-build/1.0 (dev script)' };
const LIST = 'List_of_ski_areas_and_resorts_in_the_United_States';
const TARGET = 220, PER_STATE = 2;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(host, params){
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let k = 0; k < 6; k++) {
    const r = await fetch(url, { headers: UA });
    if (r.status === 429) { await sleep(10000 * (k + 1)); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r.json();
  }
  throw new Error('rate limited: ' + url);
}
async function cached(file, make){
  const p = join(SRC, file);
  if (!FETCH && existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  const v = await make(); writeFileSync(p, JSON.stringify(v)); return v;
}

const STATES = { Alabama:'AL', Alaska:'AK', Arizona:'AZ', California:'CA', Colorado:'CO', Connecticut:'CT', Idaho:'ID', Illinois:'IL', Indiana:'IN', Iowa:'IA',
  Maine:'ME', Maryland:'MD', Massachusetts:'MA', Michigan:'MI', Minnesota:'MN', Missouri:'MO', Montana:'MT', Nevada:'NV', 'New Hampshire':'NH', 'New Jersey':'NJ',
  'New Mexico':'NM', 'New York':'NY', 'North Carolina':'NC', 'North Dakota':'ND', Ohio:'OH', Oregon:'OR', Pennsylvania:'PA', 'Rhode Island':'RI', 'South Dakota':'SD',
  Tennessee:'TN', Texas:'TX', Utah:'UT', Vermont:'VT', Virginia:'VA', Washington:'WA', 'West Virginia':'WV', Wisconsin:'WI', Wyoming:'WY' };

// Chinese names for well-known resorts (matched on the cleaned English name). Common usage in Chinese ski media.
const ZH = {
  'Vail': '范尔', 'Park City': '帕克城', 'Crystal Mountain': '水晶山', 'Stevens Pass': '史蒂文斯山口', 'Breckenridge': '布雷肯里奇',
  'Keystone': '基斯通', 'Aspen Mountain': '阿斯本山', 'Aspen Highlands': '阿斯本高地', 'Snowmass': '斯诺马斯', 'Buttermilk': '黄油牛奶山',
  'Steamboat': '斯廷博特', 'Telluride': '特柳赖德', 'Winter Park': '冬季公园', 'Copper Mountain': '铜山', 'Beaver Creek': '比弗溪',
  'Arapahoe Basin': '阿拉帕霍盆地', 'Loveland': '拉夫兰', 'Crested Butte': '克雷斯特德比尤特', 'Eldora': '埃尔多拉', 'Wolf Creek': '狼溪',
  'Jackson Hole': '杰克逊霍尔', 'Grand Targhee': '大塔基', 'Big Sky': '大天空', 'Whitefish Mountain': '白鱼山', 'Bridger Bowl': '布里杰碗',
  'Sun Valley': '太阳谷', 'Schweitzer': '施韦策山', 'Bogus Basin': '博格斯盆地', 'Mammoth Mountain': '猛犸山', 'June Mountain': '六月山',
  'Palisades Tahoe': '帕利塞兹太浩', 'Heavenly': '天堂', 'Northstar': '北极星', 'Kirkwood': '柯克伍德', 'Sugar Bowl': '糖碗',
  'Sierra-at-Tahoe': '塞拉太浩', 'Bear Mountain': '熊山', 'Snow Summit': '雪峰', 'Mount Rose': '玫瑰山', 'Diamond Peak': '钻石峰',
  'Alta': '阿尔塔', 'Snowbird': '雪鸟', 'Deer Valley': '鹿谷', 'Brighton': '布赖顿', 'Solitude': '索利图德', 'Snowbasin': '雪盆',
  'Powder Mountain': '粉雪山', 'Sundance': '圣丹斯', 'Brian Head': '布赖恩黑德', 'Killington': '基灵顿', 'Stowe': '斯托', 'Sugarbush': '糖丛',
  'Okemo': '奥克莫', 'Stratton': '斯特拉顿', 'Jay Peak': '杰峰', 'Mount Snow': '雪山', 'Smugglers\' Notch': '走私者峡谷', 'Sunday River': '星期日河',
  'Sugarloaf': '糖面包山', 'Loon Mountain': '潜鸟山', 'Bretton Woods': '布雷顿森林', 'Cannon Mountain': '加农山', 'Waterville Valley': '沃特维尔谷',
  'Whiteface Mountain': '白面山', 'Gore Mountain': '戈尔山', 'Hunter Mountain': '亨特山', 'Mount Bachelor': '巴彻勒山', 'Mt. Bachelor': '巴彻勒山',
  'Mount Hood Meadows': '胡德山草甸', 'Mt. Hood Meadows': '胡德山草甸', 'Timberline Lodge': '林线小屋', 'The Summit at Snoqualmie': '斯诺夸尔米峰',
  'Mount Baker': '贝克山', 'Mt. Baker': '贝克山', 'Mission Ridge': '使命岭', 'White Pass': '白山口', 'Alyeska': '阿利耶斯卡', 'Taos': '陶斯',
  'Arizona Snowbowl': '亚利桑那雪碗', 'Snowshoe': '雪鞋山', 'Seven Springs': '七泉', 'Boyne Mountain': '博因山', 'Camelback': '驼背山',
  'Blue Mountain': '蓝山', 'Lutsen Mountains': '卢特森山', 'Ski Santa Fe': '圣菲', 'Purgatory': '炼狱山', 'Monarch': '君主山',
};

const zhOf = n => ZH[n] || ZH[n.replace(/ (?:Mountain|Ski Valley|California)$/, '')] || '';   // 'Park City Mountain' → 'Park City'

// ---- download (cached) ----
const listText = (await cached('resorts-list.json', async () => (await api('en.wikipedia.org', { action: 'parse', page: LIST, prop: 'wikitext' })).parse.wikitext));

// ---- parse the list: per state, map points and linked articles ----
const strip = t => t.replace(/\{\{abbr\|\d+\|(.*?)\}\}/g, '$1').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').trim();
const pts = [], links = [];
for (const sec of listText.split(/\n(?====[^=])/)) {
  const m = sec.match(/^===\s*([^=]+?)\s*===/); if (!m || !STATES[m[1]]) continue;
  const st = STATES[m[1]];
  for (const e of sec.matchAll(/\{\{Location map~([\s\S]*?)\n\s*\}\}/g)) {
    const b = e[1], lab = (b.match(/label\s*=\s*(.*)/) || [])[1], la = b.match(/lat_deg\s*=\s*([-\d.]+)/), lo = b.match(/lon_deg\s*=\s*([-\d.]+)/);
    if (lab && la && lo) pts.push({ st, label: strip(lab), lat: +la[1], lng: +lo[1] });
  }
  for (const l of sec.matchAll(/^\*+\s*\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/gm)) links.push({ st, title: l[1].trim(), label: strip(l[2] || l[1]) });
}

// ---- articles: coordinates, length, wikidata id ----
const titles = [...new Set(links.map(l => l.title))].sort();
const art = await cached('resorts-articles.json', async () => {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const b = titles.slice(i, i + 50);
    const r = (await api('en.wikipedia.org', { action: 'query', titles: b.join('|'), prop: 'coordinates|info|pageprops', colimit: 'max', redirects: '1' })).query;
    const norm = Object.fromEntries((r.normalized || []).map(x => [x.from, x.to])), red = Object.fromEntries((r.redirects || []).map(x => [x.from, x.to]));
    const pages = Object.fromEntries(r.pages.map(p => [p.title, p]));
    for (const t of b) { let tt = norm[t] || t; tt = red[tt] || tt; const p = pages[tt] || {}; const c = (p.coordinates || [])[0];
      out[t] = { title: tt, len: p.missing ? 0 : p.length || 0, lat: c ? c.lat : null, lng: c ? c.lon : null, wd: (p.pageprops || {}).wikibase_item || null }; }
    await sleep(3000);
  }
  return out;
});
const wd = await cached('resorts-wikidata.json', async () => {
  const need = [...new Set(Object.values(art).filter(a => a.wd && a.lat == null).map(a => a.wd))].sort(), out = {};
  for (let i = 0; i < need.length; i += 50) {
    const r = await api('www.wikidata.org', { action: 'wbgetentities', ids: need.slice(i, i + 50).join('|'), props: 'claims' });
    for (const [q, e] of Object.entries(r.entities)) { const v = e.claims?.P625?.[0]?.mainsnak?.datavalue?.value; if (v) out[q] = [v.latitude, v.longitude]; }
    await sleep(2000);
  }
  return out;
});

// ---- merge ----
const mi = (a1, o1, a2, o2) => { const r = Math.PI / 180; return 3958.8 * Math.hypot((o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), (a2 - a1) * r); };
const words = s => s.toLowerCase().replace(/&/g, ' ').replace(/\b(ski|area|resort|resorts|and|the|mountain|mt|mount|basin|bowl|at|of|snow)\b|[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
const same = (a, b) => { const x = words(a), y = words(b); if (!x.length || !y.length) return false; const sx = new Set(x), sy = new Set(y);
  return x.every(w => sy.has(w)) || y.every(w => sx.has(w)); };
const clean = n => n.replace(/\s*\((?:ski (?:area|resort)|resort)\)$/i, '').replace(/\s+(?:Ski Area|Ski Resort|Mountain Resort|Resort|ski area)$/i, (m) => / Mountain Resort$/i.test(m) ? ' Mountain' : '').trim();
const used = new Set(); const rows = [];
for (const l of links) {
  const a = art[l.title] || {}; const p = pts.find(p => p.st === l.st && (same(p.label, l.label) || same(p.label, l.title) || (a.title && same(p.label, a.title))));
  if (p) used.add(p);
  let lat = a.lat, lng = a.lng, src = 'article';
  if (lat == null && a.wd && wd[a.wd]) [lat, lng, src] = [...wd[a.wd], 'wikidata'];
  if (p && (lat == null || mi(lat, lng, p.lat, p.lng) > 15)) [lat, lng, src] = [p.lat, p.lng, 'map'];   // the state's own map wins when they disagree
  if (lat == null) continue;
  rows.push({ n: clean(l.label), title: a.title, s: l.st, a: lat, o: lng, len: a.len || 0, src });
}
for (const p of pts) if (!used.has(p)) rows.push({ n: clean(p.label), s: p.st, a: p.lat, o: p.lng, len: 0, src: 'map' });

// sanity: the point must be near a place of its own state (geo/places.txt), else it is dropped
const places = readFileSync(join(root, 'geo', 'places.txt'), 'utf8').trim().split('\n').map(l => l.split('|')).map(c => ({ s: c[1], a: +c[2], o: +c[3] }));
const okState = r => places.some(p => p.s === r.s && mi(r.a, r.o, p.a, p.o) < 60) || ['AK'].includes(r.s);
const dropped = rows.filter(r => !okState(r)); if (dropped.length) console.warn('dropped (far from its state):', dropped.map(r => `${r.n} ${r.s}`).join(', '));
const good = rows.filter(okState);
// one row per name and state (the list sometimes has an entry and a map label for the same hill)
const byKey = new Map(); for (const r of good) { const k = r.n.toLowerCase() + '|' + r.s; const b = byKey.get(k); if (!b || r.len > b.len) byKey.set(k, r); }
const all = [...byKey.values()].sort((x, y) => y.len - x.len || x.n.localeCompare(y.n));

// choose: the TARGET best known, every well-known one with a Chinese name, and at least PER_STATE per state
const pick = new Set(all.slice(0, TARGET));
for (const r of all) if (zhOf(r.n)) pick.add(r);
const perState = {}; for (const r of all) { perState[r.s] = perState[r.s] || []; perState[r.s].push(r); }
for (const list of Object.values(perState)) list.slice(0, PER_STATE).forEach(r => pick.add(r));
const out = all.filter(r => pick.has(r)).map(r => {
  const o = { n: r.n }; if (zhOf(r.n)) o.z = zhOf(r.n); o.s = r.s; o.a = +r.a.toFixed(3); o.o = +r.o.toFixed(3);
  const alt = r.title && clean(r.title.replace(/, [A-Z][a-z]+(?: [A-Z][a-z]+)?$/, ''));   // 'Taos Ski Valley, New Mexico' → 'Taos Ski Valley'
  if (alt && alt !== r.n && !/^List of/.test(alt)) o.k = [alt];
  return o;
});
const missingZh = Object.keys(ZH).filter(n => !out.some(r => zhOf(r.n) === ZH[n]));
if (missingZh.length) console.warn('Chinese names not used (no such resort in the list):', missingZh.join(', '));
writeFileSync(join(root, 'geo', 'resorts.json'), JSON.stringify(out));
console.log(`geo/resorts.json: ${out.length} resorts, ${out.filter(r => r.z).length} with Chinese names, ${new Set(out.map(r => r.s)).size} states, ${(JSON.stringify(out).length / 1024).toFixed(1)} KB`);
