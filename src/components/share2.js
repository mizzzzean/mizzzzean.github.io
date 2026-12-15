/* ===== §share v2 (puppy/share-v2) ===== 文字为主、图片为辅：点一下复制文字，弹出的面板里能改文字、存海报（图标、规格、价格、两周档期、地点雪场、二维码）
   Replaces what the 「分享」/「分享清单」 buttons call (shareItem / shareCurrentList, defined again here, after share.js).
   Decisions (also in the commit message):
   - Text first (Ian, 2026-12-12: a picture alone is hard to send). One tap copies the text with the short link, then a sheet
     shows the text (editable, primary 「复制文字」) and the poster (secondary 「存图片」; long-press works inside WeChat).
     Phones with navigator.share also get 「发给朋友」, which sends the text + URL (no file).
   - Everything is drawn synchronously (icons are decoded ahead of time, the PNG comes from toDataURL), so the copy runs
     inside the tap's user activation, also on iOS Safari.
   - Short link /#/i/<code>: a UUID is written as 22 base64url characters; any other id is used as it is. The router opens the
     item's sheet over the list; back (or ✕) closes the sheet and leaves the list. Fresh visitors see no intro, music hint or radar.
   - Posters size themselves to their content (no empty areas); the QR code always sits on white with a quiet zone. */
const SH2_FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,-apple-system,sans-serif';
const SH2_MONO = 'ui-monospace,"SF Mono",Menlo,monospace';
const SH2_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';

// ---- short link ----
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function shortCode(id){
  const s = String(id || '');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) {
    const hex = s.replace(/-/g, ''), b = []; for (let i = 0; i < 32; i += 2) b.push(parseInt(hex.slice(i, i + 2), 16));
    return b64u(b);
  }
  return s;
}
function idsFromCode(code){
  const out = [code];
  if (/^[A-Za-z0-9_-]{22}$/.test(code)) {
    try { const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/') + '=='); if (bin.length === 16) {
      const h = [...bin].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
      out.push(`${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`); } } catch {}
  }
  return out;
}
const shortItemUrl = l => `${shareBaseOrigin()}/#/i/${shortCode(l.id)}`;
const shortListUrl = () => `${shareBaseOrigin()}/${findHref(getWhere(), typeof curWhen === 'function' ? curWhen() : null, typeof filters === 'object' ? filters.brand : '')}`;
const hostOf = u => u.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

// ---- theme colours from the tokens (posters follow the theme the sharer is using) ----
function sh2Pal(kind){
  const cs = getComputedStyle(document.documentElement), v = (n, d) => (cs.getPropertyValue(n).trim() || d);
  const k = kind && kind !== 'list' ? kind : 'snowboard';
  return { band: v('--band', '#0F2A20'), bandInk: v('--band-ink', '#FAF0DA'), bandMuted: v('--band-muted', '#A9B3A2'), card: v('--card', '#FFF9EA'),
    bg: v('--bg', '#F6EBD3'), ink: v('--ink', '#0F2A20'), muted: v('--muted', '#666A5E'), faint: v('--faint', '#A39F92'), line: v('--line', '#E5D9BE'),
    soft: v('--soft', '#EFE2C8'), orange: v('--orange', '#FF5A1F'), orangeInk: v('--orange-ink', '#FFF8EC'), accent: v('--accent-text', '#FF5A1F'),
    gBg: v('--g-' + k, '#FFE1CC'), gInk: v('--g-' + k + '-ink', '#9A3412'), gOf: g => [v('--g-' + g, '#F7E9BF'), v('--g-' + g + '-ink', '#725608')] };
}

// ---- icons, decoded ahead of time so drawing stays synchronous ----
const sh2Img = new Map();
function sh2IconSVG(l, ink){
  if (l && l.pass_brand === 'other' && l.item_icon && typeof itemIcons === 'function' && itemIcons()[l.item_icon]) {
    let s = itemIconSVG(l.item_icon);
    if (!/class="iic"/.test(s)) s = s.replace('<svg', `<svg fill="none" stroke="${ink}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"`);
    return s;
  }
  const g = gKey(l && l.pass_brand);
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${(typeof GICONS !== 'undefined' && GICONS[g]) || ''}</svg>`;
}
function sh2Prep(svg){
  if (sh2Img.has(svg)) return sh2Img.get(svg);
  const sized = svg.replace(/<svg(?![^>]*\swidth=)/, '<svg width="96" height="96"').replace(/<svg(?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"');
  const im = new Image(); im.decoding = 'sync'; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized); sh2Img.set(svg, im); return im;
}
function sh2Warm(list){   // decode the icons of these listings (and the pin) so the next tap can draw at once
  const pal = sh2Pal(); sh2Prep(SH2_PIN.replace(/#000/g, pal.muted));
  for (const l of list || []) { const [, ink] = sh2Pal().gOf(gKey(l.pass_brand)); sh2Prep(sh2IconSVG(l, ink)); }
}

// ---- drawing helpers ----
function sh2Ctx(w, h){ const c = document.createElement('canvas'), S = 2; c.width = w * S; c.height = h * S; const x = c.getContext('2d'); x.scale(S, S); x.textBaseline = 'alphabetic'; return [c, x]; }
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
const font = (x, wt, px, fam = SH2_FONT) => { x.font = `${wt} ${px}px ${fam}`; };
function fit(x, t, maxW){ if (x.measureText(t).width <= maxW) return t; let s = t; while (s.length > 1 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }
function wrap(x, t, maxW, maxLines){   // CJK-friendly: break anywhere, prefer spaces/punctuation
  const out = []; let line = '';
  for (const ch of String(t)) { if (x.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trim() ? ch : ''; if (out.length === maxLines) break; } else line += ch; }
  if (out.length < maxLines && line) out.push(line);
  if (out.length === maxLines && out.join('').length < String(t).length) out[maxLines - 1] = fit(x, out[maxLines - 1] + '…', maxW);
  return out;
}
function ridge(x, w, y, col){   // the band's mountains, quiet
  x.save(); x.globalAlpha = .16; x.fillStyle = col; x.beginPath(); x.moveTo(0, y);
  const pts = [[0, .72], [.12, .38], [.2, .6], [.33, .18], [.45, .55], [.56, .32], [.68, .62], [.8, .2], [.9, .48], [1, .3]];
  for (const [a, b] of pts) x.lineTo(a * w, y - (1 - b) * 70); x.lineTo(w, y); x.closePath(); x.fill(); x.restore();
}
function drawIcon(x, l, pal, X, Y, d){
  const [bg, ink] = pal.gOf(gKey(l.pass_brand)); const svg = sh2IconSVG(l, ink), im = sh2Prep(svg);
  const full = /class="iic"/.test(svg);
  x.fillStyle = full ? pal.card : bg; x.beginPath(); x.arc(X + d / 2, Y + d / 2, d / 2, 0, Math.PI * 2); x.fill();
  if (im.complete && im.naturalWidth) { const s = full ? d : d * .58; x.drawImage(im, X + (d - s) / 2, Y + (d - s) / 2, s, s); }
  else { font(x, 800, d * .42); x.fillStyle = ink; x.textAlign = 'center'; x.fillText((itemName(l) || '?').slice(0, 1), X + d / 2, Y + d * .64); x.textAlign = 'left'; }
}
function drawQR(x, url, X, Y, size, pal){
  const q = qrcodegen.QrCode.encodeText(url, qrcodegen.QrCode.Ecc.MEDIUM), n = q.size, quiet = 2, m = size / (n + quiet * 2);
  x.fillStyle = '#FFFFFF'; rr(x, X, Y, size, size, 14); x.fill();
  x.fillStyle = '#0B1A14';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.getModule(c, r)) x.fillRect(X + (quiet + c) * m, Y + (quiet + r) * m, m + .35, m + .35);
  x.strokeStyle = pal.line; x.lineWidth = 1.5; rr(x, X + .75, Y + .75, size - 1.5, size - 1.5, 14); x.stroke();
  return q.version;
}
function scanText(x, pal, tx, y, tw, line, url){   // 扫一扫 + what you get + the host, centred against the 280 px QR
  font(x, 600, 18); const ls = wrap(x, line, tw, 2), bh = 34 + ls.length * 26 + 16 + 18, top = y + (280 - bh) / 2;
  font(x, 900, 28); x.fillStyle = pal.ink; x.fillText(L('扫一扫', 'Scan me'), tx, top + 28);
  font(x, 600, 18); x.fillStyle = pal.muted; ls.forEach((ln, i) => x.fillText(ln, tx, top + 34 + 22 + i * 26));
  font(x, 600, 15, SH2_MONO); x.fillStyle = pal.faint; x.fillText(fit(x, hostOf(url), tw), tx, top + bh);
}
function header(x, w, pal, h){
  x.fillStyle = pal.band; x.fillRect(0, 0, w, h); ridge(x, w, h, pal.bandInk);
  x.fillStyle = pal.orange; x.save(); x.translate(38, 38); x.rotate(Math.PI / 4); x.fillRect(-5, -5, 10, 10); x.restore();
  font(x, 800, 17, SH2_FONT); x.fillStyle = pal.bandInk; x.fillText('BeforeItMelts', 52, 44);
}

// ---- next 14 days: the days the item is free ----
function sh2Days(l){ return typeof shareItemDays === 'function' ? shareItemDays(l) : []; }
const daysKnown = l => Array.isArray(l.available_days) || Array.isArray(l.days);
const priceKnown = l => hasNum(l.price) && !isGuest();

// ---- the item poster ----
function drawItemPoster(l){
  const Wd = 600, P = 32, pal = sh2Pal(gKey(l.pass_brand)), url = shortItemUrl(l);
  const spec = [typeof specBadgeText === 'function' ? specBadgeText(l) : (l.size || ''), l.gender ? GEN(l.gender) : ''].filter(Boolean).join(' ｜ ');
  const days = sh2Days(l), known = daysKnown(l) && !isGuest(), t = todayStr();
  const rs = resortsOf(l).map(rsLabel), where = l.city || l.area || '';
  // measure first (a scratch context), then draw at the exact height: no empty areas
  const [, m] = sh2Ctx(1, 1);
  font(m, 500, 18); const rsLines = rs.length ? wrap(m, L(`能在 ${rs.join('、')} 用`, `Usable at ${rs.join(', ')}`), Wd - 2 * P - 30, 2) : [];
  font(m, 400, 17); const noteLines = l.notes ? wrap(m, l.notes.trim().replace(/\s+/g, ' '), Wd - 2 * P, 2) : [];
  const HB = 196, cellH = 62, gap = 8;
  let H = HB + 28;
  if (priceKnown(l)) H += 62;
  if (known) H += 26 + cellH * 2 + gap + 14 + (days.some(d => d < addDays(t, 14)) ? 0 : 26);
  if (where) H += 34; H += rsLines.length * 26; if (where || rsLines.length) H += 10;
  if (noteLines.length) H += noteLines.length * 25 + 10;
  H += 22 + 280 + P;
  const [c, x] = sh2Ctx(Wd, H);
  x.fillStyle = pal.card; x.fillRect(0, 0, Wd, H);
  header(x, Wd, pal, HB);
  drawIcon(x, l, pal, P, 74, 92);
  font(x, 900, 34); x.fillStyle = pal.bandInk; x.fillText(fit(x, itemName(l), Wd - P - 148), P + 112, 114);
  if (spec) { font(x, 600, 19); x.fillStyle = pal.bandMuted; x.fillText(fit(x, spec, Wd - P - 148), P + 112, 148); }
  let y = HB + 28;
  if (priceKnown(l)) {
    font(x, 900, 44); x.fillStyle = pal.ink; const p = money(l, l.price); x.fillText(p, P, y + 40); let px = P + x.measureText(p).width + 6;
    font(x, 600, 20); x.fillStyle = pal.muted; x.fillText(L('/天', '/day'), px, y + 40); px += x.measureText(L('/天', '/day')).width + 18;
    if (hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price)) { const wk = L(`周末 ${money(l, l.price_weekend)}/天`, `Weekends ${money(l, l.price_weekend)}/day`);
      font(x, 700, 17); const ww = x.measureText(wk).width + 22; x.fillStyle = pal.soft; rr(x, px, y + 14, ww, 34, 17); x.fill(); x.fillStyle = pal.ink; x.fillText(wk, px + 11, y + 37); }
    y += 62;
  }
  if (known) {
    font(x, 700, 16); x.fillStyle = pal.muted; x.fillText(L('接下来两周，有颜色的是有空的日子', 'Next two weeks; the coloured days are free'), P, y + 12); y += 26;
    const free = new Set(days), cw = (Wd - 2 * P - 6 * gap) / 7;
    for (let i = 0; i < 14; i++) {
      const d = addDays(t, i), X = P + (i % 7) * (cw + gap), Y = y + Math.floor(i / 7) * (cellH + gap), on = free.has(d);
      x.fillStyle = on ? pal.orange : pal.soft; rr(x, X, Y, cw, cellH, 10); x.fill();
      font(x, 600, 13); x.fillStyle = on ? pal.orangeInk : pal.muted; x.textAlign = 'center'; x.fillText(i === 0 ? L('今天', 'Today') : wd(d), X + cw / 2, Y + 22);
      font(x, 800, 21, SH2_MONO); x.fillStyle = on ? pal.orangeInk : pal.ink; x.fillText(String(parseYmd(d).getDate()), X + cw / 2, Y + 49); x.textAlign = 'left';
    }
    y += cellH * 2 + gap + 14;
    if (!days.some(d => d < addDays(t, 14))) { font(x, 600, 16); x.fillStyle = pal.muted; x.fillText(days.length ? L(`之后还有 ${days.length} 天，扫码看`, `${days.length} more days later; scan to see`) : L('这两周没排日子，扫码看最新的', 'No days in the next two weeks; scan for the latest'), P, y + 4); y += 26; }
  }
  if (where) { const pin = sh2Prep(SH2_PIN.replace(/#000/g, pal.muted)); if (pin.complete && pin.naturalWidth) x.drawImage(pin, P - 2, y + 2, 24, 24);
    font(x, 700, 20); x.fillStyle = pal.ink; x.fillText(fit(x, where, Wd - 2 * P - 30), P + 30, y + 22); y += 34; }
  if (rsLines.length) { font(x, 500, 18); x.fillStyle = pal.muted; rsLines.forEach((ln, i) => x.fillText(ln, P + 30, y + 18 + i * 26)); y += rsLines.length * 26; }
  if (where || rsLines.length) y += 10;
  if (noteLines.length) { font(x, 400, 17); x.fillStyle = pal.muted; noteLines.forEach((ln, i) => x.fillText(ln, P, y + 18 + i * 25)); y += noteLines.length * 25 + 10; }
  x.strokeStyle = pal.line; x.lineWidth = 1.5; x.beginPath(); x.moveTo(P, y + 8); x.lineTo(Wd - P, y + 8); x.stroke(); y += 22;
  const ver = drawQR(x, url, P, y, 280, pal), used = y + 280 + P;
  const tx = P + 280 + 24, tw = Wd - tx - P;
  scanText(x, pal, tx, y, tw, L('看哪天有空，直接预约', 'See open days and book'), url);
  return { canvas: c, url, version: ver, height: H, used };
}

// ---- the list poster ----
function listTitle(n){
  const w = getWhere(), when = typeof curWhen === 'function' ? curWhen() : null, place = w ? cityName(w) : '';
  let pre = '';
  if (when) { const t = todayStr(), dow = parseYmd(t).getDay(), sat = dow === 0 ? addDays(t, -1) : addDays(t, 6 - dow), sun = addDays(sat, 1);   // on a Sunday, this weekend is today
    pre = when.from >= addDays(sat, -1) && (when.to || when.from) <= sun ? L('这周末', 'This weekend') : W.text(when); }
  return { pre, place, line1: [pre, place ? L(`在 ${place} 方圆 ${radiusOf(w)} 英里内`, `within ${radiusOf(w)} miles of ${place}`) : ''].filter(Boolean).join(' ') || L('附近', 'Nearby'), line2: L(`${n} 件可借`, `${n} to borrow`) };
}
function drawListPoster(items, o = {}){
  const Wd = 600, P = 32, pal = sh2Pal('list'), url = o.url || shortListUrl(), show = items.slice(0, 6), n = items.length, T = o.title || listTitle(n);
  const cols = 2, tw = (Wd - 2 * P - 14) / cols, th = 104, rows = Math.ceil(show.length / cols) || 0;
  const HB = 212;
  let H = HB + 24 + rows * (th + 14) + (n > show.length ? 30 : 0) + 22 + 280 + P;
  if (!show.length) H += 60;
  const [c, x] = sh2Ctx(Wd, H);
  x.fillStyle = pal.card; x.fillRect(0, 0, Wd, H);
  header(x, Wd, pal, HB);
  font(x, 800, 24); x.fillStyle = pal.bandMuted; x.fillText(fit(x, T.line1, Wd - 2 * P), P, 112);
  font(x, 900, 50); x.fillStyle = pal.bandInk; x.fillText(T.line2, P, 172);
  let y = HB + 24;
  show.forEach((l, i) => {
    const X = P + (i % cols) * (tw + 14), Y = y + Math.floor(i / cols) * (th + 14), [bg] = pal.gOf(gKey(l.pass_brand));
    x.fillStyle = pal.bg; rr(x, X, Y, tw, th, 14); x.fill(); x.fillStyle = bg; rr(x, X, Y, 6, th, 3); x.fill();
    drawIcon(x, l, pal, X + 16, Y + 16, 44);
    const ix = X + 72, iw = tw - 72 - 14;
    font(x, 800, 18); x.fillStyle = pal.ink; x.fillText(fit(x, itemName(l), iw), ix, Y + 34);
    const sp = typeof specBadgeText === 'function' ? specBadgeText(l) : (l.size || ''); font(x, 500, 14); x.fillStyle = pal.muted; if (sp) x.fillText(fit(x, sp, iw), ix, Y + 56);
    font(x, 800, 18); x.fillStyle = pal.accent; x.fillText(priceKnown(l) ? `${money(l, l.price)}${L('/天', '/day')}` : (isGuest() ? '' : L('价格私聊', 'Ask')), ix, Y + 86);
  });
  y += rows * (th + 14);
  if (!show.length) { font(x, 600, 18); x.fillStyle = pal.muted; x.fillText(L('这会儿还没有，扫码看最新的', 'Nothing yet; scan for the latest'), P, y + 30); y += 60; }
  if (n > show.length) { font(x, 600, 17); x.fillStyle = pal.muted; x.fillText(L(`还有 ${n - show.length} 件，扫码看全部`, `${n - show.length} more; scan to see them all`), P, y + 12); y += 30; }
  x.strokeStyle = pal.line; x.lineWidth = 1.5; x.beginPath(); x.moveTo(P, y + 8); x.lineTo(Wd - P, y + 8); x.stroke(); y += 22;
  const ver = drawQR(x, url, P, y, 280, pal), used = y + 280 + P;
  const tx = P + 280 + 24, txw = Wd - tx - P;
  scanText(x, pal, tx, y, txw, L('看全部雪具和哪天有空', 'See all the gear and open days'), url);
  return { canvas: c, url, version: ver, height: H, used, title: T };
}

// ---- the text (what most people send; copied on the tap) ----
// Short lines a friend would send: item and size, 📍 where, 💰 price (when visible), 📅 next free days, the link alone on the last line.
const cap1 = t => t ? t[0].toUpperCase() + t.slice(1) : t;
function itemText(l, url){
  const spec = [typeof specBadgeText === 'function' ? specBadgeText(l) : '', l.gender ? GEN(l.gender) : ''].filter(Boolean).join(L('，', ', '));
  const lines = [L(`出${itemName(l)}${spec ? `（${spec}）` : ''}`, `${itemName(l)} for rent${spec ? ` (${spec})` : ''}`)];
  const rs = resortsOf(l).map(rsLabel).slice(0, 3), where = l.city || l.area || '';
  if (where || rs.length) lines.push('📍 ' + cap1([where ? L(`${where} 交接`, `pick up in ${where}`) : '', rs.length ? L(`能在 ${rs.join('、')} 用`, `usable at ${rs.join(', ')}`) : ''].filter(Boolean).join(L('，', ', '))));
  if (priceKnown(l)) lines.push('💰 ' + L(`${money(l, l.price)} 一天`, `${money(l, l.price)} a day`) + (hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price) ? L(`，周末 ${money(l, l.price_weekend)}`, `, weekends ${money(l, l.price_weekend)}`) : ''));
  const d = sh2Days(l).slice(0, 4); if (d.length && !isGuest()) lines.push('📅 ' + L(`${d.map(x => `${md(x)} ${wd(x)}`).join('、')} 有空`, `Free ${d.map(x => `${wd(x)} ${md(x)}`).join(', ')}`));
  lines.push(url);
  return lines.join('\n');
}
function listText(items, url, T){
  const counts = {}; for (const it of items) { const k = gKey(it.pass_brand); counts[k] = (counts[k] || 0) + 1; }
  const sum = GEAR_KEYS.filter(k => counts[k]).map(k => `${gearName(k)} ${counts[k]}`).join(L('、', ', '));
  const head = T.head || L(`${T.line1}有 ${items.length} 件雪具可借`, `${items.length} pieces of gear to borrow ${T.line1.replace(/^./, c => c.toLowerCase())}`);
  return [head, sum, url].filter(Boolean).join('\n');
}

// ---- one tap: copy the text at once, then a sheet with the text (main) and the picture (extra) ----
const inWeChat = () => /MicroMessenger/i.test(navigator.userAgent);
const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820);
function pngBlob(canvas){ const u = canvas.toDataURL('image/png'), b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/png' }); }
function copyQuiet(text, host){
  try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => copyOld(text, host)); } catch {}
  return Promise.resolve(copyOld(text, host));
}
// the old way needs a focusable textarea outside the inert page when a dialog is open, so it goes inside that dialog
function copyOld(text, host){ const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.className = 'shs-tmp'; (host || document.body).appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok; }
const SH2_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let sh2Last = null;   // for tests: what the last tap did
function shareSheet({ canvas, text, url, name, title }){
  const host = document.activeElement?.closest?.('dialog[open]') || document.body;
  const copied = copyQuiet(text, host);   // first, inside the tap
  sh2Last = 'sheet';
  const wx = inWeChat(), canSend = !wx && isPhone() && typeof navigator.share === 'function';
  const png = canvas.toDataURL('image/png');
  const hint0 = wx ? L('文字复制好了，回到聊天里粘贴就行', 'The text is copied; paste it in the chat') : L('文字复制好了，去群里粘贴就行', 'The text is copied; paste it in the chat');
  const body = `<p class="shs-hint" aria-live="polite">${hint0}</p>
    <textarea class="shs-text" rows="${Math.min(7, text.split('\n').length + 1)}" spellcheck="false" aria-label="${L('要发的文字（可以改）', 'Text to send (you can edit it)')}">${esc(text)}</textarea>
    <div class="shs-pic"><img class="shs-img" src="${png}" alt="${L('分享图片，带二维码', 'Share picture with a QR code')}">
      <div class="shs-pic-r"><p>${wx ? L('想连图一起发：长按图片，选「发送给朋友」', 'To send the picture too, press and hold it') : L('想连图一起发，先存下来', 'Want the picture too? Save it first')}</p>
      <button type="button" class="btn shs-save">${L('存图片', 'Save picture')}</button></div></div>`;
  const foot = `${canSend ? `<button type="button" class="btn btn-share shs-send">${SHARE_IC}<span>${L('发给朋友', 'Send')}</span></button>` : ''}
    <button type="button" class="btn or shs-copy"><span class="shs-l shs-l1">${L('复制文字', 'Copy text')}</span><span class="shs-l shs-l2" aria-hidden="true">${SH2_TICK}${L('复制好了', 'Copied')}</span></button>`;
  const { el } = openDialog({ title, body, foot, cls: 'shs wide' });
  const ta = $('.shs-text', el), btn = $('.shs-copy', el), hint = $('.shs-hint', el);
  const done = on => { btn.classList.toggle('done', on); btn.setAttribute('aria-label', on ? L('复制好了', 'Copied') : L('复制文字', 'Copy text')); };
  const say = t => { if (hint.textContent === t) return; hint.classList.remove('swap'); void hint.offsetWidth; hint.textContent = t; hint.classList.add('swap'); };
  copied.then(ok => { if (!el.isConnected) return; if (ok) done(true); else say(L('点下面的「复制文字」，再去聊天里粘贴', 'Tap 「Copy text」, then paste it in the chat')); });
  done(false);
  const fitText = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 4, Math.round(innerHeight * .34)) + 'px'; };   // the whole text shows, up to a third of the screen
  fitText();
  ta.addEventListener('input', () => { done(false); fitText(); });
  btn.onclick = () => copyQuiet(ta.value, el).then(ok => { if (ok) { done(true); say(hint0); } else say(L('没复制上，长按上面的文字手动复制', 'Could not copy; press and hold the text to copy it')); });
  $('.shs-save', el).onclick = () => {
    if (wx) { sh2Last = 'save-wechat'; return say(L('微信里存不了文件：长按图片，选「保存图片」', 'WeChat cannot save files here: press and hold the picture')); }
    const file = new File([pngBlob(canvas)], name, { type: 'image/png' });
    const download = () => { const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = name; el.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); say(L('图片存好了', 'Picture saved')); };
    let can = false; try { can = isPhone() && !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch {}
    if (!can) { sh2Last = 'download'; return download(); }
    sh2Last = 'save-share';   // phones: the system sheet has 存储图像 / Save image
    navigator.share({ files: [file] }).catch(e => { if (e && e.name !== 'AbortError') download(); });
  };
  const send = $('.shs-send', el);
  if (send) send.onclick = () => {
    const t = ta.value.trim(), ls = t.split('\n'), last = (ls[ls.length - 1] || '').trim();
    const data = last === url ? { text: ls.slice(0, -1).join('\n').trim(), url } : t.includes(url) ? { text: t } : { text: t, url };
    sh2Last = 'send';
    navigator.share(data).catch(e => { if (e && e.name === 'AbortError') return;
      copyQuiet(t, el).then(ok => { if (ok) done(true); say(ok ? L('这里发不了，文字复制好了，去聊天里粘贴', 'Sharing is not available here; the text is copied') : L('这里发不了，长按上面的文字手动复制', 'Sharing is not available here; press and hold the text to copy it')); }); });
  };
  return copied;
}

// the buttons call these (same names as share.js, so find.js / rentals.js stay as they are)
function shareItem(l){
  if (!l) return;
  const url = shortItemUrl(l), text = itemText(l, url), p = drawItemPoster(l);
  return shareSheet({ canvas: p.canvas, text, url, name: `beforeitmelts-${gKey(l.pass_brand)}.png`, title: L('发给朋友', 'Share') });
}
function shareCurrentList(items, o = {}){   // o.title / o.url：「我借出的」分享我自己的雪具时用
  const list = Array.isArray(items) ? items : [];
  const p = drawListPoster(list, o);
  return shareSheet({ canvas: p.canvas, text: listText(list, p.url, p.title), url: p.url, name: 'beforeitmelts-list.png', title: L('分享清单', 'Share the list') });
}
// warm the icons when a list or the rentals page is drawn (cheap; a Set of Image objects)
document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('[data-share],[data-share-mine],#fsumShare,.shi')) sh2Warm(Array.isArray(cache) ? cache : []); }, { passive: true });
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => { try { sh2Warm(Array.isArray(cache) ? cache : []); } catch {} }, { timeout: 3000 }));

// ---- the receiver: /#/i/<code> opens the item's sheet over the list ----
let shSheet = null, shBackHash = '';
async function openSharedItem(code){
  document.documentElement.classList.add('from-share');   // no music hint for someone who came from a share
  const ids = idsFromCode(code);
  shBackHash = '#/find?item=' + encodeURIComponent(code);
  try { history.replaceState(history.state, '', location.pathname + location.search + shBackHash); history.pushState({ bimItem: code }, '', location.pathname + location.search + '#/i/' + code); } catch {}
  lastRouteKey = 'i/' + code;
  await viewFind(new URLSearchParams());   // the list underneath (no radar: that only plays from the search card)
  if (lastRouteKey !== 'i/' + code) return;   // they moved on while it loaded (route() changes lastRouteKey; the list's own URL rewrite does not)
  // the list writes saved dates into the URL with replaceState, over our #/i/ entry: put it back, so back still closes the sheet
  if (location.hash !== '#/i/' + code) try { history.replaceState({ bimItem: code }, '', location.pathname + location.search + '#/i/' + code); } catch {}
  try { await Promise.race([globalThis.Resorts?.load?.(), new Promise(r => setTimeout(r, 800))]); } catch {}   // Chinese resort names, if they come quickly
  const l = Array.isArray(cache) ? cache.find(x => ids.includes(String(x.id))) : null;
  if (!l) { toast(L('这件找不到了，可能已经下架了', 'This one is gone; it may have been taken down')); try { history.back(); } catch {} return; }
  sh2Warm([l]);
  openItemSheet(l, code);
}
function sheetDays(l){
  const t = todayStr(), free = new Set(sh2Days(l));
  return `<div class="shi-days" aria-label="${L('接下来两周', 'Next two weeks')}">${Array.from({ length: 14 }, (_, i) => { const d = addDays(t, i), on = free.has(d);
    return `<span class="shi-d${on ? ' on' : ''}" ${on ? '' : 'aria-hidden="true"'}><small>${i === 0 ? L('今天', 'Today') : wd(d)}</small><b>${parseYmd(d).getDate()}</b></span>`; }).join('')}</div>`;
}
function openItemSheet(l, code){
  const guest = isGuest(), spec = [typeof specBadgeText === 'function' ? specBadgeText(l) : '', l.gender ? GEN(l.gender) : ''].filter(Boolean);
  const rs = resortsOf(l).map(rsLabel), where = l.city || l.area || '';
  const price = priceKnown(l) ? `<p class="shi-price"><b>${money(l, l.price)}</b>${L('/天', '/day')}${hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price) ? `<span class="badge gd">${L(`周末 ${money(l, l.price_weekend)}/天`, `Weekends ${money(l, l.price_weekend)}/day`)}</span>` : ''}</p>` : '';
  const days = daysKnown(l) && !guest ? `<h4 class="shi-h">${L('接下来两周，有颜色的是有空的', 'Next two weeks; the coloured days are free')}</h4>${sheetDays(l)}` : '';
  const body = `<div class="shi-top">${iconOf(l)}<div class="grow"><p class="shi-spec">${spec.map(esc).join(' ｜ ') || esc(gearName(gKey(l.pass_brand)))}</p>${l.nickname ? `<p class="hint">${esc(l.nickname)}</p>` : ''}</div></div>
    ${price}${guest ? `<p class="demo shi-guest">${L('登录后能看到价格和哪天有空', 'Sign in to see the price and open days')}</p>` : ''}${days}
    ${where || rs.length ? `<div class="shi-where">${where ? `<p><b>${esc(where)}</b></p>` : ''}${rs.length ? `<p class="hint">${esc(L(`能在 ${rs.join('、')} 用`, `Usable at ${rs.join(', ')}`))}</p>` : ''}</div>` : ''}
    ${l.notes ? `<p class="shi-notes">${esc(l.notes)}</p>` : ''}`;
  const cta = l.is_mine ? `<a class="btn or" href="#/edit/${esc(l.id)}">${L('编辑', 'Edit')}</a>`
    : guest ? `<button type="button" class="btn or" id="shiGo">${L('登录后预约', 'Sign in to book')}</button>` : `<button type="button" class="btn or" id="shiGo">${T_BOOK()}</button>`;
  const foot = `<button type="button" class="btn btn-share" id="shiShare">${SHARE_IC}<span>${L('分享', 'Share')}</span></button>${cta}`;
  const leave = () => { if (location.hash === '#/i/' + code) history.back(); else if (shSheet) { const s = shSheet; shSheet = null; s.close(); } };
  const { el, close } = openDialog({ title: itemName(l), body, foot, cls: 'shi', onDismiss: leave });
  el.dataset.g = gKey(l.pass_brand);
  shSheet = { close, l };
  $('#shiShare', el).onclick = () => shareItem(l);
  const go = $('#shiGo', el);
  if (go) go.onclick = () => {
    if (guest) return toSignIn();   // signs in and comes back to #/i/<code>
    shAfter = () => bookDialog(l, document.querySelector(`#list .gc[data-lid="${CSS.escape(String(l.id))}"]`), typeof curWhen === 'function' ? curWhen() : null);   // the dates they already chose, as from the list
    leave();
  };
}
let shAfter = null;
// back (or ✕, which goes back) closes the sheet to the list without re-drawing the page
addEventListener('hashchange', e => {
  if (!shSheet || location.hash !== shBackHash) return;
  e.stopImmediatePropagation();
  const s = shSheet; shSheet = null; s.close();
  lastRouteKey = location.hash.replace(/^#\/?/, ''); try { navFrom = 'find'; } catch {}
  const card = document.querySelector(`#list .gc[data-lid="${CSS.escape(String(s.l.id))}"]`);
  if (card) { card.scrollIntoView({ block: 'center', behavior: prefersMotion() ? 'smooth' : 'auto' }); card.classList.add('gc-focus'); setTimeout(() => card.classList.remove('gc-focus'), 2400); }
  const after = shAfter; shAfter = null; if (after) setTimeout(after, durMs('--dur-mid') + 40);
});
/* ===== end §share v2 ===== */
