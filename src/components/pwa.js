/* ===== §pwa ===== 装到主屏幕：注册 sw.js；在值得回来的时候轻轻提一句，从不挡路
   When: after a booking request is sent, after posting gear, or after a search on the 2nd visit; never in the first
   minute of the first visit, never while a dialog, sheet or the radar is open, never once installed.
   How: Android/desktop Chrome get a 「装到手机上」 button (beforeinstallprompt); iOS gets the two steps (分享 → 添加到主屏幕);
   inside WeChat only a one-line hint to open it in a browser. 「以后再说」 snoozes 7 days; after two of those it never shows. */
const BIMInstall = (() => {
  const KEY = 'bim_install', DAY = 864e5;
  const st = () => store.get(KEY) || {}, put = v => store.set(KEY, { ...st(), ...v });
  const ua = navigator.userAgent, wx = /MicroMessenger/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferred = null, shown = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  addEventListener('appinstalled', () => { put({ done: true }); hide(); });
  // visits: a new browser session counts as a visit; the first one starts the one-minute quiet time
  try { if (!sessionStorage.getItem('bim_visit')) { sessionStorage.setItem('bim_visit', '1'); localStorage.setItem('bim_visits', String((+localStorage.getItem('bim_visits') || 0) + 1));
    if (!localStorage.getItem('bim_first')) localStorage.setItem('bim_first', String(Date.now())); } } catch {}
  const visits = () => { try { return +localStorage.getItem('bim_visits') || 0; } catch { return 0; } };
  const settled = () => { try { return Date.now() - (+localStorage.getItem('bim_first') || Date.now()) >= 60000; } catch { return false; } };
  const kind = () => wx ? 'wechat' : deferred ? 'prompt' : ios ? 'ios' : '';
  function allowed(){
    if (installed()) return false;
    const s = st(); if (s.done || (s.n || 0) >= 2 || (s.until && Date.now() < s.until)) return false;
    return settled() && !!kind();
  }
  const LINES = { book: () => L('装到主屏幕，对方回复了打开就能看', 'Add it to your home screen to see the reply in one tap'),
    post: () => L('装到主屏幕，有人想借的时候打开就能看到', 'Add it to your home screen to see who wants to borrow'),
    search: () => L('装到主屏幕，下次找雪具点一下就到', 'Add it to your home screen to get back here in one tap') };
  const SHARE_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const ADD_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
  function card(why){
    const k = kind(), el = document.createElement('aside'); el.className = 'pwa'; el.setAttribute('aria-label', L('装到主屏幕', 'Add to home screen')); el.dataset.kind = k;
    const body = k === 'wechat' ? `<p class="pwa-t">${L('想装到手机上，先点右上角 ··· 选「在浏览器打开」', 'To install it, tap ··· at the top right and open it in your browser')}</p>`
      : `<p class="pwa-t">${(LINES[why] || LINES.search)()}</p>` + (k === 'ios' ? `<ol class="pwa-steps"><li>${L('点浏览器的', 'Tap')} <i>${SHARE_I}</i> ${L('分享', 'Share')}</li><li>${L('选', 'Choose')} <i>${ADD_I}</i> ${L('「添加到主屏幕」', '“Add to Home Screen”')}</li></ol>` : '');
    el.innerHTML = `<img class="pwa-ic" src="icons/icon-192.png" alt=""><div class="pwa-b">${body}<div class="pwa-acts">${k === 'prompt' ? `<button type="button" class="btn sm or" data-pwa-go>${L('装到手机上', 'Install')}</button>` : ''}<button type="button" class="linkbtn" data-pwa-later>${L('以后再说', 'Not now')}</button></div></div>`;
    el.querySelector('[data-pwa-later]').onclick = () => { const n = (st().n || 0) + 1; put({ n, until: Date.now() + 7 * DAY }); hide(); };
    const go = el.querySelector('[data-pwa-go]');
    if (go) go.onclick = async () => { const d = deferred; deferred = null; hide(); if (!d) return; try { d.prompt(); const c = await d.userChoice; if (c && c.outcome === 'accepted') put({ done: true }); } catch {} };
    return el;
  }
  function hide(){ const el = shown; shown = null; if (!el || !el.isConnected) return; el.classList.add('out'); const done = () => el.remove();
    if (!prefersMotion()) return done(); el.addEventListener('animationend', done, { once: true }); setTimeout(done, durMs('--dur-mid') + 150); }
  // show once nothing is open (dialogs, sheets, the radar); give up after 20 s
  function nudge(why){
    if (shown || !allowed()) return false;
    const t0 = Date.now(), busy = () => document.querySelector('dialog[open], .sheet-bg, #trip, .shp');
    const tryShow = () => { if (shown || !allowed()) return; if (busy()) { if (Date.now() - t0 < 20000) setTimeout(tryShow, 400); return; }
      shown = card(why); document.body.appendChild(shown); };
    setTimeout(tryShow, 600); return true;
  }
  // the moments: a booking request, a post (api calls succeed), a search on the 2nd visit
  const after = (name, why) => { const f = api && api[name]; if (typeof f !== 'function') return; api[name] = async (...a) => { const r = await f.apply(api, a); nudge(why); return r; }; };
  after('book', 'book'); after('create', 'post');
  // a search: the landing's goFind (the radar then moves to the list with pushState, so no hashchange); also a #/find?near= link
  if (typeof goFind === 'function') { const g = goFind; goFind = function(...a){ const r = g.apply(this, a); if (visits() >= 2) nudge('search'); return r; }; }
  addEventListener('hashchange', () => { if (visits() >= 2 && /^#\/find\?near=/.test(location.hash)) nudge('search'); });
  // the service worker (https, or localhost for the preview)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)))
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  return { nudge, allowed, kind, hide, state: st, _visits: visits };
})();
/* ===== end §pwa ===== */
