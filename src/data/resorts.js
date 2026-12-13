/* ===== §resorts (puppy) ===== 雪场：geo/resorts.json（约 236 个美国雪场，scripts/build-resorts.mjs 生成）和多选雪场选择器 */
// Resorts.search(q, {limit, near}) → [{n, z, s, a, o, label, mi?}]  EN prefix (any word, "Mt" = "Mount"), Chinese prefix and substring
// Resorts.near(lat, lng, miles) → the same rows within that many miles, nearest first, each with .mi
// Resorts.label(name) → what to show for a saved value: the English name, except a few with an established Chinese name (ZH_SHOW)
//   in Chinese mode (Ian 2026-12-12: no made-up names like 冬季公园 / 铜山); other Chinese names stay only so Chinese typing still finds them
// Values are plain strings: the English name for a listed resort, or the text typed for a hill that is not listed.
const Resorts = (() => {
  let rows = null, loading = null;
  const listeners = [];
  const norm = s => String(s ?? '').normalize('NFKC').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[.'’]/g, '').replace(/[-–,，]/g, ' ').replace(/\bmt\b/g, 'mount').replace(/\s+/g, ' ').trim();
  const hasCJK = s => /[㐀-鿿]/.test(s);
  const mi = (a1, o1, a2, o2) => { const r = Math.PI / 180; return 3958.8 * Math.hypot((o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), (a2 - a1) * r); };
  const ZH_SHOW = new Set(['Mammoth Mountain', 'Park City Mountain', 'Aspen Mountain', 'Aspen Highlands', 'Sun Valley', 'Jackson Hole']);
  const label = r => (lang !== 'en' && r.z && ZH_SHOW.has(r.n)) ? r.z : r.n;
  function _parse(list){
    rows = list.map((r, i) => ({ ...r, i, keys: [r.n, ...(r.k || [])].map(norm) }));
    listeners.splice(0).forEach(f => f());
  }
  function load(){
    if (rows) return Promise.resolve();
    if (!loading) loading = fetch('geo/resorts.json?v=' + BUILD).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(_parse).catch(() => { loading = null; });
    return loading;
  }
  const out = (r, extra) => ({ n: r.n, z: r.z || '', s: r.s, a: r.a, o: r.o, label: label(r), ...extra });
  function search(q, { limit = 6, near = null } = {}){
    if (!rows) { load(); return []; }
    const raw = String(q ?? '').trim(); if (!raw) return [];
    const cjk = hasCJK(raw), nq = norm(raw);
    if (!cjk && nq.replace(/\s/g, '').length < 2) return [];
    const hits = [];
    for (const r of rows) {
      let s = 9;
      if (cjk) { if (r.z && r.z.startsWith(raw)) s = 0; else if (r.z && r.z.includes(raw)) s = 1; }
      else for (const k of r.keys) { if (k.startsWith(nq)) { s = Math.min(s, 0); break; } if (k.includes(' ' + nq)) s = Math.min(s, 1); }
      if (s < 9) hits.push([s, near ? mi(near.lat, near.lng, r.a, r.o) : r.i, r]);
    }
    hits.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return hits.slice(0, limit).map(([, d, r]) => out(r, near ? { mi: Math.round(d) } : {}));
  }
  function near(lat, lng, miles = 60, limit = 12){
    if (!rows) { load(); return []; }
    return rows.map(r => [mi(lat, lng, r.a, r.o), r]).filter(([d]) => d <= miles).sort((x, y) => x[0] - y[0]).slice(0, limit).map(([d, r]) => out(r, { mi: Math.round(d) }));
  }
  const get = name => rows && rows.find(r => r.n === name) || null;
  return { load, isReady: () => !!rows, onReady: f => rows ? f() : (listeners.push(f), load()), search, near, get,
    label: name => { const r = get(name); return r ? label(r) : String(name ?? ''); },
    top: (limit = 8) => rows ? rows.slice(0, limit).map(r => out(r)) : [], _parse, norm };
})();
window.Resorts = Resorts;
// ResortPicker.mount(el, {values, near: {lat, lng}, max, label, placeholder, onChange(values)}) → {get, set, focus, destroy}
// Chips for the chosen resorts, a field to type in, a list of matches (or nearby / well-known ones when the field is empty),
// and 「添加“…”」 for a hill that is not listed. Backspace in an empty field removes the last chip.
const RP_MTN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19l6.5-11 4 6.5 2.5-4L21 19z"/><path d="M8 11.5l1.5 1.5 1.5-1.5"/></svg>';
const RP_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
let rpSeq = 0;
const ResortPicker = {
  mount(el, { values = [], near = null, max = 12, label = '', placeholder = '', onChange = () => {} } = {}){
    const id = 'rp' + (++rpSeq);
    let vals = [...new Set(values.map(v => String(v).trim()).filter(Boolean))].slice(0, max), rows = [], active = -1, composing = false;
    el.innerHTML = `<div class="rsp"><div class="rp-box"><span class="rp-chips"></span><input id="${id}" class="rp-in" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false"
      aria-controls="${id}List" aria-activedescendant="" ${label ? `aria-label="${esc(label)}"` : ''} autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="60"
      placeholder="${esc(placeholder || L('输入雪场名，比如 Crystal / Stevens', 'Type a resort, e.g. Crystal / Stevens'))}"></div>
      <ul id="${id}List" class="pk-list rp-list" role="listbox" hidden></ul></div><p class="sr-only" aria-live="polite"></p>`;
    const box = el.querySelector('.rp-box'), chips = el.querySelector('.rp-chips'), input = el.querySelector('input'), list = el.querySelector('ul'), live = el.querySelector('[aria-live]');
    const chipHTML = v => { const r = Resorts.get(v), t = Resorts.label(v);
      return `<span class="rp-chip" data-v="${esc(v)}" ${r && t !== r.n ? `title="${esc(r.n)}"` : ''}>${r ? '' : '<i class="rp-free" aria-hidden="true">✎</i>'}${esc(t)}<button type="button" class="rp-x" aria-label="${esc(L(`去掉 ${t}`, `Remove ${t}`))}">${PK_X}</button></span>`; };
    const drawChips = () => { chips.innerHTML = vals.map(chipHTML).join(''); input.placeholder = vals.length ? '' : (placeholder || L('输入雪场名，比如 Crystal / Stevens', 'Type a resort, e.g. Crystal / Stevens')); };
    // remaining chips glide to their new places (FLIP), the removed one fades and shrinks
    const glide = change => { const before = new Map([...chips.children].map(c => [c.dataset.v, c.getBoundingClientRect()])); change();
      if (!prefersMotion()) return; [...chips.children].forEach(c => { const b = before.get(c.dataset.v); if (!b) return; const a = c.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
        if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: durMs('--dur-mid'), easing: 'cubic-bezier(.2,.8,.2,1)' }); }); };
    const emit = () => onChange([...vals]);
    function add(v){
      v = String(v).trim().slice(0, 60); if (!v) return;
      const known = Resorts.get(v) || Resorts.search(v, { limit: 1 }).find(r => Resorts.norm(r.n) === Resorts.norm(v) || r.z === v);
      if (known) v = known.n;
      if (vals.some(x => Resorts.norm(x) === Resorts.norm(v))) { input.value = ''; render(); return; }
      if (vals.length >= max) { live.textContent = L(`最多 ${max} 个`, `Up to ${max}`); return; }
      vals.push(v); chips.insertAdjacentHTML('beforeend', chipHTML(v)); chips.lastElementChild.classList.add('rp-new');
      input.placeholder = ''; input.value = ''; live.textContent = L(`已添加 ${Resorts.label(v)}`, `Added ${Resorts.label(v)}`); emit(); render();
    }
    function remove(v, { focus = false } = {}){
      const i = vals.indexOf(v); if (i < 0) return; vals.splice(i, 1);
      const c = [...chips.children].find(c => c.dataset.v === v);
      const done = () => glide(() => { c && c.remove(); if (!vals.length) drawChips(); });
      if (c && prefersMotion()) { c.classList.add('rp-out'); c.addEventListener('animationend', done, { once: true }); setTimeout(() => c.isConnected && done(), durMs('--dur-mid') + 80); } else done();
      live.textContent = L(`已去掉 ${Resorts.label(v)}`, `Removed ${Resorts.label(v)}`); emit(); if (focus) input.focus();
    }
    function render(){
      const q = input.value.trim(), open = document.activeElement === input;
      if (!open) { close(); return; }
      let head = '';
      if (q) rows = Resorts.search(q, { limit: 6, near });
      else { const n = near ? Resorts.near(near.lat, near.lng, 120, 6) : []; rows = n.length ? n : Resorts.top(6); head = n.length ? L('附近的雪场', 'Resorts nearby') : L('常见雪场', 'Popular resorts'); }
      rows = rows.filter(r => !vals.includes(r.n));
      const exact = q && rows.some(r => Resorts.norm(r.n) === Resorts.norm(q) || r.z === q);
      if (q && !exact && (q.length >= 2 || hasCJKs(q))) rows.push({ free: q });   // a hill that is not listed
      if (!Resorts.isReady()) Resorts.onReady(() => document.activeElement === input && render());
      if (!rows.length) { close(); return; }
      active = q ? 0 : -1;
      list.innerHTML = (head ? `<li class="pk-head" role="presentation">${head}</li>` : '') + rows.map((r, i) => r.free
        ? `<li class="pk-opt rp-add" role="option" id="${id}o${i}" data-i="${i}">${RP_PLUS}<span>${L(`添加「${esc(r.free)}」`, `Add “${esc(r.free)}”`)}</span><span class="pk-sub">${L('不在列表里的雪场', 'not in the list')}</span></li>`
        : `<li class="pk-opt" role="option" id="${id}o${i}" data-i="${i}">${RP_MTN}<span><b>${esc(r.label)}</b>${r.label !== r.n ? ` <span class="pk-sub">${esc(r.n)}</span>` : ''}</span><span class="pk-sub rp-st">${r.s}${r.mi != null ? ` · ${r.mi} ${L('英里', 'mi')}` : ''}</span></li>`).join('');
      if (list.hidden) { list.hidden = false; list.classList.remove('pk-closing'); }
      input.setAttribute('aria-expanded', 'true'); mark();
    }
    const hasCJKs = s => /[㐀-鿿]/.test(s);
    function mark(){ list.querySelectorAll('[role=option]').forEach(o => o.setAttribute('aria-selected', String(+o.dataset.i === active)));
      input.setAttribute('aria-activedescendant', active >= 0 ? `${id}o${active}` : ''); const a = list.querySelector(`#${id}o${active}`); if (a) a.scrollIntoView({ block: 'nearest' }); }
    function close(){ if (list.hidden) return; input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-activedescendant', '');
      if (!prefersMotion()) { list.hidden = true; return; } list.classList.add('pk-closing'); setTimeout(() => { if (list.classList.contains('pk-closing')) { list.hidden = true; list.classList.remove('pk-closing'); } }, durMs('--dur-quick')); }
    const pick = i => { const r = rows[i]; if (!r) return; add(r.free || r.n); input.focus(); };
    drawChips();
    input.addEventListener('focus', () => { Resorts.load(); render(); });
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) close(); }, 120));
    input.addEventListener('input', () => { if (!composing) render(); });
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; render(); });
    input.addEventListener('keydown', e => {
      if (e.isComposing || composing) return;
      const n = rows.length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); if (list.hidden) render(); active = (active + 1) % n; mark(); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); active = (active - 1 + n) % n; mark(); }
      else if (e.key === 'Enter' || e.key === ',' || e.key === '，') { const q = input.value.trim(); if (!q && e.key === 'Enter') return; e.preventDefault(); if (!list.hidden && active >= 0) pick(active); else if (q) add(q); }
      else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Backspace' && !input.value && vals.length) { e.preventDefault(); remove(vals[vals.length - 1]); }
    });
    list.addEventListener('pointerdown', e => e.preventDefault());   // keep the focus in the field
    list.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) pick(+o.dataset.i); });
    chips.addEventListener('click', e => { const x = e.target.closest('.rp-x'); if (x) remove(x.parentElement.dataset.v, { focus: true }); });
    box.addEventListener('click', e => { if (e.target === box || e.target === chips) input.focus(); });
    Resorts.onReady(() => { if (el.isConnected) drawChips(); });   // Chinese names appear once the list is in
    return { get: () => [...vals], set: v => { vals = [...new Set((v || []).map(String).filter(Boolean))].slice(0, max); drawChips(); }, focus: () => input.focus(), destroy: () => { el.innerHTML = ''; } };
  },
};
window.ResortPicker = ResortPicker;
/* ===== end §resorts ===== */
