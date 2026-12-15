/* ===== §scene (puppy) ===== 雪山场景：一个组件，几种用法 —— full（落地页、搜索卡片后面）、band（各页顶栏下面一条）、strip（登录页）、intro（介绍页）、
   页面最下面 dock 后面淡淡一道山影（CSS 的 .app::after，用同一组山画的遮罩）。
   山是同一个生成器按 600 宽一段段接出来的，宽屏也不会拉伸；视窗按盒子大小算好，山顶落在指定高度，字永远在天空里。
   漂移和缆车按同一个时钟走（换页重画也接得上，不会跳）；雪只有一个 rAF 循环（各处共用），页面看不见时停；「减少动态效果」时全停。 */
const Scene = (() => {
  const T0 = performance.now(), TW = 600, r1 = n => Math.round(n * 10) / 10, rnd = (a, b) => a + Math.random() * (b - a);
  const FAR = [[0, 420], [30, 360], [90, 392], [170, 300], [240, 372], [300, 340], [360, 380], [440, 286], [520, 360], [580, 330]];
  const MID = [[0, 540], [40, 494], [120, 524], [210, 424], [290, 500], [350, 470], [420, 524], [500, 446], [580, 496]];
  const VARY = [0, 22, -12, 10], PEAK = 280;
  const P = a => a.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' ');
  const across = (src, t0, t1) => { const o = []; for (let t = t0; t <= t1; t++) for (const [x, y] of src) { const v = VARY[((t % 4) + 4) % 4]; o.push([t * TW + x, y + (y < 470 ? v * (470 - y) / 180 : 0)]); } return o; };
  function range(ridge, base, capH){
    const body = `M${P([[ridge[0][0], base], ...ridge, [ridge[ridge.length - 1][0], base]])}Z`; let caps = '', shade = '', capSh = '';
    ridge.forEach((p, i) => { const a = ridge[i - 1], b = ridge[i + 1]; if (!a || !b || p[1] >= a[1] || p[1] >= b[1]) return;
      const h = Math.min(capH, (a[1] - p[1]) * .55, (b[1] - p[1]) * .55);
      const L = [p[0] + (a[0] - p[0]) * h / (a[1] - p[1]), p[1] + h], Rr = [p[0] + (b[0] - p[0]) * h / (b[1] - p[1]), p[1] + h];
      const at = t => [L[0] + (Rr[0] - L[0]) * t, L[1] + (Rr[1] - L[1]) * t], m1 = at(.25), m2 = at(.5), m3 = at(.75);
      const z1 = [m1[0], m1[1] - h * .3], z2 = [m2[0], m2[1] + h * .25], z3 = [m3[0], m3[1] - h * .25];
      caps += `M${P([p, Rr, z3, z2, z1, L])}Z`; capSh += `M${P([p, Rr, z3, z2])}Z`;
      shade += `M${P([p, b, [p[0] + (b[0] - p[0]) * .3, p[1] + (base - p[1]) * .75]])}Z`; });
    return { body, caps, shade, capSh };
  }
  const pine = (x, y, h) => { const w = h * .42, t = (yy, ww, hh) => `M${r1(x)} ${r1(yy - hh)}L${r1(x + ww)} ${r1(yy)}L${r1(x - ww)} ${r1(yy)}Z`;
    return t(y - h * .18, w, h * .5) + t(y - h * .42, w * .8, h * .45) + t(y - h * .62, w * .58, h * .38) + `M${r1(x - w * .1)} ${r1(y - h * .18)}h${r1(w * .2)}v${r1(h * .18)}h${r1(-w * .2)}Z`; };
  const NEAR_P = [[30, 650, 58], [62, 648, 44], [92, 652, 36], [210, 668, 26], [228, 672, 20], [500, 640, 62], [536, 636, 48], [566, 640, 54], [596, 646, 38]];
  const MID_P = [[150, 640, 26], [168, 642, 20], [185, 640, 24], [400, 668, 22], [416, 670, 18], [300, 676, 20], [312, 678, 16]];
  // the lift (tile 0): cable from (170,690) to (640,500), a chair every S along it; the group moves one spacing and loops
  const C0 = [170, 690], C1 = [640, 500], LEN = Math.hypot(C1[0] - C0[0], C1[1] - C0[1]), UX = (C1[0] - C0[0]) / LEN, UY = (C1[1] - C0[1]) / LEN, S = 74;
  const at = s => [C0[0] + UX * s, C0[1] + UY * s];
  const tower = s => { const [x, y] = at(s); return `M${r1(x - 1.5)} ${r1(y - 6)}h3V${r1(y + 70)}h-3ZM${r1(x - 8)} ${r1(y - 6)}h16v3h-16Z`; };
  const chair = (s, rider) => { const [x, y] = at(s);
    return `<g transform="translate(${r1(x)} ${r1(y)}) scale(1.5)"><path class="s-wire" d="M0 0v14M-7 14h14v7M-7 14v-1"/>` + (rider ? `<circle class="s-skin" cx="1" cy="6" r="3.6"/><path class="s-rider" d="M-2.8 4.5a3.8 3.8 0 0 1 7.6 0ZM-4 9.6h9v1.8h-9Z"/><circle class="s-rider" cx="1" cy=".6" r="1.4"/><path class="s-coat" d="M-3 10h8v4.5h-8Z"/><path class="s-ski" d="M-9 22l14 3"/>` : '') + '</g>'; };
  // The chairs move three spacings per loop (a rider on every third chair), so the picture at the end of a loop is exactly the
  // picture at its start: no hitch. They are clipped to the cable between the two stations, so they slide into a hut at the top
  // and out of one at the bottom instead of floating past the end of the cable.
  let chairs = ''; for (let s = -3 * S, k = 0; s < LEN + S; s += S, k++) chairs += chair(s, k % 3 === 1);
  const NX = -UY, NY = UX, cut = s => { const [x, y] = at(s); return [[x + NX * 90, y + NY * 90], [x - NX * 20, y - NY * 20]]; };
  const [a0, b0] = cut(0), [a1, b1] = cut(LEN), clipD = `M${[a0, a1, b1, b0].map(p => p.map(r1).join(' ')).join('L')}Z`;
  const hut = s => { const [x, y] = at(s); return `M${r1(x - 13)} ${r1(y - 4)}h26v24h-26ZM${r1(x - 16)} ${r1(y - 8)}h32l-3 4h-26Z`; };
  const LIFT = cid => `<defs><clipPath id="${cid}" clipPathUnits="userSpaceOnUse"><path d="${clipD}"/></clipPath></defs><path class="s-line" d="${tower(70)}${tower(260)}${tower(450)}"/><path class="s-cable" d="M${C0.join(' ')}L${C1.join(' ')}"/><g clip-path="url(#${cid})"><g class="sc-chairs">${chairs}</g></g><path class="s-hut" d="${hut(0)}${hut(LEN)}"/>`;
  const RIDER = `<path class="s-trail" d="M250 760c40-20 70-10 110-34s60-28 90-30"/><g transform="translate(450 694) rotate(-14)"><path class="s-board" d="M-13 9h26"/><path class="s-coat" d="M-4 8l3-9h5l2 9"/><path class="s-rider" d="M-3 0h8l-1-9h-6Z"/><circle class="s-skin" cx="1" cy="-12.5" r="3.8"/><path class="s-coat" d="M-3 -13a4 4 0 0 1 8 0Z"/><path class="s-arm" d="M-3 -6l-8 3M5 -6l8 -4"/></g>`;
  // what each use shows: f = where the highest peak sits (0 top … 1 bottom), yB = lowest scene line shown, glow radius
  const MODES = { full: () => ({ f: .5, yB: 800, glow: 160 }), strip: () => ({ f: .16, yB: 600, glow: 90 }),
    intro: (W, H) => H > W * .9 ? { f: .3, yB: 800, glow: 160 } : { f: .14, yB: 580, glow: 100 },
    band: (W, H, el) => { const s = parseFloat(getComputedStyle(el.parentElement).paddingBottom) || 44; return { f: Math.min(.88, Math.max(.3, 1 - (s - 2) / H)), yB: 600, glow: 60 }; } };
  function svg(W, H, mode, el){
    const m = MODES[mode](W, H, el), h = (m.yB - PEAK) / (1 - m.f), w = h * W / H, x0 = TW / 2 - w / 2, y0 = m.yB - h;
    const t0 = Math.floor((x0 - 60) / TW), t1 = Math.ceil((x0 + w + 60) / TW) - 1, vb = `${r1(x0)} ${r1(y0)} ${r1(w)} ${r1(h)}`;
    const far = range(across(FAR, t0, t1), 560, 40), mid = range(across(MID, t0, t1), 690, 40);
    let nearP = '', midP = '', near = `M${t0 * TW} 800V650`, nearSh = `M${t0 * TW} 800V700`;
    for (let t = t0; t <= t1; t++) { const x = t * TW;
      near += `C${x + 40} 620 ${x + 120} 615 ${x + 200} 640S${x + 360} 690 ${x + 450} 655S${x + 580} 620 ${x + 600} 650`;
      nearSh += `C${x + 80} 680 ${x + 200} 700 ${x + 330} 730S${x + 560} 720 ${x + 600} 700`;
      nearP += NEAR_P.map(([px, py, ph]) => pine(x + px, py, ph)).join(''); midP += MID_P.map(([px, py, ph]) => pine(x + px, py, ph)).join(''); }
    near += 'V800Z'; nearSh += 'V800Z';
    const L = (cls, inner) => `<svg class="sc-l ${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
    const id = 'sg' + Math.random().toString(36).slice(2, 7);
    return L('sc-sky', `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g1"/><stop offset=".6" class="g2"/><stop offset="1" class="g3"/></linearGradient><radialGradient id="${id}g"><stop offset="0" class="g4"/><stop offset="1" class="g5"/></radialGradient></defs><rect x="${r1(x0 - 40)}" y="${r1(y0)}" width="${r1(w + 80)}" height="${r1(800 - y0)}" fill="url(#${id})"/><circle cx="380" cy="330" r="${m.glow}" fill="url(#${id}g)"/><circle class="s-sun" cx="380" cy="330" r="34"/>`)
      + L('sc-far', `<path class="s-far" d="${far.body}"/><path class="s-far-sh" d="${far.shade}"/><path class="s-cap-far" d="${far.caps}"/><path class="s-cap-far-sh" d="${far.capSh}"/>`)
      + L('sc-mid', `<path class="s-mid" d="${mid.body}"/><path class="s-mid-sh" d="${mid.shade}"/><path class="s-snow" d="${mid.caps}"/><path class="s-snow-sh" d="${mid.capSh}"/><path class="s-pine2" d="${midP}"/>${LIFT(id + 'c')}`)
      + L('sc-near', `<path class="s-snow" d="${near}"/><path class="s-snow-sh" d="${nearSh}"/><path class="s-pine" d="${nearP}"/>${RIDER}`);
  }
  // the faint silhouette for page feet: far + mid ridges, two tiles, as a mask (colour comes from CSS)
  const foot = (() => { const f = range(across(FAR, 0, 1), 470, 0).body, m = range(across(MID, 0, 1).map(([x, y]) => [x, y - 90]), 470, 0).body;
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 280 1200 190" preserveAspectRatio="none"><path d="${f}" fill-opacity=".5"/><path d="${m}"/></svg>`)}")`; })();
  document.documentElement.style.setProperty('--scene-foot', foot);

  // ---- snow: one rAF loop for every scene; flakes are kept per use (key), so a redrawn band carries on where the old one was ----
  const LAYERS = [[0.8, 1.2, 18, 28, .45], [1.4, 1.9, 30, 42, .65], [2, 2.6, 45, 60, .85]], pools = {}, live = new Set();
  const pool = k => pools[k] || (pools[k] = Array.from({ length: 110 }, (_, i) => { const l = LAYERS[i % 3]; return { x: Math.random(), y: Math.random(), r: rnd(l[0], l[1]), v: rnd(l[2], l[3]), a: l[4], p: Math.random() * 6.28 }; }));
  let raf = 0, last = 0, t = 0, colour = '', sy = -1;
  const readColour = () => { colour = getComputedStyle(document.documentElement).getPropertyValue('--sc-flake').trim() || 'rgba(250,240,218,.85)'; };
  const fitCanvas = s => { const cv = s.cv, W = cv.clientWidth, H = cv.clientHeight; if (W === s.W && H === s.H) return; s.W = W; s.H = H;
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); s.n = Math.max(16, Math.min(110, Math.round(W * H / 9000))); };
  const draw = s => { const { ctx, W, H } = s, fl = pool(s.key); ctx.clearRect(0, 0, W, H); ctx.fillStyle = colour;
    for (let i = 0; i < s.n; i++) { const f = fl[i]; ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x * W + Math.sin(t * .6 + f.p) * 12, f.y * (H + 8) - 4, f.r, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1; };
  const frame = now => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; const moved = new Set();
    for (const s of live) { if (!s.cv.isConnected) { live.delete(s); continue; } fitCanvas(s);
      if (!moved.has(s.key)) { moved.add(s.key); const H = s.H || 400; for (const f of pool(s.key)) { f.y += f.v * dt / H; if (f.y > 1) { f.y = 0; f.x = Math.random(); } } }
      draw(s); }
    const y = scrollY; if (y !== sy) { sy = y; for (const s of live) if (s.mode === 'band') s.el.style.setProperty('--sc-py', r1(Math.min(y, 400) * .35) + 'px'); }
    raf = live.size ? requestAnimationFrame(frame) : 0; };
  const run = () => { if (!raf && live.size && prefersMotion() && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const still = () => { for (const s of live) if (s.cv.isConnected) { fitCanvas(s); draw(s); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else run(); });
  document.addEventListener('bim-theme', () => { readColour(); still(); });
  readColour();

  // ---- mounting: sceneHTML() writes an empty box; it is filled before the first paint and refitted when its size changes ----
  const ro = new ResizeObserver(es => { for (const e of es) { const el = e.target, W = Math.round(e.contentRect.width), H = Math.round(e.contentRect.height);
    if (!W || !H || (el._w === W && el._h === H)) continue; el._w = W; el._h = H;
    el.querySelectorAll('.sc-l').forEach(n => n.remove()); el.insertAdjacentHTML('afterbegin', svg(W, H, el.dataset.scene, el)); }
    still(); });
  function mount(el){
    if (el._s) return; const mode = el.dataset.scene, cv = el.querySelector('canvas');
    el.style.setProperty('--sc-t', `-${r1((performance.now() - T0) / 1000)}s`);   // same phase as every other scene: no jump when redrawn
    el._s = { el, cv, ctx: cv.getContext('2d'), mode, key: mode, W: 0, H: 0, n: 0 }; live.add(el._s); ro.observe(el); run();
  }
  new MutationObserver(() => document.querySelectorAll('.scene[data-scene]').forEach(mount)).observe(document.documentElement, { childList: true, subtree: true });
  return { html: (mode, id) => `<div class="scene" data-scene="${mode}" aria-hidden="true"><canvas class="sc-cv"${id ? ` id="${id}"` : ''}></canvas></div>` };
})();
// Ian 2026-12-14「表头下面的山太密集了……我要简约派的」：顶栏（band）和登录页（strip）只画原网站那条细山脊线；首页大场景（full、intro）照旧
const RIDGE_LINE = '<div class="ridge-line" aria-hidden="true"><svg viewBox="0 0 400 56" preserveAspectRatio="none"><path d="M0 52 L46 30 L70 38 L118 8 L150 26 L176 18 L214 44 L250 22 L282 32 L318 4 L352 28 L376 20 L400 34" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="M118 8 L106 14 L118 13 L128 17 Z M318 4 L306 11 L318 10 L329 13 Z" fill="currentColor"/></svg></div>';
const sceneHTML = (mode, id) => mode === 'band' || mode === 'strip' ? RIDGE_LINE : Scene.html(mode, id);
/* ===== end §scene ===== */
function openIntro({ again = false, now = false } = {}){
  if (!session || document.querySelector('dialog.intro')) return;
  if (introVT) introVT.skipTransition();
  setDock(null);
  const uid = session.uid, DK = 'bim_intro_draft:' + uid, p = again ? profile : {};
  let s = null; try { s = JSON.parse(store.sget(DK) || 'null'); } catch {}
  s = s || { step:0, name:p.name || '', avatar:p.avatar || '', ride:p.ride || '', level:p.level || '', vibe:again ? savedVibe() : '', base:p.base || '' };
  const keep = () => store.sset(DK, JSON.stringify(s));
  const d = document.createElement('dialog'); d.className = 'intro' + (now ? ' now' : ''); d.setAttribute('aria-labelledby', 'inH');
  const word = `<span class="intro-word"><b aria-hidden="true">◆</b>BeforeItMelts</span>`;
  d.innerHTML = `<div class="intro-band">${word}<button type="button" class="linkbtn intro-skip">${L('跳过', 'Skip')}</button></div>
<div class="intro-main"><div class="intro-story" aria-hidden="true">${sceneHTML('intro')}${word}</div>
<div class="intro-col"><div><p class="intro-of"></p><div class="intro-bars">${'<i></i>'.repeat(4)}</div></div><div class="intro-stage"><div class="intro-step"></div></div></div></div>`;
  document.body.appendChild(d);
  d.addEventListener('cancel', e => e.preventDefault());
  const body = $('.intro-step', d), bars = d.querySelectorAll('.intro-bars i');
  const has = r => s.ride === r || s.ride === 'both';
  const flip = r => { const sb = r === 'snowboard' ? !has('snowboard') : has('snowboard'), sk = r === 'ski' ? !has('ski') : has('ski'); s.ride = sb && sk ? 'both' : sb ? 'snowboard' : sk ? 'ski' : ''; };
  const avHTML = () => s.avatar ? `<img src="${esc(s.avatar)}" alt="">` : esc(([...s.name.trim()][0] || '?').toUpperCase());
  const go = `<button type="button" class="btn or block intro-go">${L('继续', 'Continue')}</button>`;
  const back = `<button type="button" class="linkbtn intro-back">${L('上一步', 'Back')}</button>`;
  const pill = (attr, v, label, on) => `<button type="button" class="pill ${on ? 'on' : ''}" ${attr}="${v}" aria-pressed="${on}">${label}</button>`;
  const STEPS = [
    () => `<h1 id="inH" tabindex="-1" class="rise">${L('先认识一下你', 'Let’s start with you')}</h1>
<div class="rise"><div class="intro-who"><div class="pf-av intro-av">${avHTML()}</div>
<div class="field m-0 grow"><label for="inName">${L('你的名字', 'Your name')}</label><input type="text" id="inName" maxlength="30" autocomplete="nickname" value="${esc(s.name)}"></div></div>
${avatarPickHTML(s.avatar, ([...s.name.trim()][0] || '?').toUpperCase())}</div>
<div class="intro-act rise">${go}</div>`,
    () => `<h1 id="inH" tabindex="-1" class="rise">${L('你平时滑什么？', 'What do you ride?')}</h1>
<div class="rise"><div class="field m-0"><div class="opts">${optHTML('data-r', 'snowboard', L('单板', 'Snowboard'), has('snowboard'))}${optHTML('data-r', 'ski', L('双板', 'Ski'), has('ski'))}</div><span class="hint">${L('两个都滑就都选。', 'Pick both if both are true.')}</span></div>
<div class="field"><label>${L('段位（选填）', 'Rank (optional)')}</label><div class="chips">${LEVELS.map(x => pill('data-lv', x[0], L(x[1], x[2]), s.level === x[0])).join('')}</div></div>
<div class="field"><label>${L('i 人还是 e 人（选填）', 'Introvert or extrovert (optional)')}</label><div class="chips">${pill('data-vb', 'i', L('i 人（内向）', 'Introvert'), s.vibe === 'i')}${pill('data-vb', 'e', L('e 人（外向）', 'Extrovert'), s.vibe === 'e')}</div><span class="hint">${L('发布雪具时会帮你先选好', 'It is picked for you when you post gear')}</span></div></div>
<div class="intro-act rise">${back}${go}</div>`,
    () => `<h1 id="inH" tabindex="-1" class="rise">${L('你常在哪儿？', 'Where are you usually?')}</h1>
<div class="rise">${placeField({ id:'inBase', value:s.base })}<span class="hint">${L('只有你自己能看到。发布雪具时会帮你填好交接地点。', 'Only you can see it. It fills in the handoff place when you post gear.')}</span></div></div>
<div class="intro-act rise">${back}<button type="button" class="linkbtn intro-skipstep">${L('跳过这步', 'Skip this')}</button>${go}</div>`,
    () => `<div class="intro-gem" aria-hidden="true">◆</div><h1 id="inH" tabindex="-1" class="rise">${L('好了，可以去找雪具了', 'All set. Go find some gear.')}</h1>
<dl class="intro-recap">${[[L('名字', 'Name'), s.name.trim()], [L('滑什么', 'Ride'), rideLabel(s.ride)], [L('常在哪', 'Area'), s.base.trim()]].map(([k, v]) => `<div class="rise"><dt>${k}</dt><dd>${v ? esc(v) : `<span class="no">${L('没填', 'Not set')}</span>`}</dd></div>`).join('')}</dl>
<div class="intro-act rise"><button type="button" class="btn or block intro-done">${L('去找雪具', 'Find gear')}</button></div>`,
  ];
  const pop = el => replay(el, 'intro-pop');
  const err = m => { let e = $('.err', body); if (!e) { e = document.createElement('div'); e.className = 'err'; body.appendChild(e); } e.textContent = m; };
  function bind(n){
    if (n === 0) {
      const name = $('#inName', body), av = $('.intro-av', body);
      const pick = bindAvatarPick(body, (v, ex, from) => { if (ex) return err(emsg(ex.message)); s.avatar = v; keep(); avMorph(from, av, () => { av.innerHTML = avHTML(); }); });
      name.oninput = () => { s.name = name.value; keep(); const t = ([...s.name.trim()][0] || '?').toUpperCase(); pick.initial(t); if (!s.avatar) av.textContent = t; };
    }
    if (n === 1) {
      body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { flip(b.dataset.r); keep(); body.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', has(x.dataset.r))); pop(b); });
      const chips = (attr, key) => body.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => {
        s[key] = s[key] === b.getAttribute(attr) ? '' : b.getAttribute(attr); keep();
        body.querySelectorAll(`[${attr}]`).forEach(x => { const on = x.getAttribute(attr) === s[key]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
        pop(b); });
      chips('data-lv', 'level'); chips('data-vb', 'vibe');
    }
    if (n === 2) { const i = $('#inBase', body); i.oninput = () => { s.base = i.value; keep(); }; }
    body.querySelectorAll('.intro-go').forEach(b => b.onclick = () => next(n));
    body.querySelectorAll('.intro-back').forEach(b => b.onclick = () => show(n - 1, -1));
    body.querySelectorAll('.intro-skipstep').forEach(b => b.onclick = () => { s.base = ''; next(n); });
    body.querySelectorAll('.intro-done').forEach(b => b.onclick = () => finish('#/find'));
  }
  let saving = false;
  function next(n){
    if (n === 0 && !s.name.trim()) { err(L('名字不能空着', 'Name cannot be empty')); return $('#inName', body).focus(); }
    if (saving) return; saving = true;
    const name = s.name.trim(), base = s.base.trim(), lv = s.level, vibe = s.vibe;
    (async () => {   // 一边滑到下一步，一边在后台保存；存不上就退回这一步并说原因
      await api.saveProfile(name, s.avatar, s.ride, base);
      let level = profile.level || '';
      if (lv !== level) { try { await api.setLevel(lv); level = lv; } catch {} }
      setProfile({ ...profile, name, avatar:s.avatar, ride:s.ride, base, level });
      if (n === 1) { try { vibe ? localStorage.setItem('bim_vibe', vibe) : localStorage.removeItem('bim_vibe'); } catch {} }
    })().catch(ex => { if (d.isConnected) { show(n, -1); err(emsg(ex.message)); } }).finally(() => { saving = false; });
    show(n + 1, 1);
  }
  function show(n, dir){
    s.step = n; keep();
    bars.forEach((b, k) => b.classList.toggle('on', k <= n));
    $('.intro-of', d).textContent = L(`第 ${n + 1} 步，共 4 步`, `Step ${n + 1} of 4`);
    const t = dir ? durMs('--dur-mid') : 0;
    if (t) {   // 旧的一步往外滑、新的一步往里滑，同时进行
      const out = body.cloneNode(true); out.className = 'intro-step intro-out ' + (dir > 0 ? 'to-l' : 'to-r'); out.inert = true; out.setAttribute('aria-hidden', 'true');
      out.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); body.before(out); setTimeout(() => out.remove(), t);
    }
    body.innerHTML = STEPS[n](); bind(n);
    if (dir) replay(body, dir > 0 ? 'intro-in-r' : 'intro-in-l');
    $('.intro-col', d).scrollTop = 0;
    $('#inH', d).focus({ preventScroll:true });
  }
  // 结束（去找雪具）或跳过：先把后面的页面和底部导航摆好，再让介绍连同背景一起淡出
  function finish(to, keepKey){
    if (d.classList.contains('closing')) return;
    if (!keepKey) { try { localStorage.setItem('bim_intro:' + uid, '1'); } catch {} }
    store.sset(DK, null);
    if (to && location.hash !== to) location.hash = to;
    const later = f => durMs('--dur-mid') ? requestAnimationFrame(() => requestAnimationFrame(f)) : f();   // 减少动态效果：马上关
    later(() => {
      if (introVT) introVT.skipTransition();
      setDock(currentDockIndex());
      d.classList.add('closing');
      replay($('.dock'), 'intro-dock-in'); replay($('.tb a:last-child img, .tb a:last-child svg'), 'intro-pop');
      const done = () => { try { d.close(); } catch {} d.remove(); };
      const t = durMs('--dur-mid'); t ? setTimeout(done, t) : done();
    });
  }
  d.addEventListener('intro-drop', () => finish(null, true));
  $('.intro-skip', d).onclick = () => finish(null);
  d.showModal();
  show(Math.min(s.step || 0, 3), 0);
}
/* ===== end §intro ===== */
