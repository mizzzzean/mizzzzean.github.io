/* ===== §share (puppy) ===== 分享到微信群：一眼看懂的群文案（末尾附直达链接）+ 前端 Canvas 生成的高颜值分享卡片图 */
const SHARE_ORIGIN = 'https://beforeitmelts.fyi';
const SHARE_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>';
const SHARE_EMOJI = { snowboard: '🏂', ski: '🎿', pants: '🧥', goggles: '🥽', other: '❄️' };

function shareBaseOrigin(){
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    if (!/^(localhost|127\.0\.0\.1)$/i.test(location.hostname)) return location.origin + location.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '');
  }
  return SHARE_ORIGIN;
}

function shareItemUrl(l){
  const q = new URLSearchParams();
  const w = getWhere();
  if (w && w.q) q.set('near', w.q);
  else if (l.city && typeof Places !== 'undefined' && Places.isReady && Places.isReady()) {
    const p = Places.locate(l.city);
    if (p && p.q) q.set('near', p.q);
  }
  const when = typeof curWhen === 'function' ? curWhen() : null;
  if (when && when.from) { q.set('from', when.from); if (when.to && when.to !== when.from) q.set('to', when.to); }
  if (l && l.id) q.set('item', l.id);
  return `${shareBaseOrigin()}/#/find?${q.toString()}`;
}

function shareListUrl(){
  const w = getWhere();
  const when = typeof curWhen === 'function' ? curWhen() : null;
  return `${shareBaseOrigin()}/${findHref(w, when, typeof filters === 'object' ? filters.brand : '')}`;
}

function shareItemDays(l){
  const t = todayStr();
  if (Array.isArray(l.available_days)) return l.available_days.filter(d => d >= t).sort();
  if (Array.isArray(l.days)) return l.days.filter(d => d.status === 'available' && d.day >= t).map(d => d.day).sort();
  return [];
}

function buildItemShareText(l){
  const url = shareItemUrl(l);
  const em = SHARE_EMOJI[gKey(l.pass_brand)] || '❄️';
  const spec = typeof specBadgeText === 'function' ? specBadgeText(l) : (l.size || '');
  const gen = l.gender ? GEN(l.gender) : '';
  const titleParts = [itemName(l), spec].filter(Boolean).join(' · ') + (gen ? `（${gen}）` : '');
  const lines = [`${em} ${titleParts}`];

  const rs = resortsOf(l).map(rsLabel);
  const loc = [l.city || l.area || '', rs.length ? rs.slice(0, 3).join('、') : ''].filter(Boolean).join('｜');
  if (loc) lines.push(`📍 ${loc}`);

  if (hasNum(l.price)) {
    const wk = hasNum(l.price_weekend) && Number(l.price_weekend) !== Number(l.price)
      ? L(`（周末 ${money(l, l.price_weekend)}/天）`, ` (weekends ${money(l, l.price_weekend)}/day)`) : '';
    lines.push(`💰 ${money(l, l.price)}${L('/天', '/day')}${wk}`);
  } else {
    lines.push(`💰 ${L('价格私聊', 'Price to discuss')}`);
  }

  const days = shareItemDays(l);
  if (days.length) {
    const show = days.slice(0, 5).map(d => `${md(d)} ${wd(d)}`).join('、');
    const more = days.length > 5 ? L(` 等 ${days.length} 天`, ` (+${days.length - 5} more)`) : '';
    lines.push(`📅 ${L('可租日期：', 'Open days: ')}${show}${more}`);
  }

  if (l.notes) lines.push(`💬 ${l.notes.trim().slice(0, 80)}`);
  lines.push(L('👇 点这里看最新档期和预约：', '👇 Check live dates & request here:'));
  lines.push(url);
  return { text: lines.join('\n'), url, days, spec, gen, rs };
}

function buildListShareText(items){
  const url = shareListUrl();
  const w = getWhere(), when = typeof curWhen === 'function' ? curWhen() : null;
  const place = w ? L(`${cityName(w)} 附近`, `Near ${cityName(w)}`) : L('附近', 'Nearby');
  const lines = [`❄️ BeforeItMelts · ${place}${L(`可租雪具（${items.length} 件）`, ` gear to rent (${items.length})`)}`];
  if (when) lines.push(`📅 ${W.text(when)}`);

  const counts = {};
  for (const it of items) { const k = gKey(it.pass_brand); counts[k] = (counts[k] || 0) + 1; }
  const summary = GEAR_KEYS.filter(k => counts[k]).map(k => `${gearName(k)} ${counts[k]}${L('件', '')}`).join('｜');
  if (summary) lines.push(`🎿 ${summary}`);

  const preview = items.slice(0, 3).map(it => {
    const p = hasNum(it.price) ? ` ${money(it, it.price)}/天` : '';
    const sp = typeof specBadgeText === 'function' ? specBadgeText(it) : '';
    return `· ${itemName(it)}${sp ? ` (${sp})` : ''}${p}`;
  });
  if (preview.length) lines.push(...preview);

  lines.push(L('👇 点这里直接看档期和预约：', '👇 See open dates & book here:'));
  lines.push(url);
  return { text: lines.join('\n'), url, place, when, summary };
}

function drawShareCardCanvas({ kind, tag, title, subtitle, price, pills, note, footerUrl }){
  const Wc = 760, Hc = 440;
  const c = document.createElement('canvas');
  c.width = Wc; c.height = Hc;
  const ctx = c.getContext('2d');
  const frost = document.documentElement.dataset.theme === 'frost';

  // Background（绿橙主题：只用墨绿、橙色、奶白，Ian 2026-12-14）
  const pal = {
    snowboard: { band: frost ? '#0E2E52' : '#1E4D3A', accent: '#E85D2A', soft: '#FFE6C7' },
    ski:       { band: frost ? '#123A66' : '#1E4D3A', accent: frost ? '#2D6A9F' : '#E85D2A', soft: frost ? '#E3F0FA' : '#FFE6C7' },
    pants:     { band: frost ? '#24305A' : '#1E4D3A', accent: frost ? '#7B56A8' : '#E85D2A', soft: frost ? '#EFE8FA' : '#FFE6C7' },
    goggles:   { band: frost ? '#144452' : '#1E4D3A', accent: frost ? '#1F8A96' : '#E85D2A', soft: frost ? '#DFF4F6' : '#FFE6C7' },
    other:     { band: frost ? '#3B2F4A' : '#1E4D3A', accent: frost ? '#C2571A' : '#E85D2A', soft: frost ? '#FDEBD9' : '#FFE6C7' },
    list:      { band: frost ? '#0B2340' : '#1E4D3A', accent: '#E85D2A', soft: '#FFE6C7' },
  }[kind] || { band: '#1E4D3A', accent: '#E85D2A', soft: '#FFE6C7' };

  const rrect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };

  ctx.fillStyle = frost ? '#F5F8FC' : '#FFFDF8';
  rrect(0, 0, Wc, Hc, 28); ctx.fill();

  // Top mountain sky band
  ctx.save();
  rrect(0, 0, Wc, Hc, 28); ctx.clip();
  ctx.fillStyle = pal.band;
  ctx.fillRect(0, 0, Wc, 136);

  // Stylized snow peaks
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.moveTo(0, 136); ctx.lineTo(130, 56); ctx.lineTo(250, 136); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(190, 136); ctx.lineTo(360, 42); ctx.lineTo(540, 136); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(470, 136); ctx.lineTo(630, 62); ctx.lineTo(760, 136); ctx.closePath(); ctx.fill();

  // Brand header
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('BeforeItMelts · ' + L('雪友闲置互租', 'Rider-to-rider gear'), 34, 48);

  if (tag) {
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(tag).width + 28;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rrect(Wc - tw - 34, 24, tw, 34, 17); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(tag, Wc - tw - 20, 47);
  }

  // Title inside band bottom
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(title.slice(0, 26), 34, 108);

  // Price badge on right
  if (price) {
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    const pw = ctx.measureText(price).width + 32;
    ctx.fillStyle = pal.accent;
    rrect(Wc - pw - 34, 72, pw, 48, 14); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(price, Wc - pw - 18, 105);
  }

  // Subtitle / location
  let y = 178;
  if (subtitle) {
    ctx.fillStyle = '#3A4A44';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle.slice(0, 40), 34, y);
    y += 40;
  }

  // Date / spec pills
  if (pills && pills.length) {
    let x = 34;
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    for (const p of pills.slice(0, 6)) {
      const w = ctx.measureText(p).width + 26;
      if (x + w > Wc - 34) { x = 34; y += 44; }
      ctx.fillStyle = pal.soft;
      rrect(x, y - 26, w, 36, 10); ctx.fill();
      ctx.fillStyle = pal.band;
      ctx.fillText(p, x + 13, y - 2);
      x += w + 10;
    }
    y += 38;
  }

  // Note line
  if (note) {
    ctx.fillStyle = '#5D6B65';
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(note.slice(0, 42) + (note.length > 42 ? '…' : ''), 34, Math.min(y + 8, 350));
  }

  // Footer strip
  ctx.strokeStyle = 'rgba(20,40,34,0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(34, 376); ctx.lineTo(Wc - 34, 376); ctx.stroke();

  ctx.fillStyle = '#6C7A74';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(footerUrl.replace(/^https?:\/\//, '').slice(0, 56), 34, 412);

  ctx.fillStyle = pal.accent;
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  const cta = L('点链接看档期 →', 'Open link →');
  ctx.fillText(cta, Wc - ctx.measureText(cta).width - 34, 412);
  ctx.restore();

  // Outer crisp border
  ctx.strokeStyle = 'rgba(20,40,34,0.14)';
  ctx.lineWidth = 3;
  rrect(1.5, 1.5, Wc - 3, Hc - 3, 27); ctx.stroke();
  return c;
}

function openShareDialog({ title, kind, cardData, text, url }){
  const canvas = drawShareCardCanvas({ kind, ...cardData, footerUrl: url });
  const dataUrl = canvas.toDataURL('image/png');
  const canNative = typeof navigator.share === 'function';
  const body = `
    <div class="sh-card-wrap">
      <img class="sh-card-img" src="${dataUrl}" alt="${esc(title)}">
      <p class="hint ta-c mt-1">${L('手机上可长按卡片存图发群，或直接点下面复制群文案', 'Long-press the card to save, or copy the group message below')}</p>
    </div>
    <div class="field mt-3">
      <label for="shText">${L('微信群文案（可按需微调，末尾自带直达链接）', 'Group message (editable, includes direct link)')}</label>
      <textarea id="shText" class="sh-ta" rows="6">${esc(text)}</textarea>
    </div>`;
  const foot = `
    <button type="button" class="btn sm" id="shSave">${L('存卡片图', 'Save card')}</button>
    ${canNative ? `<button type="button" class="btn sm" id="shSys">${L('系统分享', 'Share…')}</button>` : ''}
    <button type="button" class="btn or" id="shCopy">${L('复制群文案', 'Copy text')}</button>`;
  const { el } = openDialog({ title: L('分享到群', 'Share to group'), body, foot, cls: 'shd' });
  if (kind && kind !== 'list') el.dataset.g = kind;

  $('#shCopy', el).onclick = async () => {
    const val = $('#shText', el).value.trim();
    await copy(val);
    toast(L('已复制群文案，直接去微信群粘贴吧', 'Copied! Paste it into your group chat'));
  };
  $('#shSave', el).onclick = () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `beforeitmelts-${kind || 'share'}.png`;
    a.click();
    toast(L('已保存分享卡片图', 'Card image saved'));
  };
  const sys = $('#shSys', el);
  if (sys) sys.onclick = async () => {
    const val = $('#shText', el).value.trim();
    try { await navigator.share({ title, text: val, url }); } catch {}
  };
}

function shareItem(l){
  if (!l) return;
  const info = buildItemShareText(l);
  const price = hasNum(l.price) ? `${money(l, l.price)}${L('/天', '/day')}` : L('价格私聊', 'Ask');
  const subtitle = [l.city || l.area || '', info.rs.slice(0, 2).join(' · ')].filter(Boolean).join(' ｜ ');
  const pills = info.days.length
    ? info.days.slice(0, 5).map(d => `${md(d)} ${wd(d)}`)
    : [L('点链接看实时档期', 'Open link for dates')];
  openShareDialog({
    title: itemName(l),
    kind: gKey(l.pass_brand),
    cardData: {
      tag: [info.spec, info.gen].filter(Boolean).join(' · ') || gearName(gKey(l.pass_brand)),
      title: itemName(l),
      subtitle,
      price,
      pills,
      note: l.notes || '',
    },
    text: info.text,
    url: info.url,
  });
}

function shareCurrentList(items){
  const list = Array.isArray(items) ? items : [];
  const info = buildListShareText(list);
  const pills = [];
  if (info.when) pills.push(W.text(info.when));
  if (info.summary) pills.push(...info.summary.split('｜').slice(0, 4));
  openShareDialog({
    title: `${info.place}${L('可租雪具', ' gear')}`,
    kind: 'list',
    cardData: {
      tag: L(`${list.length} 件可租`, `${list.length} open`),
      title: `${info.place}${L('可租雪具', ' gear')}`,
      subtitle: L('点进链接直接看每件雪具的档期和规格', 'Open the link to check specs & open dates'),
      price: '',
      pills,
      note: '',
    },
    text: info.text,
    url: info.url,
  });
}
/* ===== end §share ===== */
