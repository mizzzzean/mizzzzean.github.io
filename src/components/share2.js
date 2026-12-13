/* ===== §share v2 (puppy/share-v2) ===== 一张图就是全部：海报（图标、规格、价格、两周档期、地点雪场、二维码）+ 一下就分享
   Replaces what the 「分享」/「分享清单」 buttons call (shareItem / shareCurrentList, defined again here, after share.js).
   Decisions (also in the commit message):
   - One thing to send: a poster PNG that carries everything plus a big QR code. The text is a backup, copied on the same tap.
   - One tap: phone with file sharing → system share sheet (PNG + text); inside WeChat, or no file sharing → full-screen poster,
     「长按图片 → 发送给朋友」(WeChat's long-press offers 发送给朋友 / 识别二维码); desktop → download + copy.
   - Everything is drawn synchronously (icons are decoded ahead of time, the PNG comes from toDataURL), so the share sheet opens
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
const shortListUrl = () => `${shareBaseOrigin()}/${findHref(getWhere(), typeof curWhen === 'function' ? curWhen() : null)}`;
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
function drawListPoster(items){
  const Wd = 600, P = 32, pal = sh2Pal('list'), url = shortListUrl(), show = items.slice(0, 6), n = items.length, T = listTitle(n);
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

// ---- the backup text (copied on the same tap) ----
function itemText(l, url){
  const spec = [typeof specBadgeText === 'function' ? specBadgeText(l) : '', l.gender ? GEN(l.gender) : ''].filter(Boolean).join('，');
  const lines = [L(`出${itemName(l)}${spec ? `（${spec}）` : ''}`, `${itemName(l)} for rent${spec ? ` (${spec})` : ''}`) + (priceKnown(l) ? L(`，${money(l, l.price)} 一天`, `, ${money(l, l.price)} a day`) + (hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price) ? L(`，周末 ${money(l, l.price_weekend)}`, `, weekends ${money(l, l.price_weekend)}`) : '') : '')];
  const d = sh2Days(l).slice(0, 4); if (d.length && !isGuest()) lines.push(L(`${d.map(x => `${md(x)} ${wd(x)}`).join('、')} 有空`, `Free ${d.map(x => `${wd(x)} ${md(x)}`).join(', ')}`));
  const rs = resortsOf(l).map(rsLabel); const where = l.city || l.area || '';
  if (where || rs.length) lines.push([where ? L(`在 ${where} 交接`, `Pick up in ${where}`) : '', rs.length ? L(`能在 ${rs.slice(0, 3).join('、')} 用`, `usable at ${rs.slice(0, 3).join(', ')}`) : ''].filter(Boolean).join(L('，', ', ')));
  lines.push(L(`看档期、预约：${url}`, `Open days and booking: ${url}`));
  return lines.join('\n');
}
function listText(items, url, T){
  const counts = {}; for (const it of items) { const k = gKey(it.pass_brand); counts[k] = (counts[k] || 0) + 1; }
  const sum = GEAR_KEYS.filter(k => counts[k]).map(k => `${gearName(k)} ${counts[k]}`).join(L('、', ', '));
  return [L(`${T.line1}有 ${items.length} 件雪具可借${sum ? `：${sum}` : ''}`, `${items.length} pieces of gear to borrow ${T.line1}${sum ? `: ${sum}` : ''}`), L(`都在这：${url}`, `All here: ${url}`)].join('\n');
}

// ---- one tap ----
const inWeChat = () => /MicroMessenger/i.test(navigator.userAgent);
const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820);
function pngBlob(canvas){ const u = canvas.toDataURL('image/png'), b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/png' }); }
function copyQuiet(text){
  try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => copyOld(text)); } catch {}
  return Promise.resolve(copyOld(text));
}
function copyOld(text){ const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:-100px;opacity:0'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok; }
let sh2Last = null;   // for tests: what the last tap did
function sh2Go({ canvas, text, name }){
  const blob = pngBlob(canvas), file = new File([blob], name, { type: 'image/png' });
  const copied = copyQuiet(text);
  const told = msg => copied.then(ok => toast(ok ? msg : L('图片好了（文案没复制上，长按图片也能发）', 'Image ready (the text did not copy)')));
  let canFiles = false; try { canFiles = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch {}
  if (inWeChat()) { sh2Last = 'poster'; posterView(blob); return told(L('文案也复制好了', 'The text is copied too')); }
  if (isPhone() && canFiles) {
    sh2Last = 'sheet';
    navigator.share({ files: [file], text }).catch(e => { if (e && e.name !== 'AbortError') { sh2Last = 'poster'; posterView(blob); } });
    return told(L('文案也复制好了', 'The text is copied too'));
  }
  if (isPhone()) { sh2Last = 'poster'; posterView(blob); return told(L('文案也复制好了', 'The text is copied too')); }
  sh2Last = 'download';
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  return told(L('图片下载好了，文案也复制好了', 'Image downloaded, and the text is copied'));
}
// full-screen poster for WeChat and phones without file sharing: long-press the picture
function posterView(blob){
  document.querySelector('.shp')?.remove();
  const u = URL.createObjectURL(blob), el = document.createElement('div'); el.className = 'shp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', L('分享海报', 'Share poster'));
  el.innerHTML = `<button type="button" class="shp-x" aria-label="${L('关闭', 'Close')}">${XSVG}</button><img class="shp-img" src="${u}" alt="${L('分享海报，长按发送给朋友', 'Share poster; press and hold to send')}"><p class="shp-hint">${L('长按图片 → 发送给朋友', 'Press and hold the picture → Send to a friend')}</p>`;
  document.body.appendChild(el);
  const close = () => { if (!el.isConnected || el.classList.contains('out')) return; el.classList.add('out'); const done = () => { el.remove(); URL.revokeObjectURL(u); };
    if (!prefersMotion()) return done(); el.addEventListener('animationend', done, { once: true }); setTimeout(done, durMs('--dur-mid') + 150); removeEventListener('keydown', esc1, true); };
  const esc1 = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  el.querySelector('.shp-x').onclick = close; el.addEventListener('click', e => { if (e.target === el) close(); }); addEventListener('keydown', esc1, true);
  el.querySelector('.shp-x').focus();
}

// the buttons call these (same names as share.js, so find.js / rentals.js stay as they are)
function shareItem(l){
  if (!l) return;
  const p = drawItemPoster(l);
  return sh2Go({ canvas: p.canvas, text: itemText(l, p.url), name: `beforeitmelts-${gKey(l.pass_brand)}.png` });
}
function shareCurrentList(items){
  const list = Array.isArray(items) ? items : [];
  const p = drawListPoster(list);
  return sh2Go({ canvas: p.canvas, text: listText(list, p.url, p.title), name: 'beforeitmelts-list.png' });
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
  try { history.replaceState(null, '', location.pathname + location.search + shBackHash); history.pushState({ bimItem: code }, '', location.pathname + location.search + '#/i/' + code); } catch {}
  lastRouteKey = 'i/' + code;
  await viewFind(new URLSearchParams());   // the list underneath (no radar: that only plays from the search card)
  if (routePath() !== 'i/' + code) return;   // they moved on while it loaded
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
    shAfter = () => bookDialog(l, document.querySelector(`#list .gc[data-lid="${CSS.escape(String(l.id))}"]`), null);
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
