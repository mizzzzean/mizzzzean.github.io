/* ===== §landing (puppy) ===== 落地页 #/：雪、标题「去哪滑呀？」、搜城市或邮编。删掉这段（和 CSS 的 §landing/§snow）就没有落地页 */
let lpStop = null, lpSnowStop = null, lpKeepSnow = false;   // lpStop: leave #/ (the trip keeps the snow until it ends)
const WR_CAL_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
const HOME_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>';
// The one search card: place (+ home chip), radius, dates, Search. Used on #/ and on 找雪具 when there is no search yet.
// 审查 B：标题里的 ❄️ emoji 是浅蓝色、比字高，换成橙色线条雪花（CSS 在 fix-b.css 的 .lp-flake）
const LP_FLAKE = '<svg class="lp-flake" viewBox="0 0 24 24" aria-hidden="true">' + [0, 60, 120].map(a => `<path transform="rotate(${a} 12 12)" d="M12 2.5v19M9.5 4.5l2.5 2.5 2.5-2.5M9.5 19.5l2.5-2.5 2.5 2.5"/>`).join('') + '</svg>';
const WHAT_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
const whatOpts = () => [['all', L('都看', 'Anything')], ...GEAR_KEYS.map(k => [k, k === 'other' ? L('其他', 'Other') : gearName(k)])];
// 游客：按日子找要登录（数据库不给游客看日子），日子那一行先说清楚，别等搜完才看到那堵墙（审查 W2 newcomer-3）
const anyDayText = () => isGuest() ? L('登录后能按日子找', 'Sign in to pick days') : L('随便哪天', 'Any day');
const LP_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
const LP_CV = '<svg class="fbar-cv" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>';
// 搜索卡 = 票根（Ian 2026-12-15 选「A 改成 C 的票根风格」）：上半 标题 + 地点框；虚线撕口；下半 两颗胶囊（英里、哪几天）、种类、搜索。
// 英里点开是原来那排 1/5/10/25/50/100（和「在 X 方圆 N 英里内取雪具」那句话），日子点开是原来的日历
function searchCardHTML(saved, when, gear = 'all'){
  const r = radiusOf(saved);
  return `<div class="lp-card lp-tk">
      <h1 class="lp-title" id="lpTitle">${esc(SITE_COPY.where()).replace('？', '<span class="lp-q">？</span>').replace(/\s*❄️/, '')}</h1>
      ${isGuest() ? `<p class="lp-what-is">${SITE_COPY.what()}</p>` : ''}
      ${pickerHTML({ id: 'where', labelledby: 'lpTitle', value: saved ? placeText(saved) : '', placeholder: L('城市或邮编', 'City or ZIP') })}
      <div class="home-fold"><div id="homeSlot"></div></div>
      <div class="lp-tear" aria-hidden="true"></div>
      <div class="lp-stub">
        <div class="lp-pills"><button type="button" class="fbar-pill lp-pill" id="radPill" aria-expanded="false" aria-controls="radFold">${LP_PIN}<span id="radPillV">${L(`${r} 英里`, `${r} mi`)}</span>${LP_CV}</button>
          <button type="button" class="fbar-pill lp-pill" id="whenRow" aria-expanded="false" aria-controls="whenFold">${WR_CAL_IC}<span class="wr-v${when ? ' set' : ''}" id="whenVal">${when ? esc(whenText(when)) : anyDayText()}</span>${LP_CV}</button></div>
        <div class="wfold" id="radFold"><div>${radiusHTML(r, saved ? cityName(saved) : '')}</div></div>
        <div class="wfold" id="whenFold"><div><div id="whenCal"></div><button type="button" class="linkbtn wclear" id="whenClear">${L('不选了', 'Clear days')}</button></div></div>
        <div class="lp-what"><div class="lp-what-o" role="radiogroup" aria-label="${L('找什么（可以不选）', 'What you need (optional)')}">${whatOpts().map(([v, n]) => `<button type="button" role="radio" data-what="${v}" aria-checked="${v === gear}" tabindex="${v === gear ? 0 : -1}">${esc(n)}</button>`).join('')}</div></div>
        <button class="btn or block" id="lpGo" ${saved ? '' : 'disabled'}>${L('搜索', 'Search')}</button>
      </div>
      <p class="sr-only" id="lpLive" aria-live="polite"></p>
    </div>`;
}
function viewLanding(params = new URLSearchParams(), { inFind = false } = {}){
  setDock(0);   // 底部导航条：找雪具 | 我的租赁 | ＋ 借出去（Ian 2026-12-14）
  document.body.classList.add('lp'); document.body.classList.toggle('lp-find', inFind);
  const saved = getWhere(); let choice = saved, when = getWhen(), what = typeof filters === 'object' && GEAR[filters.brand] ? filters.brand : 'all';
  const signHref = '#/signin?next=' + encodeURIComponent(inFind ? '#/find' : '#/');
  $('#app').innerHTML = `${sceneHTML('full', inFind ? '' : 'snow')}
    <header class="lp-top"><a class="word" href="#/">BeforeItMelts</a><div class="top-r">${langBtn()}${musicBtn()}${session
      ? meBtnHTML() :   // 登录后：右上角是「我的」头像（底部导航已有「找雪具」，不再放「去找雪具」）
      `<a class="me lp-go" href="${signHref}">${L('登录', 'Sign in')}</a>`}</div></header>
    ${searchCardHTML(saved, when, what)}
    ${inFind ? '' : `<footer class="lp-foot">${demoNote()}<div class="lp-links"><a href="#/new">${L('我有雪具想借出去', 'I have gear to lend')}</a><a href="#/privacy">${L('隐私政策和免责声明', 'Privacy policy and disclaimer')}</a></div></footer>`}`;
  bindTop();
  const whatBtns = [...document.querySelectorAll('.lp-what-o [data-what]')];   // 找什么：一个都不选 = 都看
  const setWhat = v => { what = v; whatBtns.forEach(b => { const on = b.dataset.what === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); };
  whatBtns.forEach(b => b.onclick = () => setWhat(b.dataset.what));
  $('.lp-what-o').onkeydown = e => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault();
    const i = whatBtns.findIndex(b => b.dataset.what === what), n = whatBtns[(i + d + whatBtns.length) % whatBtns.length]; setWhat(n.dataset.what); n.focus(); };
  const input = $('#where'), go = $('#lpGo'), row = $('#whenRow'), fold = $('#whenFold'), val = $('#whenVal'), live = $('#lpLive');
  bindRadius($('.lp-card'), r => { $('#radPillV').textContent = L(`${r} 英里`, `${r} mi`); if (choice) choice.r = r; const w = getWhere(); if (w && choice && w.q === choice.q) setWhere(Object.assign(w, { r })); });
  { const rp = $('#radPill'), rf = $('#radFold'); rp.onclick = () => { const on = !rf.classList.contains('open'); rf.classList.toggle('open', on); rp.setAttribute('aria-expanded', String(on)); }; }   // 英里胶囊：点开 / 收起那一排
  const ready = () => { const t = input.value.trim(); go.disabled = !(choice || /^\d{5}$/.test(t) || (t && Places.isReady() && Places.search(t).length)); };
  // Dates: the calendar unfolds inside the card (rows 0fr → 1fr); the card itself never jumps
  const clearBtn = $('#whenClear');
  const showWhen = () => { val.classList.remove('set'); void val.offsetWidth; val.textContent = when ? whenText(when) : anyDayText(); val.classList.toggle('set', !!when); clearBtn.hidden = !when; };
  clearBtn.hidden = !when;
  const cal = WhenCal.mount($('#whenCal'), { from: when && when.from, to: when && when.to, onChange: w => { when = w; showWhen(); }, onEsc: () => setFold(false) });
  let folded = true;
  function setFold(openIt, { focusCal = false } = {}){
    if (openIt === !folded) return; folded = !openIt;
    document.body.classList.toggle('lp-dates', openIt);   // keeps the card high while it grows (errata 6)
    fold.classList.toggle('open', openIt); row.setAttribute('aria-expanded', String(openIt));
    if (openIt) {
      cal.pop(); live.textContent = L('选日子，也可以不选，直接搜索', 'Pick days, or just search');
      if (focusCal) setTimeout(() => cal.focus(), durMs('--dur-calm'));
      if (innerHeight < 700) setTimeout(() => fold.scrollIntoView({ block: 'nearest', behavior: prefersMotion() ? 'smooth' : 'auto' }), durMs('--dur-calm'));
    } else row.focus({ preventScroll: true });
  }
  row.onclick = () => setFold(folded);
  $('#whenClear').onclick = () => { when = null; cal.set(null); showWhen(); };
  const placed = h => { choice = h; radiusPlace($('.lp-card'), cityName(h)); ready(); input.blur(); if (!isGuest()) setFold(true, { focusCal: !matchMedia('(pointer:coarse)').matches }); else go.focus({ preventScroll: true }); };   // 游客：日历不自己打开（选了日子也要登录才看得到）
  const pk = bindPicker(input, { here: true, featured: true, onPick: placed, onChange: () => { choice = null; ready(); } });
  input.addEventListener('input', () => { if (!input.value.trim()) radiusPlace($('.lp-card'), ''); });
  go.onclick = async () => {   // Search = the chosen place (else the top row for what is typed) and the days, if any
    if (!choice && input.value.trim()) { await Places.ready().catch(() => {}); choice = pk.top(); if (choice) { input.value = placeText(choice); pk.close(); } }
    if (choice) goFind(choice, when, what);
  };
  homeChip(input, h => { input.value = placeText(h); pk.close(); placed(h); });
  const coarse = matchMedia('(pointer:coarse)').matches;
  input.addEventListener('focus', () => { if (coarse) document.body.classList.add('lp-focus'); if (!folded) setFold(false); });
  input.addEventListener('blur', () => document.body.classList.remove('lp-focus'));
  if (params.get('edit') === 'dates') setTimeout(() => { if (row.isConnected) setFold(true, { focusCal: true }); }, durMs('--dur-calm') + 60);   // 从摘要卡点「日子」过来：直接打开日历
  if (params.get('edit') === '1') setTimeout(() => { if (input.isConnected) { input.focus(); input.select(); } }, durMs('--dur-calm') + 60);   // after the chip→field morph
  // Load the place data when the browser is idle, so typing is instant (never before the page has painted)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 3000)); let idleId = 0; const idleT = setTimeout(() => { idleId = idle(() => Places.ready().catch(() => {})); }, 2000);
  lpSnowStop = () => {};   // the snow belongs to the shared scene loop (§scene)
  lpStop = () => { if (!lpKeepSnow) { lpSnowStop(); lpSnowStop = null; } clearTimeout(idleT); if (idleId) (window.cancelIdleCallback || clearTimeout)(idleId); document.body.classList.remove('lp', 'lp-focus', 'lp-dates', 'lp-find'); lpStop = null; };
}
// Home chip: the user's own 常在哪, one tap to use it. It unfolds when it is ready (the profile and places load late).
function homeChip(input, onPick){
  const slot = $('#homeSlot'); if (!slot || !session) return;
  const tryShow = (now = false) => {
    const base = profile && profile.base && String(profile.base).trim(); if (!base || !slot.isConnected) return;
    now = now && Places.isReady();   // known before paint: render it open, no late shift
    Places.ready().then(() => {
      const h = Places.search(base, { limit: 1 })[0]; if (!h || !slot.isConnected) return;
      const name = cityName(h);
      slot.innerHTML = `<button type="button" class="home-chip" aria-label="${L(`我常在的地方：${esc(name)}`, `Where I usually am: ${esc(name)}`)}">${HOME_IC}<span>${esc(name)}</span></button>`;
      const f = slot.parentElement; if (now) { f.classList.add('now'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('now'))); } f.classList.add('open'); slot.querySelector('button').onclick = () => onPick(h);
    }).catch(() => {});
  };
  tryShow(true); if (!(profile && profile.base)) setTimeout(tryShow, 1200);
}
// From Search to the list: place and days are stored, then the trip (or straight there)
function goFind(h, when, gear = 'all'){
  if (tripCancel) return;
  filters.brand = GEAR[gear] ? gear : 'all';   // 找什么 → 列表的雪具筛选、网址、雷达的件数
  const rr = document.querySelector('.lp-card .pk-rad-track [aria-checked=true]'); h = Object.assign({}, h, { r: rr ? +rr.dataset.rad : radiusOf(h) });
  const play = tripWanted(h); setWhere(h); setWhen(when || null);
  if (play) trip(h); else { navHintSet('fwd'); location.hash = findHref(h, getWhen(), filters.brand); }   // 「搜索 →」：列表从右边进来
}
/* ===== end §landing ===== */
/* ===== §trip (puppy) ===== 选好地点后：雪地美国地图 → 飞过去 → 雷达扫一圈 → 淡出到列表（约 3 秒，点一下或按任意键跳过） */
const TRIP_US = [-126, -51, 62, 27];   // lower 48: x = lng, y = -lat
let tripCancel = null;
function tripWanted(h){
  if (!prefersMotion() || durMs('--dur-spin') === 0) return false;
  if (h.lng < TRIP_US[0] || h.lng > TRIP_US[0] + TRIP_US[2] || -h.lat < TRIP_US[1] || -h.lat > TRIP_US[1] + TRIP_US[3]) return false;
  return true;   // every Search plays it (Ian: "there must be an animation"); tap or a key skips it
}
function trip(h){
  return new Promise(resolve => {
    const us = Places.us48(); if (!us) { resolve(); return; }
    const k = Math.cos(h.lat * Math.PI / 180), cx = h.lng * k, cy = -h.lat;
    const W = innerWidth, H = innerHeight, aspect = W / H;
    const R = radiusOf(h) / 69.05;              // the chosen radius, in map units (1 unit = 1° of latitude): near / far dots use this
    const fit = (x, y, w, h0) => { const hh = Math.max(h0, w / aspect); return [x + w / 2 - hh * aspect / 2, y + h0 / 2 - hh / 2, hh * aspect, hh]; };
    const from = fit(TRIP_US[0] * k, TRIP_US[1], TRIP_US[2] * k, TRIP_US[3]);
    // The national outline is coarse (≈0.7 mi steps): never zoom closer than ~120 mi across the narrow side, so coasts stay clean.
    // The ring is drawn to scale (3/4 of the narrow side at most); 1 / 5 mi get a minimum size so the ring stays visible.
    const narrow = Math.max(2 * R / .75, 120 / 69.05), Rd = Math.max(R, narrow * .12);
    const tall = narrow / Math.min(1, aspect);
    const to = fit(cx - tall / 2 * aspect, cy - tall / 2, tall * aspect, tall);
    const px = to[3] / H;                       // map units per screen pixel at the end
    const sector = (a0, a1) => { const p = a => [cx + Rd * Math.sin(a * Math.PI / 180), cy - Rd * Math.cos(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${cx} ${cy}L${x0} ${y0}A${Rd} ${Rd} 0 0 1 ${x1} ${y1}Z`; };
    const wedge = Array.from({ length: 7 }, (_, i) => `<path d="${sector(-10 * (i + 1), -10 * i)}" style="opacity:${(1 - i / 6) * .86 + .14}"/>`).join('');
    const el = document.createElement('div'); el.id = 'trip'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg class="trip-map" viewBox="${from.join(' ')}" preserveAspectRatio="xMidYMid slice">
        <defs><pattern id="tripStip" patternUnits="userSpaceOnUse" width="${6 * px}" height="${6 * px}" patternTransform="scale(${1 / k} 1)"><circle class="trip-stip" cx="${3 * px}" cy="${3 * px}" r="${.6 * px}"/></pattern></defs>
        <g class="trip-land" transform="scale(${k} 1)">${us.map(s => `<path d="${s.d}"/>`).join('')}<path d="${us.map(s => s.d).join('')}" style="fill:url(#tripStip);stroke:none"/></g>
</svg>
      <div class="trip-sweep"><svg class="trip-over" viewBox="${to.join(' ')}" preserveAspectRatio="xMidYMid slice"><g class="trip-wedge" style="opacity:0">${wedge}</g></svg></div>
      <svg class="trip-over" viewBox="${to.join(' ')}" preserveAspectRatio="xMidYMid slice"><circle class="trip-guide" cx="${cx}" cy="${cy}" r="${Rd / 2}"/><circle class="trip-ring" cx="${cx}" cy="${cy}" r="${Rd}"/></svg>
      <div class="trip-dots"></div>
      <div class="trip-pin"></div><div class="trip-cap"></div>
      <button type="button" class="trip-skip">${L('跳过', 'Skip')}</button>`;
    // The landing's top bar and card stay on top for the first beat, then the card lifts away
    const card = document.querySelector('.lp-card');
    let cardClone = null; if (card) { cardClone = card.cloneNode(true); cardClone.classList.remove('rise'); cardClone.style.top = card.getBoundingClientRect().top + 'px'; cardClone.style.marginTop = '0'; el.appendChild(cardClone); }
    const snow = document.getElementById('snow'); if (snow) { snow.classList.add('trip-snow'); document.body.appendChild(snow); }
    document.body.appendChild(el);
    const live = document.createElement('p'); live.className = 'sr-only'; live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
    const name = placeText(h); live.textContent = L(`在找 ${name} 附近`, `Looking near ${name}`);
    // The list renders underneath right away and loads while the map plays
    cache = null; lpKeepSnow = true;
    history.pushState(null, '', findHref(h, getWhen(), filters.brand)); route();
    const stip = el.querySelector('#tripStip'), stipC = stip && stip.firstElementChild;
    const stipAt = hh => { if (!stip) return; const q = hh / H; stip.setAttribute('width', 6 * q); stip.setAttribute('height', 6 * q); stipC.setAttribute('cx', 3 * q); stipC.setAttribute('cy', 3 * q); stipC.setAttribute('r', .6 * q); };   // snow stipple: same size on screen at every zoom
    stipAt(from[3]);
    const svg = el.querySelector('svg'), sweep = el.querySelector('.trip-sweep'), ring = el.querySelector('.trip-ring'), wedgeG = el.querySelector('.trip-wedge'), dotsG = el.querySelector('.trip-dots');
    const cap = el.querySelector('.trip-cap'), pin = el.querySelector('.trip-pin');
    const timers = [], tweens = []; const later = (ms, f) => timers.push(setTimeout(f, ms));
    let done = false, found = 0;
    const finish = cls => {
      if (done) return; done = true; tripCancel = null;
      timers.forEach(clearTimeout); tweens.forEach(c => c());
      removeEventListener('popstate', onPop, true); removeEventListener('keydown', onKey, true);
      const end = () => { el.remove(); live.remove(); if (snow) snow.remove(); if (lpSnowStop) lpSnowStop(); lpKeepSnow = false; resolve(); };
      // first the caption, ring, dots and Skip go; then the map fades while the first cards rise in
      const quick = cls === 'skip' ? 0 : durMs('--dur-quick'), last = durMs(cls === 'skip' ? '--dur-calm' : '--dur-mid');
      el.classList.add('beat1');
      setTimeout(() => {
        el.classList.add(cls);
        // 「搜索 →」带箭头：地图淡出时，列表从右边进来（和别的往前翻页一样），前几张卡片再错开一点
        setTimeout(() => { if (!prefersMotion()) return; const ease = 'cubic-bezier(.2,.8,.2,1)';
          // 只给「起点」：终点是元素自己的样子（悬浮的 #fsumMini 平时是藏着的，不能被动画顶出来）；固定定位的不动
          [...document.querySelectorAll('#app > :not(.band)')].filter(e => getComputedStyle(e).position !== 'fixed').forEach(e => e.animate([{ opacity: 0, transform: 'translateX(32px)', offset: 0 }], { duration: durMs('--dur-calm'), easing: ease }));
          document.querySelectorAll('#list .gc').forEach((g, i) => { if (i < 4) g.animate([{ transform: 'translateX(24px)', offset: 0 }], { duration: durMs('--dur-calm'), delay: i * 40, easing: ease, fill: 'backwards' }); }); }, last * .7);   // 地图快淡完时再进来
        last ? setTimeout(end, last) : end();
      }, quick);
      live.textContent = L(`找到 ${found} 件`, `Found ${found}`);
    };
    const onKey = () => finish('skip'), onPop = () => finish('skip');
    el.addEventListener('pointerdown', () => finish('skip'));
    addEventListener('keydown', onKey, true); addEventListener('popstate', onPop, true);
    tripCancel = () => finish('skip');
    // beat 1: card lifts away while the map fades in (CSS); beat 2: fly
    requestAnimationFrame(() => { if (cardClone) cardClone.classList.add('gone'); });
    const dist = Math.hypot(h.lng - (TRIP_US[0] + TRIP_US[2] / 2), h.lat + (TRIP_US[1] + TRIP_US[3] / 2));
    // About 4 s in all: card lifts (0.15 s), fly-in (~0.8 s), the radar turns 2.5 times (2.6 s), the two-beat hand-off (~0.5 s)
    const u = durMs('--dur-mid') / 300;   // 1 normally; the trip never runs with reduced motion
    const fly = Math.min(800, 650 + dist * 5) * u, bump = Math.min(.35, dist / 100);
    const t0 = 150 * u, tSweep = t0 + fly;   // the map has landed on `to`, the viewBox of the ring, dots and sweep layers
    // Sweep angle (degrees) at time t (ms): speeds up over RAMP, turns at a steady WS, slows down over RAMP; TURNS full turns in SPIN
    const SPIN = 2600 * u, RAMP = 500 * u, TURNS = 2.5, WS = TURNS * 360 / (SPIN - RAMP);
    const angle = t => { t = Math.max(0, Math.min(SPIN, t));
      if (t < RAMP) return WS * t * t / (2 * RAMP);
      if (t <= SPIN - RAMP) return WS * (t - RAMP / 2);
      const d = SPIN - t; return TURNS * 360 - WS * d * d / (2 * RAMP); };
    const timeAt = a => { let lo = 0, hi = SPIN; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; angle(m) < a ? lo = m : hi = m; } return hi; };   // angle is increasing
    later(t0, () => { el.classList.add('flying'); el.style.setProperty('--trip-fly', fly + 'ms'); tweens.push(tween(fly, e => {
      // zoom on a log scale; the centre moves by how much of the zoom is done, so the place is on screen from the start
      // (a straight lerp left the view over empty land mid-way: a blank cream frame, then the coast popping in)
      const h0 = Math.exp(lerp(Math.log(from[3]), Math.log(to[3]), e)), s = (from[3] - h0) / (from[3] - to[3]);
      const c = [lerp(from[0] + from[2] / 2, to[0] + to[2] / 2, s), lerp(from[1] + from[3] / 2, to[1] + to[3] / 2, s)];
      const hh = h0 * (1 + bump * Math.sin(Math.PI * e)), ww = hh * aspect;
      svg.setAttribute('viewBox', `${c[0] - ww / 2} ${c[1] - hh / 2} ${ww} ${hh}`); stipAt(hh);
    }, { ease: easeInOut })); });
    later(t0 + fly - 100 * u, () => pin.classList.add('on'));
    // beat 3: ring draws, the radar turns 2.5 times; a dot appears the first time the beam passes it and re-pings on later passes
    later(tSweep, () => {
      ring.parentElement.classList.add('on');   // ring and its half-radius guide fade in as the beam starts (no dash trick: WebKit draws pathLength dashes unevenly)
      const t1 = performance.now();
      const at = (x, y) => `left:${((x - to[0]) / to[2] * W).toFixed(1)}px;top:${((y - to[1]) / to[3] * H).toFixed(1)}px`;   // map point → screen pixel (the map has landed on to)
      const put = (cls, x, y) => { const e = document.createElement('i'); e.className = cls; e.style.cssText = at(x, y); dotsG.appendChild(e); return e; };
      cap.style.top = `calc(50% + ${Math.round(Rd / to[3] * H) + 14}px)`; cap.classList.add('on');   // just under the ring, away from the sweep centre
      const ping = (x, y) => { if (!dotsG.isConnected) return; const c = put('trip-halo ping', x, y); dotsG.insertBefore(c, dotsG.firstChild); c.addEventListener('animationend', () => c.remove(), { once: true }); };
      // listings still loading are added when they arrive (passes already gone are skipped)
      const place = pts => {
        cap.textContent = pts === null ? L('登录后才分得出远近', 'Sign in to see how far each one is') : L(`附近 ${found} 件`, `${found} nearby`);   // 游客没有地方：不说「附近」
        for (const p of pts || []) {
          const x = p.lng * k, y = -p.lat, far = Math.hypot(x - cx, y - cy) > R;
          const b = (Math.atan2(x - cx, -(y - cy)) * 180 / Math.PI + 360) % 360;
          let shown = false;
          for (let a = b; a <= TURNS * 360; a += 360) {
            const wait = timeAt(a) - (performance.now() - t1);
            if (wait < 0 && a + 360 <= TURNS * 360) continue;
            later(Math.max(0, wait), shown ? () => ping(x, y) : () => {
              if (!dotsG.isConnected) return;
              put('trip-halo on', x, y); put('trip-dot on' + (far ? ' far' : ''), x, y);
              if (!far) { found++; cap.textContent = L(`附近 ${found} 件`, `${found} nearby`); }
            });
            shown = true;
          }
        }
      };
      const poll = () => { if (Array.isArray(cache)) place(tripPoints()); else if (performance.now() - t1 < SPIN * .8) later(80, poll); else place(isGuest() ? null : []); };
      poll();
      wedgeG.style.transition = 'opacity var(--dur-calm) var(--ease)'; wedgeG.style.opacity = '1';
      // The beam is its own layer, turned by a keyframe track of angle(t) on the compositor: no main-thread frame can make it jump or stall
      sweep.style.transformOrigin = `${(cx - to[0]) / to[2] * W}px ${(cy - to[1]) / to[3] * H}px`;
      const track = Array.from({ length: 61 }, (_, i) => ({ transform: `rotate(${angle(SPIN * i / 60).toFixed(2)}deg)`, offset: i / 60 }));
      const spinA = sweep.animate(track, { duration: SPIN, easing: 'linear', fill: 'forwards' }); tweens.push(() => spinA.pause());
    });
    later(tSweep + SPIN, () => finish('out'));
  });
}
// Points for the radar: listings the find page has loaded so far (null = guests without the area column)
function tripPoints(){
  if (!Array.isArray(cache)) return [];
  if (isGuest() && !cache.some(l => l.area)) return null;
  const out = [];
  for (const l of cache) { if (filters.brand !== 'all' && l.pass_brand !== filters.brand) continue;   // 只数要找的那种
    const z = l.area ? Places.zip3(l.area) : null; const p = z ? { lat: z.a, lng: z.o } : l.city ? Places.locate(l.city) : null; if (p) out.push(p); }
  return out;
}
/* ===== end §trip ===== */
