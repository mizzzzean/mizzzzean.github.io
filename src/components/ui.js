/* ===== §7 Shared snippets ===== */
/* ================= 公共片段 ================= */
const ERR_EN = {
  '请先登录':'Please sign in first', '请填写称呼':'Please enter a name', '微信、Instagram、小红书至少填一个':'Add at least one of WeChat, Instagram or RedNote',
  '提交失败':'Could not submit', '找不到这件东西':'Item not found', '不能预约自己的东西':"You can't book your own item", '请选物品类型':'Pick an item type', '请写一下是什么东西':'Say what the item is', '请选男款、女款或通用':'Pick men, women or unisex', '请选男款、女款或都行':'Pick men, women or either', '请先选日期':'Pick dates first',
  '有的日期刚被别人约走了，请刷新再选':'Some of those dates were just taken. Refresh and pick again', '找不到这个预约':'Booking not found',
  '管理员密码错误（预览模式密码：demo1234）':'Wrong admin password (preview password: demo1234)', '管理员密码错误':'Wrong admin password', '管理员密码还没有设置':'Admin password is not set yet',
  '金额请填数字':'Price must be a number', '日期太多了':'Too many dates', '今天发布太多了，明天再来吧':'Too many posts today. Try again tomorrow',
  '系统繁忙，请稍后再试':'Busy right now. Try again later', '一次最多预约 31 天':'Up to 31 days per request', '你预约的天数太多了，先取消一些再约':'You have too many days booked. Cancel some first',
  '一小时内预约太多次了，过一会儿再试':'Too many requests in the last hour. Try again a bit later', '这个预约已经过期或被取消了':'That request has expired or was cancelled',
  '只有管理员账号能进后台':'Only admin accounts can open this page', '要选连着的日子，中间不能断开':'Pick days in a row, with no gap in the middle', '试错次数太多，请 15 分钟后再试':'Too many wrong tries. Try again in 15 minutes', '雪卡已经不能出租了':'Ski passes can no longer be rented',
  '名字太长了':'That name is too long', '请选明天或以后的日期':'Pick tomorrow or a later day', '这个提醒已经有了':'You already have this alert', '提醒太多了，先删掉几个':'Too many alerts. Remove a few first', '今天举报太多了，明天再来吧':'Too many reports today. Try again tomorrow', '写一句原因吧':'Please add a short reason', '头像图片有问题，换一张试试':'That picture did not work. Try another one',
};
const emsg = m => (lang === 'en' && ERR_EN[m]) || m || L('出错了，请稍后再试', 'Something went wrong. Try again later');
const FUN = () => L('不许举报我，举报我的一辈子滑不到粉雪 + 刻滑摸不到地 + 公园平花出不了活，到了雪场发现装备没带全。<br>祝您滑雪不受伤',
  'No snitching. Snitches never get a powder day, never touch the snow on a carve, never land a trick in the park, and always arrive at the resort missing gear.<br>Wishing you an injury-free season');
const mdy = s => { const [y, m, d] = s.split('-'); return L(`${+m}月${+d}日`, `${m}/${d}/${y}`); };
const COPY = () => L('© 2026 BeforeItMelts</p><p class="copy">版权所有，最终解释权归 ZZ', '© 2026 BeforeItMelts</p><p class="copy">All rights reserved. ZZ has the final say on how this site is interpreted.');
const footerHTML = () => `<footer class="legal">
  <p><a href="#/privacy">${L('隐私政策和免责声明', 'Privacy policy and disclaimer')}</a>${adminLinkHTML()}</p>
  <p class="copy">${COPY()}</p>
</footer>`;
const demoNote = () => DEMO ? `<div class="demo">${L('预览模式：数据只存在你自己的浏览器里，随便点。', 'Preview mode: data stays in your own browser, so tap around freely.')}</div>` : '';
const langBtn = () => `<button class="me lg" data-lang aria-label="${L('Switch to English', '切换到中文')}">${L('EN', '中文')}</button>`;
/* ===== §frost theme toggle (puppy) ===== */
// Frost 主题开关：EN 旁边一颗雪花按钮，选择记在 localStorage（bim_theme）。删掉这三行 + 下面 topHTML/si-lang 里的 ${themeBtn()} + bindTop 里那一行即可撤销
const SNOWFLAKE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>`;
const themeBtn = () => `<button class="me th" data-theme-btn aria-pressed="${document.documentElement.dataset.theme === 'frost'}" aria-label="${L('Frost 主题', 'Frost theme')}" title="${L('Frost 主题', 'Frost theme')}">${SNOWFLAKE}</button>`;
function setTheme(on){ const apply = () => { const r = document.documentElement; if (on) r.dataset.theme = 'frost'; else delete r.dataset.theme; try { on ? localStorage.setItem('bim_theme', 'frost') : localStorage.removeItem('bim_theme'); } catch {} const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = on ? '#0B2340' : '#0F2A20'; document.querySelectorAll('[data-theme-btn]').forEach(b => b.setAttribute('aria-pressed', String(on)));  document.dispatchEvent(new Event('bim-theme')); }; if (vtOK()) { delete document.documentElement.dataset.vt; vtRun(apply); } else apply(); }   // 整页颜色一起淡入淡出
/* ===== end §frost theme toggle ===== */
/* ===== §music (puppy) =====
   背景音乐：浏览器里现合成的铃铛版《Jingle Bells》副歌（1857，公有领域），没有音频文件。120 拍/分带一点 swing：拨弦低音、电钢琴「嗯-嚓」、沙锤、雪橇铃，第二遍加钟琴副旋律。
   默认开；浏览器要等第一次点击/按键才允许出声，所以第一次操作后约 2 秒淡入。
   硬上限：最后一道限幅让输出不超过 0.952，再乘固定的 CAP 0.12，所以数字峰值不会超过 −18.8 dBFS（Ian 听过后要求比原来大 12 dB）。
   切到别的标签页就淡出暂停；音符按钮静音并记住（localStorage bim_music = {"off":true,"v":2}；旧版存的 'off' 清掉一次）。
   第一次手势之前，音符按钮轻轻跳，第一次还会在旁边提示「点一下就有音乐」，开始放就淡掉。不看「减少动态效果」设置，声音有自己的开关。
   撤销：删掉这一段、§intro and §music 样式里那一行、bindTop 里的 §music 行、boot 里的 BIMMusic.init()、各处 ${musicBtn()}。 */
const BIMMusic = (() => {
  const KEY = 'bim_music', CAP = 0.12, PRE = 0.5, MAKEUP = 1.75, FADE_IN = 2, FADE_OUT = 0.4;
  const BEAT = 60 / 120, SWING = 0.58;                          // 120 拍/分；八分音符后半拍稍晚一点（短 swing）
  const E = 4, G = 7, C = 0, D = 2, F = 5;                        // 半音，相对 C5
  const A = [[E,1],[E,1],[E,2], [E,1],[E,1],[E,2], [E,1],[G,1],[C,1.5],[D,.5], [E,4]];
  const MEL = [...A,
    [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [E,1],[D,1],[D,1],[E,1], [D,2],[G,2],
    ...A,
    [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [G,1],[G,1],[F,1],[D,1], [C,4],
    [null,4],[G,1],[F,1],[E,1],[D,1]];                              // 两小节过门：伴奏 + 一句往回带的小旋律，循环接得上
  const CH = [0,0,0,0, 5,0,2,7, 0,0,0,0, 5,0,7,0, 0,7];           // 每小节的和弦根音（C F D G）
  const LOOP = MEL.reduce((s, n) => s + n[1], 0) * BEAT;           // 72 拍 = 36 s
  const sw = x => { const k = Math.floor(x), f = x - k; return k + (f < .5 ? f * 2 * SWING : SWING + (f - .5) * 2 * (1 - SWING)); };
  const hz = s => 523.25 * Math.pow(2, s / 12);
  const CELESTA = [[1, 1, 0.8], [2, 0.28, 0.35], [3, 0.08, 0.12], [4.16, 0.04, 0.08]];
  const LOWBELL = [[1, 1, 1.6], [2.0, 0.2, 0.6], [2.76, 0.06, 0.25]];
  const PLUCK = [[1, 1, 0.16], [2, 0.35, 0.07], [3, 0.12, 0.04]];               // 拨弦低音
  const EPIANO = [[1, 1, 0.22], [2, 0.18, 0.1], [3, 0.05, 0.05]];               // 软电钢琴「嗯-嚓」
  const GLOCK = [[1, 1, 0.5], [2.76, 0.22, 0.18], [5.4, 0.07, 0.08]];           // 钟琴副旋律

  let ctx = null, bus = null, fade = null, noise = null, timer = 0, t0 = 0, idx = 0, beatPos = 0, playing = false;
  const press = v => document.querySelectorAll('[data-music-btn]').forEach(b => b.setAttribute('aria-pressed', String(v)));
  let on = (() => { try { const v = localStorage.getItem(KEY); if (v === 'off') { localStorage.removeItem(KEY); return true; }   // 旧版的静音（没有版本号）清掉一次
    return !(v && JSON.parse(v).off); } catch { return true; } })();
  const root = document.documentElement, HINT = 'bim_music_hint';
  const waiting = w => { root.classList.toggle('mus-wait', w); let h = false; try { h = w && !localStorage.getItem(HINT); } catch {} root.classList.toggle('mus-hint', h); };

  function bell(c, out, t, f, v, parts) {                         // 正弦泛音，25 ms 软起音，指数衰减
    for (const [mul, amp, tau] of parts) {
      if (f * mul > 9000) continue;
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * mul;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * amp, t + 0.025);
      g.gain.setTargetAtTime(0, t + 0.025, tau);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 0.025 + tau * 6);
    }
  }
  function jingle(c, out, t, v, f = 4500, tau = 0.05) {           // 雪橇铃：4.5 kHz 带通噪声（沙锤：8 kHz、更短）
    const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.5;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.setTargetAtTime(0, t + 0.01, tau);
    s.connect(bp).connect(g).connect(out);
    s.start(t, Math.random() * 0.7); s.stop(t + 0.35);
  }
  // bus → 低通 5 kHz → 压缩 → 补偿 → 限幅（|y| ≤ 0.952）→ CAP → 淡入淡出 → 扬声器
  function chain(c) {
    const b = c.createGain(), lp = c.createBiquadFilter(), cp = c.createDynamicsCompressor(), mk = c.createGain(), sh = c.createWaveShaper(), cap = c.createGain(), fd = c.createGain();
    b.gain.value = PRE; lp.type = 'lowpass'; lp.frequency.value = 5000; lp.Q.value = 0.5;
    cp.threshold.value = -24; cp.knee.value = 10; cp.ratio.value = 6; cp.attack.value = 0.003; cp.release.value = 0.3; mk.gain.value = MAKEUP;
    const n = 1025, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {                                 // 0.8 以内原样，往上软弯到 0.952；超出 ±1 的输入按端点算
      const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
      curve[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
    }
    sh.curve = curve; sh.oversample = 'none';                     // oversample 的滤波会越过曲线上限，所以不用
    cap.gain.value = CAP; fd.gain.value = 0;
    b.connect(lp).connect(cp).connect(mk).connect(sh).connect(cap).connect(fd).connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return { b, fd, nb };
  }
  // 一个旋律音，加上它覆盖的每一拍的伴奏：1、3 拍拨弦低音，2、4 拍电钢琴和弦，八分音符沙锤，反拍雪橇铃，第二遍加钟琴副旋律
  function note(c, out, t0, i, bp) {                              // t0 = 这一遍开始的时间；拍子位置经过 swing 换成时间
    const T = x => t0 + sw(x) * BEAT, [s, len] = MEL[i], hum = () => 1 + (Math.random() - 0.5) * 0.15;
    if (s !== null) bell(c, out, T(bp), hz(s), 0.32 * hum(), CELESTA);
    for (let k = Math.ceil(bp - 1e-6); k < bp + len - 1e-6; k++) {
      const bar = Math.floor(k / 4), inBar = k % 4, r = CH[bar]; if (r == null) continue;
      if (inBar === 0 || inBar === 2) bell(c, out, T(k), hz(r - 36 + (inBar === 2 ? 7 : 0)), 0.2 * hum(), PLUCK);
      else for (const iv of [0, 4, 7]) bell(c, out, T(k) + iv * 0.004, hz(r - 12 + iv), 0.045, EPIANO);
      jingle(c, out, T(k), 0.011, 8000, 0.018); jingle(c, out, T(k + .5), 0.016, 8000, 0.018);
      jingle(c, out, T(k + .5), inBar % 2 ? 0.04 : 0.028);
      if (bar >= 8 && bar < 16 && (inBar === 1 || inBar === 3)) bell(c, out, T(k + .5), hz(r + 12 + (inBar === 1 ? 4 : 7)), 0.075, GLOCK);
    }
    return len;
  }
  function tick() {                                               // 每 200 ms 往后排 1.2 s
    while (t0 + sw(beatPos) * BEAT < ctx.currentTime + 1.2) {
      const len = note(ctx, bus, t0, idx, beatPos);
      beatPos += len; idx++;
      if (idx >= MEL.length) { idx = 0; beatPos = 0; t0 += LOOP; }
    }
  }
  function ramp(to, sec) {                                        // 从当前音量平滑走向目标，中途改主意也不跳
    const g = fade.gain, t = ctx.currentTime;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.setTargetAtTime(to, t, sec / 3);
  }
  function start() {
    if (!on) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}   // iOS：跟着静音键，和别的 App 的声音混在一起
      try { ctx = new AC({ latencyHint: 'playback' }); } catch { return; }
      const ch = chain(ctx); bus = ch.b; fade = ch.fd; noise = ch.nb;
      t0 = ctx.currentTime + 0.1;
    }
    if (document.hidden) return;
    ctx.resume().then(() => {
      if (!on || document.hidden) return;
      const lag = ctx.currentTime + 0.1 - (t0 + sw(beatPos) * BEAT); if (lag > 0) t0 += lag;   // 暂停回来：从停下的地方接着放
      ramp(1, FADE_IN);
      clearInterval(timer); timer = setInterval(tick, 200); tick();
      waiting(false); try { localStorage.setItem(HINT, '1'); } catch {}
      playing = true; press(true);
    }, () => {});
  }
  function stop(suspend) {
    clearInterval(timer); timer = 0; playing = false; press(false);
    if (!ctx) return;
    ramp(0, FADE_OUT);
    if (suspend) setTimeout(() => { if (!timer && ctx.state === 'running') ctx.suspend(); }, FADE_OUT * 1500);
  }
  function set(v) {
    on = v; try { v ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, JSON.stringify({ off:true, v:2 })); } catch {}
    if (!v) waiting(false);
    v ? start() : stop(true);
  }
  // 浏览器要求用户手势才出声；监听一直留着，iOS 来电后 context 变 interrupted，下一次手势再恢复
  function gesture(e) {
    if (e.type === 'focusin' && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;   // 页面自己聚焦不算手势
    if (!on || document.hidden || (ctx && ctx.state === 'running' && timer)) return;
    if (e.target && e.target.closest && e.target.closest('[data-music-btn]')) return;   // 点音符按钮交给 toggle：没在放就开始，在放就静音
    start();
  }
  let inited = false;
  function init() {
    if (inited || typeof window === 'undefined') return; inited = true;
    ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'focusin'].forEach(n => addEventListener(n, gesture, true));   // 越早越好：按下、触摸、按键、聚焦搜索框都算
    waiting(on);
    document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? stop(true) : start(); });
    addEventListener('pageshow', () => { if (ctx && on && !document.hidden) start(); });
  }
  async function renderOffline(dur, sr = 48000) {                 // 只给测试用：离线渲染 dur 秒，淡入照常
    const c = new OfflineAudioContext(2, Math.round(dur * sr), sr);
    const ch = chain(c), keep = noise; noise = ch.nb;
    ch.fd.gain.setTargetAtTime(1, 0, FADE_IN / 3);
    let s0 = 0.1, i = 0, bp = 0;
    while (s0 + sw(bp) * BEAT < dur) { const len = note(c, ch.b, s0, i, bp); bp += len; i++; if (i >= MEL.length) { i = 0; bp = 0; s0 += LOOP; } }
    noise = keep;
    return c.startRendering();
  }
  return { init, set, toggle: () => on && !playing ? start() : set(!on), isOn: () => on, isPlaying: () => playing, state: () => ctx ? ctx.state : 'none', renderOffline, CAP, LOOP };
})();
/* ===== end §music ===== */
// 🎵 画成 SVG（和 ❄ 一样的线条），静音时多一道斜线；emoji 在每台设备上长得不一样，无头浏览器里还会变成方框
const NOTE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path class="m-off" d="M3 3l18 18"/></svg>`;
const musicBtn = () => `<button class="me th" data-music-btn aria-pressed="${BIMMusic.isPlaying()}" aria-label="${L('背景音乐', 'Background music')}" title="${L('背景音乐', 'Background music')}" data-hint="${L('点一下就有音乐', 'Tap for music')}">${NOTE_ICON}</button>`;
const avatarHTML = () => profile.avatar ? `<img src="${esc(profile.avatar)}" alt="">` : esc(initial());
const topHTML = () => `<div class="top"><a class="word" href="#/">BeforeItMelts</a><div class="top-r">${langBtn()}${musicBtn()}${session ? meBtnHTML() : isGuest() ? `<button class="me" id="loginBtn">${L('登录', 'Sign in')}</button>` : ''}</div></div>`;
// 「我的」头像在右上角（Ian 2026-12-14：个人图标放右上角，底部导航不再有「我的」）
const meBtnHTML = () => `<span class="me-w"><a class="me av" id="meBtn" href="#/me" aria-label="${L('我的', 'Me')}"${['me', 'rentals', 'mine'].includes(routePath()) ? ' aria-current="page"' : ''}>${avatarHTML()}</a><i class="me-dot" id="meDot" ${pendN ? '' : 'hidden'}></i></span>`;   // 小红点：有人等你回复（以前在底部「我的租赁」上）
const band = inner => `<header class="band">${topHTML()}${(inner || '').replace(/<a class="back"(?![^>]*data-dir)/g, '<a class="back" data-dir="back"')}${sceneHTML('band')}</header>`;   // 细山脊线在顶栏最下面；「‹ …」都是往回：data-dir=back
const RIDGE = `<svg class="ridge" viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52 L46 30 L70 38 L118 8 L150 26 L176 18 L214 44 L250 22 L282 32 L318 4 L352 28 L376 20 L400 34" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M118 8 L106 14 L118 13 L128 17 Z M318 4 L306 11 L318 10 L329 13 Z" fill="currentColor"/></svg>`;
// 去登录，登录完回到 next（默认这一页）。回到的就是这一页时用 replace：登录页顶替这一条历史，登录后再被 next 顶替，后退不会绕回登录页（审查 W2 nav-1 / newcomer-7）
// （从这一页去、登录完回到这一页加点东西，比如找雪具卡片上的「登录」带着那件：replace 传 true）
let routeN = 0, siCold = '';   // routeN：这次打开网站以来换了几页（main.js 的 route 数）；siCold：从第一页就被送去登录的那个 next（登录页 ‹ 没有上一页可回）
function goSignIn(next, replace){ cache = null; const h = next || location.hash || '#/'; if (/^#\/?signin/.test(h)) return route();
  siCold = routeN <= 1 ? h : '';
  const to = '#/signin?next=' + encodeURIComponent(h); if (replace || h === (location.hash || '#/')) location.replace(to); else location.hash = to; }
function bindTop(){
  const lb = $('#loginBtn'); if (lb) lb.onclick = () => goSignIn();
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(lang === 'en' ? 'zh' : 'en'));
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.onclick = () => setTheme(document.documentElement.dataset.theme !== 'frost'));   // §frost theme
  document.querySelectorAll('[data-music-btn]').forEach(b => b.onclick = () => BIMMusic.toggle());   // §music
}
/* ===== §dock (puppy) ===== 浮动导航：找雪具 / 借出去（Ian 2026-12-14：「我的」改成右上角的头像，「我的租赁」放进「我的」页里）。只画一次，换页只改 --i 和 aria-current，指示块才能滑 */
const routePath = () => location.hash.replace(/^#\/?/, '').split('?')[0];
function currentDockIndex(){ const h = routePath(); return h === 'find' || h === '' ? 0 : h === 'rentals' || h === 'mine' ? 1 : h === 'new' ? 2 : h === 'me' ? 3 : null; }   // -1：「我的」「我的租赁」也有导航，但两格都不亮（Ian 2026-12-14：我的租赁放进「我的」里）
const DOCK_ICON = {
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  rent: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg>',
  me: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};
let dockKey = '';
function setDock(i, mode = ''){   // mode 'landing'：首页（搜索卡）底部是「找雪具 | 我的租赁」导航条，不放 ＋（Ian 2026-12-14：来出租的人也要一眼看到入口）
  const slot = $('#barSlot'), app = $('#app'); if (!slot) return;
  if (!mode && document.body.classList.contains('lp')) mode = 'landing';   // 别处（登录后刷新头像等）再调 setDock 时也认得出是首页
  app.classList.toggle('nobar', i == null);
  if (i == null) { slot.hidden = true; return; }
  const key = [lang, session?.uid || '', profile.avatar || '', mode].join('|');
  if (key !== dockKey || !$('.dock', slot)) {
    dockKey = key;
    // Ian 2026-12-14：不要底部导航了（「我的」「我的租赁」在右上角头像里），只留一个单独的 ＋，点了发布要出租的东西
    // Ian 2026-12-14：「把 Floating Bar 加回来」—— 每页底部：找雪具 | 我的租赁 | ＋ 借出去（＋ 在条里，不再单独浮着）；「我的」是右上角头像
    const tab = h => session ? h : '#/signin?next=' + encodeURIComponent(h);
    slot.innerHTML = `<nav class="dock dock-bar" aria-label="${L('主要页面', 'Main pages')}"><div class="tb"><span class="tb-ind" aria-hidden="true"></span>
      <a href="#/find">${DOCK_ICON.find}<span>${L('找雪具', 'Find gear')}</span></a>
      <a href="${tab('#/rentals')}">${DOCK_ICON.rent}<span>${L('我的租赁', 'My rentals')}</span></a>
      <a class="tb-new" href="#/new"><b aria-hidden="true">${DOCK_ICON.plus}</b><span>${L('借出去', 'Lend')}</span></a>
      <a href="${tab('#/me')}">${profile.avatar ? `<img src="${esc(profile.avatar)}" alt="">` : DOCK_ICON.me}<span>${L('我的', 'Me')}</span></a></div></nav>`;
  }
  slot.hidden = false; if (session) refreshDot();
  const tb = $('.tb', slot); if (tb) { tb.style.setProperty('--i', i); tb.classList.toggle('none', i < 0); tb.querySelectorAll(':scope > a').forEach((a, k) => k === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
}
function setBar(which){ setDock(which ? currentDockIndex() ?? 0 : null); }   // 旧名字，留给还没改的地方
/* round 2：换页像原生 app 一样左右滑。tab 顺序 找雪具 → 我的租赁 → 我的；更深的页面从右边进、从左边回。
   支持 View Transitions 的浏览器：顶栏和 dock 不动，内容整页滑；卡片「长」成对话框、头像飞到「我的」。不支持就用下面的 CSS 动画。
   路由是 Dev A 的：这里只是把 route 包一层，不改它。 */
const vtOK = () => !!document.startViewTransition && prefersMotion();
// 共用元素的名字只在需要它的那一次动画里给（cls 是那一次加在 <html> 上的 class）：平时不挂名字，别的页面滑动时它们就不会浮在上面
function vtRun(update, done, cls = []){ const r = document.documentElement; r.classList.add('vt', ...cls); const t = document.startViewTransition(update);
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.catch(() => {}).finally(() => { r.classList.remove('vt', ...cls);
    document.querySelectorAll('#app .rise').forEach(e => e.classList.add('seen')); delete r.dataset.nav; delete r.dataset.vt; done?.(); }); return t; }   // 中途被打断也不报错
function morph(fromEl, name, update, toEl){
  if (!vtOK() || !fromEl) return update();
  fromEl.style.viewTransitionName = name;
  vtRun(() => { fromEl.style.viewTransitionName = ''; update(); const to = toEl?.(); if (to) { to.style.viewTransitionName = name; to.classList.add('no-enter'); } },
        () => { const to = toEl?.(); if (to) to.style.viewTransitionName = ''; }, ['vt-morph']);
}
// 我的租赁的卡片换组：只在这一次给每张卡一个名字（旧的样子 → 新的位置），完了就拿掉
const rqName = e => 'rq-' + e.dataset.m.replace(/[^a-zA-Z0-9_-]/g, '_');
const nameCards = on => { document.querySelectorAll('#rPanel .rq[data-m]').forEach(e => { if (e.dataset.m) e.style.viewTransitionName = on ? rqName(e) : ''; });
  document.querySelectorAll('#rPanel .grp-h').forEach((e, i) => { e.style.viewTransitionName = on ? 'rqh-' + [...(e.firstChild?.textContent || String(i))].map(c => c.charCodeAt(0).toString(36)).join('') : ''; });
  document.querySelectorAll('#myGear [data-editpass]').forEach(e => { e.style.viewTransitionName = on ? 'rqg-' + e.dataset.editpass.replace(/[^a-zA-Z0-9_-]/g, '_') : ''; }); };
const moveCards = (then, mover) => { nameCards(true); if (mover) mover.classList.add('rq-mover'); const P = $('#rPanel'); if (P) P.style.minHeight = P.offsetHeight + 'px';
  return vtRun(async () => { document.documentElement.dataset.nav = 'still'; await then(); nameCards(true); const m = mover && mover.dataset.m && document.querySelector(`#rPanel .rq[data-m="${CSS.escape(mover.dataset.m)}"]`); if (m) m.classList.add('rq-mover'); },
    () => { const P = $('#rPanel'); if (P) P.style.minHeight = ''; nameCards(false); document.querySelectorAll('.rq-mover').forEach(e => e.classList.remove('rq-mover')); const m = document.querySelector('#rPanel .rq.settle'); if (m) m.scrollIntoView({ block:'nearest', behavior:'smooth' }); }, ['vt-cards']); };
// 等新页面的数据到了再滑（最多 400ms，之后滑过去时显示骨架卡片）
function dataLanded(ms = 400){
  return new Promise(res => { const ok = () => !document.querySelector('#app [data-loading]');
    if (ok()) return res(); const mo = new MutationObserver(() => { if (ok()) { mo.disconnect(); clearTimeout(t); res(); } });
    mo.observe(document.getElementById('app'), { childList:true, subtree:true }); const t = setTimeout(() => { mo.disconnect(); res(); }, ms); });
}
// 箭头和动画同一个方向（Ian 2026-12-14）：越深越往右。找雪具 0 → 我的 1 → 我的租赁 2 → 发布 / 隐私 / 登录等 3；落地页在找雪具左边一点（地点块变形用）
const navRank = h => h === '' ? -1 : h === 'find' ? 0 : h === 'rentals' || h === 'mine' ? 1 : h === 'new' ? 2 : h === 'me' ? 3 : 4;   // 跟底部导航条一样从左到右：找雪具 → 我的租赁 → 借出去 → 我的；带 data-dir 的链接（「我的租赁 ›」卡、「‹ 我的」）按箭头走
// 链接自己说往哪边：data-dir="back"（‹ 返回）、"fwd"（带 → 的卡片）、"up"（＋，没有箭头，从下面升上来）。只管紧接着的那一次换页
let navHint = null, navHintAt = 0;
const navHintSet = d => { navHint = d || null; navHintAt = Date.now(); };
const navHintTake = () => { const d = Date.now() - navHintAt < 1000 ? navHint : null; navHint = null; return d; };
document.addEventListener('click', e => navHintSet(e.target.closest?.('[data-dir]')?.dataset.dir), true);
let navFrom = null, navPrev = null;
// 已经在找雪具列表上再点「找雪具」：停在列表（Ian 2026-12-12：只有「换地方 / 换日子」那几个入口才回搜索卡片）
document.addEventListener('click', e => { const a = e.target.closest?.('.dock .tb a[href="#/find"]'); if (!a || routePath() !== 'find' || !$('#list')) return;
  e.preventDefault(); scrollTo({ top: 0, behavior: prefersMotion() ? 'smooth' : 'auto' }); }, true);
// 换页动画只放一次：第一个子元素动画结束就清掉，之后同一页里重画不会再滑
document.addEventListener('animationend', e => { if (e.target.parentElement && e.target.parentElement.id === 'app') delete document.documentElement.dataset.nav; });
/* ===== end §dock ===== */
const gearName = k => GEAR[k] ? L(...GEAR[k]) : '';
const isGear = l => !!GEAR[l.pass_brand];
const itemName = l => !GEAR[l.pass_brand] ? (l.pass_product || '') : l.pass_brand === 'other' ? (l.pass_product || gearName('other')) : gearName(l.pass_brand);
const GEN = g => g === 'm' ? L('男', 'Men') : g === 'f' ? L('女', 'Women') : '';
const VIBE = v => v === 'i' ? L('i 人', 'Introvert') : v === 'e' ? L('e 人', 'Extrovert') : '';
const genBadge = l => sizeBadge(l) + (l.gender ? `<span class="badge gd">${GEN(l.gender)}</span>` : '') + (VIBE(l.vibe) ? `<span class="badge gd vb" title="${L('出租人的性格', 'The owner’s personality')}">${VIBE(l.vibe)}</span>` : '');
const brandName = itemName;

/* ===== §a11y (puppy) ===== */
/* 读屏辅助（看不见的改动）：可点的选项按钮用 aria-pressed 跟着 .on 走；没有 for 的标签变成这组选项的名字 */
const A11Y_SEL = '.opt,.pill,.tabs button,.gtabs button';
function a11ySync(root){
  if (root.matches && root.matches(A11Y_SEL)) root.setAttribute('aria-pressed', String(root.classList.contains('on')));
  root.querySelectorAll && root.querySelectorAll(A11Y_SEL).forEach(b => b.setAttribute('aria-pressed', String(b.classList.contains('on'))));
  root.querySelectorAll && root.querySelectorAll('.field > label:not([for]) + .opts, .field > label:not([for]) + .chips').forEach(g => {
    const lb = g.previousElementSibling; if (!lb.id) lb.id = 'lb' + Math.random().toString(36).slice(2, 8);
    g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', lb.id); });
}
new MutationObserver(ms => ms.forEach(m => m.type === 'attributes' ? a11ySync(m.target) : m.addedNodes.forEach(n => n.nodeType === 1 && a11ySync(n))))
  .observe(document.documentElement, { subtree:true, childList:true, attributes:true, attributeFilter:['class'] });
/* ===== end §a11y ===== */

/* ===== §security (puppy): admin account check, missing-function fallback, request helpers ===== */
// 数据库还没有某个新函数时（迁移没跑），PostgREST 回 PGRST202：这时照旧用以前的做法
const noFn = ex => !!ex && (ex.code === 'PGRST202' || ex.code === '42883');
async function orOld(fn, old){ try { return await fn(); } catch (ex) { if (noFn(ex)) return old(); throw ex; } }
// 管理员账号：'yes' / 'no' / 'old'（数据库里还没有 is_admin，照旧用密码）。按登录的人记在 sessionStorage
const ADMIN_KEY = 'bim_admin_state';
const adminWho = () => session?.uid || 'guest';
function adminState(){ try { const v = JSON.parse(store.sget(ADMIN_KEY) || 'null'); return v && v.who === adminWho() ? v.s : null; } catch { return null; } }
async function checkAdmin(){
  const known = adminState(); if (known) return known;
  let s = null;
  try { s = (await api.isAdmin()) ? 'yes' : 'no'; } catch (ex) { s = noFn(ex) ? 'old' : null; }   // 网络出错：下次再问
  if (s) store.sset(ADMIN_KEY, JSON.stringify({ who:adminWho(), s }));
  return s;
}
// 页脚的「管理员入口」：数据库说这个账号不是管理员时才藏起来；没问过或者还是旧的密码方式，就照旧显示
function adminLinkHTML(){
  if (adminState() === 'no') return '';
  if (!adminState()) setTimeout(() => checkAdmin().then(s => { if (s === 'no') document.querySelectorAll('[data-admin-link]').forEach(e => e.remove()); }), 0);
  return `<span data-admin-link class="ft-gap"><a href="#/admin">${L('管理员入口', 'Admin')}</a></span>`;
}
/* ===== end §security ===== */

/* ===== §dialog (puppy) ===== 原生 <dialog>：挡住后面、Tab 不跑出去、打开/关上都有动画；旧浏览器退回原来的底部小窗 */
const XSVG = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
let dlgSeq = 0;
function openDialog({ title = '', body = '', foot = '', cls = '', blocking = false, onClose, onDismiss } = {}){
  if (typeof HTMLDialogElement !== 'function' || !HTMLDialogElement.prototype.showModal) {   // Safari < 15.4
    const el = openSheet(title, '', body + (foot ? `<div class="dlg-foot">${foot}</div>` : ''));
    if (cls) el.classList.add(...cls.split(' ').filter(Boolean));
    const close = () => { closeSheet(); onClose?.(); return Promise.resolve(); }; el._close = close;
    return { el, close };
  }
  const opener = document.activeElement, id = 'dlgT' + (++dlgSeq);
  const d = document.createElement('dialog'); d.className = ('dlg ' + cls).trim(); d.setAttribute('aria-labelledby', id);
  d.innerHTML = `<div class="dlg-head"><h2 id="${id}" tabindex="-1" class="grow">${esc(title)}</h2><button type="button" class="dlg-x" aria-label="${L('关闭', 'Close')}">${XSVG}</button></div><div class="dlg-body">${body}</div>${foot ? `<div class="dlg-foot">${foot}</div>` : ''}`;
  document.body.appendChild(d); d.showModal(); $('h2', d).focus();
  let closing = null;
  const close = (opts = {}) => closing || (closing = new Promise(res => {
    let over = false; const done = () => { if (over) return; over = true; try { d.close(); } catch {} d.remove(); if (opener && opener.isConnected) opener.focus(); onClose?.(); res(); };
    if (opts.instant) return done();   // 变形回卡片时：马上拿掉，由 View Transition 来动
    d.classList.add('closing');
    if (getComputedStyle(d).animationDuration === '0s') return done();   // 「减少动态效果」：马上关
    d.addEventListener('animationend', e => { if (e.target === d) done(); });
    setTimeout(done, durMs('--dur-mid') + 200);   // 保险：动画事件没来也会关
  }));
  const dismiss = () => onDismiss ? onDismiss() : close();   // Esc / ✕ / 点背景
  d.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  d.addEventListener('click', e => { if (!blocking && e.target === d) dismiss(); });
  $('.dlg-x', d).onclick = dismiss;
  d._close = close;
  return { el:d, close };
}
// 原来的小窗内容放进对话框：sub 变成第一行提示；带 data-foot 的按钮挪到底部
function dialogSheet(title, sub, inner, opts = {}){
  const { el } = openDialog({ title, body: (sub ? `<p class="hint mb-3">${sub}</p>` : '') + inner, ...opts });
  const btns = [...el.querySelectorAll('[data-foot]')];
  if (btns.length && el.tagName === 'DIALOG') { const f = document.createElement('div'); f.className = 'dlg-foot'; btns.forEach(x => { x.classList.remove('block'); f.appendChild(x); }); el.appendChild(f); }
  return el;
}
const closeDlg = el => el && el._close ? el._close() : (closeSheet(), Promise.resolve());
/* ===== end §dialog ===== */
