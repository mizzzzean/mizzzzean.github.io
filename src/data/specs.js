/* ===== §size (puppy) ===== */
// 尺码（选填）：数据库里有 listings.size 才出现（supabase/migrations/202612090640_listing_size.sql）。
// 没跑那个迁移时：表单里不显示尺码，卡片和筛选也没有尺码，跟原来一样。
/* ===== §guest area (puppy) ===== 游客能不能看到大概区域（202612091100_guest_area.sql 跑过没有） */
const GUEST_AREA = false;   // 预览模式专用：改成 true 就当作那个文件已经跑过
let guestAreaOn = DEMO ? GUEST_AREA : null;   // null = 还没查过
async function checkGuestArea(){
  if (guestAreaOn !== null) return guestAreaOn;
  try { const r = await fetch(`${SUPABASE_URL}/rest/v1/guest_listings?select=area&limit=1`, { headers:{ apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}` } }); guestAreaOn = r.ok; } catch { guestAreaOn = false; }
  return guestAreaOn;
}
/* ===== end §guest area ===== */
let sizeOn = DEMO ? true : null;   // null = 还没查过
async function checkSize(){
  if (sizeOn !== null) return sizeOn;
  try { const r = await fetch(`${SUPABASE_URL}/rest/v1/public_listings?select=size&limit=1`, { headers: await supa.headers() }); sizeOn = r.ok; } catch { sizeOn = false; }
  return sizeOn;
}
if (!DEMO) ['create', 'update'].forEach(k => { const raw = api[k].bind(api);
  api[k] = async (...a) => { const data = a[k === 'create' ? 0 : 1]; const size = data && 'size' in data ? data.size : undefined;
    if (size !== undefined) delete data.size;
    const r = await raw(...a); const id = k === 'create' ? r : a[0];
    if (size !== undefined && id) {   // 东西已经存好了；尺码没存上只提示，不让人重发
      try { await supa.rpc('set_listing_size', { listing_id:id, size }); }
      catch (e) { if (!/PGRST202|Could not find the function/i.test(e.message)) toast(L('尺码没存上：', 'Size not saved: ') + emsg(e.message)); } }
    return r; }; });
if (!DEMO) [['adminCreate', 1], ['adminUpdate', 2]].forEach(([k, at]) => { const raw = api[k].bind(api);   // §size：后台代发 / 编辑也存尺码（202612091400_admin_listing_size.sql）
  api[k] = async (...a) => { const data = a[at]; const size = data && 'size' in data ? data.size : undefined; if (size !== undefined) delete data.size;
    const r = await raw(...a); const id = k === 'adminCreate' ? r : a[1];
    if (size !== undefined && id) { try { await supa.rpc('admin_set_listing_size', { pw:a[0], listing_id:id, size }); }
      catch (e) { if (!/PGRST202|Could not find the function/i.test(e.message)) toast(L('尺码没存上：', 'Size not saved: ') + emsg(e.message)); } }
    return r; }; });
/* §trip details (puppy)：规则、押金、在别的地方还、几点取/还（migration 202612091300_trip_details.sql，选用）。没跑那个文件时：表单里没有这块，详情照旧 */
let tripOn = DEMO ? true : null;
async function checkTrip(){ if (tripOn !== null) return tripOn; try { const r = await fetch(`${SUPABASE_URL}/rest/v1/public_listings?select=rules&limit=1`, { headers: await supa.headers() }); tripOn = r.ok; } catch { tripOn = false; } return tripOn; }
if (!DEMO) ['create', 'update'].forEach(k => { const raw = api[k].bind(api);
  api[k] = async (...a) => { const data = a[k === 'create' ? 0 : 1], trip = data && data._trip; if (trip) delete data._trip;
    const r = await raw(...a); const id = k === 'create' ? r : a[0];
    if (trip && id) { try { await supa.rpc('set_listing_trip', { listing_id:id, rules:trip.rules, deposit:trip.deposit, return_city:trip.return_city, pickup_slot:trip.pickup_slot, return_slot:trip.return_slot }); }
      catch (e) { if (!/PGRST202|Could not find the function/i.test(e.message)) toast(L('租借规则没存上：', 'Rules not saved: ') + emsg(e.message)); } }
    return r; }; });
const RULES = [['wax_ok', '还的时候不用打蜡', 'No need to wax it'], ['wax_needed', '还之前请打个蜡', 'Please wax it before returning'], ['dry', '用完擦干晾干再还', 'Dry it off before returning'],
  ['late_tell', '晚还先说一声', "Tell me first if you'll be late"], ['late_day', '晚还一天按一天算', 'A late day counts as a day'], ['wear_ok', '正常划痕没关系', 'Normal scratches are fine'],
  ['damage_pay', '弄坏了照价赔', 'Pay for real damage'], ['no_lend', '只能自己用，别转借', "Just you, don't lend it on"]];
const RULE_PAIR = { wax_ok:'wax_needed', wax_needed:'wax_ok', late_tell:'late_day', late_day:'late_tell' };   // 互相矛盾的两条只能选一条
const SLOTS = () => [['am', L('上午', 'Morning')], ['pm', L('下午', 'Afternoon')], ['eve', L('晚上', 'Evening')], ['', L('再约', 'Decide later')]];
const ruleText = c => { const r = RULES.find(x => x[0] === c); return r ? L(r[1], r[2]) : ''; };
const slotText = v => (SLOTS().find(x => x[0] === v) || [])[1] || '';
function tripCardHTML(l){
  const rules = new Set(l.rules || []), seg = (k, v) => `<div class="chips" data-slots="${k}">${SLOTS().map(([c, n]) => `<button type="button" class="pill ${v === c ? 'on' : ''}" data-v="${c}">${n}</button>`).join('')}</div>`;
  return `<section class="lf-s lf-panel" id="tripF" hidden><h3>${L('租借规则（选填）', 'Rental rules (optional)')}</h3>
    <div class="chips" id="ruleChips">${RULES.map(([c]) => `<button type="button" class="pill ${rules.has(c) ? 'on' : ''}" data-rule="${c}">${ruleText(c)}</button>`).join('')}</div>
    <div class="field mt-4"><label for="deposit">${L('押金（选填）', 'Deposit (optional)')}</label><input type="number" id="deposit" min="0" max="2000" step="1" inputmode="numeric" placeholder="${L('不要押金就空着', 'Leave empty for no deposit')}" value="${l.deposit ?? ''}"></div>
    <label class="rowi sw mb-3"><span><b>${L('在别的地方还', 'Return somewhere else')}</b></span><input type="checkbox" id="retOther" ${l.return_city ? 'checked' : ''}><i></i></label>
    <div id="retF" class="fold${l.return_city ? ' open' : ''}"><div class="fold-in">${placeField({ id:'retCity', value:l.return_city || '', label:L('还的地方', 'Return place') })}</div></div></div>
    <div class="field"><label>${L('一般几点取', 'Usual pickup time')}</label>${seg('pickup', l.pickup_slot || '')}</div>
    <div class="field mb-0"><label>${L('一般几点还', 'Usual return time')}</label>${seg('return', l.return_slot || '')}</div></section>`;
}
function bindTripCard(root){
  const f = $('#tripF', root); if (!f) return;
  checkTrip().then(on => { f.hidden = !on; });
  f.querySelectorAll('[data-rule]').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on);
    if (on && RULE_PAIR[b.dataset.rule]) f.querySelector(`[data-rule="${RULE_PAIR[b.dataset.rule]}"]`)?.classList.remove('on'); });
  f.querySelectorAll('[data-slots]').forEach(g => g.querySelectorAll('[data-v]').forEach(b => b.onclick = () => g.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b))));
  $('#retOther', f).onchange = e => { $('#retF', f).classList.toggle('open', e.target.checked); };
}
function tripFromForm(root){
  const f = $('#tripF', root); if (!f || f.hidden) return null;
  const dep = $('#deposit', f).value.trim(), slot = k => f.querySelector(`[data-slots="${k}"] .on`)?.dataset.v || '';
  return { rules:[...f.querySelectorAll('[data-rule].on')].map(b => b.dataset.rule), deposit: dep === '' ? null : Math.max(0, Math.min(2000, Number(dep))),
    return_city: $('#retOther', f).checked ? ($('#retCity', f).value || '').trim() || null : null, pickup_slot:slot('pickup'), return_slot:slot('return') };
}
// 尺码按雪具分：单板 / 双板 = 长度 cm；雪裤 S–XL；雪镜 均码 / S / M / L；其他 = 随便写。以前随手写的尺码照原样显示
const SIZE_KIND = { snowboard:'cm', ski:'cm', pants:['S', 'M', 'L', 'XL'], goggles:['均码', 'S', 'M', 'L'], other:'text' };
const sizeKind = b => SIZE_KIND[b] || 'text';
const sizeText = (z, b) => !z ? '' : z === '均码' ? L('均码', 'One size') : sizeKind(b) === 'cm' && /^\d{2,3}$/.test(z) ? z + ' cm' : z;
const SIZE_ORDER = ['均码', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const sizeSort = (a, b) => { const i = SIZE_ORDER.indexOf(a), j = SIZE_ORDER.indexOf(b);
  return i >= 0 || j >= 0 ? (i < 0 ? 99 : i) - (j < 0 ? 99 : j) : a.localeCompare(b, undefined, { numeric:true }); };
function sizeInputHTML(b, v = ''){ const k = sizeKind(b);
  if (k === 'cm') return `<label for="sizeIn">${L('长度（选填）', 'Length (optional)')}</label><div class="sz-cm"><input type="number" id="sizeIn" min="60" max="220" step="1" inputmode="numeric" placeholder="${L('比如 155', 'e.g. 155')}" value="${/^\d{2,3}$/.test(v) ? esc(v) : ''}"><span>cm</span></div>`;
  if (Array.isArray(k)) return `<label>${L('尺码（选填）', 'Size (optional)')}</label><div class="chips" id="sizeIn" role="group">${k.map(z => `<button type="button" class="pill ${v === z ? 'on' : ''}" data-sz="${z}" aria-pressed="${v === z}">${sizeText(z, b)}</button>`).join('')}${v && !k.includes(v) ? `<button type="button" class="pill on" data-sz="${esc(v)}" aria-pressed="true">${esc(v)}</button>` : ''}</div>`;
  return `<label for="sizeIn">${L('尺码（选填）', 'Size (optional)')}</label><input type="text" id="sizeIn" maxlength="20" placeholder="${L('比如 均码、26.5', 'e.g. one size, 26.5')}" value="${esc(v)}">`;
}
// 读出尺码：'' = 没填；null = 长度不对
function sizeValue(box, b){ const k = sizeKind(b), el = $('#sizeIn', box); if (!el) return '';
  if (k === 'cm') { const v = el.value.trim(); if (!v) return ''; const n = Math.round(Number(v)); return n >= 60 && n <= 220 ? String(n) : null; }
  if (Array.isArray(k)) return el.querySelector('.on')?.dataset.sz || '';
  return el.value.trim().slice(0, 20); }
// 换雪具时换尺码输入：同一类的值留着，换回来还在
function bindSizeInput(box, getBrand){ let b = getBrand(); const keep = {};
  const wire = () => box.querySelectorAll('[data-sz]').forEach(x => x.onclick = () => { const on = !x.classList.contains('on');
    box.querySelectorAll('[data-sz]').forEach(y => { y.classList.toggle('on', on && y === x); y.setAttribute('aria-pressed', String(on && y === x)); }); });
  wire();
  return { redraw(){ const nb = getBrand(), kk = x => JSON.stringify(sizeKind(x)); if (kk(nb) === kk(b)) { b = nb; return; }
    keep[kk(b)] = sizeValue(box, b) || ''; b = nb; box.innerHTML = sizeInputHTML(b, keep[kk(b)] || ''); wire();
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); } };
}
const sizeBadge = l => { const t = (typeof specBadgeText === 'function' && specBadgeText(l)) || sizeText(l.size, l.pass_brand); return t ? `<span class="badge gd sz">${esc(t)}</span>` : ''; };   // §specs：有规格先显示规格
// 提醒里的尺码：add_alert 没有尺码这一栏，所以写在介绍前面「[尺码 155] …」，出租人看介绍时能看到
const alertSizeOf = intro => { const m = /^\[尺码 ([^\]]{1,20})\]\s*/.exec(intro || ''); return m ? { size:m[1], rest:(intro || '').slice(m[0].length) } : { size:'', rest:intro || '' }; };
/* §resorts (puppy)：只能在哪些雪场用（listings.resorts，选填）。不填 = 哪都行 */
const MTN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l6.5-11 4 6.5 2.5-4L21 20z"/><path d="M8 13.2l1.5-1.7 1.6 1.7"/></svg>';
const resortsOf = l => (Array.isArray(l.resorts) ? l.resorts : []).filter(Boolean);
const rsLabel = n => { try { return globalThis.Resorts?.label?.(n) || n; } catch { return n; } };   // helper 1 的 Resorts：中文时显示中文名
const resortsRow = (l, cls = 'gc-rs') => { const r = resortsOf(l); if (!r.length) return '';
  const names = r.slice(0, 2).map(x => esc(rsLabel(x))).join(' · ') + (r.length > 2 ? L(` 等 ${r.length} 个`, ` +${r.length - 2}`) : '');
  return `<p class="${cls}">${MTN}<span>${L('只能在 ', 'Only at ')}<b>${names}</b>${L(' 用', '')}</span></p>`; };
const resortSearch = q => { try { const r = globalThis.Resorts?.search?.(q) || []; return (Array.isArray(r) ? r : []).map(x => typeof x === 'string' ? x : x?.n || x?.name).filter(Boolean); } catch { return []; } };
function resortsFieldHTML(list){
  return `<div class="field" id="rsF"><label for="rsIn">${L('只能在哪些雪场用（选填）', 'Only for these resorts (optional)')}</label>
    <div class="rs-box" id="rsBox">${list.map(rsChip).join('')}<input type="text" id="rsIn" maxlength="40" autocomplete="off" placeholder="${L('输雪场名，回车加上', 'Type a resort, press Enter')}"></div>
    <div class="rs-sug" id="rsSug"></div><span class="hint">${L('不填就是哪个雪场都能用', 'Leave empty if it can go anywhere')}</span></div>`;
}
const rsChip = n => `<span class="rs-chip" data-rs="${esc(n)}">${esc(n)}<button type="button" aria-label="${L('去掉 ', 'Remove ')}${esc(n)}">×</button></span>`;
function bindResorts(root){
  const f = $('#rsF', root);
  if (f && globalThis.ResortPicker) {   // helper 1 的选雪场组件（带热门 / 附近列表）；没有时用下面的文字小标签
    const host = document.createElement('div'); host.className = 'rs-host'; const init = [...f.querySelectorAll('[data-rs]')].map(x => x.dataset.rs);
    $('#rsBox', f).replaceWith(host); $('#rsSug', f)?.remove();
    const pk = ResortPicker.mount(host, { values:init, max:10, label:L('只能在哪些雪场用', 'Only for these resorts'), placeholder:L('输雪场名，比如 Crystal / Stevens', 'Type a resort, e.g. Crystal / Stevens') });
    const lab = f.querySelector('label'), inp = host.querySelector('input'); if (lab && inp) lab.htmlFor = inp.id;
    return () => pk.get(); }
  const box = $('#rsBox', root), inp = $('#rsIn', root), sug = $('#rsSug', root); if (!box) return () => [];
  const list = () => [...box.querySelectorAll('[data-rs]')].map(x => x.dataset.rs);
  const wire = c => { c.querySelector('button').onclick = () => { c.classList.add('out'); setTimeout(() => c.remove(), prefersMotion() ? 160 : 0); inp.focus(); }; };
  box.querySelectorAll('[data-rs]').forEach(wire);
  const add = n => { n = (n || '').trim().slice(0, 40); inp.value = ''; sug.innerHTML = ''; if (!n || list().some(x => x.toLowerCase() === n.toLowerCase()) || list().length >= 10) return;
    inp.insertAdjacentHTML('beforebegin', rsChip(n)); wire(inp.previousElementSibling); };
  const known = () => [...new Set([...(cache || []).flatMap(resortsOf)])];
  inp.oninput = () => { const q = inp.value.trim().toLowerCase(); if (!q) return sug.innerHTML = '';
    const hits = [...new Set([...resortSearch(q), ...known().filter(x => x.toLowerCase().includes(q))])].filter(x => !list().includes(x)).slice(0, 5);
    sug.innerHTML = hits.map(h => `<button type="button" class="pill" data-pick="${esc(h)}">${esc(h)}</button>`).join('');
    sug.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { add(b.dataset.pick); inp.focus(); }); };
  inp.onkeydown = e => { if (e.key === 'Enter' || e.key === ',' || e.key === '，') { e.preventDefault(); add(inp.value); }
    else if (e.key === 'Backspace' && !inp.value) box.querySelector('[data-rs]:last-of-type')?.remove(); };
  box.onclick = e => { if (e.target === box) inp.focus(); };
  return () => { if (inp.value.trim()) add(inp.value); return list(); };
}
/* ===== §specs (puppy) ===== 规格：每种雪具自己的几项（必填带 *），「其他物品」选个物品头像。
   数据库：202612091500_listing_specs.sql（选用）。没跑时：表单照旧（尺码那一栏跟 S4 走），哪里都不显示规格 */
let specsOn = DEMO ? true : null;
async function checkSpecs(){ if (specsOn !== null) return specsOn;
  try { await supa.rpc('listing_specs', { ids:[] }, !session); specsOn = true; } catch { specsOn = false; } return specsOn; }
const n2 = (a, b) => [a, b];
// t: num（数字，unit 单位）| pick（选一个）| din（数字或「不清楚」）| angles（前 / 后两个角度）| text | pickText（选一个或自己写）
const SPEC_FIELDS = {
  snowboard: [
    { k:'len', t:'num', unit:'cm', min:80, max:200, req:true, label:n2('长度', 'Length'), ph:'155', miss:n2('这块板多长？别人要看能不能滑', 'How long is the board? Riders need to know') },
    { k:'bind', t:'pick', opts:['S', 'M', 'L'], req:true, label:n2('固定器尺码', 'Binding size'), miss:n2('固定器是什么码？要和雪鞋配得上', 'What size are the bindings? They have to fit the boots') },
    { k:'stance', t:'num', unit:'cm', min:30, max:80, label:n2('站姿宽度', 'Stance width'), ph:'54', hint:n2('两个固定器中心的距离，一般 50–60', 'Distance between the binding centres, usually 50–60') },
    { k:'ang', t:'angles', label:n2('固定器角度', 'Binding angles'), hint:n2('前脚 / 后脚，比如 +15 / −6', 'Front / back, e.g. +15 / −6') },
    { k:'foot', t:'pick', opts:[['regular', n2('Regular 左脚在前', 'Regular (left foot front)')], ['goofy', n2('Goofy 右脚在前', 'Goofy (right foot front)')]], label:n2('脚向', 'Stance') } ],
  ski: [
    { k:'len', t:'num', unit:'cm', min:80, max:220, req:true, label:n2('长度', 'Length'), ph:'170', miss:n2('这副板多长？别人要看能不能滑', 'How long are the skis? Riders need to know') },
    { k:'din', t:'din', min:1, max:14, req:true, label:n2('固定器松紧 DIN', 'Binding DIN'), miss:n2('DIN 是多少？不知道就点「不清楚」', 'What is the DIN? Tap “Not sure” if you don’t know') },
    { k:'bsl', t:'num', unit:'mm', min:200, max:380, label:n2('雪鞋底长 BSL', 'Boot sole length (BSL)'), ph:'305', hint:n2('雪鞋侧面印着，比如 305 mm', 'Printed on the boot, e.g. 305 mm') } ],
  pants: [
    { k:'size', t:'pick', opts:['S', 'M', 'L', 'XL'], req:true, label:n2('尺码', 'Size'), miss:n2('雪裤是什么码？', 'What size are the pants?') },
    { k:'fit', t:'pick', opts:[['m', n2('男款', "Men's")], ['f', n2('女款', "Women's")], ['u', n2('中性', 'Unisex')]], req:true, label:n2('版型', 'Fit'), miss:n2('是男款、女款还是中性？', "Men's, women's or unisex?") } ],
  goggles: [ { k:'size', t:'pick', opts:['均码', 'S', 'M', 'L'], req:true, label:n2('尺码', 'Size'), miss:n2('雪镜是什么码？不确定就选「均码」', 'What size? Pick “One size” if unsure') } ],
  boots: [ { k:'size', t:'text', req:true, label:n2('尺码', 'Size'), ph:n2('比如 26.5 或 US 9', 'e.g. 26.5 or US 9'), hint:n2('写 mondo（厘米）或者美码都行', 'Mondo (cm) or US size'), miss:n2('雪鞋多大码？写 26.5 或 US 9 都行', 'What size are the boots? 26.5 or US 9 both work') } ],
  helmet: [ { k:'size', t:'pickText', opts:['S', 'M', 'L'], req:true, label:n2('尺码', 'Size'), ph:n2('或头围，比如 57 cm', 'or head size, e.g. 57 cm'), miss:n2('头盔多大？选个码或者写头围', 'What size? Pick one or write the head size') } ],
  gloves: [ { k:'size', t:'pick', opts:['XS', 'S', 'M', 'L', 'XL'], req:true, label:n2('尺码', 'Size'), miss:n2('手套是什么码？', 'What size are the gloves?') } ],
  other: [ { k:'size', t:'text', label:n2('尺码', 'Size'), ph:n2('比如 均码、25L', 'e.g. one size, 25L') } ],
};
const ICON_KINDS = { boots:'boots', helmet:'helmet', gloves:'gloves' };   // 这几种物品头像有自己的尺码栏
const specKind = (brand, icon) => brand === 'other' ? ICON_KINDS[icon] || 'other' : SPEC_FIELDS[brand] ? brand : 'other';
const ITEM_ICON_FALLBACK = {   // 占位：helper 2 的 ITEM_ICONS 到了就用那一套
  helmet:'<path d="M4 16a8 8 0 0 1 16 0v1.5H4z"/><path d="M12 8v4M4 16h16"/>', boots:'<path d="M7 3h6v9l6 3v5H6z"/><path d="M6 17h13"/>',
  gloves:'<path d="M7 21v-8l-2-3 1.5-1.5L8 11V5a1.5 1.5 0 0 1 3 0v4-5a1.5 1.5 0 0 1 3 0v5-3a1.5 1.5 0 0 1 3 0v8l-2 6z"/>', poles:'<path d="M8 3l2 18M16 3l-2 18M6 17h5M13 17h5"/>',
  pads:'<path d="M6 4h12v6l-2 9H8l-2-9z"/><path d="M6 10h12"/>', backpack:'<rect x="6" y="6" width="12" height="15" rx="3"/><path d="M9 6V4h6v2M9 13h6"/>',
  jacket:'<path d="M9 3l3 2 3-2 5 3-2 5-2-1v11H8V10l-2 1-2-5z"/><path d="M12 5v16"/>', other:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>' };
const ITEM_NAME_FALLBACK = { helmet:n2('头盔', 'Helmet'), boots:n2('雪鞋', 'Boots'), gloves:n2('手套', 'Gloves'), poles:n2('雪杖', 'Poles'), pads:n2('护具', 'Pads'), backpack:n2('背包', 'Backpack'), jacket:n2('雪服', 'Jacket'), other:n2('别的', 'Something else') };
const itemIcons = () => { let g = globalThis.ITEM_ICONS; try { if (!g && typeof ITEM_ICONS !== 'undefined') g = ITEM_ICONS; } catch {} return g && typeof g === 'object' && Object.keys(g).length ? g : ITEM_ICON_FALLBACK; };
const itemIconName = k => { let g = globalThis.ITEM_ICON_NAMES; try { if (!g && typeof ITEM_ICON_NAMES !== 'undefined') g = ITEM_ICON_NAMES; } catch {} const n = (g && g[k]) || ITEM_NAME_FALLBACK[k]; return n ? L(n[0], n[1]) : k; };
const itemIconSVG = k => { const v = itemIcons()[k] || ''; return /^\s*<svg/.test(v) ? v : `<svg viewBox="0 0 24 24">${v}</svg>`; };
const iconOf = l => l && l.pass_brand === 'other' && l.item_icon && itemIcons()[l.item_icon] ? `<span class="gi" data-g="other" aria-hidden="true">${itemIconSVG(l.item_icon)}</span>` : gIcon(l && l.pass_brand);
const specsOf = l => l && l.specs && typeof l.specs === 'object' && !Array.isArray(l.specs) ? l.specs : {};
const optOf = (f, v) => { const o = (f.opts || []).find(x => (Array.isArray(x) ? x[0] : x) === v); return !o ? v : Array.isArray(o) ? L(o[1][0], o[1][1]) : o === '均码' ? L('均码', 'One size') : o; };
const signed = v => (Number(v) > 0 ? '+' : '') + v;
// 一项规格的显示文字
function specText(f, sp){
  if (f.t === 'angles') return sp.angF != null || sp.angB != null ? `${sp.angF != null ? signed(sp.angF) : '?'}° / ${sp.angB != null ? signed(sp.angB) : '?'}°` : '';
  const v = sp[f.k]; if (v == null || v === '') return '';
  if (f.t === 'num') return `${v} ${f.unit || ''}`.trim();
  if (f.t === 'din') return v === 'unknown' ? L('不清楚', 'not sure') : String(v);
  return optOf(f, v);
}
// 卡片上最要紧的一两项，比如「155 cm｜固定器 M」
function specBadgeText(l){
  const sp = specsOf(l); if (!Object.keys(sp).length) return '';
  const k = specKind(l.pass_brand, l.item_icon), F = SPEC_FIELDS[k] || [], f = key => F.find(x => x.k === key), t = key => f(key) ? specText(f(key), sp) : '';
  const parts = k === 'snowboard' ? [t('len'), t('bind') && L('固定器 ', 'Binding ') + t('bind')] : k === 'ski' ? [t('len'), t('din') && 'DIN ' + t('din')] : k === 'pants' ? [t('size'), t('fit')] : [t('size')];
  return parts.filter(Boolean).join('｜');
}
// 尺码筛选用的「主规格」：长度或者尺码；没有规格时用以前的尺码
const mainSpec = l => { const sp = specsOf(l); if (sp.len != null && sp.len !== '') return `${sp.len} cm`; if (sp.size) return optOf({ opts:(SPEC_FIELDS[specKind(l.pass_brand, l.item_icon)] || [])[0]?.opts }, sp.size); return l.size ? sizeText(l.size, l.pass_brand) : ''; };
// 详情里：填了的每一项
const specRowsHTML = l => { const sp = specsOf(l), F = SPEC_FIELDS[specKind(l.pass_brand, l.item_icon)] || [];
  return F.map(f => { const v = specText(f, sp); return v ? `<div class="td-row"><span>${L(f.label[0], f.label[1])}</span><span>${esc(v)}</span></div>` : ''; }).join(''); };
function specFieldsHTML(kind, sp = {}){
  return (SPEC_FIELDS[kind] || []).map(f => {
    const id = 'sp_' + f.k, lab = L(f.label[0], f.label[1]); f = { ...f, ph: Array.isArray(f.ph) ? L(f.ph[0], f.ph[1]) : f.ph };
    const head = `<label ${['num', 'text', 'din'].includes(f.t) ? `for="${id}"` : `id="${id}_l"`}>${lab}${f.req ? '<b class="req" aria-hidden="true"> *</b>' : `<span class="sp-opt">${L('（选填）', ' (optional)')}</span>`}</label>`;
    const chips = (opts, v) => `<div class="chips" data-pk="${f.k}" role="group" aria-labelledby="${id}_l">${opts.map(o => { const val = Array.isArray(o) ? o[0] : o; return `<button type="button" class="pill ${v === val ? 'on' : ''}" data-v="${esc(val)}" aria-pressed="${v === val}">${esc(optOf(f, val))}</button>`; }).join('')}</div>`;
    let ctl = '';
    if (f.t === 'num') ctl = `<div class="sz-cm"><input type="number" id="${id}" data-sp="${f.k}" min="${f.min}" max="${f.max}" step="1" inputmode="numeric" placeholder="${f.ph || ''}" value="${sp[f.k] ?? ''}" ${f.req ? 'aria-required="true"' : ''}><span>${f.unit}</span></div>`;
    else if (f.t === 'pick') ctl = chips(f.opts, sp[f.k]);
    else if (f.t === 'din') ctl = `<div class="sz-cm"><input type="number" id="${id}" data-sp="din" min="1" max="14" step="0.5" inputmode="decimal" placeholder="7" value="${sp.din != null && sp.din !== 'unknown' ? esc(sp.din) : ''}" aria-required="true"><button type="button" class="pill ${sp.din === 'unknown' ? 'on' : ''}" data-din-unknown aria-pressed="${sp.din === 'unknown'}">${L('不清楚', 'Not sure')}</button></div>`;
    else if (f.t === 'angles') ctl = `<div class="sp-ang"><span>${L('前', 'Front')}</span><input type="number" data-sp="angF" min="-60" max="60" step="1" inputmode="numeric" placeholder="+15" value="${sp.angF ?? ''}" aria-label="${L('前脚角度', 'Front angle')}"><span>°</span><span>${L('后', 'Back')}</span><input type="number" data-sp="angB" min="-60" max="60" step="1" inputmode="numeric" placeholder="-6" value="${sp.angB ?? ''}" aria-label="${L('后脚角度', 'Back angle')}"><span>°</span></div>`;
    else if (f.t === 'text') ctl = `<input type="text" id="${id}" data-sp="${f.k}" maxlength="20" placeholder="${esc(f.ph || '')}" value="${esc(sp[f.k] || '')}" ${f.req ? 'aria-required="true"' : ''}>`;
    else if (f.t === 'pickText') { const v = sp[f.k] || '', inOpts = f.opts.includes(v); ctl = chips(f.opts, inOpts ? v : '') + `<input type="text" class="mt-2" data-sp="${f.k}" maxlength="20" placeholder="${esc(f.ph || '')}" value="${inOpts ? '' : esc(v)}" aria-label="${esc(f.ph || lab)}">`; }
    return `<div class="field" data-f="${f.k}">${head}${ctl}${f.hint ? `<span class="hint">${L(f.hint[0], f.hint[1])}</span>` : ''}</div>`;
  }).join('');
}
// 读出填了什么（不检查）；check=true 时检查必填和范围，返回 { specs } 或 { msg, el }
function readSpecs(box, kind, check){
  const out = {}, q = sel => box.querySelector(sel);
  for (const f of SPEC_FIELDS[kind] || []) {
    const bad = (msg, el) => ({ msg, el:el || q(`[data-f="${f.k}"] input, [data-f="${f.k}"] button`) });
    const num = (el, lo, hi) => { const x = (el?.value || '').trim(); if (!x) return ''; const n = Number(x); return n >= lo && n <= hi ? n : null; };
    let v = '';
    if (f.t === 'num') { v = num(q(`[data-sp="${f.k}"]`), f.min, f.max); if (v === null) { if (check) return bad(L(`${f.label[0]}写 ${f.min} 到 ${f.max} 之间的数字`, `${f.label[1]}: a number from ${f.min} to ${f.max}`)); v = ''; } }
    else if (f.t === 'pick') v = q(`[data-pk="${f.k}"] .on`)?.dataset.v || '';
    else if (f.t === 'din') { v = q('[data-din-unknown].on') ? 'unknown' : num(q('[data-sp="din"]'), 1, 14); if (v === null) { if (check) return bad(L('DIN 写 1 到 14 之间的数字，不知道就点「不清楚」', 'DIN: a number from 1 to 14, or tap “Not sure”')); v = ''; } else if (typeof v === 'number') v = String(v); }
    else if (f.t === 'angles') { for (const k of ['angF', 'angB']) { const a = num(q(`[data-sp="${k}"]`), -60, 60); if (a === null) { if (check) return bad(L('角度写 -60 到 60 之间的数字', 'Angles: a number from -60 to 60'), q(`[data-sp="${k}"]`)); } else if (a !== '') out[k] = a; } continue; }
    else if (f.t === 'text') v = (q(`[data-sp="${f.k}"]`)?.value || '').trim().slice(0, 20);
    else if (f.t === 'pickText') v = q(`[data-pk="${f.k}"] .on`)?.dataset.v || (q(`[data-sp="${f.k}"]`)?.value || '').trim().slice(0, 20);
    if (v === '' || v == null) { if (check && f.req) return bad(L(f.miss[0], f.miss[1])); continue; }
    out[f.k] = v;
  }
  return check ? { specs:out } : out;
}
// 规格卡片：换雪具 / 换物品头像时换一组栏，高度跟着平滑变；同一类填过的值留着
function bindSpecs(box, getKind){
  let kind = getKind(); const keep = {};
  const wire = () => {
    box.querySelectorAll('[data-pk]').forEach(g => g.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const on = !b.classList.contains('on');
      g.querySelectorAll('[data-v]').forEach(x => { x.classList.toggle('on', on && x === b); x.setAttribute('aria-pressed', String(on && x === b)); });
      const t = g.parentElement.querySelector('input[type=text][data-sp]'); if (t && on) t.value = ''; }));
    box.querySelectorAll('.field input[type=text][data-sp]').forEach(t => t.addEventListener('input', () => { if (t.value) t.parentElement.querySelectorAll('[data-pk] .on').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); }));
    const u = box.querySelector('[data-din-unknown]'), d = box.querySelector('[data-sp="din"]');
    if (u && d) { u.onclick = () => { const on = !u.classList.contains('on'); u.classList.toggle('on', on); u.setAttribute('aria-pressed', String(on)); if (on) d.value = ''; }; d.addEventListener('input', () => { if (d.value) { u.classList.remove('on'); u.setAttribute('aria-pressed', 'false'); } }); }
  };
  wire();
  return { redraw(){ const nk = getKind(); if (nk === kind) return; keep[kind] = readSpecs(box, kind); kind = nk;
    const h0 = box.offsetHeight; box.innerHTML = specFieldsHTML(kind, keep[kind] || {}); wire();
    if (!prefersMotion()) return; const h1 = box.offsetHeight;
    box.animate([{ height:h0 + 'px', overflow:'hidden' }, { height:h1 + 'px', overflow:'hidden' }], { duration:durMs('--dur-mid'), easing:getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease' });
    box.querySelectorAll('.field').forEach((f, i) => f.animate([{ opacity:0, transform:'translateY(6px)' }, { opacity:1, transform:'none' }], { duration:durMs('--dur-mid'), delay:i * 30, easing:'ease-out', fill:'backwards' })); },
    kind:() => kind };
}
function itemIconPickHTML(cur){
  return `<div class="field" id="iconF" hidden><label id="iconL">${L('物品头像', 'Item icon')}<b class="req" aria-hidden="true"> *</b></label>${typeof itemIconPickerHTML === 'function' ? itemIconPickerHTML(cur) : ''}<div class="ico-pick" role="radiogroup" aria-labelledby="iconL" ${typeof itemIconPickerHTML === 'function' ? 'hidden' : ''}>${Object.keys(itemIcons()).map(k =>
    `<button type="button" role="radio" class="ico${cur === k ? ' on' : ''}" data-icon="${esc(k)}" aria-checked="${cur === k}" title="${esc(itemIconName(k))}"><span class="gi" data-g="other" aria-hidden="true">${itemIconSVG(k)}</span><small>${esc(itemIconName(k))}</small></button>`).join('')}</div></div>`;
}
// 读：找雪具、我的预约拿到的列表没有规格这两列，另外要一次（一次最多 500 件）
if (!DEMO) ['listPublic', 'listGuest', 'myBookings'].forEach(k => { const raw = api[k].bind(api);
  api[k] = async (...a) => { const r = await raw(...a); if (specsOn === false || !Array.isArray(r) || !r.length) return r;
    try { const ids = [...new Set(r.map(x => x.listing_id || x.id).filter(Boolean))].slice(0, 500);
      const m = new Map(((await supa.rpc('listing_specs', { ids }, !session)) || []).map(x => [x.id, x])); specsOn = true;
      r.forEach(x => { const s = m.get(x.listing_id || x.id); if (s) { x.specs = s.specs; x.item_icon = s.item_icon; } }); }
    catch (e) { if (/PGRST202|Could not find the function|permission denied/i.test(e.message)) specsOn = false; }
    return r; }; });
// 存：东西先存好，再存规格；规格没存上只提示，不让人重发
if (!DEMO) [['create', 0, null], ['update', 1, null], ['adminCreate', 1, 'admin'], ['adminUpdate', 2, 'admin']].forEach(([k, at, adm]) => { const raw = api[k].bind(api);
  api[k] = async (...a) => { const data = a[at], sp = data && data._specs; if (sp) delete data._specs;
    const r = await raw(...a); const id = k.endsWith('reate') ? r : a[at - 1];
    if (sp && id) { try { await supa.rpc(adm ? 'admin_set_listing_specs' : 'set_listing_specs', adm ? { pw:a[0], listing_id:id, specs:sp.specs, item_icon:sp.item_icon } : { listing_id:id, specs:sp.specs, item_icon:sp.item_icon }); }
      catch (e) { if (!/PGRST202|Could not find the function/i.test(e.message)) toast(L('规格没存上：', 'Specs not saved: ') + emsg(e.message)); } }
    return r; }; });
/* ===== end §specs ===== */
/* ===== end §size ===== */
{ const raw = api.myAlerts.bind(api); api.myAlerts = async () => ((await raw()) || []).filter(a => GEAR[a.pass_product]); }
const refreshDot = force => { if (!session) { pendN = 0; return; } if (!force && Date.now() - pendAt < 30000) return; pendAt = Date.now(); api.myListings().catch(() => {}); };

