/* ===== §when (puppy) ===== 哪几天：搜索卡、找雪具的日子面板（whenSheet）、预约弹窗共用的日历 WhenCal */
const WHEN_MAX = 31;   // book_days 一次最多 31 天
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const isYmd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(parseYmd(s)) === s;
// Keep a range valid: both dates real, from <= to, not over, from moved up to today, at most 31 days
function cleanWhen(from, to){
  if (!isYmd(from)) return null; if (!isYmd(to)) to = from;
  if (to < from) return null; const t = todayStr(); if (to < t) return null; if (from < t) from = t;
  if (to > addDays(from, WHEN_MAX - 1)) return null;
  return { from, to };
}
function getWhen(){ try { const w = JSON.parse(localStorage.getItem('bim_when')); const c = w && cleanWhen(w.from, w.to); if (!c && w) localStorage.removeItem('bim_when'); return c; } catch { return null; } }
function setWhen(w){ try { const c = w && cleanWhen(w.from, w.to); c ? localStorage.setItem('bim_when', JSON.stringify(c)) : localStorage.removeItem('bim_when'); } catch {} }
function whenFromParams(params){ return params && params.get('from') ? cleanWhen(params.get('from'), params.get('to') || params.get('from')) : null; }
// Every day from..to, inclusive
function spanDays(from, to){ const out = []; for (let s = from; s <= to && out.length <= 400; s = addDays(s, 1)) out.push(s); return out; }
// 「12/14，周六」 / 「12/14–16，3 天」 / 「12/30–1/2，4 天」; EN 'Sat, Dec 14' / 'Dec 14–16, 3 days'
function whenText(w){
  if (!w || !w.from) return '';
  const a = parseYmd(w.from), b = parseYmd(w.to || w.from), n = spanDays(w.from, w.to || w.from).length;
  const enDay = d => `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  if (n === 1) return L(`${md(w.from)}，${wd(w.from)}`, `${WD()[a.getDay()]}, ${enDay(a)}`);
  const same = a.getMonth() === b.getMonth();
  return L(`${md(w.from)}–${same ? b.getDate() : md(w.to)}，${n} 天`, `${enDay(a)}–${same ? b.getDate() : enDay(b)}, ${n} days`);
}
// The one find URL: place, and dates when there are some
function findHref(where, when, gear){
  let h = '#/find'; if (where && where.q) h += '?near=' + encodeURIComponent(where.q);
  if (where && where.q && when && when.from) h += `&from=${when.from}&to=${when.to || when.from}`;
  if (where && where.q && gear && GEAR[gear]) h += '&gear=' + gear;   // 找什么（可以不选）：链接和分享都带着
  return h;
}
// WhenCal: one calendar for the search card, the dates sheet and booking. Tap a start, tap an end.
// opts: {from, to, open: Set|null (null = every future day), counts: Map|null, dot: 'count'|'open', label(day) → short text under the date (e.g. a price) | '', rangeText: false → no 「12/14–15，2 天」 line (the caller shows it), onChange(w), onEsc()}
const SNOWF = '<svg class="wc-sf" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/></svg>';
const WhenCal = {
  mount(el, opts = {}){
    const today = todayStr(), maxDay = addDays(today, 183);
    let from = opts.from || null, to = opts.from ? (opts.to || opts.from) : null, hover = null, msg = '', msgBad = false;
    const firstOf = s => { const d = parseYmd(s); return { y: d.getFullYear(), m: d.getMonth() }; };
    let month = firstOf(from || today), focusDay = from || today;
    const open = opts.open || null, counts = opts.counts || null;
    const isOpen = s => s >= today && s <= maxDay && (!open || open.has(s));
    const aria = s => { const d = parseYmd(s); let t = L(`${d.getMonth() + 1}月${d.getDate()}日 ${wd(s)}`, `${WD()[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`);
      if (s === today) t += L('，今天', ', today'); if (s === from) t += L('，开始', ', start'); if (to && to !== from && s === to) t += L('，结束', ', end');
      else if (from && to && s > from && s < to) t += L('，在选的日子里', ', in your dates'); if (!isOpen(s) && s >= today) t += L('，借不了', ', not available'); return t; };
    el.innerHTML = `<div class="wc"><div class="wc-head"><button type="button" class="wc-nav" data-nav="-1" aria-label="${L('上个月', 'Previous month')}">‹</button><b class="wc-month" aria-live="polite"></b><button type="button" class="wc-nav" data-nav="1" aria-label="${L('下个月', 'Next month')}">›</button></div>
      <div class="wc-wd" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map(i => `<span class="${i === 0 || i === 6 ? 'we' : ''}">${WD()[i].slice(0, 3)}</span>`).join('')}</div>
      <div class="wc-vp"><div class="wc-grid" role="grid" aria-label="${L('选日子', 'Pick days')}"></div></div><p class="wc-hint" aria-live="polite"></p></div>`;
    const grid = el.querySelector('.wc-grid'), head = el.querySelector('.wc-month'), hintEl = el.querySelector('.wc-hint');
    const nav = d => { const n = new Date(month.y, month.m + d, 1); const k = n.getFullYear() * 12 + n.getMonth(), t0 = firstOf(today), mx = firstOf(maxDay);
      if (k < t0.y * 12 + t0.m || k > mx.y * 12 + mx.m) return false; month = { y: n.getFullYear(), m: n.getMonth() }; draw(d > 0 ? 'wc-next' : 'wc-prev'); return true; };
    function draw(slide){
      head.textContent = L(`${month.y}年${month.m + 1}月`, `${MONTHS[month.m]} ${month.y}`);
      const first = new Date(month.y, month.m, 1), n = new Date(month.y, month.m + 1, 0).getDate(), t0 = firstOf(today), mx = firstOf(maxDay);
      el.querySelector('[data-nav="-1"]').disabled = month.y * 12 + month.m <= t0.y * 12 + t0.m;
      el.querySelector('[data-nav="1"]').disabled = month.y * 12 + month.m >= mx.y * 12 + mx.m;
      let h = ''; for (let i = 0; i < (first.getDay() + 6) % 7; i++) h += '<span class="wc-e"></span>';
      for (let d = 1; d <= n; d++) { const s = ymd(new Date(month.y, month.m, d)), dow = new Date(month.y, month.m, d).getDay();
        const c = counts && counts.get(s), dot = opts.dot === 'open' ? isOpen(s) : c > 0, lab = opts.label && isOpen(s) ? opts.label(s) : '';
        h += `<button type="button" class="wc-d${dow === 0 || dow === 6 ? ' we' : ''}${s === today ? ' today' : ''}" data-day="${s}" tabindex="-1" ${isOpen(s) ? '' : 'aria-disabled="true"'}>${s === today ? SNOWF : ''}<span class="wc-n">${d}${lab ? `<small class="wc-lab">${esc(lab)}</small>` : ''}</span>${dot ? '<i class="wc-dot"></i>' : ''}</button>`; }
      if (slide && grid.children.length && durMs('--dur-calm')) {   // keep a copy of the old month and slide both
        const old = grid.cloneNode(true); old.className = 'wc-grid wc-old ' + (slide === 'wc-next' ? 'out-l' : 'out-r'); old.removeAttribute('role'); old.setAttribute('aria-hidden', 'true');
        grid.parentElement.querySelectorAll('.wc-old').forEach(o => o.remove()); grid.parentElement.appendChild(old);
        const gone = () => old.remove(); old.addEventListener('animationend', gone, { once: true }); setTimeout(gone, durMs('--dur-calm') + 100);
      }
      grid.innerHTML = h; grid.classList.remove('wc-next', 'wc-prev'); if (slide) { void grid.offsetWidth; grid.classList.add(slide); }
      paint(false);
    }
    // Classes only change on the cells that change, so only new picks animate
    function paint(stagger = true){
      let k = 0;
      grid.querySelectorAll('.wc-d').forEach(b => { const s = b.dataset.day, single = from && from === to;
        const isS = s === from, isE = !!to && s === to, inR = !!(from && to && s > from && s < to);
        const pv = !!(from && from === to && hover && hover > from && s > from && s <= hover && isOpen(s));
        b.classList.toggle('s', isS); b.classList.toggle('e', isE && !single); b.classList.toggle('one', isS && single);
        if (inR || (isE && !single) || (isS && !single)) { if (!b.classList.contains('in')) { b.style.setProperty('--k', stagger ? Math.min(10, k) : 0); b.classList.add('in'); } k++; } else b.classList.remove('in');
        b.classList.toggle('pv', pv); b.setAttribute('aria-pressed', String(isS || isE)); b.setAttribute('aria-label', aria(s)); b.tabIndex = s === focusDay ? 0 : -1; });
      if (!grid.querySelector('.wc-d[tabindex="0"]')) { const f = grid.querySelector('.wc-d:not([aria-disabled])') || grid.querySelector('.wc-d'); if (f) f.tabIndex = 0; }
      hintEl.textContent = msg; hintEl.classList.toggle('bad', msgBad);
    }
    const change = () => { msg = from && opts.rangeText !== false ? whenText({ from, to }) : ''; msgBad = false; paint(); opts.onChange && opts.onChange(from ? { from, to } : null); };
    function pick(s){
      if (!isOpen(s)) return;
      focusDay = s; hover = null;
      if (!from || from !== to || s < from) { from = to = s; return change(); }
      if (s === from) { from = to = null; return change(); }
      let end = s; const cap = addDays(from, WHEN_MAX - 1);
      // a closed day in between (booking): no range; that day pulses once
      const gap = spanDays(from, end > cap ? cap : end).find(d => !isOpen(d));
      if (gap) { msg = L(`${md(gap)} 这天借不了，中间断开了。换一段连着的日子吧`, `${MONTHS[parseYmd(gap).getMonth()].slice(0, 3)} ${parseYmd(gap).getDate()} isn't open, so these days aren't in a row. Pick days next to each other.`); msgBad = true;
        const g = grid.querySelector(`[data-day="${gap}"]`); if (g) { g.classList.remove('ring'); void g.offsetWidth; g.classList.add('ring'); const off = () => g.classList.remove('ring'); g.addEventListener('animationend', off, { once: true }); setTimeout(off, durMs('--dur-slow') + 100); } paint(); return; }
      if (end > cap) { end = cap; to = end; paint(); msg = L(`最多连着 ${WHEN_MAX} 天`, `At most ${WHEN_MAX} days in a row`); msgBad = false; hintEl.textContent = msg; opts.onChange && opts.onChange({ from, to }); return; }
      to = end; change();
    }
    grid.onclick = e => { const b = e.target.closest('.wc-d'); if (b && !b.hasAttribute('aria-disabled')) pick(b.dataset.day); };
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      grid.onpointerover = e => { const b = e.target.closest('.wc-d'); const s = b && b.dataset.day; if (s !== hover && from && from === to) { hover = s; paint(false); } };
      grid.onpointerleave = () => { if (hover) { hover = null; paint(false); } };
    }
    el.querySelectorAll('.wc-nav').forEach(b => b.onclick = () => nav(+b.dataset.nav));
    grid.onkeydown = e => {
      const cur = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.day; if (!cur) return;
      const d = parseYmd(cur), dow = (d.getDay() + 6) % 7;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -dow, End: 6 - dow }[e.key];
      let next = null;
      if (step !== undefined) next = addDays(cur, step);
      else if (e.key === 'PageUp' || e.key === 'PageDown') { const n = new Date(d.getFullYear(), d.getMonth() + (e.key === 'PageDown' ? 1 : -1), Math.min(d.getDate(), 28)); next = ymd(n); }
      else if (e.key === 'Escape') { if (opts.onEsc) { e.preventDefault(); opts.onEsc(); } return; }
      else return;
      e.preventDefault(); if (next < today) next = today; if (next > maxDay) next = maxDay;
      focusDay = next; const nm = firstOf(next);
      if (nm.y !== month.y || nm.m !== month.m) { const dir = nm.y * 12 + nm.m > month.y * 12 + month.m ? 1 : -1; month = nm; draw(dir > 0 ? 'wc-next' : 'wc-prev'); } else paint(false);
      const b = grid.querySelector(`[data-day="${next}"]`); if (b) b.focus();
    };
    draw();
    return {
      get: () => from ? { from, to } : null,
      set(w){ from = w && w.from || null; to = from ? (w.to || w.from) : null; focusDay = from || today; const fm = firstOf(focusDay); if (fm.y !== month.y || fm.m !== month.m) { month = fm; draw(); } else paint(false); msg = ''; paint(false); },
      focus(){ const b = grid.querySelector('.wc-d[tabindex="0"]'); if (b) b.focus({ preventScroll: true }); },
      say(t, bad = false){ msg = t; msgBad = bad; paint(false); },
      pop(){ const t = grid.querySelector('.wc-d.today'); if (t) { t.classList.remove('popped'); void t.offsetWidth; t.classList.add('popped'); } },
      destroy(){ el.innerHTML = ''; },
    };
  },
};
// The dates sheet on find: a bottom sheet on phones, centred on desktop. Resolves {from,to}, null (any day) or undefined (closed, no change)
function whenSheet({ from, to, counts } = {}){
  return new Promise(resolve => {
    let picked = from ? { from, to: to || from } : null, settled = false;
    const finish = v => { if (settled) return; settled = true; resolve(v); };
    const label = () => picked ? L('确定', 'Done') : L('不限日子', 'Any day');
    const dlg = openDialog({ title: L('哪几天要租', 'Which days you need it'), cls: 'when-dlg', body: '<div class="ws-cal"></div>',
      foot: `<button type="button" class="btn or block ws-ok">${label()}</button>`, onClose: () => finish(undefined) });
    const ok = dlg.el.querySelector('.ws-ok');
    const cal = WhenCal.mount(dlg.el.querySelector('.ws-cal'), { from, to, counts: counts || null, dot: 'count',
      onChange: w => { picked = w; ok.textContent = label(); }, onEsc: () => dlg.close() });
    ok.onclick = () => { finish(picked); dlg.close(); };
    setTimeout(() => cal.focus(), durMs('--dur-mid'));
  });
}
/* ===== end §when ===== */
