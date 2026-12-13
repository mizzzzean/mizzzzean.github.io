/* ===== §15 Router and boot ===== */
/* ================= 路由 ================= */
// 路线：#/ 落地页（M0 还是原来的首页）、#/find、#/rentals（#/mine 同）、#/me、#/signin、#/new、#/edit/:id、#/admin、#/privacy
let lastDock = null, lastRouteKey = null;
// Phone keyboard open → html.kb (the dock slides away, see §dock). Pinch-zoom is not a keyboard.
if (window.visualViewport) { const kb = () => { const a = document.activeElement, vv = visualViewport;
    document.documentElement.classList.toggle('kb', !!(a && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select,[contenteditable=true]') && vv.scale < 1.05 && innerHeight - vv.height > 120)); };
  visualViewport.addEventListener('resize', kb); addEventListener('focusin', () => setTimeout(kb, 60)); addEventListener('focusout', () => setTimeout(kb, 60)); }
// Last find list: bim_find_at (ms), bim_find_href (its URL), bim_find_y (scroll). Refreshed by a search, a #/find?near= link
// and any tap, key or scroll inside the list. 找雪具 always returns there as it was (no time limit); only 换地方 / 换日子 goes back to the search card.
let findQuietUntil = 0, findTouchT = 0;
function findMark(){ try { localStorage.setItem('bim_find_at', String(Date.now())); localStorage.setItem('bim_find_href', location.hash); localStorage.setItem('bim_find_y', String(Math.round(scrollY)));
  // anchor: the first card still on screen and how far its top is from the top of the window (survives content above changing height)
  const cards = [...document.querySelectorAll('#list .gc')], i = cards.findIndex(c => c.getBoundingClientRect().bottom > 0);
  localStorage.setItem('bim_find_a', i >= 0 && scrollY > 0 ? JSON.stringify([i, Math.round(cards[i].getBoundingClientRect().top)]) : ''); } catch {} }
function findKept(){
  if (!getWhere()) return null;
  try { const at = +localStorage.getItem('bim_find_at') || 0, href = localStorage.getItem('bim_find_href') || '';
    if (!/^#\/find\?near=/.test(href) || !at) return null;   // Ian 2026-12-12：不再 5 分钟过期，搜过以后一直回到列表，只有点「换地方 / 换日子」才回搜索卡片
    let a = null; try { a = JSON.parse(localStorage.getItem('bim_find_a') || 'null'); } catch {}
    return { href, y: +localStorage.getItem('bim_find_y') || 0, a }; } catch { return null; }
}
['pointerdown', 'touchstart', 'click', 'keydown', 'input', 'wheel', 'scroll'].forEach(ev => window.addEventListener(ev, () => {
  clearTimeout(findTouchT);   // after the page's own handlers (a date change rewrites the URL first)
  findTouchT = setTimeout(() => { if (routePath() === 'find' && $('#list') && Date.now() > findQuietUntil) findMark(); }, 150);
}, { capture: true, passive: true }));
function route(){
  const raw = location.hash.replace(/^#\/?/, ''); const h = raw.split('?')[0]; const params = new URLSearchParams(raw.split('?')[1] || '');
  document.body.classList.remove('signin'); if (lpStop) lpStop(); closeSheet();
  document.querySelectorAll('dialog.dlg').forEach(d => { try { d.close(); } catch {} d.remove(); });
  const di = currentDockIndex();
  document.documentElement.dataset.nav = raw === lastRouteKey ? 'still' : di != null && lastDock != null && di !== lastDock ? (di > lastDock ? 'fwd' : 'back') : 'rise';   // same page again (e.g. EN/中文): no entrance
  lastRouteKey = raw;
  lastDock = di;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  window.scrollTo(0, 0);
  routeTo(h, params);
  maybeIntro();
}
const routeInner = route;
route = function(){
  const to = routePath(), from = navFrom; navFrom = to; navPrev = from;
  // the landing is the 找雪具 tab (ask 42): ranked like find against the other tabs; just left of find for the place morph
  const rk = (h, o) => h === '' && o !== 'find' && o !== '' ? 0 : navRank(h);
  const a = from == null ? null : rk(from, to), b = rk(to, from);
  const search = navSearch; navSearch = false;   // §find summary：列表 → 搜索卡片，往回滑，摘要卡变成搜索卡片
  const dir = search ? 'back' : b === 'up' ? 'up' : a === 'up' ? 'back' : a == null || a === b ? 'rise' : b > a ? 'fwd' : 'back';
  const run = () => { routeInner(); document.documentElement.dataset.nav = dir; };
  if (!vtOK() || dir === 'rise' || dir === 'up' || document.getElementById('trip')) return run();   // 地图动画（#trip）自己管换页
  const av = to === 'me' ? $('.tb a:nth-of-type(3) :is(img,svg)') : null;   // 头像从 dock 飞到「我的」的资料卡
  if (av) av.style.viewTransitionName = 'meav';
  document.documentElement.dataset.vt = dir;   // 只给 ::view-transition 选方向
  const placeMorph = search || (from === 'find' && to === '') || (from === '' && to === 'find');   // 地点块 ↔ 搜索框、日子 ↔ 日子块，只在这两页之间变形
  vtRun(async () => { if (av) av.style.viewTransitionName = ''; routeInner(); document.documentElement.dataset.nav = 'still'; await dataLanded(120); const pf = to === 'me' && $('#pfAv'); if (pf) pf.style.viewTransitionName = 'meav'; },
        () => { const pf = $('#pfAv'); if (pf) pf.style.viewTransitionName = ''; }, placeMorph ? ['vt-route', 'vt-place'] : ['vt-route']);
};
function routeTo(h, params){
  if (h.startsWith('i/')) return openSharedItem(decodeURIComponent(h.slice(2)));   // share v2: a shared item's short link
  if (h.startsWith('privacy')) { if (guestAreaOn === null) checkGuestArea().then(on => { if (on && routePath() === 'privacy') viewPrivacy(); }); return viewPrivacy(); }
  if (h.startsWith('admin')) return viewAdmin(h.slice(6) || '');
  if (h === 'signin') { if (session) { location.replace('#' + safeNext(params.get('next')).slice(1)); return; } return viewSignIn(params.get('next')); }
  if (!session && /^(mine|rentals|new|me|edit\/)/.test(h)) return toSignIn();   // 没登录：先登录，登录完回来
  if (h === 'rentals' || h.startsWith('mine')) return viewRentals();
  if (h.startsWith('me')) return viewMe();
  if (h.startsWith('new')) return viewNew();
  if (h.startsWith('edit/')) { const id = decodeURIComponent(h.slice(5)); try { history.replaceState(null, '', location.pathname + location.search + '#/me'); } catch {} viewMe(); return editSheet(id); }
  if (h === 'find') {   // 找雪具: back to the same list within 5 minutes of the last search or touch there; later, the search card pre-filled
    if (params.get('near') || params.get('item')) { findMark(); return viewFind(params); }   // a search or an explicit/shared link: straight to its list
    const k = findKept(); if (!k) return viewLanding(params, { inFind: true });   // the card reads the saved place, radius and dates
    try { history.replaceState(null, '', location.pathname + location.search + k.href); } catch {}
    findQuietUntil = Date.now() + 600;
    // scroll back once the list is tall enough (cards may still be landing); stop as soon as they touch anything
    let moved = false; const stop = () => { moved = true; }; ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(e => addEventListener(e, stop, { once: true, capture: true, passive: true }));
    const until = performance.now() + 1500;
    const back = () => { if (!k.y || moved || routePath() !== 'find') return;
      const c = k.a && document.querySelectorAll('#list .gc')[k.a[0]];
      const d = c ? c.getBoundingClientRect().top - k.a[1] : k.y - scrollY;   // the same card at the same height, else the same pixel offset
      if (Math.abs(d) > 2) window.scrollBy(0, d);
      if (performance.now() < until) requestAnimationFrame(back); };   // keep it there while the list settles
    const p = viewFind(new URLSearchParams(k.href.split('?')[1] || '')); back(); p.then(back);   // drawn from the cache at once; again when fresh data lands
    return p;
  }
  return viewLanding(params);   // #/ 和不认识的地址
}
/* 浏览器会把旧页面存 10 分钟。这里每次打开都问一下线上的版本号，不一样就换一个地址重新加载，绕开旧的存货 */
async function checkBuild(){
  if (DEMO || BUILD === 'dev' || document.querySelector('.sheet-bg, dialog.dlg[open], #trip')) return;
  try {
    const r = await fetch('version.txt?t=' + Date.now(), { cache:'no-store' }); if (!r.ok) return;
    const v = (await r.text()).trim();
    if (!/^[0-9]{6,20}$/.test(v) || v === BUILD || store.sget('bim_build_try') === v) return;
    store.sset('bim_build_try', v);
    location.replace(location.pathname + '?v=' + v + location.hash);
  } catch {}
}
let oauthErr = '';
async function boot(){
  const h = location.hash.slice(1);
  if (!DEMO && /(^|&)access_token=/.test(h)) {   // 从 Google 登录跳回来
    const q = new URLSearchParams(h); const next = safeNext(store.sget('bim_next')); store.sset('bim_next', null);
    try { history.replaceState(null, '', location.pathname + location.search + next); } catch {}
    try { await auth.fromOAuth(q); } catch (ex) { oauthErr = emsg(ex.message); }
  } else if (/(^|&)error_description=/.test(h)) {
    oauthErr = L('Google 登录没有成功，请再试一次', 'Google sign-in did not go through. Please try again');
    try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch {}
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('hashchange', () => refreshDot());
  BIMMusic.init();
  route();
  checkBuild(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkBuild(); refreshDot(); } });
  refreshDot(true);
  if (session) loadProfile().then(() => { const b = $('#meBtn'); if (b) b.innerHTML = avatarHTML(); setDock(currentDockIndex()); maybeIntro(); });
}
boot();
