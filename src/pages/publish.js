/* ===== §13 Publish / edit sheet ===== */
/* ================= 发布 / 编辑 ================= */
// mode: 'new' | 'edit' | 'admin-new' | 'admin-edit'
function formHTML(l, mode){
  l = l || { pass_brand:'snowboard', pass_product:'', gender:'', currency:'USD', nickname: mode === 'new' ? displayName() : '', city: mode === 'new' ? (profile.base || '') : '' };
  const isNew = mode === 'new' || mode === 'admin-new';
  const lfName = l.pass_brand === 'other' ? (l.pass_product || gearName('other')) : gearName(l.pass_brand);   // §post layout：和预约对话框一样的彩色头
  return `<form id="lf" class="lf${mode === 'edit' ? '' : ' lf-page'}" novalidate>
    <div class="lf-head" id="lfHead" data-g="${gKey(l.pass_brand)}">${iconOf(l)}<h2 id="lfTitle">${esc(lfName)}</h2></div>
    <section class="lf-s" id="bkSec" hidden><h3>${L('收到的预约', 'Requests')}</h3><div id="bkList"></div></section>
    <section class="lf-s"><h3>${L('出租什么', 'What you are renting out')}</h3>
      <select id="gearSel" class="inp" aria-label="${L('物品类型', 'Item type')}">${GEAR_KEYS.map(k => `<option value="${k}" ${l.pass_brand === k ? 'selected' : ''}>${gearName(k)}</option>`).join('')}</select>
      ${itemIconPickHTML(l.item_icon || '')}
      <div class="field" id="gearOther" ${l.pass_brand === 'other' ? '' : 'hidden'}><label for="gearName">${L('是什么东西', 'What is it')}</label><input type="text" id="gearName" maxlength="40" placeholder="${L('比如 护具、手套、雪服', 'e.g. pads, gloves, jacket')}" value="${esc(l.pass_brand === 'other' ? l.pass_product : '')}"></div>

      <div class="field" id="sizeF" hidden><div id="sizeBox">${sizeInputHTML(l.pass_brand, l.size || '')}</div></div>
      <div class="mt-2 chips" id="genChips">${['m','f',''].map(g => `<button type="button" class="pill ${(l.gender || '')===g?'on':''}" data-gender="${g}">${g ? GEN(g) : L('通用', 'Unisex')}</button>`).join('')}</div>
    </section>
    <section class="lf-s lf-panel" id="specSec" hidden><h3>${L('规格', 'Specs')}</h3><p class="hint mt-0">${L('带 * 的要填，别人靠这些判断合不合适', 'Fields with * are needed; renters use them to check the fit')}</p><div id="specBox">${specFieldsHTML(specKind(l.pass_brand, l.item_icon), specsOf(l))}</div></section>
    <section class="lf-s"><h3>${L('价格', 'Price')}</h3>
      <div class="two"><input type="number" name="price" id="price" min="0" step="1" inputmode="numeric" placeholder="${L('每天价格，不填=私聊', 'Price per day, blank = ask')}" value="${l.price ?? ''}">
      <select name="currency" id="currency" class="inp"><option ${l.currency==='USD'?'selected':''}>USD</option><option ${l.currency==='RMB'?'selected':''}>RMB</option></select></div>
    </section>
    <section class="lf-s"><h3>${L('在哪交接', 'Where to hand it off')}</h3>
      ${placeField({ id:'city', value: l.city, label:L('在哪交接 / 取货', 'Handoff / pickup place') })}
      ${resortsFieldHTML(resortsOf(l))}
      <details class="mt-3 more" open><summary>${L('描述（选填）', 'Description (optional)')}</summary>
        <div class="mb-0 field"><textarea id="notes" name="notes" maxlength="500" placeholder="${L('尺码、长度、品牌、新旧，怎么交接、押金…', 'Size, length, brand, condition, handoff, deposit…')}">${esc(l.notes)}</textarea></div>
      </details>
    </section>
    ${mode.startsWith('admin') ? '' : tripCardHTML(l)}
    <section class="lf-s"><h3>${L('什么时候能借', 'When it can be borrowed')}</h3>
      <div class="mb-2 hint">${L('点一下日期 = <b class="c-acc">可租</b>，再点一下 = 不出租。', 'Tap a date to mark it <b class="c-acc">open</b>. Tap again to close it.')}</div>
      <div class="bkd-cal lf-cal" id="editCal"></div>
      <div class="legend"><span><i class="lg-open"></i>${L('可租', 'Open')}</span><span><i class="bg-ink"></i>${L('有人预约', 'Requested')}</span></div>
    </section>
    <section class="lf-s"><h3>${L('怎么联系你', 'How to reach you')}</h3>
      <div class="mt-0 field"><label for="nick">${L('称呼', 'Display name')}</label><input type="text" id="nick" name="nickname" maxlength="30" placeholder="${L('别人怎么称呼你', 'What people call you')}" value="${esc(l.nickname)}"></div>
      <div class="field"><label>${L('我是 i 人还是 e 人（性格标签，选填）', 'Introvert or extrovert (a fun personality tag, optional)')}</label><div class="chips" id="vibeChips">${[['i', L('i 人（内向）', 'Introvert')], ['e', L('e 人（外向）', 'Extrovert')], ['', L('不选', 'Skip')]].map(([v, n]) => `<button type="button" class="pill ${(l.vibe || '')===v?'on':''}" data-vibe="${v}">${n}</button>`).join('')}</div></div>
      ${contacts().map(([k, name]) => `<div class="ctc"><label for="c_${k}">${name}</label><input type="text" id="c_${k}" name="${k}" maxlength="60" placeholder="${L('选填', 'Optional')}" value="${esc(l[k])}"></div>`).join('')}
      <div class="tip">${L('至少填一个。你同意预约之后，对方才能看到。', 'Fill in at least one. People see it only after you accept their booking.')}</div>
    </section>
    <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    ${mode === 'new' ? `<label class="m-64 check"><input type="checkbox" id="agree"> <span>${L('我已阅读并同意<a href="#/privacy" target="_blank" rel="noopener">隐私政策和免责声明</a>。', 'I have read and agree to the <a href="#/privacy" target="_blank" rel="noopener">privacy policy and disclaimer</a>.')}</span></label>` : ''}
    <div class="err" id="ferr"></div>
    ${mode === 'edit' || mode === 'admin-edit' ? `<div class="mt-3 chips"><button type="button" class="btn" id="toggleStatus">${l.status === 'hidden' ? L('重新上架', 'Show again') : L('暂时下架', 'Hide for now')}</button><button type="button" class="btn danger" id="delBtn">${L('删除这件', 'Delete this item')}</button></div>` : ''}
    <div class="savebar"><div class="in lf-foot"><div class="bkd-sum" id="lfSum" data-foot></div><button type="submit" form="lf" class="btn or" data-foot>${isNew ? L('发布', 'Post') : L('保存', 'Save')}</button></div></div>
  </form>`;
}

/* §post layout (puppy)：发布 / 编辑用的日历。样子用 Dev A 的 .wc（和预约对话框一样：格子、周末底色、今天的雪花、选中的颜色、月份左右滑），
   但不是选一段：一天一天点 */
function DaysCal(el, { start, isOn, booked, onTap }){
  const today = todayStr(), maxDay = addDays(today, 183), fm = s => { const d = parseYmd(s); return { y:d.getFullYear(), m:d.getMonth() }; };
  let month = start && start.y ? { y:start.y, m:start.m } : fm(today);
  el.innerHTML = `<div class="wc"><div class="wc-head"><button type="button" class="wc-nav" data-nav="-1" aria-label="${L('上个月', 'Previous month')}">‹</button><b class="wc-month" aria-live="polite"></b><button type="button" class="wc-nav" data-nav="1" aria-label="${L('下个月', 'Next month')}">›</button></div>
    <div class="wc-wd" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map(i => `<span class="${i === 0 || i === 6 ? 'we' : ''}">${WD()[i].slice(0, 3)}</span>`).join('')}</div>
    <div class="wc-vp"><div class="wc-grid" role="group" aria-label="${L('可租的日子', 'Open days')}"></div></div></div>`;
  const grid = el.querySelector('.wc-grid'), head = el.querySelector('.wc-month'), k = o => o.y * 12 + o.m, t0 = fm(today), mx = fm(maxDay);
  const label = s => { const d = parseYmd(s), b = booked(s); return L(`${d.getMonth() + 1}月${d.getDate()}日 ${wd(s)}`, `${WD()[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`) + (b ? (b.status === 'pending' ? L('，有人在等你同意', ', someone is waiting for you') : L('，已经约出去了', ', booked')) : isOn(s) ? L('，可租', ', open') : ''); };
  function paint(){ grid.querySelectorAll('.wc-d').forEach(b => { const s = b.dataset.day, on = isOn(s) && !booked(s); if (b.classList.contains('one') !== on) b.classList.toggle('one', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', label(s)); }); }
  function draw(slide){
    head.textContent = L(`${month.y}年${month.m + 1}月`, `${MONTHS[month.m]} ${month.y}`);
    el.querySelector('[data-nav="-1"]').disabled = k(month) <= k(t0); el.querySelector('[data-nav="1"]').disabled = k(month) >= k(mx);
    const first = new Date(month.y, month.m, 1), n = new Date(month.y, month.m + 1, 0).getDate();
    let h = ''; for (let i = 0; i < (first.getDay() + 6) % 7; i++) h += '<span class="wc-e"></span>';
    for (let d = 1; d <= n; d++) { const s = ymd(new Date(month.y, month.m, d)), dow = new Date(month.y, month.m, d).getDay(), b = booked(s), off = s < today || s > maxDay;
      h += `<button type="button" class="wc-d${dow === 0 || dow === 6 ? ' we' : ''}${s === today ? ' today' : ''}${b ? ' bk' : ''}" data-day="${s}" ${off ? 'aria-disabled="true"' : ''}>${s === today ? SNOWF : ''}<span class="wc-n">${d}${b ? `<small class="wc-lab">${b.status === 'pending' ? L('待同意', 'Asked') : L('已约', 'Booked')}</small>` : ''}</span></button>`; }
    if (slide && grid.children.length && durMs('--dur-calm')) {
      const old = grid.cloneNode(true); old.className = 'wc-grid wc-old ' + (slide === 'wc-next' ? 'out-l' : 'out-r'); old.setAttribute('aria-hidden', 'true');
      grid.parentElement.querySelectorAll('.wc-old').forEach(o => o.remove()); grid.parentElement.appendChild(old);
      const gone = () => old.remove(); old.addEventListener('animationend', gone, { once:true }); setTimeout(gone, durMs('--dur-calm') + 100); }
    grid.innerHTML = h; grid.classList.remove('wc-next', 'wc-prev'); if (slide) { void grid.offsetWidth; grid.classList.add(slide); }
    grid.querySelectorAll('.wc-d.one').forEach(x => x.classList.remove('one')); grid.querySelectorAll('.wc-d').forEach(b => { if (isOn(b.dataset.day) && !booked(b.dataset.day)) b.classList.add('one', 'no-pop'); });
    paint();
  }
  grid.onclick = e => { const b = e.target.closest('.wc-d'); if (!b || b.hasAttribute('aria-disabled')) return; b.classList.remove('no-pop'); onTap(b.dataset.day); paint(); };
  el.querySelectorAll('.wc-nav').forEach(b => b.onclick = () => { const d = +b.dataset.nav, nx = new Date(month.y, month.m + d, 1), o = { y:nx.getFullYear(), m:nx.getMonth() };
    if (k(o) < k(t0) || k(o) > k(mx)) return; month = o; draw(d > 0 ? 'wc-next' : 'wc-prev'); });
  draw();
  return { paint };
}
function calendarHTML(month){
  const first = new Date(month.y, month.m, 1);
  const n = new Date(month.y, month.m+1, 0).getDate();
  let h = `<div class="cal-head"><button type="button" data-nav="-1" aria-label="${L('上个月', 'Previous month')}">‹</button><b>${L(`${month.y}年${month.m+1}月`, `${MONTHS[month.m]} ${month.y}`)}</b><button type="button" data-nav="1" aria-label="${L('下个月', 'Next month')}">›</button></div><div class="cal">`;
  h += [1,2,3,4,5,6,0].map(i => WD()[i]).map(w => `<div class="wd">${w.slice(0, 2)}</div>`).join('');   // weeks start on Monday (E15)
  for (let i=0; i<(first.getDay()+6)%7; i++) h += `<div class="d empty"></div>`;
  for (let d=1; d<=n; d++){ const s = ymd(new Date(month.y, month.m, d)); h += `<button type="button" class="d" data-day="${s}">${d}<span class="n"></span></button>`; }
  return h + `</div>`;
}

function bindForm(root, l, mode, onSubmit){
  checkSize().then(on => { const f = $('#sizeF', root); if (f) f.hidden = !on || specsOn === true; });   // §size：后台代发也有；有规格就不用它
  checkSpecs().then(on => { const sec = $('#specSec', root); if (!sec) return; sec.hidden = !on; if (on) { const f = $('#sizeF', root); if (f) f.hidden = true; } showIcon(); });   // §specs
  const rsGet = bindResorts(root);   // §resorts
  bindTripCard(root);   // §trip details
  const isNew = mode === 'new' || mode === 'admin-new';
  const st = {
    brand: GEAR[l?.pass_brand] ? l.pass_brand : 'snowboard', gender: l?.gender || '', vibe: l?.vibe || '',
    days: new Map((l?.days || []).filter(d => d.status === 'available').map(d => [d.day, d])),
    booked: new Map((l?.days || []).filter(d => d.status === 'booked' || d.status === 'pending').map(d => [d.day, d])),
  };
  let month = monthKey(new Date());
  const firstFuture = [...st.days.keys()].filter(d => d >= todayStr()).sort()[0];
  if (firstFuture) month = monthKey(parseYmd(firstFuture));
  const f = $('#lf', root);

  const szIn = bindSizeInput($('#sizeBox', root), () => st.brand);   // §size
  st.icon = l?.item_icon || '';   // §specs：其他物品的头像
  const spc = bindSpecs($('#specBox', root), () => specKind(st.brand, st.icon));
  root.addEventListener('input', e => e.target.closest?.('.field')?.querySelector('.ferr-in')?.remove()); root.addEventListener('click', e => e.target.closest?.('[data-v],[data-icon],[data-din-unknown]') && e.target.closest('.field')?.querySelector('.ferr-in')?.remove());
  const showIcon = () => { const f = $('#iconF', root); if (f) f.hidden = !(specsOn && st.brand === 'other'); };
  const onIcon = (key, noPop) => { st.icon = key; spc.redraw();
    const n = $('#gearName', root); if (n && (!n.value.trim() || n.value === n.dataset.auto)) { n.value = st.icon !== 'other' ? itemIconName(st.icon) : ''; n.dataset.auto = n.value; } paintHead(noPop); };
  const headIcon = () => { const dl = root.tagName === 'DIALOG' ? root : root.closest?.('dialog'); return (dl ? $('.dlg-head > .gi', dl) : $('#lfHead > .gi', root)); };
  if (typeof bindItemIconPicker === 'function' && $('#iconF .iip', root)) bindItemIconPicker($('#iconF', root), key => onIcon(key, true), headIcon);   // helper 2 的选图标：图标飞到头上
  else root.querySelectorAll('#iconF .ico-pick [data-icon]').forEach(b => b.onclick = () => { root.querySelectorAll('#iconF .ico-pick [data-icon]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); onIcon(b.dataset.icon); });   // 名字空着就先填上，自己改过就不动；头上的图标和名字跟着换
  const tintGear = () => { const sec = $('#gearSel', root).closest('.lf-s'); if (sec) sec.dataset.g = gKey(st.brand); paintHead(); };   // §6：选中的雪具颜色
  // §post layout：头上的颜色、图标和名字跟着雪具变（编辑对话框里是对话框自己的头）
  const paintHead = (noPop) => { const g = gKey(st.brand), name = st.brand === 'other' ? ($('#gearName', root)?.value.trim() || gearName('other')) : gearName(st.brand), ic = iconOf({ pass_brand:st.brand, item_icon:st.icon });
    const heads = [$('#lfHead', root)]; const dl = root.closest?.('dialog') || (root.tagName === 'DIALOG' ? root : null); if (dl) { dl.dataset.g = g; heads.push($('.dlg-head', dl)); }
    heads.forEach(h => { if (!h) return; h.dataset.g = g; const t = h.querySelector('h2'); if (t && t.textContent !== name) t.textContent = name; const old = h.querySelector(':scope > .gi');
      if (old && old.outerHTML !== ic) { old.insertAdjacentHTML('afterend', ic); old.remove(); const n = h.querySelector(':scope > .gi'); if (prefersMotion() && !noPop) n.animate([{ transform:'scale(.6)', opacity:0 }, { transform:'none', opacity:1 }], { duration:durMs('--dur-brisk'), easing:'cubic-bezier(.34,1.56,.64,1)' }); }
      else if (!old) h.insertAdjacentHTML('afterbegin', ic); }); };
  $('#gearName', root)?.addEventListener('input', () => paintHead());
  $('#gearSel', root).onchange = e => { st.brand = e.target.value; tintGear(); szIn.redraw(); spc.redraw(); showIcon(); $('#gearOther', root).hidden = st.brand !== 'other'; if (st.brand === 'other') $('#gearName', root).focus(); };
  f.querySelectorAll('[data-vibe]').forEach(c => c.onclick = () => { st.vibe = c.dataset.vibe; f.querySelectorAll('[data-vibe]').forEach(x => x.classList.toggle('on', x === c)); });
  f.querySelectorAll('[data-gender]').forEach(c => c.onclick = () => { st.gender = c.dataset.gender; f.querySelectorAll('[data-gender]').forEach(x => x.classList.toggle('on', x === c)); });
  // §post layout：日历和预约对话框是同一套样子（.wc）；一天一天点：点一下可租，再点一下不租；有人约了的那天点不动
  const sumPaint = () => { const box = $('#lfSum', root); if (!box) return; const n = [...st.days.keys()].filter(d => d >= todayStr()).length, pr = f.price.value.trim();
    box.innerHTML = `${n ? `<b>${L(`已选 ${n} 天`, `${n} ${n === 1 ? 'day' : 'days'} open`)}</b>` : `<span class="hint">${L('还没选日子', 'No days yet')}</span>`}<span class="lf-sep">｜</span><span>${pr !== '' && Number(pr) >= 0 ? `<span class="mono">${sym(f.currency.value)}${Number(pr).toFixed(0)}</span>${L('/天', '/day')}` : L('价格私聊', 'Price to discuss')}</span>`; };
  const dcal = DaysCal($('#editCal', root), { start: month, isOn: s => st.days.has(s), booked: s => st.booked.get(s),
    onTap: s => { if (st.booked.has(s)) return toast(L('这天有人预约了，请在「我的租赁」里处理', 'Someone asked for this day. Answer it in My rentals'));
      if (st.days.has(s)) st.days.delete(s); else st.days.set(s, { day:s, status:'available' }); sumPaint(); } });
  f.price.addEventListener('input', sumPaint); f.currency.addEventListener('change', sumPaint); sumPaint(); tintGear();
  const bkSec = $('#bkSec', root);
  if (bkSec && st.booked.size) { bkSec.hidden = false; $('#bkList', root).innerHTML = `<p class="hint">${L(`这件有 ${st.booked.size} 天被预约了，在「我的租赁」里同意或拒绝。`, `${st.booked.size} days of this item are requested or booked. Answer them in My rentals.`)} <a class="linkbtn" href="#/rentals">${L('去看看', 'Open')}</a></p>`; }   // §rentals：预约只在一个地方处理

  f.onsubmit = async e => {
    e.preventDefault(); const err = $('#ferr', root); err.textContent = '';
    const gname = st.brand === 'other' ? $('#gearName', root).value.trim() : '';
    if (st.brand === 'other' && !gname) { err.textContent = L('写一下是什么东西', 'Say what the item is'); $('#gearName', root).focus(); return; }
    const data = { pass_brand:st.brand, pass_product:gname, gender:st.gender, vibe:st.vibe,
      city:f.city.value.trim(), nickname:f.nickname.value.trim(), wechat:f.wechat.value.trim(), instagram:f.instagram.value.trim(), xhs:f.xhs.value.trim(),
      price:f.price.value.trim(), currency:f.currency.value, notes:f.notes.value.trim() };
    const szF = $('#sizeF', root); if (szF && !szF.hidden) { const z = sizeValue(szF, st.brand); if (z === null) { err.textContent = L('长度写 60 到 220 之间的数字（厘米）', 'Length: a number from 60 to 220 (cm)'); $('#sizeIn', root).focus(); return; } data.size = z; }   // §size
    data.resorts = rsGet();   // §resorts：总是带上，不然 update_listing 会把它清空
    const spSec = $('#specSec', root);   // §specs：必填的检查，说清楚为什么要填
    if (spSec && !spSec.hidden) {
      if (st.brand === 'other' && !st.icon) { err.textContent = L('给这件东西选个头像，别人一眼能认出来', 'Pick an icon so people can tell what it is'); root.querySelectorAll('.ferr-in').forEach(x => x.remove()); $('#iconF', root)?.insertAdjacentHTML('beforeend', `<p class="ferr-in" role="alert">${esc(err.textContent)}</p>`); $('#iconF', root)?.scrollIntoView({ behavior:'smooth', block:'center' }); return; }
      const r = readSpecs($('#specBox', root), spc.kind(), true);
      root.querySelectorAll('.ferr-in').forEach(x => x.remove());
      if (r.msg) { err.textContent = r.msg; r.el?.closest('.field')?.insertAdjacentHTML('beforeend', `<p class="ferr-in" role="alert">${esc(r.msg)}</p>`); r.el?.scrollIntoView({ behavior:'smooth', block:'center' }); r.el?.focus({ preventScroll:true }); return; }
      const ic = st.brand === 'other' ? st.icon : null;
      if (DEMO) Object.assign(data, { specs:r.specs, item_icon:ic }); else data._specs = { specs:r.specs, item_icon:ic };
    }
    const trip = tripFromForm(root); if (trip) { if (DEMO) Object.assign(data, trip); else data._trip = trip; }   // §trip details
    const t = todayStr();
    const days = [...st.days.values()].filter(d => d.day >= t).map(d => ({ day:d.day, status:'available', renter:'', price:null, deposit:false, deposit_amount:null, deposit_back:false, note:'' }));
    const fail = m => { err.textContent = emsg(m); err.scrollIntoView({ behavior:'smooth', block:'center' }); };
    if (!data.nickname) return fail('请填写称呼');
    if (!data.wechat && !data.instagram && !data.xhs) return fail('微信、Instagram、小红书至少填一个');
    if (data.price && !(Number(data.price) >= 0)) return fail('金额请填数字');
    if (isNew && !days.length) return fail(L('请在日历上至少点一天可租的日子', 'Tap at least one open day on the calendar'));
    const ag = $('#agree', root); if (ag && !ag.checked) return fail(L('请先勾选同意隐私政策和免责声明', 'Please tick the box to agree first'));
    const btn = $('button[type=submit]', root); btn.disabled = true; btn.textContent = L('保存中…', 'Saving…');
    try { await onSubmit(data, days, f.website.value); }
    catch (ex) { fail(ex.message || '提交失败'); }
    finally { btn.disabled = false; btn.textContent = isNew ? L('发布', 'Post') : L('保存', 'Save'); }
  };
}

const T_SURE_DEL = () => L('再点一次确认删除', 'Tap again to delete');
let justPosted = null;
function viewNew(){
  document.documentElement.dataset.nav = 'up';   // 从 ＋ 往上浮出来
  setDock(null);
  const app = $('#app');
  app.innerHTML = band(`<a class="back" href="#/rentals">‹ ${L('我的租赁', 'My rentals')}</a><h1>${L('发布雪具', 'Post gear')}</h1><p class="sub">${L('选物品、留联系方式、点可租的日期。', 'Pick the item, leave a contact, tap the open dates.')}</p>`) + formHTML(null, 'new');
  bindTop();
  bindForm(app, null, 'new', async (data, days, website) => { justPosted = await api.create(data, days, website); cache = null; rSide = 'o'; location.hash = '#/rentals'; });   // 不弹提示：新卡片在「我借出的」里轻轻一跳就够了
}
/* 编辑雪具：在「我」页上弹出的小窗，保存后回到「我」页 */
async function editSheet(id){
  let l; try { l = (await api.myListings()).find(x => x.id === id); } catch (e) { toast(emsg(e.message)); return; }
  if (!l) { toast(emsg('找不到这件东西')); return; }
  document.querySelectorAll('dialog.dlg.edit-dlg').forEach(d => { try { d.close(); } catch {} d.remove(); });   // 重新打开时换掉旧的
  const back = () => closeDlg(sh).then(() => route());
  const sh = dialogSheet(l.nickname || brandName(l), esc(brandName(l)) + ' · ' + (l.status === 'hidden' ? L('已下架，别人看不到。', 'Hidden. Nobody else can see it.') : L('正在展示中。', 'Showing now.')), `<div class="edit-in">${formHTML(l, 'edit')}</div>`, { cls:'wide edit-dlg lf-dlg', blocking:true });
  sh.dataset.g = gKey(l.pass_brand); $('.dlg-head', sh)?.insertAdjacentHTML('afterbegin', iconOf(l)); const h2 = $('.dlg-head h2', sh); if (h2) h2.textContent = itemName(l);   // §post layout：和预约对话框一样的彩色头
  bindForm(sh, l, 'edit', async (data, days) => { await api.update(id, data, days); cache = null; await back(); toast(L('已保存', 'Saved')); });
  $('#toggleStatus', sh).onclick = async () => { await api.setStatus(id, l.status === 'hidden' ? 'active' : 'hidden'); cache = null; toast(l.status === 'hidden' ? L('已上架', 'Showing again') : L('已下架', 'Hidden')); editSheet(id); };
  $('#delBtn', sh).onclick = async e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = T_SURE_DEL(); return; }
    await api.remove(id); cache = null; toast(L('已删除', 'Deleted')); back(); };
}

/* ===== §security (puppy): one Accept / Decline per request ===== */
// 对方一次选的几天（同一个 request_id）合成一行，一个「同意」一个「拒绝」。数据库还没有 request_id 时，照旧一天一行。
function requestsHTML(days){
  days = days.slice().sort((a, b) => a.day.localeCompare(b.day));
  const dayRow = d => `<div class="bkrow"><div class="mid"><span class="dt2">${fmtDay(d.day)}</span><span class="badge ${d.status === 'booked' ? 'g' : 'p'}">${d.status === 'booked' ? L('已同意', 'Accepted') : L('等你同意', 'Waiting for you')}</span><small>${esc(d.booker_email || '')}</small>${d.note ? `<small>${esc(d.note)}</small>` : ''}</div>
      ${d.status === 'pending' ? `<button type="button" class="btn sm or" data-approve="${d.day}">${L('同意', 'Accept')}</button><button type="button" class="btn sm" data-ownercancel="${d.day}">${L('拒绝', 'Decline')}</button>` : `<button type="button" class="btn sm" data-ownercancel="${d.day}">${L('取消', 'Cancel')}</button>`}</div>`;
  const out = [], groups = new Map();
  days.forEach(d => {
    if (d.status !== 'pending' || !d.request_id) return out.push(d);
    if (!groups.has(d.request_id)) { const g = []; groups.set(d.request_id, g); out.push(g); }
    groups.get(d.request_id).push(d);
  });
  const reqRow = g => { const d = g[0], ds = g.map(x => x.day).join(',');
    return `<div class="bkrow"><div class="mid"><span class="dt2">${g.map(x => fmtDay(x.day)).join('、')}</span><span class="badge p">${L('等你同意', 'Waiting for you')}</span><small>${esc(d.booker_email || '')}</small>${d.note ? `<small>${esc(d.note)}</small>` : ''}</div>
      <button type="button" class="btn sm or" data-approvereq="${esc(d.request_id)}" data-days="${ds}">${g.length > 1 ? L(`同意 ${g.length} 天`, `Accept ${g.length} days`) : L('同意', 'Accept')}</button><button type="button" class="btn sm" data-declinereq="${esc(d.request_id)}" data-days="${ds}">${L('拒绝', 'Decline')}</button></div>`; };
  const hold = days.some(d => d.status === 'pending' && d.expires_at);
  return out.map(x => Array.isArray(x) ? reqRow(x) : dayRow(x)).join('')
    + `<p class="mt-2 mb-0 hint">${L('你同意了预约才算数。拒绝或取消后这天会重新变成可租。', 'A request counts once you accept it. Declining or cancelling opens the day again.')}${hold ? L('48 小时内没同意的预约会自动取消。', ' Requests you don’t accept within 48 hours are cancelled automatically.') : ''}</p>`;
}
// 一个请求一次处理；数据库里还没有 approve_request / decline_request 时，一天一天调用旧函数
function bindRequests(sh, id){
  const each = (b, fn) => async () => { for (const d of b.dataset.days.split(',')) await fn(id, d); };
  sh.querySelectorAll('[data-approvereq]').forEach(b => b.onclick = async () => {
    try { await orOld(() => api.approveRequest(b.dataset.approvereq), each(b, api.approveBooking)); cache = null; toast(L('已同意', 'Accepted')); editSheet(id); }
    catch (ex) { toast(emsg(ex.message)); } });
  sh.querySelectorAll('[data-declinereq]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = L('确认', 'Sure'); return; }
    try { await orOld(() => api.declineRequest(b.dataset.declinereq), each(b, api.cancelBooking)); cache = null; toast(L('好了，这几天重新可租', 'Done. Those days are open again')); editSheet(id); }
    catch (ex) { toast(emsg(ex.message)); } });
}
/* ===== end §security ===== */

/* ===== §14 Admin ===== */
/* ================= 管理员 ================= */
let adminTouched = null;   // 刚改过的那件，回到列表时轻轻一跳
async function viewAdmin(sub){
  setDock(null);
  const app = $('#app');
  // §security (puppy): 登录的账号在 admins 表里，就不用密码直接进（pw 传空）；数据库还没有 is_admin 时照旧用密码
  const byAccount = !store.sget('snowpass_admin') && !!session && await checkAdmin() === 'yes';
  const pw = byAccount ? '' : store.sget('snowpass_admin');
  if (!pw && !byAccount) {
    app.innerHTML = band(`<a class="back" href="#/">‹ ${L('返回', 'Back')}</a><h1>${L('管理员', 'Admin')}</h1>`) + `<div class="card"><form id="lg"><div class="mt-0 field"><input type="password" id="adminPw" placeholder="${L('管理员密码', 'Admin password')}" autocomplete="current-password"></div>
      <button class="btn or block">${L('进入后台', 'Enter')}</button><div class="err" id="lerr"></div>${DEMO ? `<p class="mt-2 mb-0 hint">${L('预览模式密码：demo1234', 'Preview password: demo1234')}</p>` : ''}</form></div>`;
    bindTop();
    $('#lg').onsubmit = async e => { e.preventDefault(); const p = $('#adminPw').value;
      try { await api.adminList(p); store.sset('snowpass_admin', p); viewAdmin(sub); }
      catch (ex) { $('#lerr').textContent = !session && /permission denied/i.test(ex.message) ? L('请先登录，再进后台', 'Sign in first, then open admin') : emsg(ex.message); } };   // §security (puppy): 没登录的人不能再调用 admin_*
    return;
  }
  let all; try { all = await api.adminList(pw); } catch (ex) {
    if (byAccount) { store.sset(ADMIN_KEY, null); app.innerHTML = band(`<a class="back" href="#/">‹ ${L('返回', 'Back')}</a><h1>${L('管理员', 'Admin')}</h1>`) + `<div class="card"><div class="err">${esc(emsg(ex.message))}</div></div>`; bindTop(); return; }
    store.sset('snowpass_admin', null); return viewAdmin(sub); }
  if (sub === 'new' || (sub && sub.startsWith('edit/'))) {
    const l = sub === 'new' ? null : all.find(x => x.id === sub.slice(5));
    app.innerHTML = band(`<a class="back" href="#/admin">‹ ${L('后台', 'Admin')}</a><h1>${l ? L('编辑雪具', 'Edit gear') : L('代发一件', 'Post for someone')}</h1>`) + formHTML(l, l ? 'admin-edit' : 'admin-new');
    bindTop();
    bindForm(app, l, l ? 'admin-edit' : 'admin-new', async (data, days) => {
      if (l) await api.adminUpdate(pw, l.id, data, days); else await api.adminCreate(pw, data, days);
      cache = null; toast(L('已保存', 'Saved')); location.hash = '#/admin'; });
    if (l) {
      $('#toggleStatus').onclick = async () => { await api.adminSetStatus(pw, l.id, l.status === 'hidden' ? 'active' : 'hidden'); adminTouched = l.id; toast(L('已更新', 'Updated')); location.hash = '#/admin'; };
      $('#delBtn').onclick = async e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = T_SURE_DEL(); return; }
        await api.adminDelete(pw, l.id); toast(L('已删除', 'Deleted')); location.hash = '#/admin'; };
    }
    return;
  }
  const active = all.filter(l => l.status === 'active').length; const t = todayStr();
  app.innerHTML = band(`<a class="back" href="#/">‹ ${L('返回', 'Back')}</a><h1>${L('后台', 'Admin')}</h1><p class="sub">${L(`共 ${all.length} 件，${active} 件展示中。`, `${all.length} items, ${active} showing.`)}</p>`) + `
    <div class="mt-3 chips"><a class="btn or" href="#/admin/new">${L('＋ 代发一件', '＋ Post for someone')}</a><button class="btn" id="logoutAdmin">${L('退出后台', 'Leave admin')}</button></div>
    ${all.map(l => `<a class="db-nd card${l.id === adminTouched ? ' settle' : ''}" href="#/admin/edit/${esc(l.id)}">
        <div class="row1"><div><span class="prod">${esc(itemName(l))}</span>${genBadge(l)}<div class="kicker">${esc(l.nickname)} ${l.status === 'hidden' ? `<span class="badge h">${L('已下架', 'Hidden')}</span>` : ''} ${l.created_by === 'admin' ? `<span class="badge w">${L('代发', 'By admin')}</span>` : ''}</div></div><span class="btn sm">${L('编辑', 'Edit')}</span></div>
        <div class="meta">${contacts().filter(([k]) => l[k]).map(([k, n]) => `${n} ${esc(l[k])}`).join(' · ')}</div>
        <div class="mine-stats"><span>${L('可租', 'Open days')} <b>${(l.days || []).filter(d => d.status === 'available' && d.day >= t).length}</b>${L(' 天', '')}</span></div></a>`).join('') || `<div class="empty">${L('还没有雪具', 'No gear yet')}</div>`}`;
  bindTop(); adminTouched = null;
  $('#logoutAdmin').onclick = () => { store.sset('snowpass_admin', null); location.hash = '#/'; };
  let us = null; try { us = await api.adminUsers(pw); } catch {}
  if (us) { const dt = v => v ? new Date(v).toLocaleDateString(lang === 'en' ? 'en-US' : 'zh-CN', { month:'numeric', day:'numeric' }) : '';
    app.insertAdjacentHTML('beforeend', `<section class="sec"><h3>${L('注册用户', 'Registered users')} · ${us.length}</h3>${us.map(u => `<div class="bkrow"><div class="mid"><b>${esc(u.name || L('（没填名字）', '(no name)'))}</b><small class="wb">${esc(u.email || '')}${u.google ? ' · Google' : ''}</small><small>${L('注册 ', 'Joined ')}${dt(u.created_at)}${u.last_sign_in_at ? L(' · 最近登录 ', ' · Last sign-in ') + dt(u.last_sign_in_at) : ''} · ${L(`发布 ${u.passes} 件 · 预约 ${u.bookings} 天`, `${u.passes} posts · ${u.bookings} booked days`)}</small></div></div>`).join('') || `<p class="hint">${L('还没有人注册', 'Nobody yet')}</p>`}</section>`); }
  let reps = []; try { reps = await api.adminReports(pw); } catch {}
  if (reps.length) { app.insertAdjacentHTML('beforeend', `<section class="sec"><h3>${L('举报', 'Reports')} · ${reps.length}</h3>${reps.map(r => `<div class="bkrow"><div class="mid"><b>${esc(r.pass_product || '')} · ${esc(r.nickname || '')}</b><small>${esc(r.reason)}</small><small>${esc(r.reporter_email || '')} · ${esc(String(r.created_at).slice(0, 10))}</small></div><button class="btn sm" data-rep="${esc(r.id)}">${L('处理完了', 'Done')}</button></div>`).join('')}</section>`);
    app.querySelectorAll('[data-rep]').forEach(b => b.onclick = async () => { try { await api.adminCloseReport(pw, b.dataset.rep); b.closest('.bkrow').classList.add('leaving'); setTimeout(() => viewAdmin(''), durMs('--dur-quick')); } catch (ex) { toast(emsg(ex.message)); } }); }
}

