/* ===== §places (puppy) ===== 地点搜索：geo/ 里的美国城市和邮编，scripts/build-geo.mjs 生成 */
// Place search for the landing box, the post form and the profile; distances for the find list.
// Data: geo/places.txt, geo/zip3.txt, geo/us48.json (built by scripts/build-geo.mjs, US only).
const Places = (() => {
  let rows = null, byKey = null, zip3 = null, us48 = null, loading = null;
  const located = new Map();
  const norm = s => String(s ?? '').normalize('NFKC').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[.'’]/g, '').replace(/[,，]/g, ' ').replace(/\s+/g, ' ').trim();
  const hasCJK = s => /[㐀-鿿]/.test(s);
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ST = { alabama:'AL', alaska:'AK', arizona:'AZ', arkansas:'AR', california:'CA', colorado:'CO', connecticut:'CT', delaware:'DE',
    florida:'FL', georgia:'GA', hawaii:'HI', idaho:'ID', illinois:'IL', indiana:'IN', iowa:'IA', kansas:'KS', kentucky:'KY', louisiana:'LA',
    maine:'ME', maryland:'MD', massachusetts:'MA', michigan:'MI', minnesota:'MN', mississippi:'MS', missouri:'MO', montana:'MT',
    nebraska:'NE', nevada:'NV', 'new hampshire':'NH', 'new jersey':'NJ', 'new mexico':'NM', 'new york':'NY', 'north carolina':'NC',
    'north dakota':'ND', ohio:'OH', oklahoma:'OK', oregon:'OR', pennsylvania:'PA', 'rhode island':'RI', 'south carolina':'SC',
    'south dakota':'SD', tennessee:'TN', texas:'TX', utah:'UT', vermont:'VT', virginia:'VA', washington:'WA', 'west virginia':'WV',
    wisconsin:'WI', wyoming:'WY', 'district of columbia':'DC' };
  const STATES = new Set(Object.values(ST));
  // Chinese names (and a few English short forms) → "Name|ST" in places.txt.
  const ALIAS = {
    '西雅图':'Seattle|WA', '贝尔维尤':'Bellevue|WA', '贝尔维':'Bellevue|WA', '雷德蒙德':'Redmond|WA', '柯克兰':'Kirkland|WA', '斯波坎':'Spokane|WA',
    '波特兰':'Portland|OR', '丹佛':'Denver|CO', '博尔德':'Boulder|CO', '科罗拉多泉':'Colorado Springs|CO', '韦尔':'Vail|CO', '范尔':'Vail|CO',
    '布雷肯里奇':'Breckenridge|CO', '阿斯彭':'Aspen|CO', '斯廷博特':'Steamboat Springs|CO', '盐湖城':'Salt Lake City|UT', '帕克城':'Park City|UT',
    '普罗沃':'Provo|UT', '奥格登':'Ogden|UT', '波士顿':'Boston|MA', '剑桥':'Cambridge|MA', '纽约':'New York|NY', '伊萨卡':'Ithaca|NY',
    '绮色佳':'Ithaca|NY', '普莱西德湖':'Lake Placid|NY', '费城':'Philadelphia|PA', '匹兹堡':'Pittsburgh|PA', '华盛顿特区':'Washington|DC',
    '华盛顿':'Washington|DC', '芝加哥':'Chicago|IL', '香槟':'Champaign|IL', '安娜堡':'Ann Arbor|MI', '麦迪逊':'Madison|WI',
    '明尼阿波利斯':'Minneapolis|MN', '旧金山':'San Francisco|CA', '三藩':'San Francisco|CA', '圣何塞':'San Jose|CA', '伯克利':'Berkeley|CA',
    '洛杉矶':'Los Angeles|CA', '尔湾':'Irvine|CA', '圣地亚哥':'San Diego|CA', '猛犸':'Mammoth Lakes|CA', '猛犸湖':'Mammoth Lakes|CA',
    '大熊湖':'Big Bear Lake|CA', '特拉基':'Truckee|CA', '南太浩湖':'South Lake Tahoe|CA', '里诺':'Reno|NV', '拉斯维加斯':'Las Vegas|NV',
    '杰克逊':'Jackson|WY', '杰克逊霍尔':'Jackson|WY', '博兹曼':'Bozeman|MT', '大天空':'Big Sky|MT', '太阳谷':'Sun Valley|ID', '斯托':'Stowe|VT',
    '基灵顿':'Killington|VT', '伯灵顿':'Burlington|VT', '安克雷奇':'Anchorage|AK', '檀香山':'Urban Honolulu|HI', '火奴鲁鲁':'Urban Honolulu|HI',
    honolulu:'Urban Honolulu|HI', slc:'Salt Lake City|UT', nyc:'New York|NY', sf:'San Francisco|CA', la:'Los Angeles|CA', dc:'Washington|DC',
    philly:'Philadelphia|PA', vegas:'Las Vegas|NV',
  };
  // Areas: English name, Chinese name, centre place, close radius (miles).
  const REGIONS = [['Lake Tahoe', '太浩湖', 'South Lake Tahoe|CA', 35], ['Summit County, CO', '夏峰县', 'Frisco|CO', 20],
    ['Wasatch', '瓦萨奇', 'Salt Lake City|UT', 40], ['Bay Area', '湾区', 'San Francisco|CA', 50],
    ['Puget Sound', '西雅图一带', 'Seattle|WA', 40], ['Front Range', '', 'Denver|CO', 50]];

  // §spots (helper 3)：街区和常见地点（Fremont, Ballard, University Village…），只给发布页的交接地点用；每个都有经纬度，算远近照样准
  let spots = [];
  function parseSpots(txt) { spots = String(txt || '').trim().split('\n').filter(Boolean).map(l => { const [n, zh, c, s, a, o, t] = l.split('|'); return { n, zh, c, s, a: +a, o: +o, t, k: norm(n), ck: norm(c) }; }); }
  const spotHit = r => ({ kind: 'spot', q: 'spot-' + slug(`${r.n} ${r.c} ${r.s}`), label: r.n, sub: r.c, st: r.s, lat: r.a, lng: r.o, approx: false });
  function parse(placesTxt, zip3Txt, us48Json) {
    rows = placesTxt.trim().split('\n').map(l => { const [n, s, a, o, p, k] = l.split('|'); return { n, s, a: +a, o: +o, p: +p, ski: k === '1', k: norm(n) }; });
    byKey = new Map(rows.map(r => [`${r.n}|${r.s}`, r]));
    zip3 = new Map(zip3Txt.trim().split('\n').map(l => { const [z, a, o, i] = l.split(','); return [z, { a: +a, o: +o, i: +i }]; }));
    us48 = us48Json;
  }
  function ready() {
    if (rows) return Promise.resolve();
    if (!loading) {
      const get = f => fetch(`geo/${f}?v=${BUILD}`).then(r => { if (!r.ok) throw new Error(`geo/${f} ${r.status}`); return f.endsWith('.json') ? r.json() : r.text(); });
      loading = Promise.all([get('places.txt'), get('zip3.txt'), get('us48.json'), get('spots.txt').catch(() => '')]).then(([p, z, u, sp]) => { parse(p, z, u); parseSpots(sp); })
        .catch(e => { loading = null; throw e; });
    }
    return loading;
  }

  const placeHit = r => ({ kind: 'place', q: slug(`${r.n} ${r.s}`), label: r.n, sub: r.s, lat: r.a, lng: r.o, approx: false });
  const regionHit = ([en, zh, key, radius]) => { const c = byKey.get(key); return { kind: 'region', q: slug(en.replace(/,.*/, '')), label: en, sub: zh, lat: c.a, lng: c.o, r: radius, approx: false }; };
  function zipHit(digits) {
    const z = zip3.get(digits.slice(0, 3)); if (!z) return null; const p = rows[z.i];
    return { kind: 'zip', q: digits.length === 5 ? digits : digits.slice(0, 3), label: digits.length === 5 ? digits : digits.slice(0, 3), sub: p ? `${p.n}, ${p.s}` : '', lat: z.a, lng: z.o, approx: true };
  }
  // Strength of a Chinese/alias match: 3 exact, 2 prefix, 1 substring, 0 none.
  const cjkHit = (name, q) => name === q ? 3 : name.startsWith(q) ? 2 : name.includes(q) ? 1 : 0;
  const searchable = q => { const t = q.trim(); return hasCJK(t) || /^\d{3,5}$/.test(t.replace(/\s/g, '')) || norm(t).replace(/[^a-z]/g, '').length >= 2; };

  function search(q, { limit = 6, spots: withSpots = false } = {}) {
    if (!rows) return [];
    const raw = String(q ?? '').normalize('NFKC').trim();
    if (/^(@|[a-z0-9]+(-[a-z0-9]+)+$)/.test(raw)) { const h = fromQ(raw); if (h) return [h]; }   // a #/find?near= value
    if (!searchable(raw)) return [];
    const digits = raw.replace(/\s/g, '');
    if (/^\d{3,5}$/.test(digits)) { const h = zipHit(digits); return h ? [h] : []; }
    const out = [], seen = new Set(); const add = h => { if (h && out.length < limit && !seen.has(h.q)) { seen.add(h.q); out.push(h); } };
    const nq = norm(raw);
    // Aliases and areas first: exact, then prefix, then substring; places before areas on a tie.
    const named = [];
    if (hasCJK(raw)) {
      for (const [k, v] of Object.entries(ALIAS)) { const s = hasCJK(k) ? cjkHit(k, raw) : 0; if (s && byKey.has(v)) named.push([s, 1, placeHit(byKey.get(v))]); }
      for (const g of REGIONS) { const s = g[1] ? cjkHit(g[1], raw) : 0; if (s) named.push([s, 0, regionHit(g)]); }
    } else {
      if (ALIAS[nq] && byKey.has(ALIAS[nq])) named.push([3, 1, placeHit(byKey.get(ALIAS[nq]))]);
      if (nq.length >= 3) for (const g of REGIONS) { const e = norm(g[0]); const s = e === nq ? 3 : e.startsWith(nq) ? 2 : 0; if (s) named.push([s, 0, regionHit(g)]); }
    }
    if (withSpots && hasCJK(raw)) for (const r of spots) { const sc = r.zh ? cjkHit(r.zh, raw) : 0; if (sc) named.push([sc, 2, spotHit(r)]); }
    named.sort((x, y) => y[0] - x[0] || y[1] - x[1]).forEach(([, , h]) => add(h));
    if (hasCJK(raw)) return out;
    // Place names. A trailing state ("boulder co", "bellevue, washington") narrows the list.
    let name = nq, st = null;
    for (const [full, code] of Object.entries(ST)) if (name.endsWith(' ' + full) && name.length > full.length + 2) { name = name.slice(0, -full.length - 1); st = code; break; }
    if (!st) { const m = name.match(/^(.*\S)\s+([a-z]{2})$/); if (m && STATES.has(m[2].toUpperCase()) && m[1].length >= 2) { name = m[1]; st = m[2].toUpperCase(); } }
    const scored = [];
    if (withSpots) for (const r of spots) {   // 街区 / 地点排在同名的小镇前面（Fremont 先出西雅图的那个）
      if (st && r.s !== st) continue;
      const s = r.k === name ? 300 : r.k.startsWith(name) ? 200 : r.k.includes(' ' + name) ? 100 : -1;
      if (s >= 0) scored.push([s + 90 - 0.1 * r.k.length, null, r]);
    }
    for (const r of rows) {
      if (st && r.s !== st) continue;
      const s = r.k === name ? 300 : r.k.startsWith(name) ? 200 : r.k.includes(' ' + name) ? 100 : -1;
      if (s >= 0) scored.push([s + 10 * r.p + (r.ski ? 60 : 0) - 0.1 * r.k.length, r]);
    }
    scored.sort((x, y) => y[0] - x[0]);
    for (const [, r, sp] of scored) { if (out.length >= limit) break; add(sp ? spotHit(sp) : placeHit(r)); }
    return out;
  }

  // A listing's free-text city → {lat, lng, approx} or null. Never biased toward the searcher.
  function locate(text) {
    if (!rows) return null;
    const key = String(text ?? ''); if (located.has(key)) return located.get(key);
    let hit = null;
    const t = key.normalize('NFKC');
    const z = t.match(/(?:^|\D)(\d{5})(?:-\d{4})?(?!\d)/);
    if (z) { const p = zip3.get(z[1].slice(0, 3)); if (p) hit = { lat: p.a, lng: p.o, approx: true }; }
    if (!hit) {
      const rest = t.replace(/\d+/g, ' ').trim();
      for (const [k, v] of Object.entries(ALIAS)) if (hasCJK(k) && rest.includes(k) && byKey.has(v)) { const r = byKey.get(v); hit = { lat: r.a, lng: r.o, approx: false }; break; }
      if (!hit && rest) {
        let name = norm(rest), st = null;
        const m = name.match(/^(.*\S)\s+([a-z]{2})$/); if (m && STATES.has(m[2].toUpperCase())) { name = m[1]; st = m[2].toUpperCase(); }
        else for (const [full, code] of Object.entries(ST)) if (name.endsWith(' ' + full)) { name = name.slice(0, -full.length - 1); st = code; break; }
        let best = null, bs = -1;
        for (const r of rows) if (r.k === name && (!st || r.s === st)) { const s = r.p + (r.ski ? 6 : 0); if (s > bs) { bs = s; best = r; } }
        if (best) hit = { lat: best.a, lng: best.o, approx: false };
      }
    }
    if (!hit && spots.length) {   // §spots (helper 3)：「Fremont · Seattle, WA」或者只写「University Village」
      const i = key.lastIndexOf(' · '), name = norm(i > 0 ? key.slice(0, i) : key), city = i > 0 ? norm(key.slice(i + 3)) : '';
      const m = spots.filter(r => r.k === name && (!city || city.startsWith(r.ck)));
      if (m.length === 1 || (m.length && city)) hit = { lat: m[0].a, lng: m[0].o, approx: false };
    }
    if (!hit) { const m = key.match(/[（(]([^（）()]+)[）)]\s*$/); if (m && m.index > 0) hit = locate(m[1]); }   // §post form (helper 3)：自己写的地点（附近的城市）
    located.set(key, hit); return hit;
  }
  // A #/find?near= value → the same object search() returns, or null.
  function fromQ(q) {
    if (!rows || !q) return null; q = String(q);
    const at = q.match(/^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
    if (at) return { kind: 'here', q, label: nearestName(+at[1], +at[2]), sub: '', lat: +at[1], lng: +at[2], approx: false };
    if (/^\d{3,5}$/.test(q)) return zipHit(q);
    const g = REGIONS.find(g => slug(g[0].replace(/,.*/, '')) === q); if (g) return regionHit(g);
    const r = rows.find(r => slug(`${r.n} ${r.s}`) === q); return r ? placeHit(r) : null;
  }
  // The biggest town within 10 miles of a position (else the nearest town), for 「Denver 附近」
  const nearestRow = (lat, lng) => { let b = null, bd = 1e9, big = null; for (const r of rows || []) { if (r.p < 6) continue; const d = miles(lat, lng, r.a, r.o); if (d < bd) { bd = d; b = r; } if (d <= 10 && (!big || r.p > big.p)) big = r; } return big || b; };
  const nearestName = (lat, lng) => { const r = nearestRow(lat, lng); return r ? r.n : ''; };
  const nearestHit = (lat, lng) => { const r = nearestRow(lat, lng); return r ? placeHit(r) : null; };
  const nearestSpot = (lat, lng, max = 1.5) => { let b = null, bd = max; for (const r of spots) { if (r.t !== 'n') continue; const d = miles(lat, lng, r.a, r.o); if (d < bd) { bd = d; b = r; } } return b ? spotHit(b) : null; };   // §spots：离你 1.5 英里内的街区   // §post form (helper 3): the town a position belongs to, as a pickable place
  // Chinese name for a place when there is an alias (西雅图 for Seattle, WA), else ''
  const zhName = (name, st) => { for (const [k, v] of Object.entries(ALIAS)) if (hasCJK(k) && v === `${name}|${st}`) return k; return ''; };
  return { ready, isReady: () => !!rows, search, locate, spotCount: () => spots.length, fromQ, zhName, zip3: z => zip3 && zip3.get(String(z)) || null, us48: () => us48, nearestName, nearestHit, nearestSpot, _parse: parse };
})();

const miles = (a1, o1, a2, o2) => { const r = Math.PI / 180, x = (o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r; return 3958.8 * Math.hypot(x, y); };
const RADII = [1, 5, 10, 25, 50, 100];   // 方圆 N 英里 (default 25); 1 和 5 给没车、走路或坐车去取的人
const radiusOf = w => w && RADII.includes(w.r) ? w.r : 25;
function getWhere(){ try { const w = JSON.parse(localStorage.getItem('bim_where')); return w && typeof w.lat === 'number' && typeof w.lng === 'number' ? Object.assign(w, { r: radiusOf(w) }) : null; } catch { return null; } }
function setWhere(w){ try { w ? localStorage.setItem('bim_where', JSON.stringify({ q: w.q, kind: w.kind, label: w.label, sub: w.sub || '', lat: w.lat, lng: w.lng, r: RADII.includes(w.r) ? w.r : (getWhere() || {}).q === w.q ? radiusOf(getWhere()) : 25, approx: !!w.approx })) : localStorage.removeItem('bim_where'); } catch {} }
// "12 英里" / "约 12 英里" / "<1 英里"
function distLabel(mi, approx){
  if (mi == null) return '';
  if (mi < 1) return L('<1 英里', '<1 mi');
  const n = Math.round(mi);
  return approx ? L(`约 ${n} 英里`, `about ${n} mi`) : L(`${n} 英里`, `${n} mi`);
}
// Listings → groups by distance from w. Guests with the area column use its ZIP3 point.
function groupNear(list, w){
  if (!w || !Places.isReady() || (isGuest() && !list.some(l => l.area))) return [{ key: 'all', title: '', items: list }];
  const close = radiusOf(w);
  const G = { close: [], far: [], none: [] };
  for (const l of list) {
    const z = l.area ? Places.zip3(l.area) : null;
    const p = z ? { lat: z.a, lng: z.o, approx: true } : l.city ? Places.locate(l.city) : null;
    if (!p) { G.none.push(l); continue; }
    const mi = miles(w.lat, w.lng, p.lat, p.lng);
    const item = Object.assign({}, l, { _d: mi, _mi: isGuest() ? undefined : mi, _approx: p.approx || !!w.approx });
    (mi <= close ? G.close : G.far).push(item);
  }
  G.far.sort((a, b) => a._d - b._d);
  // declutter P1-12: one count, on the heading (「附近能取 8 件」); the radius itself is the chip in the summary card
  const T = { close: n => L(`附近能取 ${n} 件`, `${n} to pick up nearby`), far: n => L(`远一点的 ${n} 件`, `${n} farther away`), none: n => L(`没写在哪的 ${n} 件`, `${n} with no place given`) };
  return ['close', 'far', 'none'].filter(k => G[k].length).map(k => ({ key: k, title: T[k](G[k].length), counted: true, items: G[k] }));
}
// Place picker (.pk): a combobox with an Elsewhere-style dropdown. opts: {onPick(hit), onChange(), featured}
const PK_FEATURED = ['seattle-wa', 'denver-co', 'salt-lake-city-ut', 'lake-tahoe', 'boston-ma', 'new-york-ny'];
const PK_ICON = '<svg class="pk-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
const PK_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const PK_HERE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
// A short city name in the current language: 西雅图 in Chinese when known, else Seattle
function cityName(h){ if (!h) return ''; if (lang === 'zh') { if (h.kind === 'region' && h.sub) return h.sub; const z = Places.zhName && Places.zhName(h.label, h.sub); if (z) return z; } return h.kind === 'zip' ? h.label : h.label; }
// The text a chosen place shows in the field (and is saved as, in the post form and profile)
function placeText(h){
  if (!h) return '';
  if (h.kind === 'zip') return h.sub ? `${h.label} ${h.sub}` : h.label;
  if (h.kind === 'here') return L(`${cityName(h) || '我'} 附近`, `Near ${h.label || 'me'}`);
  if (h.kind === 'region') return lang === 'zh' && h.sub ? h.sub : h.label;
  if (h.kind === 'spot') return `${h.label} · ${h.sub}, ${h.st}`;   // §spots：存成「Fremont · Seattle, WA」，locate() 认得
  return h.sub ? `${h.label}, ${h.sub}` : h.label;
}
function pickerHTML({ id, value = '', placeholder = '', labelledby = '', label = '', name = '' }){
  return `<div class="pk">${PK_ICON}<input id="${id}" ${name ? `name="${name}"` : ''} type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}List" aria-activedescendant=""
    ${labelledby ? `aria-labelledby="${labelledby}"` : label ? `aria-label="${esc(label)}"` : ''} autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60"
    ${placeholder ? `placeholder="${esc(placeholder)}"` : ''} value="${esc(value)}"><button type="button" class="pk-x" ${value ? '' : 'hidden'} aria-label="${L('清除', 'Clear')}">${PK_X}</button>
    <ul id="${id}List" class="pk-list" role="listbox" hidden></ul></div><p id="${id}Status" class="sr-only" aria-live="polite"></p><p class="pk-err" id="${id}Err" hidden></p>`;
}
function bindPicker(input, { onPick = () => {}, onChange = () => {}, here = false, featured = false, free = false } = {}){   // free (helper 3, post form): typed text is a valid answer, Enter keeps it
  const box = input.closest('.pk'), list = box.querySelector('.pk-list'), clear = box.querySelector('.pk-x');
  const status = document.getElementById(input.id + 'Status'), err = document.getElementById(input.id + 'Err');
  let rows = [], active = -1, lastLabel = input.value, composing = false, picking = false;
  input.dataset.pkBound = '1';
  const say = t => { if (status) status.textContent = t; };
  const showErr = t => { if (!err) return; err.textContent = t; err.hidden = !t; };
  let closeT = 0;   // the list fades out (--dur-quick) instead of vanishing
  const close = () => {
    input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-activedescendant', ''); active = -1;
    if (list.hidden) return; const ms = durMs('--dur-quick');
    if (!ms) { list.hidden = true; return; }
    list.classList.add('pk-closing'); clearTimeout(closeT); closeT = setTimeout(() => { list.hidden = true; list.classList.remove('pk-closing'); }, ms);
  };
  const highlight = i => {
    active = i; const opts = list.querySelectorAll('.pk-opt');
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
    const el = opts[i]; input.setAttribute('aria-activedescendant', el ? el.id : '');
    if (el) el.scrollIntoView({ block: 'nearest' });
  };
  const optHTML = (h, i) => {
    if (h.kind === 'free') return `<li class="pk-opt pk-free" role="option" id="${input.id}-o${i}" aria-selected="false" data-i="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><span>${L('就写', 'Use')} <b>「${esc(h.label)}」</b></span></li>`;
    const inner = h.row ? (locating ? `<i class="pk-spin" aria-hidden="true"></i><span>${L('正在找你的位置…', 'Finding where you are…')}</span>` : `${PK_HERE}<span>${L('用我现在的位置', 'Use where I am')}</span>`)
      : h.kind === 'zip' ? `<span><span class="pk-zip">${esc(h.label)}</span> <span class="pk-sub">${esc(h.sub)}</span></span>`
      : h.kind === 'spot' ? `<span><b>${esc(h.label)}</b> <span class="pk-sub">· ${esc(h.sub)}</span></span>`
      : h.kind === 'region' ? `<span><b>${esc(lang === 'zh' && h.sub ? h.sub : h.label)}</b> <span class="pk-sub">${L(`方圆 ${h.r} 英里内`, `within ${h.r} mi`)}</span></span>`
      : `<span><b>${esc(h.label)}</b> <span class="pk-sub">${esc(h.sub)}</span></span>`;
    return `<li class="pk-opt" role="option" id="${input.id}-o${i}" aria-selected="false" data-i="${i}">${inner}</li>`;
  };
  const render = () => {
    const q = input.value.trim(); let html = '';
    if (!Places.isReady()) { rows = []; html = `<li class="pk-note" role="presentation">${L('正在加载地点…', 'Loading places…')}</li>`; }
    else if (!q) {
      rows = []; if (here) rows.push({ kind: 'here', row: true });
      const feat = featured ? PK_FEATURED.map(Places.fromQ).filter(Boolean) : [];
      html = rows.map(optHTML).join('');
      if (feat.length) { html += `<li class="pk-head" role="presentation">${L('常去的地方', 'Popular spots')}</li>`; feat.forEach(h => { html += optHTML(h, rows.length); rows.push(h); }); }
    } else {
      rows = Places.search(q, { limit: free ? 5 : 6, spots: free });
      if (free && !rows.some(h => placeText(h) === q)) rows.push({ kind: 'free', label: q });
      html = rows.length ? rows.map(optHTML).join('') : `<li class="pk-note" role="presentation">${L('没找到这个地方，换个城市名或邮编试试。', 'No place by that name. Try a city or a ZIP.')}</li>`;
      say(rows.length ? L(`${rows.length} 个结果，上下键选择`, `${rows.length} results. Use the arrow keys.`) : '');
    }
    if (!html) { close(); return; }
    clearTimeout(closeT); list.classList.remove('pk-closing');
    list.innerHTML = html; list.hidden = false; input.setAttribute('aria-expanded', 'true'); active = -1;
  };
  const load = () => { if (Places.isReady()) return; Places.ready().then(() => { if (document.activeElement === input) render(); }).catch(() => {}); };
  const pick = h => {
    if (!h) return;
    if (h.row) return locateMe();   // the 「用我现在的位置」 row, not a found position
    if (h.kind === 'free') { lastLabel = input.value; close(); return onPick(h); }   // keep what was typed
    input.value = placeText(h); lastLabel = input.value; clear.hidden = false; showErr(''); close();
    picking = true; input.dispatchEvent(new Event('input', { bubbles: true })); picking = false;   // forms listening for input see the new value
    onPick(h);
  };
  // 「用我现在的位置」: friendly reason per failure, one retry that accepts a cached position, spinner on the row while waiting
  let locating = false;
  const locateMe = () => {
    if (locating) return;
    const fail = why => { locating = false; if (document.activeElement === input) render(); say(why); showErr(why); };
    if (!navigator.geolocation) return fail(L('这个浏览器不能用位置，输城市或邮编也行。', "This browser can't share your location. A city or ZIP works too."));
    if (!window.isSecureContext) return fail(L('这个网址用不了位置（要 https 才行），输城市或邮编也行。', 'Location only works on https. A city or ZIP works too.'));
    locating = true; showErr(''); render(); say(L('正在找你的位置…', 'Finding where you are…'));
    const done = pos => {
      locating = false;
      const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100;
      Places.ready().then(() => pick({ kind: 'here', q: `@${lat},${lng}`, label: Places.nearestName(lat, lng), sub: '', lat, lng, approx: false })).catch(() => fail(L('地点数据没加载出来，刷新一下再试。', "Places didn't load. Refresh and try again.")));
    };
    const why = e => e && e.code === 1 ? L('浏览器没允许用位置，点地址栏左边的图标打开，或者直接输城市。', 'Your browser blocked location. Allow it from the icon left of the address bar, or type a city.')
      : e && e.code === 2 ? L('电脑的定位服务关着，或者现在找不到位置。打开系统的定位服务，或者直接输城市。', "Location services are off on this device, or it can't find you. Turn them on, or type a city.")
      : L('找位置太久了，再试一次，或者直接输城市。', 'Finding you took too long. Try again, or type a city.');
    navigator.geolocation.getCurrentPosition(done, e => {
      if (e && e.code === 1) return fail(why(e));
      // unavailable or timed out: try once more and accept any recent position the browser already has
      navigator.geolocation.getCurrentPosition(done, e2 => fail(why(e2)), { timeout: 10000, maximumAge: Infinity, enableHighAccuracy: false });
    }, { timeout: 15000, maximumAge: 600000, enableHighAccuracy: false });
  };
  input.addEventListener('focus', () => { load(); render(); });
  input.addEventListener('pointerdown', load);
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; clear.hidden = !input.value; onChange(); render(); });
  input.addEventListener('input', e => { if (picking || composing || e.isComposing) return; clear.hidden = !input.value; showErr(''); onChange(); render(); });
  input.addEventListener('keydown', e => {
    const n = rows.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); if (!rows.length) return; highlight(active < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : (active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); }
    else if (e.key === 'Enter') {
      if (e.isComposing) return; e.preventDefault();
      if (active >= 0 && rows[active]) return pick(rows[active]);
      const q = input.value.trim();
      if (free) { close(); return onPick(q ? { kind: 'free', label: q } : null); }   // typed text stays as it is
      if (/^\d{5}$/.test(q)) return void Places.ready().then(() => pick(Places.search(q)[0])).catch(() => {});
      if (q && rows.length) return pick(rows[0]);   // nothing highlighted: the top row, as on Elsewhere
      if (q) say(L('没找到这个地方，换个城市名或邮编试试。', 'No place by that name. Try a city or a ZIP.'));
    }
    else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); input.value = lastLabel; clear.hidden = !input.value; close(); onChange(); } }
    else if (e.key === 'Tab') close();
  });
  input.addEventListener('blur', () => setTimeout(close, 0));
  list.onmousedown = e => e.preventDefault();
  list.onclick = e => { const o = e.target.closest('.pk-opt'); if (o) pick(rows[+o.dataset.i]); };
  clear.onclick = () => { input.value = ''; lastLabel = ''; clear.hidden = true; showErr(''); onChange(); input.focus(); render(); };
  return { load, close, open: () => { load(); render(); }, top: () => { const q = input.value.trim(); return q && Places.isReady() ? Places.search(q)[0] || null : null; } };
}
// 「在 西雅图 方圆 25 英里内取雪具」: the sentence says where you pick the gear up (the place and the number follow the choice),
// and the segmented control sits under it (its pill slides, --dur-mid). Six options never fit beside the words at 360 px.
const radSay = (r, place) => L(`在 <b class="pk-rad-p">${esc(place || '这儿')}</b> 方圆 <b class="pk-rad-n">${r}</b> 英里内取雪具`,
  `Pick up within <b class="pk-rad-n">${r}</b> miles of <b class="pk-rad-p">${esc(place || 'here')}</b>`);
// declutter P1-8 / P1-11: the radius is one chip 「25 英里」; tapping it unfolds the segmented track (the same 0fr → 1fr fold as the dates row)
const RAD_CHEV = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>';
// The chip keeps the pickup wording (Ian): 「在 Seattle 方圆 25 英里内取」, or 「方圆 25 英里内取」 without a place (the place is cut with … when it is long)
function radChipHTML(r, inner, id, place = ''){
  const pw = `<span class="rad-pw"${place ? '' : ' hidden'}>${L('在 ', ' of ')}<span class="rad-pl">${esc(place)}</span>${L(' ', '')}</span>`;
  return `<div class="rad-c"><button type="button" class="rad-chip" aria-expanded="false" aria-controls="${id}"><span class="rad-v">${lang === 'en' ? `Pick up within <b class="rad-n">${r}</b> mi${pw}` : `${pw}方圆 <b class="rad-n">${r}</b> 英里内取`}</span>${RAD_CHEV}</button>
    <div class="wfold rad-fold" id="${id}"><div>${inner}</div></div></div>`;
}
function radChipSet(box, r){ const n = box && box.querySelector('.rad-n'); if (n) n.textContent = r; }
function bindRadChip(box){
  const chip = box && box.querySelector('.rad-chip'), fold = chip && box.querySelector('#' + chip.getAttribute('aria-controls')); if (!fold) return;
  const set = open => { fold.classList.toggle('open', open); chip.setAttribute('aria-expanded', String(open)); fold.inert = !open; };
  set(false); chip.onclick = () => set(chip.getAttribute('aria-expanded') !== 'true');
}
function radiusHTML(r, place = ''){
  return `<div class="pk-rad"><p class="pk-rad-say" id="radLab">${radSay(r, place)}</p><div class="pk-rad-track" role="radiogroup" aria-labelledby="radLab"><span class="pk-rad-ind" aria-hidden="true"></span>${RADII.map(v =>
    `<button type="button" role="radio" data-rad="${v}" aria-checked="${v === r}" tabindex="${v === r ? 0 : -1}" aria-label="${L(`${v} 英里`, `${v} miles`)}">${v}</button>`).join('')}</div></div>`;
}
// the place in the sentence, when it changes (or '' → 这儿)
function radiusPlace(box, place){ const p = box && box.querySelector('.pk-rad-p'); if (p) p.textContent = place || L('这儿', 'here');
  const w = box && box.querySelector('.rad-pw'), n = w && w.querySelector('.rad-pl'); if (n) { n.textContent = place || ''; w.hidden = !place; } }
function bindRadius(box, onChange){
  const track = box.querySelector('.pk-rad-track'); if (!track) return;
  const btns = [...track.querySelectorAll('[data-rad]')];
  const show = r => { const i = RADII.indexOf(r); track.style.setProperty('--i', i); btns.forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    const n = box.querySelector('.pk-rad-n'); if (n) n.textContent = r; };
  show(+(btns.find(b => b.getAttribute('aria-checked') === 'true') || btns[1]).dataset.rad);
  btns.forEach(b => b.onclick = () => { const r = +b.dataset.rad; show(r); onChange(r); });
  track.onkeydown = e => { const i = btns.findIndex(b => b.getAttribute('aria-checked') === 'true'); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return; e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); n.click(); };
}
// Pickers inside forms (post form, profile) bind themselves the first time they get focus
document.addEventListener('focusin', e => { const i = e.target; if (i && i.matches && i.matches('.pk input') && !i.dataset.pkBound) bindPicker(i).open(); });
// M0 stubs, replaced in later steps (near chip, place picker fields)
// The place the find list is sorted by, as a chip; tapping it goes back to the landing box
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
function drawNearChip(el){
  if (!el) return;
  const near = new URLSearchParams(location.hash.split('?')[1] || '').get('near');
  const paint = () => { const w = getWhere(), n = w && cityName(w);
    el.innerHTML = `<div class="near-wrap"><a class="near-chip" href="#/?edit=1">${PIN}<span>${w ? L(`${n} 附近`, `Near ${n}`) : L('选个地方，按远近排', 'Pick a place to sort by distance')}</span><span class="sr-only">${L('换个地方', 'Change place')}</span></a>${w ? radiusHTML(radiusOf(w)) : ''}</div>`;
    if (w) bindRadius(el, r => { setWhere(Object.assign(getWhere() || w, { r })); if (Array.isArray(cache) && typeof renderFind === 'function') renderFind(); }); };
  paint();
  // Opened straight from a link: load the places, then sort the list that is already on screen
  if (!Places.isReady() && (near || getWhere())) Places.ready().then(() => {
    if (!el.isConnected) return;
    if (near) { const w = Places.fromQ(near); if (w) setWhere(w); }
    paint(); if (Array.isArray(cache) && typeof renderFind === 'function') renderFind();
  }).catch(() => {});
}
function placeField({ id, value = '', label = '', hint = '' } = {}){
  const city = id === 'city';   // the profile field (pfBase) leaves its .field open: the profile adds its hint and closes it
  const lab = label || (city ? L('交接地点', 'Handoff place') : L('常在哪（选填）', 'Where you usually are (optional)'));
  const h = hint || (city ? L('输城市或邮编，从列表里选', 'Type a city or ZIP and pick from the list') : '');
  return `<div class="field"><label for="${id}">${lab}</label>${pickerHTML({ id, value, name: city ? 'city' : '' })}${h ? `<span class="hint">${h}</span>` : ''}${city ? '</div>' : ''}`;
}
/* ===== end §places ===== */
