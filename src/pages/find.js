/* ===== §9 Find page (找雪具) ===== */
/* ================= 找雪具 ================= */
const filters = { brand:'all', gender:'all', size:'all', resort:'', from:'', to:'' };   // size: §size (puppy)
// 雪场筛选的选项（Ian 2026-12-14）。地区 = 离那座城不远的雪场（有坐标就按英里算，没有就看名字）
const RS_AREA = { slc:{ a:40.76, o:-111.89, mi:100, re:/salt lake|slc|alta|snowbird|brighton|solitude|park city|deer valley|snowbasin|powder mountain|sundance/i },
  den:{ a:39.74, o:-104.99, mi:130, re:/denver|eldora|vail|breck|keystone|copper|winter park|loveland|arapahoe|beaver creek|steamboat|aspen|snowmass/i } };
const RS_PICKS = [{ v:'Crystal Mountain', n:() => 'Crystal' }, { v:'Stevens Pass', n:() => 'Stevens' }, { v:'The Summit at Snoqualmie', n:() => 'Snoqualmie' },
  { v:'area:slc', n:() => L('盐湖城', 'Salt Lake City') }, { v:'area:den', n:() => 'Denver' }];
const rsPick = v => { const z = /^area:/.test(v) && RS_AREA[v.slice(5)]; if (!z) return n => n === v;
  return n => { const r = globalThis.Resorts?.get?.(n); if (r && r.a != null) { const k = Math.PI / 180; return 3958.8 * Math.hypot((r.o - z.o) * k * Math.cos((r.a + z.a) / 2 * k), (r.a - z.a) * k) <= z.mi; } return z.re.test(n); }; };
let cache = null;

/* §find bar (Ian 2026-12-14)：列表最上面一条窄的搜索条。第一行两颗胶囊：地方 · 范围、日子（点了就地改）；
   第二行是雪具种类 +「筛选」（男女 / 雪场 / 尺码收在底部弹窗里）。整张搜索卡片从左上角 logo 回去 */
let navSearch = false;   // main.js 读它：这次换页是「回到搜索卡片」
const FB_CHEV = '<svg class="fbar-cv" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>';
const fbSp = n => /[\x00-\x7f]$/.test(n) ? n + ' ' : n;   // 「98105 附近」、「西雅图附近」
const placeShort = w => { if (!w) return L('选个地方', 'Pick a place'); const n = cityName(w);   // 「用我现在的位置」可能没有名字：写「我附近」
  return n ? L(`${fbSp(n)}附近 · ${radiusOf(w)} 英里`, `Near ${n} · ${radiusOf(w)} mi`) : L(`我附近 · ${radiusOf(w)} 英里`, `Near me · ${radiusOf(w)} mi`); };
const whenShort = when => !when ? L('哪天都行', 'Any day') : when.from === when.to ? L(`${md(when.from)} ${wd(when.from)}`, `${wd(when.from)} ${md(when.from)}`) : W.text(when).split(/，|, /)[0];   // 几天：只写「12/21–23」，几天一眼看得出
const fbarPills = () => { const w = getWhere(), when = curWhen();
  return `<button type="button" class="fbar-pill${w ? '' : ' empty'}" data-edit="place" aria-label="${esc(L('换个地方：', 'Change place: ') + placeShort(w))}"><i class="fbar-ic">${PIN}</i><span>${esc(placeShort(w))}</span>${FB_CHEV}</button>`
    + `<button type="button" class="fbar-pill${when ? '' : ' empty'}" data-edit="dates" aria-label="${esc(L('换日子：', 'Change dates: ') + whenShort(when))}"><i class="fbar-ic">${CAL_IC}</i><span>${esc(whenShort(when))}</span>${FB_CHEV}</button>`; };
function findSumHTML(){
  return `<section class="fbar" aria-label="${L('现在的搜索', 'Current search')}"><div class="fbar-pills">${fbarPills()}</div>
    <div class="fbar-row"><div class="tabs fbar-tabs" id="tabs" aria-label="${L('雪具种类', 'Gear type')}"></div>
    <button type="button" class="fbar-flt" id="fbarFilter" aria-haspopup="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M6 10h8M8.5 14h3"/></svg><span>${L('筛选', 'Filters')}</span><b class="fsum-mn" id="fsumMn" hidden></b></button></div>
    <div id="fbarHold" hidden>${fsumFiltersHTML()}</div></section>`;
}
// 筛选弹窗里的东西（男女、雪场、尺码）平时藏在页面里，renderFind 照常画；点「筛选」时整块搬进弹窗，关上再搬回来
function fsumFiltersHTML(){
  return `<div class="fbar-panel" id="fsumMoreP"><div class="fbar-fr"><h3 class="fbar-fl">${L('男 / 女', 'Fit')}</h3><div class="gtabs" id="gtabs"></div></div>
    <div class="fbar-fr"><h3 class="fbar-fl">${L('雪场', 'Resort')}</h3><div class="gtabs rtabs" id="rtabs"></div></div>
    <div class="fbar-fr" id="stabsRow"><h3 class="fbar-fl">${L('尺码', 'Size')}</h3><div class="gtabs stabs" id="stabs" hidden></div><p class="hint m-0" id="stabsHint">${L('先选一种雪具，才能挑尺码', 'Pick a gear type first to choose a size')}</p></div>
    <div class="fbar-acts"><button type="button" class="linkbtn" id="fbarClear" hidden>${L('清空', 'Clear')}</button><button type="button" class="btn or fbar-done" id="fbarDone">${L('好了', 'Done')}</button></div></div>`;
}
function openFilters(){
  const p = $('#fsumMoreP'), hold = $('#fbarHold'); if (!p || !hold) return;
  const sh = openSheet(L('筛选', 'Filters'), '', ''); sh.classList.add('fbar-sheet'); sh.appendChild(p);
  const back = new MutationObserver(() => { if (sh.isConnected) return; back.disconnect(); if (hold.isConnected) hold.appendChild(p); });
  back.observe(document.body, { childList: true });
  $('#fbarDone', p).onclick = closeSheet;
  $('#fbarClear', p).onclick = () => { filters.gender = 'all'; filters.size = 'all'; filters.resort = ''; renderFind(); };
}
// 往下滑、搜索条看不见时，顶上滑下来一条小胶囊：同样的「地方 · 日子」，点了滚回顶上那条
function fsumMiniText(){ const w = getWhere(), when = curWhen();
  return `${PIN}<span class="fm-t">${esc(placeShort(w))}<i>·</i>${esc(whenShort(when))}</span><b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12l5-5 5 5"/></svg></b>`; }
// 只换地方：一个小弹窗，地点框 + 范围；选好就按新地方重新列（日子、雪具种类不变）。范围只在这里改
function editPlace(){
  const w = getWhere();
  const sh = openSheet(L('换个地方', 'Change place'), '', `<div class="mt-3">${pickerHTML({ id: 'fpWhere', value: '', placeholder: L('城市或邮编', 'City or ZIP'), label: L('地方', 'Place') })}</div><div class="mt-3" id="fpRad">${radiusHTML(radiusOf(w), w ? cityName(w) : '')}</div>`);
  sh.classList.add('fp-sheet');
  let r = radiusOf(w);
  bindRadius($('#fpRad', sh), v => { r = v; const cur = getWhere(); if (cur) { setWhere(Object.assign(cur, { r: v })); if (Array.isArray(cache)) { drawFindSum.paint?.(); renderFind(); } } });
  const input = $('#fpWhere', sh);
  bindPicker(input, { here: true, featured: true, onPick: h => { closeSheet(); setWhere(Object.assign({}, h, { r })); location.hash = findHref(getWhere(), curWhen(), filters.brand); } });
  setTimeout(() => input.focus(), 60);
}
function bindFsumMini(){
  const fs = $('#fsumSlot .fbar'); if (!fs) return;
  let m = $('#fsumMini'); if (!m) { m = document.createElement('button'); m.type = 'button'; m.id = 'fsumMini'; m.className = 'fsum-mini'; $('#app').appendChild(m);
    m.onclick = () => window.scrollTo({ top: 0, behavior: prefersMotion() ? 'smooth' : 'auto' }); }
  m.setAttribute('aria-label', L('回到顶上的搜索条', 'Back to the search bar'));
  m.innerHTML = fsumMiniText();
  if (bindFsumMini.io) bindFsumMini.io.disconnect();
  bindFsumMini.io = new IntersectionObserver(([e]) => { if (!m.isConnected) return bindFsumMini.io.disconnect(); m.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0); m.tabIndex = m.classList.contains('show') ? 0 : -1; }, { threshold: 0 });
  bindFsumMini.io.observe(fs);
}
function drawFindSum(params){
  const slot = $('#fsumSlot'); if (!slot) return;
  const paint = () => {
    if ($('.fbar', slot)) drawFindSum.paint(); else { slot.innerHTML = findSumHTML();
      $('.fbar-pills', slot).onclick = e => { const b = e.target.closest('[data-edit]'); if (!b) return; if (b.dataset.edit === 'dates') pickDays(); else editPlace(); };   // Ian 2026-12-14：地方、日子就在这页改
      $('#fbarFilter', slot).onclick = openFilters; }
  };
  paint(); bindFsumMini();
  drawFindSum.paint = () => { const r = $('#fsumSlot .fbar-pills'); if (!r) return; const tmp = document.createElement('div'); tmp.innerHTML = fbarPills(); const n = tmp.innerHTML; if (r.innerHTML !== n) r.innerHTML = n; const m = $('#fsumMini'); if (m) m.innerHTML = fsumMiniText(); };
  const near = params && params.get('near');
  if (!Places.isReady() && (near || getWhere())) Places.ready().then(() => {   // 从链接直接打开：地点数据到了再排一次
    if (!slot.isConnected) return; if (near) { const w = Places.fromQ(near); if (w) setWhere(w); }
    paint(); if (Array.isArray(cache)) renderFind(); }).catch(() => {});
}
let lastFindBase = [], focusItemId = '';
// 登录回来要预约的那件（网址里的 item + book=1）：新数据到了，滚到那张卡、亮一下、直接打开预约框，只用一次
let bookAfter = '', findFresh = false;
// 游客点「先不限日子看看」时把选好的日子先存着（不放进网址，不然又是那堵墙）；点「登录」时带进 next，登录后照这几天列、预约框里也选好
const findHeld = () => { try { return wClean(JSON.parse(store.sget('bim_held') || 'null')); } catch { return null; } };
function findSignNext(lid){ const q = new URLSearchParams(location.hash.split('?')[1] || ''), h = findHeld();
  if (h && !q.get('from')) { q.set('from', h.from); q.set('to', h.to); q.set('held', '1'); }
  if (lid) { q.set('item', lid); q.set('book', '1'); }
  return '#/find' + (q.toString() ? '?' + q : ''); }
async function viewFind(params = new URLSearchParams()){
  const near = params.get('near'); if (near) { const w = Places.search(near, { limit:1 })[0]; if (w) setWhere(w); }
  focusItemId = params.get('item') || ''; findFresh = false;
  bookAfter = !isGuest() && params.get('book') === '1' ? focusItemId : '';
  const gear = params.get('gear'); if (gear && GEAR[gear]) filters.brand = gear; else if (near) filters.brand = 'all';   // 网址里的「找什么」；搜索时没选 = 都看
  seenCards.clear();
  const held = !isGuest() && !params.get('from') ? findHeld() : null; if (held) W.set(held); if (!isGuest()) store.sset('bim_held', null);   // 游客「先不限日子看看」时留着的日子，登录后（从哪儿登录的都算）还用
  const w = W.fromParams(params) || held || W.get(); filters.from = w ? w.from : ''; filters.to = w ? w.to : '';   // 日子：网址里的优先，其次上次存的
  stripWk = filters.from ? weekOf(filters.from) : 0;
  setDock(0);
  const app = $('#app');
  app.innerHTML = band(`<h1 class="vh">BeforeItMelts · ${SITE_COPY.head()}</h1><div id="whenSlot"></div>`)
    + `${demoNote()}<div id="fsumSlot"></div>
    <div id="guestNote"></div>
    <div id="list">${skelCards()}</div>${footerHTML()}`;
  bindTop();
  drawFindSum(params);   // §find bar：现在搜的地方、日子 + 雪具种类、筛选
  if (cache && cache.length) renderFind();   // 换语言、回到这一页：先用手上的数据画出来，不出骨架卡片
  try { cache = isGuest() ? await api.listGuest() : await api.listPublic(); } catch (e) { bookAfter = ''; $('#list').innerHTML = `<div class="empty"><p>${esc(emsg(e.message))}</p></div>`; return; }
  if (w && !params.get('from')) writeWhenUrl();
  findFresh = true; renderFind();
}
const hasNum = v => v != null && v !== '';
const isWeekend = day => { const g = parseYmd(day).getDay(); return g === 0 || g === 6; };
const priceOn = (l, day) => day && isWeekend(day) && hasNum(l.price_weekend) ? l.price_weekend : l.price;   // 周六周日用周末价
const money = (l, v) => sym(l.currency) + Number(v).toFixed(0);
const priceText0 = b => b.price != null && b.price !== '' ? ' · ' + sym(b.currency) + Number(b.price).toFixed(0) + L(' / 天', ' / day') : '';
async function drawMyBookings(){
  const box = $('#myBk'); if (!box || isGuest()) return;
  let bs = []; try { bs = await api.myBookings(); } catch { return; }
  const t = todayStr(); bs = bs.filter(b => b.day >= t);
  if (!bs.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<section class="mt-3 sec"><h3>${L(`我的预约 · ${bs.length} 天`, `My bookings · ${bs.length} ${bs.length === 1 ? 'day' : 'days'}`)}</h3>${bs.map(b => `<div class="bkrow"><div class="mid"><span class="dt2">${fmtDay(b.day)}</span><b>${esc(itemName(b))}</b>${sizeBadge(b)} <span class="badge ${b.status === 'booked' ? 'g' : 'p'}">${b.status === 'booked' ? L('已确认', 'Confirmed') : b.expires_at ? T_HOLD() : L('等对方同意', 'Waiting for a yes')}</span>
      <small>${esc(b.nickname)}${b.city ? ' · ' + esc(b.city) : ''}${priceText0({ ...b, price:priceOn(b, b.day) })}</small>
      <small>${b.status === 'booked' ? contacts().filter(([k]) => b[k]).map(([k, n]) => n + ' ' + esc(b[k])).join(' · ') : L('对方同意后，这里会显示联系方式', 'Their contact shows here once they say yes')}</small></div>
      <button class="btn sm" data-cancel="${esc(b.listing_id)}|${b.day}">${L('取消', 'Cancel')}</button></div>`).join('')}</section>`;
  box.querySelectorAll('[data-cancel]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = L('确认取消', 'Yes, cancel'); return; }
    const [id, day] = b.dataset.cancel.split('|');
    try { await api.cancelBooking(id, day); toast(L('已取消预约', 'Booking cancelled')); viewFind(); } catch (ex) { toast(emsg(ex.message)); } });
}
function renderFind(){
  const t = todayStr(), guest = isGuest(), when = curWhen(), span = when ? W.span(when.from, when.to) : null;
  const base0 = cache.filter(l => (filters.brand === 'all' || l.pass_brand === filters.brand) && (filters.gender === 'all' || !l.gender || l.gender === filters.gender));
  const sizes = filters.brand === 'all' ? [] : [...new Set(base0.map(mainSpec).filter(Boolean))].sort(sizeSort);   // §size：选了一种雪具才有，选项 = 这些雪具里真有的尺码
  if (!sizes.includes(filters.size)) filters.size = 'all';
  // §resorts：雪场筛选只留几个大的（Ian 2026-12-14）：Crystal、Stevens、Snoqualmie，加上盐湖城、Denver 一带的雪场；选项只写名字，不重复「能在…用」
  const rsOpts = RS_PICKS.map(o => o.v), RZ = globalThis.Resorts;
  if (RZ && RZ.isReady && !RZ.isReady()) RZ.load?.().then(() => { if ($('#list')) renderFind(); }).catch(() => {});   // 地区按坐标算，雪场表到了再画一次
  if (!rsOpts.includes(filters.resort)) filters.resort = '';
  // 日子之外的筛选（雪具、男女、尺码）先做；日子条上的数字就从这里数，点哪天看到的件数和数字一样
  const base1 = base0.filter(l => (filters.size === 'all' || mainSpec(l) === filters.size) && (!filters.resort || !resortsOf(l).length || resortsOf(l).some(rsPick(filters.resort))) && (guest || (l.available_days || []).some(d => d >= t)));
  // 再按日子：一天 = 那天有空；几天 = 每一天都有空（中间断开的不算）。
  // 游客拿不到日期，没法核对：选了日子就不列东西（Ian 2026-12-12：断开的不能被看成能借），请他登录或先不限日子
  const guestDates = guest && !!span;
  const base = guestDates ? [] : guest || !span ? base1 : base1.filter(l => span.every(d => hasDay(l, d)));
  lastFindBase = base;
  $('#tabs').innerHTML = [['all', L('全部', 'All')], ...GEAR_KEYS.map(k => [k, k === 'other' ? L('其他', 'Other') : gearName(k)])].map(([v,n]) => `<button class="${filters.brand===v?'on':''}" data-b="${v}" ${v === 'all' ? '' : `data-g="${v}"`}>${n}</button>`).join('');
  $('#tabs').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { filters.brand = b.dataset.b; writeWhenUrl(); renderFind(); });
  $('#gtabs').innerHTML = [['all', L('全部', 'All')],['m', GEN('m')],['f', GEN('f')]].map(([v,n]) => `<button class="${filters.gender===v?'on':''}" data-g="${v}">${n}</button>`).join('');
  $('#gtabs').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { filters.gender = b.dataset.g; renderFind(); });
  const st = $('#stabs'); st.hidden = !sizes.length;   // §size / §resorts：有选项才出现
  $('#stabsRow').hidden = filters.brand !== 'all' && !sizes.length; $('#stabsHint').hidden = filters.brand !== 'all';   // 没选雪具：说一句先选雪具
  st.innerHTML = (sizes.length ? `<label class="fsel${filters.size !== 'all' ? ' on' : ''}"><span>${L('尺码', 'Size')}</span><select id="szSel">${[['all', L('全部', 'All')], ...sizes.map(z => [z, z])].map(([v, n]) => `<option value="${esc(v)}" ${filters.size === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '')
    + '';
  // 雪场：和「男 / 女」一样是一排按钮（Ian 2026-12-14：墨绿底选中，跟网站的配色走）
  $('#rtabs').innerHTML = [{ v:'', n:() => L('都行', 'Any') }, ...RS_PICKS].map(o => `<button type="button" class="${filters.resort === o.v ? 'on' : ''}" data-rs="${esc(o.v)}" aria-pressed="${filters.resort === o.v}">${esc(o.n())}</button>`).join('');
  $('#rtabs').querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { filters.resort = b.dataset.rs; renderFind(); });
  const szS = $('#szSel');
  if (szS) szS.onchange = () => { filters.size = szS.value; renderFind(); };
  const mn = $('#fsumMn'), nOn = (filters.gender !== 'all') + (filters.size !== 'all') + !!filters.resort;   // 「筛选」里选了几个
  if (mn) { mn.hidden = !nOn; mn.textContent = nOn; } const fb = $('#fbarFilter'); if (fb) fb.classList.toggle('on', !!nOn);
  const clr = $('#fbarClear'); if (clr) clr.hidden = !nOn;
  // 日子条上每天的件数、日子面板的小点、没货时推荐的日子：也只数范围内的，跟「能借的 · N」对得上
  const g1 = groupNear(base1, getWhere()), in1 = g1.some(g => g.key !== 'all') ? new Set(g1.filter(g => g.key === 'close').flatMap(g => g.items.map(l => l.id))) : null;
  const base1r = in1 ? base1.filter(l => in1.has(l.id)) : base1;
  lastBase1 = base1r; drawWhen(base1r, drawWhenDir); drawFindSum.paint?.();
  const groups = groupNear(base, getWhere());
  const grouped = groups.some(g => g.key !== 'all');
  const nIn = grouped ? groups.filter(g => g.key === 'close').reduce((a, g) => a + g.items.length, 0) : base.length;   // 件数只数范围内的（审查 W2 borrower-6）
  const done = $('#fbarDone'); if (done) done.textContent = guestDates || !nIn ? L('好了', 'Done') : L(`看这 ${nIn} 件`, `Show ${nIn}`);   // 件数写在列表标题和这里，不在搜索条上再写一遍
  const shB = $('#fsumShare'); if (shB) shB.hidden = guestDates;   // 游客选了日子：清单没核对过日子，不给分享
  // 游客拿不到地方（数据库没给大概区域）：列的是各地的，说清楚，不说「附近」
  const wn = getWhere(), wName = wn ? cityName(wn) : '';
  $('#guestNote').innerHTML = guestDates ? ''
    : guest && !grouped ? `<div class="demo">${wName ? L(`各地的都在这儿，登录后看哪些离${/^[\x00-\x7f]/.test(wName) ? ` ${wName} ` : wName}近`, `These are from everywhere. Sign in to see which are near ${wName}`) : L('登录后能看到哪些离你近', 'Sign in to see which ones are near you')} <button type="button" class="linkbtn" data-login>${L('登录', 'Sign in')}</button></div>` : '';
  $('#list').innerHTML = guestDates ? `<div class="empty rise">${gIcon(filters.brand === 'all' ? 'snowboard' : filters.brand)}<h3>${L(`${esc(W.text(when))} 哪些能借，登录后才看得到`, `Sign in to see what is free on ${esc(W.text(when))}`)}</h3>
      <p class="mt-1 mb-0 sub">${L('登录以后，只列出这几天每一天都能借的。', 'Once you sign in, only gear that is free on every one of these days is listed.')}</p>
      <div class="row mt-3"><button type="button" class="btn or" data-login>${L('登录看这几天', 'Sign in')}</button><button type="button" class="btn" data-anyday>${L('先不限日子看看', 'Browse without dates')}</button></div></div>`
    : base.length ? findGroupsHTML(groups, guest) : emptyFind(when, base1r, span);
  const anyB = $('#list [data-anyday]'); if (anyB) anyB.onclick = () => { store.sset('bim_held', JSON.stringify(curWhen())); setDates(null); };   // 日子先存着，登录后还用
  // 登录：登录页顶替这一条历史；卡片上的「登录」带着那一件，登录完直接打开它的预约框
  $('#app').querySelectorAll('[data-login]').forEach(b => b.onclick = () => goSignIn(findSignNext(b.closest('.gc')?.dataset.lid), true));
  $('#list').querySelectorAll('[data-rad]').forEach(b => b.onclick = () => { const cur = getWhere(); if (!cur) return; setWhere(Object.assign(cur, { r: +b.dataset.rad })); drawFindSum.paint?.(); renderFind(); });
  $('#list').querySelectorAll('[data-book]').forEach(b => b.onclick = () => bookDialog(cache.find(x => x.id === b.dataset.book), b.closest('.gc'), curWhen()));
  $('#list').querySelectorAll('[data-share]').forEach(b => b.onclick = () => shareItem(cache.find(x => x.id === b.dataset.share)));
  if (focusItemId && (findFresh || !bookAfter)) {   // 要预约的那件：等新数据（登录后的价格、日子）到了再开
    const id = focusItemId, book = bookAfter === id && findFresh;
    const target = $('#list').querySelector(`.gc[data-lid="${CSS.escape(id)}"]`);
    if (target || findFresh) { focusItemId = ''; if (book) bookAfter = ''; }
    if (target) {
      target.classList.add('gc-focus');
      setTimeout(() => target.scrollIntoView({ block:'center', behavior: prefersMotion() ? 'smooth' : 'auto' }), 80);
      setTimeout(() => target.classList.remove('gc-focus'), 3600);
    }
    const l = book && cache.find(x => x.id === id);   // 卡片被日子筛掉了也照样打开（预约框里自己挑日子）
    if (l && !l.is_mine) setTimeout(() => { if (routePath() !== 'find' || document.querySelector('dialog[open]')) return;
      bookDialog(l, target && target.isConnected ? target : null, curWhen());
      setTimeout(function wait(){ if (document.querySelector('dialog.bkd')) return setTimeout(wait, 600); if (routePath() === 'find') maybeIntro(); }, 1500); }, target ? 700 : 80);   // 预约框关上以后再出介绍
  }
  $('#list').querySelectorAll('[data-day1]').forEach(b => b.onclick = () => setDates({ from:b.dataset.day1, to:b.dataset.day1 }));
  $('#list').querySelectorAll('[data-redates]').forEach(b => b.onclick = () => pickDays());
  $('#list').querySelectorAll('[data-allf]').forEach(b => b.onclick = () => { filters.brand = 'all'; filters.gender = 'all'; filters.size = 'all'; filters.resort = ''; writeWhenUrl(); renderFind(); });
  $('#list').querySelectorAll('[data-alert]').forEach(b => b.onclick = () => alertSheet(null, filters.brand, filters.from, filters.gender));
  if (!guest && base.length) {
    $('#list').insertAdjacentHTML('beforeend', `<p class="hint ta-c mt-4">${L('想要的那天没有？', 'Nothing on the day you want?')} <button type="button" class="linkbtn" id="homeAl">${L('设个提醒', 'Set an alert')}</button>${L('，有货了发邮件告诉你。', ' and we will email you when one shows up.')}</p>`);
    $('#homeAl').onclick = () => alertSheet(null, filters.brand, filters.from, filters.gender);
  }
}
// 列表标题：不再写范围（范围在搜索条的地方胶囊里）。最上面一个「能借的 · N 件」（N = 全部）；远一点的、没写地方的照旧分开，小标题写它自己几件
// 审查 W2 borrower-6 / newcomer-2：「能借的 · N」只数范围内的；范围外的小标题写「超出 N 英里」；范围内一件都没有就照实说，给一键扩大范围。
// 游客没有地方可比（各地的混在一起）：标题写「各地能借的」
const findGroupsHTML = (groups, guest) => { const gs = groups.filter(g => g.items.length), grouped = gs.some(g => g.key !== 'all'), r = radiusOf(getWhere());
  const n = grouped ? gs.filter(g => g.key === 'close').reduce((a, g) => a + g.items.length, 0) : gs.reduce((a, g) => a + g.items.length, 0);
  const title = g => g.key === 'far' ? L(`超出 ${r} 英里`, `Beyond ${r} mi`) : g.title;
  const head = grouped && !n ? `<div class="empty">${gIcon(filters.brand === 'all' ? 'goggles' : filters.brand)}<h3>${L(`${r} 英里内还没人出借`, `Nothing within ${r} mi yet`)}</h3>
      <div class="row mt-3">${RADII.filter(x => x > r && x >= 50).map(x => `<button type="button" class="btn sm" data-rad="${x}">${L(`看 ${x} 英里内`, `Within ${x} mi`)}</button>`).join('')}</div></div>`
    : `<h2 class="grp-h">${grouped || !guest ? L('能借的', 'Available') : L('各地能借的', 'Available everywhere')}<span class="n">· ${L(`${n} 件`, `${n}`)}</span></h2>`;
  return head + gs.map(g => (g.key === 'all' || g.key === 'close' ? '' : `<h3 class="grp-h grp-sub">${esc(title(g))}<span class="n">· ${L(`${g.items.length} 件`, `${g.items.length}`)}</span></h3>`) + g.items.map(cardHTML).join('')).join(''); };
/* ===== §find dates (puppy) ===== 找雪具的日子：一周日子条（左右滑）、几天的日子条换成一个日期块、按日子筛选、空的时候怎么办 */
// 用 Dev A 的 §when；还没合进来时用下面这几行本地的（同样的存法 bim_when）
const W = {
  get: () => typeof getWhen === 'function' ? getWhen() : wGet(),
  set: w => typeof setWhen === 'function' ? setWhen(w) : wSet(w),
  text: w => typeof whenText === 'function' ? whenText(w) : wText(w),
  span: (a, b) => typeof spanDays === 'function' ? spanDays(a, b) : wSpan(a, b),
  fromParams: q => typeof whenFromParams === 'function' ? whenFromParams(q) : wParams(q),
  sheet: o => typeof whenSheet === 'function' ? whenSheet(o) : Promise.resolve(undefined),
  hasSheet: () => typeof whenSheet === 'function',
};
function wSpan(a, b){ const out = []; for (let d = a; d <= b && out.length < 62; d = addDays(d, 1)) out.push(d); return out; }
function wClean(w){ const t = todayStr(); if (!w || !/^\d{4}-\d\d-\d\d$/.test(w.from || '') || !/^\d{4}-\d\d-\d\d$/.test(w.to || '') || w.to < w.from || w.to < t) return null;
  const from = w.from < t ? t : w.from; return wSpan(from, w.to).length > 31 ? null : { from, to:w.to }; }
function wGet(){ try { return wClean(JSON.parse(localStorage.getItem('bim_when') || 'null')); } catch { return null; } }
function wSet(w){ try { w ? localStorage.setItem('bim_when', JSON.stringify(w)) : localStorage.removeItem('bim_when'); } catch {} }
const wParams = q => wClean({ from:q.get('from') || '', to:q.get('to') || q.get('from') || '' });
function wText(w){ if (!w) return ''; const n = wSpan(w.from, w.to).length, a = parseYmd(w.from), z = parseYmd(w.to);
  if (n === 1) return L(`${md(w.from)}，${wd(w.from)}`, `${wd(w.from)}, ${md(w.from)}`);
  const r = a.getMonth() === z.getMonth() ? `${md(w.from)}–${z.getDate()}` : `${md(w.from)}–${md(w.to)}`; return L(`${r}，${n} 天`, `${r}, ${n} days`); }
const curWhen = () => filters.from ? { from:filters.from, to:filters.to || filters.from } : null;
const hasDay = (l, d) => (l._set || (l._set = new Set(l.available_days || []))).has(d);
// 换日子只改网址（replaceState），不走 route：不重新加载、不回到顶上、不重放换页动画
function writeWhenUrl(){ const q = new URLSearchParams(location.hash.split('?')[1] || '');
  if (filters.from) { q.set('from', filters.from); q.set('to', filters.to || filters.from); } else { q.delete('from'); q.delete('to'); }
  if (GEAR[filters.brand] && q.get('near')) q.set('gear', filters.brand); else q.delete('gear');
  try { history.replaceState(history.state, '', location.pathname + location.search + '#/find' + (q.toString() ? '?' + q : '')); } catch {} }
function setDates(w){ const mode = x => !x ? 's' : x.from === x.to ? 's' : 'c', swap = mode(curWhen()) !== mode(w) && !isGuest();
  const apply = () => { filters.from = w ? w.from : ''; filters.to = w ? w.to : ''; W.set(w || null); if (w) store.sset('bim_held', null); if (w) stripWk = weekOf(w.from); writeWhenUrl(); renderFind(); };
  if (swap && vtOK()) vtRun(apply, null, ['vt-route']); else apply(); }   // 日子条 ↔ 日期块：顶栏高度一起变，下面的内容跟着平移
let lastBase1 = [];   // 日子之外筛过的那一份：日子条和日子面板里的小点都从这里数
async function pickDays(){ const counts = new Map(); lastBase1.forEach(l => (l.available_days || []).forEach(d => counts.set(d, (counts.get(d) || 0) + 1)));
  const r = await W.sheet({ from:filters.from || null, to:filters.to || null, counts }); if (r !== undefined) setDates(r); }
// 一周的日子条：周一开始；0 = 这周，最多往后 25 周
let stripWk = 0; const MAX_WK = 25;
const monday = k => { const t = parseYmd(todayStr()); return ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7) + 7 * k)); };
const weekOf = d => Math.max(0, Math.min(MAX_WK, Math.floor((parseYmd(d) - parseYmd(monday(0))) / (7 * 864e5))));
const CAL_IC = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`;
function drawWhen(base1, dir){
  const slot = $('#whenSlot'); if (!slot) return;
  const when = curWhen(), multi = when && when.from !== when.to, guest = isGuest();
  // 日子条一直在（Ian 2026-12-12）：选了几天就把那几天一起亮起来；游客也有，只是不显示件数（游客拿不到每天的数）
  const t = todayStr(), m = monday(stripWk), days = Array.from({ length:7 }, (_, i) => addDays(m, i));
  const count = d => base1.reduce((n, l) => n + (hasDay(l, d) ? 1 : 0), 0);
  const sel = when && !multi ? days.indexOf(when.from) : -1, inR = d => !!when && multi && d >= when.from && d <= when.to;
  // 月份只在最上面写一次（跨月写「12 月 – 1 月」），下面每格只写几号（Ian 2026-12-12）
  const m0 = parseYmd(days[0]).getMonth(), m6 = parseYmd(days[6]).getMonth(), mName = m => L(`${m + 1} 月`, MONTHS[m].slice(0, 3));
  const mon = m0 === m6 ? mName(m0) : `${mName(m0)} – ${mName(m6)}`;
  const label = multi ? W.text(when) : (stripWk === 0 ? L('本周 ', 'This week ') : stripWk === 1 ? L('下周 ', 'Next week ') : '') + `${md(days[0])}–${md(days[6])}`;   // Ian 2026-12-15：照手机上那版写「本周 12/14–12/20」
  const tiles = days.map(d => { const past = d < t, n = past || guest ? 0 : count(d), dd = parseYmd(d).getDay(), we = dd === 0 || dd === 6;
    return `<button type="button" class="dt${past ? ' past' : ''}${!past && !n && !guest ? ' zero' : ''}${we ? ' we' : ''}${inR(d) ? ' inr' : ''}" data-day="${d}" ${past ? 'disabled' : ''} aria-pressed="${!!when && (when.from === d || inR(d))}" aria-label="${md(d)} ${wd(d)}${d === t ? L('，今天', ', today') : ''}${past ? '' : L(`，${n} 件`, `, ${n} available`)}">
      <small>${d === t ? L('今天', 'Today') : wd(d)}</small><b class="mono">${parseYmd(d).getDate()}</b><i>${past || guest ? '' : n ? L(`${n}件`, `${n}`) : '—'}</i></button>`; }).join('');
  let strip = $('.wstrip', slot);
  if (!strip) {
    slot.innerHTML = `<div class="wstrip"><div class="wk"><button type="button" class="wk-b" data-wk="-1" aria-label="${L('上一周', 'Previous week')}">‹</button><b class="wk-l"></b><button type="button" class="wk-b" data-wk="1" aria-label="${L('下一周', 'Next week')}">›</button></div>
      <div class="dts"><span class="dt-ind" hidden></span><div class="dts-in"></div></div></div>`;
    strip = $('.wstrip', slot);
    strip.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => shiftWeek(Number(b.dataset.wk)));
    const pk = $('.wk-pick', strip); if (pk) pk.onclick = pickDays;
    // 左右划换周（只认横着划，竖着滚不受影响）
    const dts = $('.dts', strip); let x0 = null, y0 = 0;
    let drag = false; const inn = () => $('.dts-in:not(.dts-out)', dts);
    dts.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; drag = false; });
    dts.addEventListener('pointermove', e => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { drag = true; try { dts.setPointerCapture(e.pointerId); } catch {} }
      if (drag && prefersMotion()) { const i = inn(); i.style.transition = 'none'; i.style.transform = `translateX(${dx * .6}px)`; } });   // 跟着手指走
    const end = e => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; const i = inn();
      if (drag && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) { i.style.transform = ''; i.style.transition = '';
        dts.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture:true, once:true }); setTimeout(() => dts.dispatchEvent(new Event('click')), 0);   // 只吞掉这一次划完后的点
        shiftWeek(dx < 0 ? 1 : -1); }
      else if (drag) { i.style.transition = `transform var(--dur-calm) var(--ease-slide)`; i.style.transform = ''; }   // 没划够：弹回去
      drag = false; };
    dts.addEventListener('pointerup', end); dts.addEventListener('pointercancel', end);
  }
  $('.wk-l', strip).textContent = label;
  strip.querySelector('[data-wk="-1"]').disabled = stripWk <= 0; strip.querySelector('[data-wk="1"]').disabled = stripWk >= MAX_WK;
  const box = $('.dts', strip), inner = $('.dts-in', box);
  if (dir && inner.innerHTML && prefersMotion()) {   // 旧的一周往一边滑走，新的一周从另一边滑进来
    const old = inner.cloneNode(true); old.className = 'dts-in dts-out ' + (dir > 0 ? 'out-l' : 'out-r'); old.querySelectorAll('button').forEach(b => b.tabIndex = -1);
    box.appendChild(old); setTimeout(() => old.remove(), durMs('--dur-calm') + 50);
    inner.classList.remove('in-r', 'in-l'); void inner.offsetWidth; inner.classList.add(dir > 0 ? 'in-r' : 'in-l');
  }
  inner.innerHTML = tiles; strip.dataset.wk = String(stripWk);
  const ind = $('.dt-ind', box); ind.hidden = sel < 0; if (sel >= 0) ind.style.setProperty('--i', sel);
  inner.querySelectorAll('[data-day]').forEach(b => b.onclick = () => stripTap(b.dataset.day));
}
// 审查 W2 borrower-3：选着几天时，点日子条不再悄悄换成一天。挨着的一天 = 加上；两头的一天 = 去掉；别的日子 = 只看那天，底下给「撤销」
function stripTap(d){
  const w = curWhen();
  if (!w || w.from === w.to) return setDates(w && w.from === d ? null : { from:d, to:d });
  const n = W.span(w.from, w.to).length;
  if (d === addDays(w.to, 1) && n < 31) return setDates({ from:w.from, to:d });
  if (d === addDays(w.from, -1) && n < 31) return setDates({ from:d, to:w.to });
  if (d === w.from) return setDates({ from:addDays(w.from, 1), to:w.to });
  if (d === w.to) return setDates({ from:w.from, to:addDays(w.to, -1) });
  setDates({ from:d, to:d }); undoBar(L(`改成只看 ${md(d)} 了`, `Now showing ${md(d)} only`), () => setDates(w));
}
function undoBar(msg, undo){
  let u = $('#w2Undo'); if (u) { clearTimeout(u._t); u.remove(); }
  u = document.createElement('div'); u.id = 'w2Undo'; u.className = 'w2-undo'; u.setAttribute('role', 'status');
  u.innerHTML = `<span>${esc(msg)}</span><button type="button" class="w2-undo-b">${L('撤销', 'Undo')}</button>`;
  document.body.appendChild(u);
  const bye = () => { clearTimeout(u._t); u.remove(); };
  $('button', u).onclick = () => { bye(); undo(); };
  u._t = setTimeout(bye, 5000);
  addEventListener('hashchange', bye, { once:true });
}
function shiftWeek(k){ const n = Math.max(0, Math.min(MAX_WK, stripWk + k)); if (n === stripWk) return; stripWk = n;
  // 选着的那天跟着挪 7 天（同一个星期几）；挪到过去了就改成今天
  if (filters.from && filters.from === filters.to) { let d = addDays(filters.from, 7 * k); if (d < todayStr()) d = todayStr(); filters.from = filters.to = d; W.set(curWhen()); writeWhenUrl(); }
  const keep = renderFind; drawWhenDir = k; keep(); drawWhenDir = 0; }
let drawWhenDir = 0;
// 没有东西时：一天 → 推荐附近有货的两天；几天 → 换几天 / 只看第一天；筛选太多 → 看全部
function emptyFind(when, base1, span){
  const icon = gIcon(filters.brand === 'all' ? 'goggles' : filters.brand), filtered = filters.brand !== 'all' || filters.gender !== 'all' || filters.size !== 'all' || !!filters.resort;
  if (!when || isGuest()) return `<div class="empty">${icon}<h3>${L('暂时还没有东西', 'Nothing here yet')}</h3>${filtered ? `<div class="row mt-3"><button type="button" class="btn sm" data-allf>${L('看全部', 'Show all')}</button></div>` : ''}</div>`;
  const al = `<button type="button" class="btn sm" data-alert>${L('设个提醒', 'Set an alert')}</button>`;
  if (span.length === 1) {
    const t = todayStr(), near = Array.from({ length:14 }, (_, i) => addDays(monday(weekOf(when.from)), i)).filter(d => d >= t && d !== when.from)
      .map(d => [d, base1.filter(l => hasDay(l, d)).length]).filter(x => x[1]).sort((a, b) => Math.abs(parseYmd(a[0]) - parseYmd(when.from)) - Math.abs(parseYmd(b[0]) - parseYmd(when.from))).slice(0, 2);
    return `<div class="empty">${icon}<h3>${L(`${md(when.from)} 还没人出借`, `Nothing listed for ${md(when.from)}`)}</h3><div class="row mt-3">${near.map(([d, n]) => `<button type="button" class="btn sm" data-day1="${d}">${L(`看 ${md(d)}（${n} 件）`, `See ${md(d)} (${n})`)}</button>`).join('')}${al}</div></div>`;
  }
  const r = W.text(when).split(/，|, /)[0];
  return `<div class="empty">${icon}<h3>${L(`${r} 没有能连着借 ${span.length} 天的`, `Nothing free for all ${span.length} days of ${r}`)}</h3><div class="row mt-3">${W.hasSheet() ? `<button type="button" class="btn sm" data-redates>${L('换几天', 'Change days')}</button>` : ''}<button type="button" class="btn sm" data-day1="${when.from}">${L(`只看 ${md(when.from)}`, `Just ${md(when.from)}`)}</button>${al}</div></div>`;
}
/* ===== end §find dates ===== */
// 雪具卡片 .gc：名字和价格、周末价、介绍、出租人/城市/距离、最近 5 个能借的日子、预约按钮
// 雪具小图标（round 2：每种一个颜色）
const GICONS = {
  snowboard:'<rect x="9.5" y="2.5" width="5" height="19" rx="2.5" transform="rotate(35 12 12)"/><path d="M9 10.5l3.5 1.5M11.5 14l3.5 1.5"/>',
  ski:'<path d="M8 21V6q0-3 2-3M16 21V6q0-3 2-3M5.5 14h5M13.5 14h5"/>',
  pants:'<path d="M7 3h10l1.5 18h-4.5L12 11l-2 10H5.5z"/>',
  goggles:'<path d="M3 9.5h18v4a3 3 0 0 1-3 3h-3l-3-2-3 2H6a3 3 0 0 1-3-3z"/>',
  other:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>' };
const gKey = k => GICONS[k] ? k : 'other';
const gIcon = k => `<span class="gi" data-g="${gKey(k)}" aria-hidden="true"><svg viewBox="0 0 24 24">${GICONS[gKey(k)]}</svg></span>`;
// 骨架卡片：数据还没到时占住位置（不再出现「正在加载…」那行字）；data-loading 让换页等它一下
const skelCards = (n = 3) => Array.from({ length:n }, () => `<div class="skel skel-wait" data-loading aria-hidden="true"><i></i><i></i><i></i></div>`).join('') + `<p class="sr-only" role="status">${L('正在加载', 'Loading')}</p>`;
const dayChip = (d, cls = '') => `<span class="chip day ${cls}"><span class="mono">${md(d)}</span> ${wd(d)}</span>`;
// 雪具卡片 = 原网站的票根（Ian 2026-12-14：「雪具的卡片我们回到这个设计」）：左边名字 + 小标签、备注、哪几天可租、物主 · 地方；
// 中间虚线撕口；右边票根是价格和「预约」。不再有图标、雪场行、日期小方块和「分享」（Ian：找雪具里分享按钮不要了）
function tkDays(l, when, t){
  const open = (l.available_days || []).filter(d => d >= t);
  if (when) { const span = W.span(when.from, when.to); return span.length > 1 ? L(`${span.length} 天都能借`, `Free all ${span.length} days`) : L(`${md(when.from)} ${wd(when.from)} 能借`, `Free ${md(when.from)} ${wd(when.from)}`); }
  if (!open.length) return '';
  const wkEnd = addDays(t, 6 - ((parseYmd(t).getDay() + 6) % 7)), thisWk = open.filter(d => d <= wkEnd);
  if (thisWk.length) return L('本周可租 ', 'This week ') + thisWk.map(d => d === t ? L('今天', 'today') : wd(d)).join(' ');
  return L(`${md(open[0])} ${wd(open[0])} 起可租`, `Free from ${md(open[0])} ${wd(open[0])}`);
}
const seenCards = new Set();
function cardHTML(l){
  const t = todayStr(), guest = isGuest(), when = curWhen(), span = when ? W.span(when.from, when.to) : null;
  const hasPrice = hasNum(l.price), wkend = hasPrice && hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price);
  const day1 = span && span.length === 1 ? span[0] : null, total = span && span.length > 1 && hasPrice ? span.reduce((a, d) => a + Number(priceOn(l, d)), 0) : null;
  const who = guest ? (l.area ? `<p class="tk-who">${esc(l.area)}</p>` : '')
    : `<p class="tk-who"><b>${esc(l.nickname || '')}</b>${l.city ? ` · ${esc(l.city)}` : ''}${l._mi != null ? ` · ${esc(distLabel(l._mi, l._approx))}` : ''}</p>`;
  const days = guest ? L('登录后看哪天能借', 'Sign in to see open days') : tkDays(l, when, t);
  const price = guest ? `<p class="tk-pu">${L('登录后<br>看价格', 'Sign in<br>for price')}</p>`
    : hasPrice ? `<p class="tk-p">${money(l, day1 ? priceOn(l, day1) : l.price)}</p><p class="tk-pu">${L('USD / 天', 'USD / day')}</p>${total != null ? `<p class="tk-pu">${L(`${span.length} 天共 `, `${span.length} days `)}${money(l, total)}</p>` : wkend && !day1 ? `<p class="tk-pu">${L('周末 ', 'Wknd ')}${money(l, l.price_weekend)}</p>` : ''}`
    : `<p class="tk-pu">${L('价格<br>私聊', 'Price to<br>discuss')}</p>`;
  const cta = guest ? `<button class="btn or tk-go" data-login>${L('登录', 'Sign in')}</button>`
    : l.is_mine ? `<a class="btn tk-go" href="#/edit/${esc(l.id)}">${L('编辑', 'Edit')}</a>` : `<button class="btn or tk-go" data-book="${esc(l.id)}">${T_BOOK()}</button>`;
  const fresh = !seenCards.has(l.id); seenCards.add(l.id);   // 只有第一次出现的卡片浮上来，重画时不再放
  return `<article class="gc tk${fresh ? ' rise' : ''}" data-g="${gKey(l.pass_brand)}" data-lid="${esc(l.id)}">
    <div class="tk-main"><h3 class="tk-h"><span class="gc-name">${esc(itemName(l))}</span><span class="gc-tags">${genBadge(l)}</span></h3>
      ${l.notes ? `<p class="tk-note">${esc(l.notes)}</p>` : ''}${days ? `<p class="tk-days">${days}</p>` : ''}${who}</div>
    <div class="tk-stub"><div class="tk-price">${price}</div>${cta}</div></article>`;
}
const T_BOOK = () => L('预约', 'Book'), T_CLOSE = () => L('收起', 'Close');
const T_HOLD = () => L('等待回复，48小时内有效', 'Waiting for a reply, open for 48 hours');   // §security (puppy)
// 预约对话框：挡住后面，里面挑日子（可以不连着），写去哪滑，发送后关上，提示，然后「我的租赁」轻轻一跳
// 预约对话框（dates-first）：只借连着的几天；从搜索带进来的日子已经选好；底下写清楚平日几天、周末几天、一共多少
function bookDialog(l, card, when){
  const t = todayStr(), openList = (l.available_days || []).filter(d => d >= t), open = new Set(openList);
  let pick = null;   // {from, to}，一天就是 from === to
  if (when && W.span(when.from, when.to).every(d => open.has(d))) pick = { from:when.from, to:when.to };
  const tags = sizeBadge(l) + (l.gender ? `<span class="badge gd">${GEN(l.gender)}</span>` : '');   // 规格和男女放在物主 / 价格这一行，不压到「选日子」
  const meta = `<div class="gc-meta bkd-meta"><span class="who">${esc(l.nickname || '')}</span>${l.city ? `<span>${esc(l.city)}</span>` : ''}${l._mi != null ? `<span>${esc(distLabel(l._mi, l._approx))}</span>` : ''}<span class="bkd-tags">${tags}</span>${hasNum(l.price) ? `<span class="grow"></span><span><span class="mono bkd-p">${money(l, l.price)}</span>${L('/天', '/day')}</span>` : ''}</div>`;
  // 去哪滑：必填（标 *）；只能在一个雪场用就先填好，几个的话放进提示里；选了雪场筛选也先填上
  const rsList = resortsOf(l), rs0 = rsList.length === 1 ? rsLabel(rsList[0]) : filters.resort && (!rsList.length || rsList.includes(filters.resort)) ? rsLabel(filters.resort) : '';
  const rsPh = rsList.length > 1 ? rsList.slice(0, 2).map(rsLabel).join(' / ') + (rsList.length > 2 ? '…' : '') : L('比如 Stevens Pass', 'e.g. Stevens Pass');
  const body = `${meta}${resortsRow(l, 'gc-rs bkd-rs')}
    <h3 class="bkd-h">${L('选日子', 'Pick days')}</h3><p class="hint mb-2">${L('选连着的几天，只借一天就点一下', 'Pick days in a row, or tap once for one day')}</p>
    <div class="bkd-cal" id="bkCal"></div>
    <div class="field mt-4"><label for="bkResort">${L('去哪滑', 'Where are you riding')}<b class="req" aria-hidden="true"> *</b></label><input type="text" id="bkResort" maxlength="40" required aria-required="true" placeholder="${esc(rsPh)}" value="${esc(rs0)}"></div>
    <div class="field"><label for="bkNote">${L('留句话', 'Add a note')}</label><input type="text" id="bkNote" maxlength="150"></div>
    <p class="hint">${L('提交后对方会收到邮件。对方同意了才算数，同意后你就能看到联系方式。', 'They get an email. It counts once they say yes, and then you can see how to reach them.')}</p>
    <div class="row mt-2"><span class="grow"></span><button type="button" class="linkbtn mute" data-rp>${L('举报', 'Report')}</button></div>`;
  // 出错的话写在「发送预约」旁边（以前在对话框最底下，被底栏挡住，看不见为什么没发出去）
  const foot = `<p class="err w2-bkerr" id="bkErr" role="alert"></p><div class="bkd-sum" id="bkSum"></div><button type="button" class="btn or" id="bkGo" disabled>${L('发送预约', 'Send request')}</button>`;
  let el, close, rel = null;   // 卡片「长」成预约对话框（View Transitions）；不支持时照旧打开
  const build = () => {
    ({ el, close } = openDialog({ title: itemName(l), body, foot, blocking:true, cls:'bkd', onDismiss: () => backToCard(), onClose: () => { if (rel) rel(); } }));
    rel = w2DlgHist(el, () => backToCard());   // 手机的「后退」先关预约框
    el.dataset.g = gKey(l.pass_brand); $('.dlg-head', el).insertAdjacentHTML('afterbegin', iconOf(l));
    const cal = $('#bkCal', el), go = $('#bkGo', el), err = $('#bkErr', el);
    const days = () => pick ? W.span(pick.from, pick.to) : [];
    let shown = 0;   // 总价从上一次的数「数」到新的数
    const sum = () => { const ds = days(), n = ds.length; go.disabled = !n;
      if (!n) { $('#bkSum', el).innerHTML = `<span class="hint">${L('还没选日子', 'No days yet')}</span>`; shown = 0; return; }
      if (!hasNum(l.price)) { $('#bkSum', el).innerHTML = `<b>${L(`${n} 天`, `${n} ${n === 1 ? 'day' : 'days'}`)}</b><span class="hint">${L('价格私聊', 'Price to discuss')}</span>`; return; }
      const we = ds.filter(isWeekend), wk = ds.length - we.length, pW = Number(priceOn(l, we[0] || '')), pD = Number(l.price), total = ds.reduce((a, d) => a + Number(priceOn(l, d)), 0);
      const row = (k, c, p) => c ? `<span>${k} ${c} ${L('天', c === 1 ? 'day' : 'days')} × <span class="mono">${money(l, p)}</span></span>` : '';
      const split = we.length && hasNum(l.price_weekend) && Number(l.price_weekend) !== pD;
      $('#bkSum', el).innerHTML = `<div class="bkd-rows">${split ? row(L('平日', 'Weekday'), wk, pD) + row(L('周末', 'Weekend'), we.length, pW) : row('', n, pD)}</div><b>${L('一共', 'Total')} <span class="mono" id="bkTot">${money(l, shown)}</span></b>`;
      const from = shown; shown = total; tween(durMs('--dur-brisk'), k => { const x = $('#bkTot', el); if (x) x.textContent = money(l, Math.round(mix(from, total, k))); }, { ease:easeOut }); };
    // Dev A 的 WhenCal：连着的几天、中间借不了就不连并提示；周末价不同时在日子下面写价格
    const label = d => hasNum(l.price) && hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price) ? money(l, priceOn(l, d)) : '';
    if (!openList.length) cal.innerHTML = `<p class="hint">${L('这件暂时没有能借的日子', 'No open days right now')}</p>`;
    else WhenCal.mount(cal, { from: pick ? pick.from : null, to: pick ? pick.to : null, open, dot:'open', label, onChange: w => { pick = w || null; sum(); } });
    sum();
    $('[data-rp]', el).onclick = () => reportSheet(l);
    go.onclick = async () => {
      const resort = $('#bkResort', el).value.trim(), words = $('#bkNote', el).value.trim();
      const ri = $('#bkResort', el);
      if (!resort) { err.textContent = L('先写去哪滑', 'Say where you are riding first'); ri.scrollIntoView({ block:'center', behavior: prefersMotion() ? 'smooth' : 'auto' }); ri.focus({ preventScroll:true }); return; }
      // 这件只能在某几个雪场用，写的不是那几个：提醒一次，再点就照样发
      const low = x => String(x || '').toLowerCase().replace(/\s+/g, ''), hit = !rsList.length || rsList.some(x => [x, rsLabel(x)].some(n => low(n).includes(low(resort)) || low(resort).includes(low(n))));
      if (!hit && go.dataset.w2warned !== resort) { go.dataset.w2warned = resort; err.textContent = L(`这件只能在 ${rsList.map(rsLabel).join('、')} 用，确定的话再点一次`, `This one is only for ${rsList.map(rsLabel).join(', ')}. Tap again if you are sure`); return; }
      err.textContent = ''; go.disabled = true; go.setAttribute('aria-busy', 'true'); go.textContent = L('发送中…', 'Sending…');
      try { const ds = days(), res = await api.book(l.id, ds, L('去 ', 'Going to ') + resort + (words ? '；' + words : '')); cache = null;
        w2NoteSent(l, ds, res);   // 记下来：被拒绝、过期了，「没约成」里也有；对方回复了头像上有小红点
        const sent = res && res.expires_at ? T_HOLD() : L('已提交，等对方同意', 'Sent. Waiting for a yes');   // 服务器给了有效期（迁移跑过了）才说 48 小时
        await backToCard(); w2Toast(DEMO ? sent + L('（预览模式不会真的发邮件）', ' (preview mode sends no real email)') : sent, L('查看我的预约', 'See my request'), () => { rSide = 'r'; location.hash = '#/rentals'; });
        replay($('.tb a:nth-of-type(2) svg'), 'hop');   // 底栏「我的租赁」轻轻一跳：预约在那里
        try { cache = isGuest() ? await api.listGuest() : await api.listPublic(); } catch {}
        if (cache && $('#list')) (vtOK() ? moveCards(() => renderFind()) : renderFind()); }
      catch (ex) { err.textContent = emsg(ex.message); go.removeAttribute('aria-busy'); go.textContent = L('发送预约', 'Send request'); go.disabled = !pick; } };
  };
  // 关上时缩回那张卡片（不支持 View Transitions 或卡片已经不在时，照常滑下去）
  const backToCard = () => {
    if (!vtOK() || !card || !card.isConnected || !el) return close();
    el.style.viewTransitionName = 'bkm';
    return new Promise(res => vtRun(() => { el.style.viewTransitionName = ''; close({ instant:true }); card.style.viewTransitionName = 'bkm'; },
      () => { card.style.viewTransitionName = ''; res(); }, ['vt-morph']));
  };
  morph(card, 'bkm', build, () => el);
}
/* ===== §report (puppy) ===== */
// 举报：只有管理员看得到，被举报的人不知道是谁（隐私政策里写过）
function reportSheet(l){
  const sh = w2Sheet(L('举报这件', 'Report this'), L('只有管理员能看到，对方不会知道是谁举报的。', 'Only the admin sees this. They are not told who sent it.'), `
    <div class="field"><label for="rpWhy">${L('原因', 'Reason')}</label><textarea id="rpWhy" rows="3" maxlength="300"></textarea></div>
    <button class="btn or block" id="rpGo" data-foot>${L('提交举报', 'Send report')}</button><div class="err" id="rpErr" role="alert"></div>`);
  const go = $('#rpGo', sh);
  go.onclick = async () => { const why = $('#rpWhy', sh).value.trim();
    if (!why) { $('#rpErr', sh).textContent = L('写一句原因吧', 'Write a short reason'); $('#rpWhy', sh).focus(); return; }
    go.disabled = true;
    try { await api.report(l.id, why); await closeDlg(sh); toast(L('已举报，谢谢', 'Reported. Thank you')); }
    catch (ex) { $('#rpErr', sh).textContent = emsg(ex.message); go.disabled = false; } };
}
/* ===== end §report ===== */
// §w2 book：提醒记着当时在哪找（数据库里没有地方这一栏，先存在这台手机上，点提醒就按那里搜）
const w2AlKey = (b, g, d) => `${b}|${g || ''}|${d}`;
const w2AlGet = () => { try { return JSON.parse(localStorage.getItem('bim_alert_where:' + (session && session.uid)) || '{}') || {}; } catch { return {}; } };
const w2AlertWhere = a => w2AlGet()[w2AlKey(a.pass_product, a.gender, a.day)] || null;
const w2AlertHref = (a, w) => { const x = w || getWhere(); return x && x.q ? findHref(x, { from:a.day, to:a.day }, a.pass_product) : ''; };
function alertSheet(done, b0, d0, g0){ let brand = GEAR[b0] && b0 !== 'other' ? b0 : 'snowboard', gender = g0 === 'm' || g0 === 'f' ? g0 : ''; const day0 = d0 && d0 >= tomorrowStr() ? d0 : tomorrowStr();
    const to0 = !done && d0 && filters.from === d0 && filters.to && filters.to > day0 ? filters.to : '';   // 从找雪具几天的搜索过来：几天都带上
    const where = getWhere(), wl = where ? (where.label || where.q) : '';
    const sh = w2Sheet(L('有货了告诉我', 'Tell me when one opens'), L('说说你想要什么。有合适的挂出来，就发邮件告诉你。', 'Say what you are looking for. When something fits, we email you.'), `
      <div class="field"><label for="alGear">${L('想租什么', 'What do you need')}</label><select id="alGear" class="inp">${GEAR_KEYS.filter(k => k !== 'other').map(k => `<option value="${k}" ${brand === k ? 'selected' : ''}>${gearName(k)}</option>`).join('')}</select></div>
      <div class="field"><label>${L('男 / 女', 'Men / Women')}</label><div class="cols-3 opts">${optHTML('data-g', 'm', GEN('m'), gender === 'm')}${optHTML('data-g', 'f', GEN('f'), gender === 'f')}${optHTML('data-g', '', L('都行', 'Either'), gender === '')}</div></div>
      <div class="field" id="alSize"><div id="alSizeBox">${sizeInputHTML(brand)}</div><span class="hint">${L('提醒还是按雪具和日子发；尺码会写在你的介绍前面，出租人一眼能看到', 'Alerts still go by gear and day; the size goes at the start of your note so owners see it')}</span></div>
      <div class="field"><label for="alDay">${L('哪几天', 'Which days')}</label><div class="w2-al-days"><input type="date" id="alDay" min="${tomorrowStr()}" value="${day0}"><span>${L('到', 'to')}</span><input type="date" id="alTo" min="${tomorrowStr()}" value="${to0}" aria-label="${L('到哪天（选填）', 'Until (optional)')}"></div><span class="hint">${L('只要一天，后面空着就行', 'For one day, leave the second one empty')}</span></div>
      ${wl ? `<p class="hint w2-al-where">${L(`在 ${esc(wl)} 附近`, `Near ${esc(wl)}`)}</p>` : ''}
      <div class="field"><label for="alIntro">${L('自我介绍（选填）', 'About you (optional)')}</label><input type="text" id="alIntro" maxlength="150"><span class="hint">${L('出租人能看到这句话，看不到你的名字和邮箱。', 'Owners can read this line. They cannot see your name or email.')}</span></div>
      <div id="alHit"></div>
      <button class="btn or block" id="alGo" data-foot>${L('保存提醒', 'Save alert')}</button><div class="err" id="alErr"></div>`);
    const alSz = bindSizeInput($('#alSizeBox', sh), () => brand);   // §size
    const unChk = () => { delete sh.dataset.w2chk; $('#alHit', sh).innerHTML = ''; $('#alGo', sh).textContent = L('保存提醒', 'Save alert'); };
    $('#alGear', sh).onchange = e => { brand = e.target.value; alSz.redraw(); unChk(); };
    ['#alDay', '#alTo'].forEach(q => $(q, sh).addEventListener('change', unChk));
    sh.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { gender = b.dataset.g; sh.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); unChk(); });
    // 那几天已经有能借的：先说一声，给个「去看看」；再点才设提醒
    const already = async span => { let list = cache; if (!list || isGuest()) { try { list = await api.listPublic(); } catch { return []; } }
      const near = l => { if (!where || !Places.isReady() || !l.city) return true; const p = Places.locate(l.city); return !p || miles(where.lat, where.lng, p.lat, p.lng) <= radiusOf(where); };
      return (list || []).filter(l => !l.is_mine && l.pass_brand === brand && (!gender || !l.gender || l.gender === gender) && span.some(d => (l.available_days || []).includes(d)) && near(l)); };
    $('#alGo', sh).onclick = async () => { const day = $('#alDay', sh).value, to = $('#alTo', sh).value || day; $('#alErr', sh).textContent = '';
      if (!day) return $('#alErr', sh).textContent = L('先选一天', 'Pick a day first');
      if (to < day) return $('#alErr', sh).textContent = L('后面那天要在前面那天之后', 'The second day must come after the first');
      const span = W.span(day, to); if (span.length > 14) return $('#alErr', sh).textContent = L('一次最多 14 天', 'Up to 14 days at a time');
      const z = sizeValue($('#alSizeBox', sh), brand); if (z === null) return $('#alErr', sh).textContent = L('长度写 60 到 220 之间的数字（厘米）', 'Length: a number from 60 to 220 (cm)');
      const ck = [brand, gender, day, to].join('|');
      if (sh.dataset.w2chk !== ck) { sh.dataset.w2chk = ck; const hit = await already(span);
        if (hit.length) { const d1 = span.find(d => hit.some(l => (l.available_days || []).includes(d)));
          $('#alHit', sh).innerHTML = `<div class="w2-al-hit"><span>${L(`${md(d1)} 已经有 ${hit.length} 件${gearName(brand)}可以借`, `${hit.length} ${gearName(brand).toLowerCase()} already free on ${md(d1)}`)}</span><a class="btn sm or" href="${esc(where && where.q ? findHref(where, { from:d1, to:d1 }, brand) : '#/find')}">${L('去看看', 'Take a look')}</a></div>`;
          $('#alHit a', sh).onclick = async e => { e.preventDefault(); const h = e.currentTarget.getAttribute('href'); await closeDlg(sh); await sh._w2p; location.hash = h; };
          $('#alHit', sh).scrollIntoView({ block:'nearest', behavior: prefersMotion() ? 'smooth' : 'auto' });
          $('#alGo', sh).textContent = L('还是设提醒', 'Set the alert anyway'); return; } }
      const intro = ((z ? `[尺码 ${z}] ` : '') + $('#alIntro', sh).value.trim()).slice(0, 150);
      try { let n = 0; for (const d of span) { try { await api.addAlert(brand, d, gender, intro); n++; } catch (ex) { if (span.length === 1 || !/已经有了|already/.test(ex.message)) throw ex; } }
        if (where && where.q) { const m = w2AlGet(); span.forEach(d => { m[w2AlKey(brand, gender, d)] = { q:where.q, label:wl, lat:where.lat, lng:where.lng, r:where.r }; }); try { localStorage.setItem('bim_alert_where:' + session.uid, JSON.stringify(m)); } catch {} }
        await closeDlg(sh);
        const msg = done ? L('提醒设好了', 'Alert set') : L('提醒设好了，在「我的」里能看到和删掉', 'Alert set. You can see and remove it under Me');
        done ? toast(DEMO ? msg + L('（预览模式不会真的发邮件）', ' (preview mode sends no real email)') : msg) : w2Toast(msg, L('去看看', 'Open'), () => { location.hash = '#/me'; });
        if (done) done(); }
      catch (ex) { $('#alErr', sh).textContent = emsg(ex.message); } }; }
