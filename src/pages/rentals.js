/* ===== §rentals (puppy) ===== 我的租赁：我借的（我的预约）和我借出的（我的雪具），按状态分组，没有日期条 */
// 分组：就在附近 / 一小时左右 / 远一点的 / 没写清楚在哪的；没有地点时只有一组，不显示标题
const renderGroups = groups => groups.filter(g => g.items.length).map(g => (g.key === 'all' ? '' : `<h2 class="grp-h">${esc(g.title)}<span class="n">${g.items.length}</span></h2>`) + g.items.map(cardHTML).join('')).join('');
let rSide = null;
// 几天合成一张卡：按 request_id（没有就按雪具）+ 状态
function groupReq(days, keyOf){ const m = new Map(); days.forEach(d => { const k = keyOf(d); if (!m.has(k)) m.set(k, []); m.get(k).push(d); }); return [...m.values()].map(ds => ds.sort((a, b) => a.day.localeCompare(b.day))); }
// 记住上次看到的预约；不见了的就是「没约成」（数据库不存拒绝/过期/取消的）
function remember(store_key, list, why){
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(store_key) || '{}') || {}; } catch {}
  const now = Date.now(), y = ymd(new Date(now - 864e5)), seen = new Set(list.map(r => r.mkey));
  Object.values(mem).forEach(e => { if (!e.gone && !seen.has(e.key)) {
      if (e.days[e.days.length - 1] < y) return delete mem[e.key];
      e.gone = true; e.why = why(e); } });
  list.forEach(r => { mem[r.mkey] = { key:r.mkey, listing_id:r.listing_id, days:r.days.map(d => d.day), status:r.status, expires_at:r.expires_at || null, item:r.item, who:r.who, seenAt:now }; });
  Object.values(mem).forEach(e => { if (now - e.seenAt > 14 * 864e5) delete mem[e.key]; });
  try { localStorage.setItem(store_key, JSON.stringify(mem)); } catch {}
  return Object.values(mem).filter(e => e.gone);
}
const forget = (store_key, key, gone) => { try { const m = JSON.parse(localStorage.getItem(store_key) || '{}'); if (gone) Object.assign(m[key] || {}, gone); else delete m[key]; localStorage.setItem(store_key, JSON.stringify(m)); } catch {} };
const hoursLeft = e => e ? Math.max(1, Math.ceil((Date.parse(e) - Date.now()) / 36e5)) : null;
function dateBlock(days){
  const n = days.length, seq = days.every((d, i) => !i || (parseYmd(d) - parseYmd(days[i - 1])) / 864e5 === 1);
  const a = parseYmd(days[0]), z = parseYmd(days[n - 1]);
  const b = n === 1 ? md(days[0]) : seq ? (a.getMonth() === z.getMonth() ? `${md(days[0])}–${z.getDate()}` : `${md(days[0])}–${md(days[n - 1])}`) : md(days[0]) + L(' 起', '+');
  return { html:`<div class="rq-date"><b${b.length > 5 ? ' class="long"' : ''}>${b}</b><small>${n === 1 ? wd(days[0]) : L(`${n} 天`, `${n} days`)}</small></div>`, chips: n > 1 && !seq ? `<div class="gc-days">${days.map(dayChip).join('')}</div>` : '' };
}
function rqCard(r){
  const db = dateBlock(r.days.map(d => d.day || d));
  const g = gKey((r.b && r.b.pass_brand) || (r.d && r.d.l && r.d.l.pass_brand));
  return `<div class="rq-wrap" data-key="${esc(r.key)}"><div class="rq-in"><article class="rq s-${r.st}" data-g="${g}" data-m="${esc(r.mkey || '')}">${db.html}<div class="rq-b">
    <h3>${r.gone ? '' : iconOf(r.b || (r.d && r.d.l) || { pass_brand:g })}${esc(r.item)}</h3>${r.meta ? `<div class="gc-meta">${r.meta}</div>` : ''}<div class="row"><span class="st ${r.st}">${r.badge}</span>${r.sub ? `<span class="hint">${r.sub}</span>` : ''}</div>
    ${db.chips}${r.extra || ''}${r.actions ? `<div class="row mt-1 rq-act">${r.actions}</div>` : ''}<span class="rq-more">${L('详情 ›', 'Details ›')}</span></div></article></div></div>`;
}
let rFirst = true;   // 我的租赁：只在进页面的第一次画时浮上来
const grp = (title, items, open = true) => items.length ? (open ? `<section class="rq-g${rFirst ? ' rise' : ''}"><h2 class="grp-h">${title}<span class="n">${items.length}</span></h2>${items.map(rqCard).join('')}</section>`
  : `<details class="rq-g${rFirst ? ' rise' : ''}"><summary class="grp-h">${title}<span class="n">${items.length}</span></summary><div class="rq-fold"><div class="rq-fold-in">${items.map(rqCard).join('')}</div></div></details>`) : '';
const btn2 = (label, act, cls = '') => `<button type="button" class="btn sm ${cls}" data-act="${act}" data-label="${esc(label)}">${label}</button>`;
async function viewRentals(settleKey){
  if (!settleKey && !document.querySelector('#rPanel')) rFirst = true;
  setDock(-1);   // 我的租赁在「我的」里：底部两格都不亮
  const app = $('#app');
  app.innerHTML = band(`<a class="back" href="#/me">‹ ${L('我的', 'Me')}</a><h1>${L('我的租赁', 'My rentals')}</h1>`) + `${demoNote()}<a class="lend-cta rise" href="#/new"><span class="lend-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span><span class="lend-tx"><b>${L('把我的雪具借出去', 'Lend out my gear')}</b><span>${L('发一件，挂出你用不上的日子', 'Post it and mark the days you are not using it')}</span></span><svg class="lend-go" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-5 5 5-5 5"/></svg></a><div class="seg mt-3 seg-wait" id="rSeg" role="tablist"></div><div id="rPanel">${skelCards(2)}</div>`;
  bindTop();
  if (DEMO) await api.seedRentals().catch(() => {});
  const [bs, mine] = await Promise.all([api.myBookings().catch(() => []), api.myListings().catch(() => [])]);
  if (!$('#rPanel')) return;
  const t = todayStr(), uid = session.uid, now = Date.now();
  const itemOf = l => { const c = (cache || []).find(x => x.id === (l.listing_id || l.id)) || {}, m = { ...c, ...l, specs:l.specs || c.specs, size:l.size || c.size }, z = specBadgeText(m) || (m.size ? sizeText(m.size, m.pass_brand) : ''); return itemName(l) + (z ? ' · ' + z : ''); }, meta = (...xs) => xs.filter(Boolean).map((x, i) => `<span${i ? '' : ' class="who"'}>${esc(x)}</span>`).join('');
  // 我借的
  const mine_r = groupReq(bs, b => (b.request_id || b.listing_id) + '|' + b.status).map(ds => { const b = ds[0];
    return { key:(b.request_id || b.listing_id + ds[0].day) + '|' + b.status, mkey:b.request_id || b.listing_id + ds[0].day, listing_id:b.listing_id, days:ds, status:b.status, expires_at:b.expires_at, item:itemOf(b), who:b.nickname, b }; });
  const goneR = remember('bim_req:' + uid, mine_r,
    e => e.status === 'booked' ? L('对方取消了', 'They cancelled') : e.expires_at && Date.parse(e.expires_at) < now ? L('过期了，对方没回', 'Expired, no reply') : L('对方没同意', 'They said no'));
  const contactRows = b => `<div class="rq-ct">${contacts().filter(([k]) => b[k]).map(([k, n]) => `<button type="button" class="rq-c rise" data-copy="${esc(b[k])}"><span class="hint">${n}</span><span class="mono">${esc(b[k])}</span></button>`).join('')}</div>`;
  const R = { wait:[], ok:[], gone:[], past:[] };
  mine_r.forEach(r => { const last = r.days[r.days.length - 1].day, b = r.b, m = meta(b.nickname, b.city);
    if (r.status === 'pending') R.wait.push({ ...r, st:'pending', badge:L('等回复', 'Waiting'), sub: hoursLeft(r.expires_at) ? L(`还剩 ${hoursLeft(r.expires_at)} 小时`, `${hoursLeft(r.expires_at)} hours left`) : '', meta:m, actions:btn2(L('撤回', 'Withdraw'), 'cancel') });
    else if (last >= t) R.ok.push({ ...r, st:'booked', badge:L('已同意', 'Accepted'), meta:m, extra:contactRows(b), actions:btn2(L('取消', 'Cancel'), 'cancel') });
    else R.past.push({ ...r, st:'past', badge:L('已结束', 'Done'), meta:m }); });
  goneR.forEach(e => R.gone.push({ key:'gone|' + e.key, mkey:e.key, days:e.days, item:e.item, st:'gone', badge:L('没约成', "Didn't work out"), sub:esc(e.why), meta:e.who ? meta(e.who) : '', gone:true,
    actions:btn2(L('知道了', 'Got it'), 'dismiss') + `<a class="btn sm" href="#/find">${L('再找找', 'Look again')}</a>` }));
  // 我借出的
  const ownDays = mine.flatMap(l => (l.days || []).filter(d => d.status === 'pending' || d.status === 'booked').map(d => ({ ...d, l })));
  const mine_o = groupReq(ownDays, d => (d.request_id || d.l.id + d.booker_email) + '|' + d.status).map(ds => { const d = ds[0];
    return { key:(d.request_id || d.l.id + ds[0].day) + '|' + d.status, mkey:d.request_id || d.l.id + ds[0].day, listing_id:d.l.id, days:ds, status:d.status, expires_at:d.expires_at, item:itemOf(d.l), who:d.booker_email, d }; });
  const goneO = remember('bim_own:' + uid, mine_o,
    e => e.status === 'booked' ? L('对方取消了', 'They cancelled') : e.expires_at && Date.parse(e.expires_at) < now ? L('过期了，你没回', "Expired, you didn't reply") : L('对方撤回了', 'They withdrew it'));
  const O = { wait:[], ok:[], gone:[], past:[] };
  mine_o.forEach(r => { const last = r.days[r.days.length - 1].day, d = r.d, n = r.days.length;
    const extra = d.note ? `<p class="rq-note">${esc(d.note)}</p>` : '';
    if (r.status === 'pending') O.wait.push({ ...r, st:'pending', badge:L('等你回复', 'Waiting for you'), sub: hoursLeft(r.expires_at) ? L(`<span class="nw">还剩 ${hoursLeft(r.expires_at)} 小时，</span><span class="nw">没回会自动取消</span>`, `<span class="nw">${hoursLeft(r.expires_at)} hours left,</span> <span class="nw">then it cancels itself</span>`) : '', meta:meta(d.booker_email), extra,
      actions:`<button type="button" class="btn sm or" data-act="approve">${n > 1 ? L(`同意 ${n} 天`, `Accept ${n} days`) : L('同意', 'Accept')}</button>` + btn2(L('拒绝', 'Decline'), 'decline') });
    else if (last >= t) O.ok.push({ ...r, st:'booked', badge:L('已借出', 'Lent out'), meta:meta(d.booker_email), extra, actions:btn2(L('取消', 'Cancel'), 'cancel') });
    else O.past.push({ ...r, st:'past', badge:L('已结束', 'Done'), meta:meta(d.booker_email) }); });
  goneO.forEach(e => O.gone.push({ key:'gone|' + e.key, mkey:e.key, days:e.days, item:e.item, st:'gone', badge:L('没约成', "Didn't work out"), sub:esc(e.why), meta:e.who ? meta(e.who) : '', gone:true, actions:btn2(L('知道了', 'Got it'), 'dismiss') }));
  const sortUp = a => a.sort((x, y) => (x.days[0].day || x.days[0]).localeCompare(y.days[0].day || y.days[0])); [R, O].forEach(G => { sortUp(G.wait); sortUp(G.ok); sortUp(G.gone); sortUp(G.past).reverse(); });
  const all = { r:[...R.wait, ...R.ok, ...R.gone, ...R.past], o:[...O.wait, ...O.ok, ...O.gone, ...O.past] };
  // 分段：有雪具才显示；有人等我回复时默认看「我的雪具」
  if (rSide == null || !mine.length) rSide = mine.length && O.wait.length ? 'o' : 'r';
  const seg = $('#rSeg'); seg.classList.remove('seg-wait'); seg.hidden = !mine.length;
  seg.innerHTML = `<span class="seg-ind" aria-hidden="true"></span>` + [['r', L('我租的', 'Renting'), all.r.length], ['o', L('我借出的', 'Lending'), all.o.length]].map(([k, n, c]) => `<button type="button" role="tab" aria-selected="${rSide === k}" data-side="${k}">${n}<span class="n">${c}</span></button>`).join('');
  seg.style.setProperty('--i', rSide === 'o' ? 1 : 0);
  const panel = () => rSide === 'r'
    ? (all.r.length ? grp(L('等对方回复', 'Waiting for reply'), R.wait) + grp(L('已同意', 'Accepted'), R.ok) + grp(L('没约成', "Didn't work out"), R.gone) + grp(L('以前的', 'Earlier'), R.past, false)
      : `<div class="empty mt-4 rise">${gIcon('snowboard')}<h3>${L('还没有预约', 'No requests yet')}</h3><a class="btn or mt-3" href="#/find">${L('去找雪具', 'Find gear')}</a></div>`)
    : grp(L('等你回复', 'Waiting for you'), O.wait) + grp(L('已借出', 'Lent out'), O.ok) + grp(L('没约成', "Didn't work out"), O.gone) + grp(L('以前的', 'Earlier'), O.past, false)
      + `<section class="rq-g rise"><h2 class="grp-h">${L('我的雪具', 'My gear')}<span class="n">${mine.length}</span>${mine.some(l => l.status !== 'hidden') ? `<button type="button" class="btn btn-share sm grp-share" id="shareMine">${SHARE_IC}<span>${L('分享清单', 'Share list')}</span></button>` : ''}</h2><div id="myGear">${mineListHTML(mine)}</div></section><section class="rq-g" id="wishSec" hidden><h2 class="grp-h">${L('想租的人', 'People looking')}</h2><p class="hint">${L('这些人设了提醒，想租你这类雪具。把那天挂成可租，他们就会收到邮件。', 'These people set an alert for gear like yours. Mark that day open and they get an email.')}</p><div id="wishList"></div></section>`;
  const items = [...all.r, ...all.o];
  const draw = dir => {
    const P = $('#rPanel'); P.innerHTML = panel();
    if (dir) { P.style.animation = `${dir > 0 ? 'bim-from-right' : 'bim-from-left'} var(--dur-calm) var(--ease-slide)`; P.addEventListener('animationend', () => { P.style.animation = ''; }, { once:true }); }
    rFirst = false;
    if (settleKey) { const c = P.querySelector(`[data-key="${CSS.escape(settleKey)}"] .rq`); if (c) c.classList.add('settle'); settleKey = null; }
    bindPanel(P);
    if (rSide === 'o' && justPosted) { const c = P.querySelector(`[data-editpass="${CSS.escape(String(justPosted))}"]`); if (c) setTimeout(() => { c.scrollIntoView({ block:'center', behavior: prefersMotion() ? 'smooth' : 'auto' }); setTimeout(() => c.classList.add('settle'), prefersMotion() ? durMs('--dur-mid') : 0); }, durMs('--dur-calm') + 60); justPosted = null; }
    if (rSide === 'o' && mine.length) {
      P.querySelectorAll('[data-editpass]').forEach(c => { c.onclick = e => { if (e.target.closest('[data-share-mine]')) return; editSheet(c.dataset.editpass); }; c.onkeydown = e => { if (e.key === 'Enter' && e.target === c) editSheet(c.dataset.editpass); }; });
      P.querySelectorAll('[data-share-mine]').forEach(b => b.onclick = e => { e.stopPropagation(); shareItem(mine.find(x => String(x.id) === b.dataset.shareMine)); });
      // 分享清单：分享我自己挂出来的雪具（Ian 2026-12-14：只放在「我借出的」里，不在找雪具页）
      const sm = $('#shareMine', P); if (sm) sm.onclick = () => { const on = mine.filter(l => l.status !== 'hidden'), n = on.length;
        shareCurrentList(on, { url: `${shareBaseOrigin()}/#/find`, title: { line1: L('我在 BeforeItMelts 上借出的雪具', 'My gear on BeforeItMelts'), line2: L(`${n} 件可借`, `${n} to borrow`), head: L(`我在 BeforeItMelts 上有 ${n} 件雪具可以借`, `I have ${n} pieces of gear to lend on BeforeItMelts`) } }); };
      api.myWishes().then(ws => { ws = ws || []; const w = $('#wishSec'); if (!w) return; w.hidden = !ws.length;
        $('#wishList').innerHTML = ws.length ? `<div class="wcard">${ws.map(x => `<div class="bkrow"><div class="mid"><span class="dt2">${fmtDay(x.day)}</span><b>${L('想租', 'Wants ')}${esc(gearName(x.pass_product))}</b>${x.gender ? ` <span class="badge gd">${GEN(x.gender)}</span>` : ''}${(a => (a.size ? ` <span class="badge gd sz">${esc(sizeText(a.size, x.pass_product))}</span>` : '') + (a.rest ? `<small>${esc(a.rest)}</small>` : ''))(alertSizeOf(x.intro))}</div></div>`).join('')}</div>` : ''; }).catch(() => {});
    }
  };
  seg.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { if (b.dataset.side === rSide) return; const dir = b.dataset.side === 'o' ? 1 : -1; rSide = b.dataset.side;
    seg.style.setProperty('--i', rSide === 'o' ? 1 : 0); seg.querySelectorAll('[data-side]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    if (!vtOK()) return draw(dir);
    const P = $('#rPanel'); P.style.viewTransitionName = 'rpanel'; document.documentElement.dataset.seg = dir > 0 ? 'fwd' : 'back';
    vtRun(() => draw(0), () => { P.style.viewTransitionName = ''; delete document.documentElement.dataset.seg; }); });
  // 卡片离开：先收起来（高度 → 0），再重画；跑到新组的那张轻轻一跳
  const leave = (wrap, then) => { if (vtOK()) return moveCards(then, wrap.querySelector('.rq')); const done = () => then(); if (durMs('--dur-mid') === 0) return done(); wrap.classList.add('leaving'); let ran = false;
    const go = () => { if (!ran) { ran = true; done(); } }; wrap.addEventListener('transitionend', e => { if (e.propertyName === 'grid-template-rows') go(); }); setTimeout(go, durMs('--dur-mid') + 150); };
  const two = (b, run) => { if (!b.dataset.sure) { b.style.minWidth = b.offsetWidth + 'px'; b.dataset.sure = '1'; b.textContent = L('再点一次确认', 'Tap again to confirm'); b.classList.add('danger'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = b.dataset.label; b.classList.remove('danger'); } }, 3000); return; } run(); };
  function bindPanel(P){
    P.querySelectorAll('.rq').forEach(c => { const wrap = c.closest('.rq-wrap'), r = items.find(x => x.key === wrap.dataset.key); if (!r) return;
      c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', `${r.item} ${L('详情', 'details')}`);
      const go = e => { if (e.target.closest('button, a')) return; openTrip(r, all.r.includes(r) ? 'r' : 'o', c); };
      c.onclick = go; c.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); go(e); } }; });
    // 「以前的」：打开时内容浮上来；收起时高度慢慢收到 0 再真的关上（减少动态效果时马上关）
    P.querySelectorAll('details.rq-g').forEach(d => d.addEventListener('toggle', () => { if (d.open) setTimeout(() => d.scrollIntoView({ block:'nearest', behavior: prefersMotion() ? 'smooth' : 'auto' }), 60); }));
    P.querySelectorAll('details.rq-g > summary').forEach(sm => sm.onclick = e => { const d = sm.parentElement; if (!d.open || d.classList.contains('closing')) return;
      e.preventDefault(); const ms = durMs('--dur-mid'); if (!ms) { d.open = false; return; }
      d.classList.add('closing'); setTimeout(() => { d.open = false; d.classList.remove('closing'); }, ms); });
    P.querySelectorAll('[data-copy]').forEach(c => c.onclick = async () => { try { await navigator.clipboard.writeText(c.dataset.copy); } catch { return copy(c.dataset.copy); } replay(c, 'flash'); toast(L('复制好了', 'Copied')); });
    P.querySelectorAll('[data-act]').forEach(b => { const wrap = b.closest('.rq-wrap'), r = items.find(x => x.key === wrap.dataset.key); if (!r) return;
      const act = b.dataset.act, side = all.r.includes(r) ? 'bim_req:' : 'bim_own:';
      const run = async () => { b.disabled = true; b.setAttribute('aria-busy', 'true');
        try {
          if (act === 'dismiss') { forget(side + uid, r.mkey); return leave(wrap, () => viewRentals()); }
          const days = r.days.map(d => d.day), id = r.listing_id;
          if (act === 'cancel') { forget(side + uid, r.mkey); for (const d of days) await api.cancelBooking(id, d); cache = null; return leave(wrap, () => viewRentals()); }
          if (act === 'approve') { await orOld(() => api.approveRequest(r.d.request_id), async () => { for (const d of days) await api.approveBooking(id, d); }); cache = null; refreshDot(true);
            return leave(wrap, () => viewRentals((r.d.request_id || id + days[0]) + '|booked')); }
          if (act === 'decline') { await orOld(() => api.declineRequest(r.d.request_id), async () => { for (const d of days) await api.cancelBooking(id, d); }); cache = null; refreshDot(true);
            forget(side + uid, r.mkey, { gone:true, why:L('你拒绝了', 'You said no'), seenAt:Date.now() }); return leave(wrap, () => viewRentals('gone|' + r.mkey)); }
        } catch (ex) { b.disabled = false; b.removeAttribute('aria-busy'); toast(emsg(ex.message)); } };
      b.onclick = () => (act === 'cancel' || act === 'decline') ? two(b, run) : run(); });
  }
  draw();
}
/* ===== end §rentals ===== */
/* ===== §rental details (puppy) ===== 我的租赁 → 详情（参考 Turo 的「行程详情」，按雪具改小）：只是显示，不改预约的规则 */
const SITE_RULES = () => [L('准时还，晚了先跟对方说', 'Return on time; if you will be late, tell them first'), L('取的时候一起看一眼板底和板刃，拍张照留着', 'At pickup, look at the base and edges together and take a photo'),
  L('弄坏了跟对方商量着赔', 'If something breaks, agree on it together'), L('钱当面给，网站不经手', 'Pay in person; the site never handles money')];
// 小地图：州界（geo/us48.json）+ 取的地方 ◆ 和一圈；没有底图服务
function tripMap(pick){
  const us = Places.us48 && Places.us48(); if (!us || !pick) return '';
  const k = Math.cos(pick.lat * Math.PI / 180), cx = pick.lng * k, cy = -pick.lat, h = 3, w = h * 3.2;
  const R = (pick.approx ? 15 : 6) / 69.05;
  return `<svg class="tm" viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="${cx - w}" y="${cy - h}" width="${w * 2}" height="${h * 2}" class="tm-sea"/><g transform="scale(${k} 1)" class="tm-land">${us.map(x => `<path d="${x.d}"/>`).join('')}</g>
    <circle cx="${cx}" cy="${cy}" r="${R}" class="tm-ring" pathLength="1" stroke-dasharray="1"/><rect x="${cx - .11}" y="${cy - .11}" width=".22" height=".22" transform="rotate(45 ${cx} ${cy})" class="tm-pin"/></svg>`;
}
// 价格拆开：平日几天 × 多少、周末几天 × 多少、一共
function priceRows(l, ds){
  if (!hasNum(l.price)) return `<p class="m-0">${L('价格私聊', 'Price to discuss')}</p>`;
  const we = ds.filter(isWeekend), wk = ds.length - we.length, split = we.length && hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price);
  const row = (k, c, p) => c ? `<div class="td-row"><span>${k}${c} ${L('天', c === 1 ? 'day' : 'days')} × <span class="mono">${money(l, p)}</span></span><span class="mono">${money(l, c * p)}</span></div>` : '';
  return (split ? row(L('平日 ', 'Weekday '), wk, Number(l.price)) + row(L('周末 ', 'Weekend '), we.length, Number(l.price_weekend)) : row('', ds.length, Number(l.price)))
    + `<div class="td-row td-tot"><b>${L('一共', 'Total')}</b><b class="mono">${money(l, ds.reduce((a, d) => a + Number(priceOn(l, d)), 0))}</b></div>`;
}
const longDay = s => { const d = parseYmd(s); return L(`${d.getMonth() + 1}月${d.getDate()}日 ${wd(s)}`, `${wd(s)}, ${md(s)}`); };
function openTrip(r, side, card){
  const ds = r.days.map(d => d.day || d).sort(), t = todayStr(), n = ds.length;
  const src = side === 'r' ? (r.b || {}) : ((r.d && r.d.l) || {}), lst = (cache && cache.find(x => x.id === r.listing_id)) || {}, l = { ...lst, ...src };
  const g = gKey(l.pass_brand), seq = ds.every((d, i) => !i || addDays(ds[i - 1], 1) === d);
  const steps = side === 'r' ? [L('已发送', 'Sent'), L('已同意', 'Accepted'), L('用着呢', 'In use'), L('还了', 'Returned')] : [L('收到了', 'Received'), L('同意了', 'Accepted'), L('借出去了', 'Lent out'), L('还回来了', 'Returned')];
  const step = r.st === 'pending' ? 0 : r.st === 'past' ? 3 : r.st === 'booked' ? (ds[0] <= t ? 2 : 1) : -1;
  const hk = 'bim_hand_' + (r.mkey || r.key), hand = (() => { try { return JSON.parse(localStorage.getItem(hk) || '[]'); } catch { return []; } })();
  const checks = side === 'r' ? [L('取到了', 'Picked up'), L('一起看了板底和板刃', 'Checked base and edges together'), L('还了', 'Returned')] : [L('交出去了', 'Handed over'), L('收回来了', 'Got it back'), L('看过了，东西没事', 'Checked it, all fine')];
  const resort = side === 'o' && r.d && r.d.note ? (r.d.note.match(/^(?:去|Going to)\s*([^；;]+)/) || [])[1] : '';
  const sec = (title, html) => `<section class="td-s"><h3 class="td-h">${title}</h3>${html}</section>`;
  const body = `<div class="td-top"><span class="st ${r.st}">${r.badge}</span>${sizeBadge(l)}${r.sub ? `<span class="hint">${r.sub}</span>` : ''}${side === 'o' && r.d ? `<span class="hint">${L('来自 ', 'From ')}${esc(r.d.booker_email || '')}</span>` : ''}</div>
    ${step >= 0 ? `<ol class="td-prog" style-free>${steps.map((x, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"><i></i><span>${x}</span></li>`).join('')}</ol>` : ''}
    ${sec(L('日期', 'Dates'), (seq ? `<p class="m-0 td-big">${n === 1 ? longDay(ds[0]) : L(`${longDay(ds[0])} 到 ${longDay(ds[n - 1])}，${n} 天`, `${longDay(ds[0])} to ${longDay(ds[n - 1])}, ${n} days`)}</p>` : `<div class="gc-days">${ds.map(d => dayChip(d)).join('')}</div>`)
      + `<p class="hint mt-1 mb-0">${l.pickup_slot || l.return_slot ? L(`一般${slotText(l.pickup_slot) || '再约'}取，${slotText(l.return_slot) || '再约'}还`, `Usually picked up: ${slotText(l.pickup_slot) || 'decide later'}; returned: ${slotText(l.return_slot) || 'decide later'}`) : L('几点取、几点还，跟对方约好', 'Agree on pickup and return times together')}</p>`)}
    ${sec(L('在哪取，在哪还', 'Pickup and return'), `<div class="td-map" id="tdMap"></div><div class="td-row"><span>${L('取', 'Pick up')}</span><span>${esc(l.city || L('问对方', 'Ask them'))}</span></div><div class="td-row"><span>${L('还', 'Return')}</span><span>${l.return_city ? esc(l.return_city) : L('同一个地方', 'Same place')}</span></div>${resortsOf(l).length ? `<div class="td-row"><span>${L('能在哪用', 'Resorts')}</span><span>${L('只能在 ', 'Only at ')}${resortsOf(l).map(x => esc(rsLabel(x))).join('、')}${L('\u00a0用', '')}</span></div>` : ''}${resort ? `<div class="td-row"><span>${L('对方去', 'Riding at')}</span><span>${esc(resort)}</span></div>` : ''}<p class="hint mt-1 mb-0">${L('大概在这一带，具体在哪问对方', 'Roughly this area; ask them for the exact spot')}</p>`)}
    ${specRowsHTML(l) ? sec(L('规格', 'Specs'), specRowsHTML(l)) : ''}
    ${sec(L('价格', 'Price'), priceRows(l, ds) + + `<p class="hint mt-2 mb-0">${L('钱当面或者私下给，网站不经手', 'Pay in person or privately; the site never handles money')}</p>`)}
    ${sec(L('规则', 'Rules'), `<ul class="td-rules">${SITE_RULES().map(x => `<li>${x}</li>`).join('')}</ul>${(l.rules || []).length ? `<blockquote class="td-q td-rules-own"><b>${L('物主的规矩', 'The owner’s rules')}</b>${l.rules.map(c => `<span>${esc(ruleText(c))}</span>`).join('')}</blockquote>` : ''}${l.notes ? `<blockquote class="td-q"><b>${L('物主写的', 'From the owner')}</b><span>${esc(l.notes)}</span></blockquote>` : ''}${side === 'o' && r.listing_id ? `<a class="linkbtn" href="#/edit/${esc(r.listing_id)}">${L('改', 'Edit')}</a>` : ''}`)}
    ${sec(L('联系', 'Contact'), side === 'r' ? (r.st === 'booked' || r.st === 'past' ? `<div class="rq-ct">${contacts().filter(([k]) => l[k]).map(([k, nm]) => `<button type="button" class="rq-c" data-copy="${esc(l[k])}"><span class="hint">${nm}</span><span class="mono">${esc(l[k])}</span></button>`).join('') || `<p class="hint m-0">${L('对方没留联系方式', 'No contact given')}</p>`}</div>` : `<p class="hint m-0">${L('对方同意后能看到联系方式', 'You see their contact once they accept')}</p>`)
      : `<p class="m-0">${esc((r.d && r.d.booker_email) || '')}</p>${r.d && r.d.note ? `<p class="hint mt-1 mb-0">${esc(r.d.note)}</p>` : ''}`)}
    ${r.gone ? '' : sec(L('交接清单', 'Handoff checklist'), `<div class="td-checks">${checks.map((x, i) => `<label class="td-ck"><input type="checkbox" data-ck="${i}" ${hand.includes(i) ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div><p class="hint mt-1 mb-0">${L('只存在这台手机上', 'Saved on this phone only')}</p>`)}
    ${r.st === 'booked' ? `<p class="hint td-s">${L('要取消的话先跟对方说一声，网站现在不会通知对方', 'If you need to cancel, tell them first; the site does not notify them yet')}</p>` : ''}`;
  const acts = [...card.querySelectorAll('[data-act], a.btn')];
  const foot = acts.length ? acts.map((b, i) => b.tagName === 'A' ? `<a class="btn sm" href="${esc(b.getAttribute('href'))}">${esc(b.textContent)}</a>` : `<button type="button" class="${esc(b.className)}" data-proxy="${i}">${esc(b.textContent)}</button>`).join('') : '';
  let el, close;
  const keep = card.style.viewTransitionName;
  const build = () => {
    ({ el, close } = openDialog({ title: r.item, body: body.replace(' style-free', ''), foot, cls:'trip-d', onDismiss: () => back() }));
    el.dataset.g = g; $('.dlg-head', el).insertAdjacentHTML('afterbegin', iconOf(l));
    Places.ready().then(() => { const box = $('#tdMap', el); if (!box) return; const m = tripMap(l.city ? Places.locate(l.city) : null); box.innerHTML = m; box.hidden = !m; }).catch(() => {});
    el.querySelectorAll('[data-copy]').forEach(c => c.onclick = async () => { try { await navigator.clipboard.writeText(c.dataset.copy); } catch { return copy(c.dataset.copy); } replay(c, 'flash'); toast(L('复制好了', 'Copied')); });
    el.querySelectorAll('[data-ck]').forEach(c => c.onchange = () => { const set = new Set(hand); c.checked ? set.add(+c.dataset.ck) : set.delete(+c.dataset.ck); hand.length = 0; hand.push(...set);
      try { localStorage.setItem(hk, JSON.stringify(hand)); } catch {} replay(c.closest('.td-ck'), 'settle'); el.querySelector('.td-prog')?.classList.toggle('all', hand.length === 3); });
    // 底下的按钮就是卡片上的按钮（同样要点两下确认），不另写逻辑
    el.querySelectorAll('[data-proxy]').forEach(fb => { const cb = acts[+fb.dataset.proxy], label = fb.textContent, two = ['cancel', 'decline'].includes(cb.dataset.act);
      fb.onclick = async () => { if (two && !cb.dataset.sure) { cb.click(); fb.textContent = cb.textContent; fb.classList.add('danger'); setTimeout(() => { if (fb.isConnected) { fb.textContent = label; fb.classList.remove('danger'); } }, 3000); return; }
        await close(); cb.click(); }; });
  };
  // 卡片「长」成详情；关上时缩回去（卡片自己的 rq-… 名字先存起来，完了再放回去）
  const back = () => { if (!vtOK() || !card.isConnected || !el) return close(); el.style.viewTransitionName = 'rq-open';
    return new Promise(res => vtRun(() => { el.style.viewTransitionName = ''; close({ instant:true }); card.style.viewTransitionName = 'rq-open'; }, () => { card.style.viewTransitionName = keep; res(); }, ['vt-morph'])); };
  if (!vtOK()) return build();
  card.style.viewTransitionName = 'rq-open';
  vtRun(() => { card.style.viewTransitionName = ''; build(); el.classList.add('no-enter'); el.style.viewTransitionName = 'rq-open'; },
        () => { if (el) el.style.viewTransitionName = ''; card.style.viewTransitionName = keep; }, ['vt-morph']);
}
/* ===== end §rental details ===== */
/* ===== §10 My listings (我的雪具) ===== */
/* ================= 我的雪具 ================= */
function mineListHTML(mine){
  const t = todayStr();
  return mine.length ? mine.map(l => { const days = l.days || [];
    const av = days.filter(d => d.status === 'available' && d.day >= t).length, pe = days.filter(d => d.status === 'pending').length, bo = days.filter(d => d.status === 'booked').length;
    return `<div class="cp card" data-editpass="${esc(l.id)}" role="button" tabindex="0">
      <div class="row1"><div><span class="prod">${esc(itemName(l))}</span><span class="gc-tags">${genBadge(l)}${l.status === 'hidden' ? `<span class="badge h">${L('已下架', 'Hidden')}</span>` : ''}</span></div><div class="mine-acts"><button type="button" class="btn sm btn-share" data-share-mine="${esc(l.id)}">${SHARE_IC}<span>${L('分享', 'Share')}</span></button><span class="btn sm">${L('编辑', 'Edit')}</span></div></div>
      <div class="mine-name">${esc(l.nickname || '')}</div>
      <div class="mine-stats"><span>${L('未来可租', 'Open days')} <b>${av}</b>${L(' 天', '')}</span>${pe ? `<span class="badge p">${L(`${pe} 天等你同意`, `${pe} waiting for your yes`)}</span>` : ''}${bo ? `<span>${L('已预约', 'Booked')} <b>${bo}</b>${L(' 天', '')}</span>` : ''}</div></div>`; }).join('')
    : `<div class="ta-c card"><div class="title">${L('还没发布过雪具', 'No gear posted yet')}</div><p class="mt-1 mb-3 sub">${L('发布一件，挂出你用不上的日子。', 'Post one and mark the days you are not using it.')}</p><a class="btn or" href="#/new">${L('＋ 发布雪具', '＋ Post gear')}</a></div>`;
}
