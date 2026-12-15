/* ===== §11 Profile ===== */
/* ================= 我的资料 ================= */
function shrinkImage(file){
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
      const m = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, S, S);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', .85)); };   // 重新画一遍，照片里的位置信息也就没了
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('头像图片有问题，换一张试试')); };
    img.src = url; });
}
const tomorrowStr = () => { const t = new Date(); return ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)); };
const PENCIL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20z"/></svg>`;
const LEVELS = [['newbie', '萌新', 'Newbie'], ['sideslip', '推坡选手', 'Side-slipper'], ['leaf', '落叶飘大师', 'Falling-leaf master'], ['torpedo', '鱼雷', 'Torpedo'], ['yeet', '创飞你', 'Coming through!'], ['pro', '大神', 'Legend'], ['other', '其他', 'Other']];
const levelLabel = v => { const x = LEVELS.find(l => l[0] === v); return x ? L(x[1], x[2]) : ''; };
const rideLabel = r => ({ snowboard:L('单板', 'Snowboard'), ski:L('双板', 'Ski'), both:L('单板 + 双板', 'Snowboard + ski') })[r] || '';
// 从底部弹出来的面板
function closeSheet(){ document.querySelectorAll('.sheet-bg').forEach(x => x.remove()); document.body.style.overflow = ''; }
function openSheet(title, sub, inner){
  closeSheet();
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><button class="sheet-x" aria-label="${L('关闭', 'Close')}">✕</button>
    <h2>${esc(title)}</h2>${sub ? `<p class="mt-1 mb-0 hint">${sub}</p>` : ''}${inner}</div>`;
  bg.onclick = e => { if (e.target === bg) closeSheet(); };
  $('.sheet-x', bg).onclick = closeSheet;
  document.body.appendChild(bg); document.body.style.overflow = 'hidden';
  return $('.sheet', bg);
}
const optHTML = (attr, val, label, on) => `<button type="button" class="opt ${on ? 'on' : ''}" ${attr}="${val}"><span>${label}</span><i></i></button>`;

async function viewMe(){
  setDock(3);
  const app = $('#app');
  app.innerHTML = band(`<a class="back" href="#/find">‹ ${L('找雪具', 'Find gear')}</a><h1>${L('我的', 'Me')}</h1>`)   /* 没有底部导航了：从「我的」回找雪具 */ + `${demoNote()}
    <section class="pcard">${RIDGE}
      <div class="pc-row"><div class="pc-av"><div class="pf-av" id="pfAv"></div><button type="button" class="pc-edit" data-edit aria-label="${L('编辑资料', 'Edit profile')}">${PENCIL}</button></div>
        <div class="min0"><div class="pc-name" id="pcName"></div><div class="pc-chips" id="pcChips"></div></div></div>
      <button type="button" class="linkbtn pc-link" data-edit>${L('编辑资料', 'Edit profile')}</button>
    </section>
    <a class="pf-rent rise" href="#/rentals" data-dir="fwd"><span class="pf-rent-ic" aria-hidden="true">${DOCK_ICON.rent}</span><span class="pf-rent-tx"><b>${L('我的租赁', 'My rentals')}</b><small>${w2DotText()}</small></span><i class="me-dot pf-rent-dot" ${pendN ? '' : 'hidden'}></i><span class="pf-rent-go" aria-hidden="true">›</span></a>

    <section class="ms sm2"><div class="ms-h"><h2>${L('有货提醒我', 'Gear alerts')}</h2><span id="alCnt"></span></div>
      <p class="hint">${L('想要的那天还没有？设个提醒，有人挂出来就告诉你。', 'Nothing on the day you want? Set an alert and we tell you when one opens up.')}</p>
      <div id="alList">${skelCards(1)}</div><button class="btn sm mt-2" id="alNew">${L('新提醒', 'New alert')}</button></section>

    <section class="ms sm2" ${AI_ON ? '' : 'hidden'}><div class="ms-h"><h2>${L('AI 助手', 'AI assistant')}</h2></div>
      <p class="hint">${L('让你自己的 AI 助手（ChatGPT、Claude）替你查雪具、设提醒、发预约、看状态。同意别人的预约，仍然只能你本人点。', 'Let your own AI assistant (ChatGPT, Claude) look for gear, keep your alerts, send booking requests and check where things stand. Saying yes to a request stays your own tap.')}</p>
      <div id="keyBox"></div></section>

    <div class="rows">
      <label class="rowi sw"><span class="ri-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg></span><span class="grow"><b>${L('邮件通知', 'Email notifications')}</b><small>${L('有人想约你的雪具、对方同意了你、提醒的东西出现时发给你。', 'When someone asks for your gear, when your request is accepted, or when something fits your alert.')} ${esc(session.email || '')}</small></span>
        <input type="checkbox" id="pfMail" ${profile.email_on === false ? '' : 'checked'}><i></i></label>
      <label class="rowi sw"><span class="ri-ic" aria-hidden="true">${SNOWFLAKE}</span><span class="grow"><b>${L('Frost 主题', 'Frost theme')}</b><small>${L('冰蓝色的配色，换个心情', 'An icy blue look')}</small></span>
        <input type="checkbox" id="pfFrost" ${document.documentElement.dataset.theme === 'frost' ? 'checked' : ''}><i></i></label>
      <div class="rowi"><span class="ri-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5"/></svg></span><b class="grow">${L('语言', 'Language')}</b><button class="btn sm" data-lang>${L('English', '中文')}</button></div>
      <div class="rowi"><span class="ri-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg></span><b class="grow">${L('再看一遍介绍', 'Show the intro again')}</b><button class="btn sm" id="introAgain">${L('打开', 'Open')}</button></div>
    </div>
    <p class="me-foot"><a href="#/privacy">${L('隐私政策和免责声明', 'Privacy policy and disclaimer')}</a></p>
    <p class="mt-3 me-foot"><button class="linkbtn" id="pfOut">${L('退出登录', 'Sign out')}</button></p>`;
  bindTop(); if (session) refreshDot(true); w2BackLink('find');
  $('.pf-rent').addEventListener('click', () => { if (w2Own) rSide = 'o'; else if (w2Rep) rSide = 'r'; });   // 有人等你回复 → 我借出的；对方回复了你 → 我租的
  $('#pfFrost').onchange = e => setTheme(e.target.checked);   // Frost 主题（以前是顶栏的雪花按钮）   // 「我的租赁」入口上的「几个预约等你回复」

  let painted = false;
  const paintCard = () => {
    if (painted) replay($('.pcard'), 'settle'); painted = true;
    $('#pfAv').innerHTML = profile.avatar ? `<img src="${esc(profile.avatar)}" alt="">` : esc(initial());
    $('#pcName').textContent = displayName();
    $('#pcChips').innerHTML = (profile.ride ? `<span class="chip">${rideLabel(profile.ride)}</span>` : '') + (profile.level ? `<span class="chip">${levelLabel(profile.level)}</span>` : '') + (profile.base ? `<span class="chip">${esc(profile.base)}</span>` : '') + (!profile.ride ? `<button type="button" class="chip add" data-edit2>${L('选单板 / 双板', 'Snowboard or ski?')}</button>` : '');
    const c2 = $('[data-edit2]'); if (c2) c2.onclick = () => editProfile();
    const days = n => L(' 天', n === 1 ? ' day' : ' days');
    const mb = $('#meBtn'); if (mb) mb.innerHTML = avatarHTML();
  };
  $('#pfMail').onchange = async e => { const on = e.target.checked;
    try { await api.setEmailOn(on); setProfile({ ...profile, email_on:on }); toast(on ? L('邮件通知已打开', 'Email notifications on') : L('邮件通知已关闭', 'Email notifications off')); }
    catch (ex) { e.target.checked = !on; toast(emsg(ex.message)); } };
  $('#pfOut').onclick = signOut;

  // ---- 编辑资料 ----
  const editProfile = (e) => { const avFirst = !!(e && e.currentTarget && e.currentTarget.classList && e.currentTarget.classList.contains('pc-edit'));   // 资料卡上头像的铅笔 → 打开时直接展开选头像
    let avatar = profile.avatar || '', ski = profile.ride === 'ski' || profile.ride === 'both', sb = profile.ride === 'snowboard' || profile.ride === 'both', level = profile.level || '';
    const sh = dialogSheet(L('编辑资料', 'Edit profile'), '', `
      <div class="ed-top"><div class="ed-av"><div class="pf-av" id="edAv"></div><button type="button" class="pc-edit ed-pen" id="edAvBtn" aria-expanded="false" aria-controls="edAvp" aria-label="${L('换头像', 'Change picture')}">${PENCIL}</button></div>
        <div class="grow"><div class="m-0 field"><label for="pfName">${L('你的名字', 'Your name')}</label><input type="text" id="pfName" maxlength="30" value="${esc(displayName())}"></div></div></div>
      <div class="fold ed-avp" id="edAvp"><div class="fold-in">${avatarPickHTML(avatar, initial())}</div></div>
      <div class="field"><label>${L('你滑什么？', 'What do you ride?')}</label><div class="opts">${optHTML('data-r', 'snowboard', L('单板', 'Snowboard'), sb)}${optHTML('data-r', 'ski', L('双板', 'Ski'), ski)}</div><span class="hint">${L('两个都滑就都选。', 'Pick both if both are true.')}</span></div>
      <div class="field"><label>${L('段位（选填）', 'Rank (optional)')}</label><div class="chips">${LEVELS.map(x => `<button type="button" class="pill ${level===x[0]?'on':''}" data-lv="${x[0]}">${L(x[1], x[2])}</button>`).join('')}</div></div>
      ${placeField({ id:'pfBase', value: profile.base || '' })}
        <span class="hint">${L('只有你自己能看到。发布雪具时会帮你填好交接地点。', 'Only you can see it. It fills in the handoff place when you post gear.')}</span></div>
      <button class="btn or block" id="pfSave" data-foot hidden>${L('保存', 'Save')}</button><div class="err" id="pfErr"></div>`);
    const nameEl = $('#pfName', sh), baseEl = $('#pfBase', sh), saveBtn = $('#pfSave', sh), err = $('#pfErr', sh);
    const rideVal = () => ski && sb ? 'both' : ski ? 'ski' : sb ? 'snowboard' : '';
    const paint = () => { $('#edAv', sh).innerHTML = avatar ? `<img src="${esc(avatar)}" alt="">` : esc(([...(nameEl.value.trim() || displayName())][0] || '?').toUpperCase());
      sh.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', b.dataset.r === 'ski' ? ski : sb));
      saveBtn.hidden = nameEl.value.trim() === displayName() && rideVal() === (profile.ride || '') && level === (profile.level || '') && baseEl.value.trim() === (profile.base || '');
      sh.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('on', b.dataset.lv === level)); };
    const avp = $('#edAvp', sh), avBtn = $('#edAvBtn', sh);   // 铅笔：展开 / 收起选头像
    const setAvp = on => { avp.classList.toggle('open', on); avBtn.setAttribute('aria-expanded', String(on)); avBtn.classList.toggle('on', on); };
    avBtn.onclick = () => setAvp(!avp.classList.contains('open')); $('#edAv', sh).onclick = () => setAvp(true); if (avFirst) setAvp(true);
    paint(); nameEl.oninput = () => { paint(); pick.initial(([...(nameEl.value.trim() || displayName())][0] || '?').toUpperCase()); }; baseEl.oninput = paint;
    sh.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (b.dataset.r === 'ski') ski = !ski; else sb = !sb; paint(); });
    sh.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { level = level === b.dataset.lv ? '' : b.dataset.lv; paint(); });
    // 头像换了直接存，不用再点保存
    const saveAvatar = async () => { err.textContent = '';
      try { await api.saveProfile(displayName(), avatar, profile.ride || '', profile.base || ''); setProfile({ ...profile, name:displayName(), avatar }); toast(L('头像已更新', 'Picture updated')); }
      catch (ex) { err.textContent = emsg(ex.message); } paintCard(); paint(); };
    const pick = bindAvatarPick(sh, (v, ex, from) => { if (ex) return err.textContent = emsg(ex.message); avatar = v; avMorph(from, $('#edAv', sh), () => paint()); saveAvatar(); setTimeout(() => setAvp(false), 350); });   // §avatars；选好就收起
    saveBtn.onclick = async () => { const name = nameEl.value.trim();
      if (!name) return err.textContent = L('名字不能空着', 'Name cannot be empty');
      try { await api.saveProfile(name, avatar, rideVal(), baseEl.value.trim()); if (level !== (profile.level || '')) await api.setLevel(level); setProfile({ ...profile, name, avatar, ride:rideVal(), base:baseEl.value.trim(), level }); toast(L('已保存', 'Saved')); paintCard(); closeSheet(); }
      catch (ex) { err.textContent = emsg(ex.message); } };
  };
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = editProfile);
  paintCard();

  // ---- 提醒 ----
  const drawAlerts = async () => { let as = []; try { as = await api.myAlerts(); } catch {}
    $('#alCnt').textContent = L(`${as.length} 个提醒`, `${as.length} ${as.length === 1 ? 'alert' : 'alerts'}`);
    $('#alList').innerHTML = as.length ? `<div class="wcard">${as.map(a => { const w = w2AlertWhere(a), go = w2AlertHref(a, w); return `<div class="bkrow rise">${gIcon(a.pass_product)}<${go ? `a class="mid w2-al-go" href="${esc(go)}" data-dir="fwd"` : 'div class="mid"'}><span class="dt2">${mdy(a.day)}</span><b>${esc(gearName(a.pass_product) || a.pass_product || '')}</b>${a.gender ? ` <span class="badge gd">${GEN(a.gender)}</span>` : ''}${(x => (x.size ? ` <span class="badge gd sz">${esc(sizeText(x.size, a.pass_product))}</span>` : '') + (x.rest ? `<small>${esc(x.rest)}</small>` : ''))(alertSizeOf(a.intro))}${a.notified ? ` <span class="badge g">${L('已通知', 'Sent')}</span>` : ''}${w ? `<small>${esc(L(`${w.label || w.q} 附近`, `Near ${w.label || w.q}`))}</small>` : ''}</${go ? 'a' : 'div'}><button class="linkbtn" data-al="${esc(a.id)}">${L('删除', 'Remove')}</button></div>`; }).join('')}</div>` : '';
    $('#alList').querySelectorAll('[data-al]').forEach(b => b.onclick = async () => { try { await api.deleteAlert(b.dataset.al); const row = b.closest('.bkrow'); row.classList.add('leaving'); setTimeout(drawAlerts, durMs('--dur-quick')); } catch (ex) { toast(emsg(ex.message)); } }); };
  $('#alNew').onclick = () => alertSheet(drawAlerts);
  drawAlerts();

  // ---- AI 助手密钥 ----
  const showKey = key => { const sh = dialogSheet(L('你的小暗号', 'Your passphrase'), L('只显示这一次。换了新暗号，旧的就不认了。', 'Shown only this once. A new passphrase replaces the old one right away.'), `
      <div class="keybox">${esc(key)}</div>
      <p class="m-0 mb-3 hint">${L('它只认你一个人，自己留着用就好。', 'It is yours alone, so keep it to yourself.')}</p>
      <button class="btn or block" id="keyCopy">${L('复制给助手的话', 'Copy a note for your assistant')}</button>`);
    $('#keyCopy', sh).onclick = () => copy(L(`这是我在 BeforeItMelts（https://beforeitmelts.fyi）的小暗号：${key}\n请用它帮我查哪天有雪具、管理我的提醒、发预约、看预约状态。`, `Here is my passphrase for BeforeItMelts (https://beforeitmelts.fyi): ${key}\nPlease use it to look up open gear, manage my alerts, send booking requests and check their status for me.`)); };
  const drawKey = async () => { let k = null; try { k = await api.myKey(); } catch {}
    const box = $('#keyBox');
    box.innerHTML = k ? `<div class="wcard"><b>${esc(k.prefix)}… · ${k.active ? L('开着', 'On') : L('已停用', 'Off')}</b>
        <div class="klinks"><button class="linkbtn" id="keyNew">${L('换一个小暗号', 'New passphrase')}</button><button class="linkbtn ${k.active ? 'red' : ''}" id="keyToggle">${k.active ? L('停用', 'Switch off') : L('重新启用', 'Switch on')}</button></div></div>`
      : `<button class="softbtn" id="keyNew">${L('生成小暗号', 'Get a passphrase')}</button>`;
    const t = $('#keyToggle'); if (t) t.onclick = async () => { try { await api.setKeyOn(!k.active); drawKey(); } catch (ex) { toast(emsg(ex.message)); } };
    $('#keyNew').onclick = async () => { try { const key = await api.createKey(); await drawKey(); showKey(key); } catch (ex) { toast(emsg(ex.message)); } }; };
  if (AI_ON) drawKey();

  $('#introAgain').onclick = () => openIntro({ again:true });   // §intro（Dev C）
  paintCard();
}

/* ===== §avatars (puppy) ===== 头像三种来源：上传照片、名字首字、一个画好的小图标（存成 data:image/svg+xml，save_profile 本来就收）。介绍和「编辑资料」共用 */
const AVATARS = (() => {
  const K = '#1B1D24', W = '#FFF', C = '#FAF0DA';
  // 底色：浅色粉彩（夜里的两张用深蓝）
  const MINT = '#CDEFE0', PEACH = '#FFE0CC', BUTTER = '#FFF0B8', SKY = '#D3EAF8', LILAC = '#E4DCF7', ROSE = '#FBD7DF', NIGHT = '#232C5E';
  // N = 归一化（build.cjs 量出来的）：[dx, dy, 缩放]，主体约占圆的七成、离边至少 8%、按视觉重心居中
  const N = {snowman:[0.1,-4.1,1.31],penguin:[0.3,-5.2,1.26],goggle:[0.3,0.8,1.09],fox:[0.2,-5.8,1.02],bunnyboard:[0.9,-1.1,0.93],pow:[-0.7,-0.7,0.99],beanie:[0.3,-1.4,1.19],cocoa:[-2.1,-6.8,0.89],flake:[0.3,0.3,1.3],peak:[0.3,-10.2,1.1],sled:[-2.4,-5.6,0.98],gondola:[0.2,0.3,0.87],globe:[0.3,0.4,1.12],warmer:[0.3,-2.9,1.14],moonski:[5.8,-3.8,0.93],bunny:[0.2,0.2,1.03],bear:[0.3,-3.6,1.18],honey:[0.3,-0.8,1.16],duck:[0.3,-2.8,1.12],shiba:[0.3,-1.6,1.08],capy:[0.2,-5,1.05],octo:[-0.5,-6.3,0.96],kitty:[0.3,-1.4,1.12],loafcat:[0.3,-5.4,1.1],tabby:[-1.2,-8.5,0.96],hamster:[0.3,-1.1,1.17],sparkham:[-1.3,-3.3,1.12],turtle:[3.9,-10.3,1.02],bubbleturtle:[-0.3,-0.4,0.82],croissantcat:[0.2,-2,0.93],polarcub:[-0.4,-6.7,1.01],croissant:[0.2,2.3,0.93],onigiri:[0.3,-2.4,1.12],egg:[-2.4,2.6,1.33],boba:[-0.4,-1.4,0.92],dumpling:[0,-4.6,0.86],tanghulu:[-0.6,2.9,1.07],ramen:[0.1,-0.6,1.03],hotpot:[0.3,-4.2,1.03],mochi:[0.3,-6.7,1.14],avo:[0.3,-2.4,1.09],flan:[0.3,-14.9,1.2],ghost:[-0.1,-1.7,1.09],chat:[0.5,5.6,1.03],bot:[0.3,0,1.04],robopup:[0.7,-1.8,0.98],luckycat:[-0.6,-2.5,1.04],rocket:[0.3,3.5,1.2],torpedo:[2.6,-1.8,1.03],watch:[0.2,0.3,0.98],camera:[0.6,-4.6,1.21],plane:[-4.6,0.1,0.84],bean:[0.3,0.3,1.14],cloud:[4.3,-1.5,1.11]};
  const svg = (k, bg, body) => { const n = N[k] || [0, 0, 1];
    return 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${bg}"/><g transform="translate(${48 + n[0]} ${48 + n[1]}) scale(${n[2]}) translate(-48 -48)">${body}</g></svg>`); };
  const rot = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
  const st = (ink, w = 3) => `stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  // 统一的脸：两只椭圆眼（深色 + 小白高光）、小嘴、可选粉腮。x,y = 两眼中点；e: d 睁眼 / c 闭眼（睡）；m: s 笑 / o 小圆 / w 猫嘴 :3 / '' 无；g = 半眼距
  const face = (x, y, e = 'd', m = 's', c = true, g = 8, ink = K) => {
    const eye = ex => e === 'c' ? `<path d="M${ex - 3.4} ${y - .5}q3.4 3.8 6.8 0" ${st(ink, 2.6)}/>`
      : `<ellipse cx="${ex}" cy="${y}" rx="2.7" ry="3.5" fill="${ink}"/><circle cx="${ex - .9}" cy="${y - 1.4}" r="1.05" fill="${W}"/>`;
    const mouth = { s: `<path d="M${x - 3.6} ${y + 6}q3.6 3.6 7.2 0" ${st(ink, 2.4)}/>`, o: `<ellipse cx="${x}" cy="${y + 7}" rx="2.2" ry="2.6" fill="${ink}"/>`,
      w: `<path d="M${x - 4.4} ${y + 5.6}q2.2 3.2 4.4 0q2.2 3.2 4.4 0" ${st(ink, 2.2)}/>` }[m] || '';
    return eye(x - g) + eye(x + g) + mouth + (c ? `<ellipse cx="${x - g - 4.6}" cy="${y + 5}" rx="3.6" ry="2.3" fill="#FF8FA3" opacity=".7"/><ellipse cx="${x + g + 4.6}" cy="${y + 5}" rx="3.6" ry="2.3" fill="#FF8FA3" opacity=".7"/>` : '');
  };
  const A = (k, grp, zh, en, bg, body) => [k, grp, zh, en, svg(k, bg, body)];
  const steam = (x, y, ink = '#FFFFFF') => `<path d="M${x} ${y}q-4-4 0-8t0-8" ${st(ink, 2.6)}/>`;
  return [
    // ---- snow ----
    A('snowman', 'snow', '雪人小圆子', 'Snow Mochi', SKY, `<circle cx="48" cy="48" r="24" fill="${W}"/><path d="M58 32a24 24 0 0 1-6 39 26 26 0 0 0 6-39z" fill="#C3DCF0"/><path d="M48 50l12 3-12 3z" fill="#FF8A1F"/><rect x="26" y="64" width="44" height="11" rx="5.5" fill="#E04E40"/><rect x="56" y="68" width="9" height="13" rx="3" fill="#B83A2E"/>${face(48, 44, 'd', '', true, 8)}`),
    A('penguin', 'snow', '滚雪球企鹅', 'Pebble Waddle', MINT, `<ellipse cx="48" cy="52" rx="24" ry="28" fill="#23305E"/><path d="M25 50q-8 8-4 16M71 50q8 8 4 16" ${st('#23305E', 6)}/><path d="M48 32c-12-4-19 6-15 14 2 6 6 8 4 14q-2 12 11 16 13-4 11-16c-2-6 2-8 4-14 4-8-3-18-15-14z" fill="${C}"/>${face(48, 44, 'd', '', true, 7)}<path d="M44 49h8l-4 5z" fill="#FFB020"/>`),
    A('goggle', 'snow', '雪镜星星眼', 'Goggle Spark', SKY, `<rect x="10" y="43" width="76" height="9" rx="4" fill="#23305E"/><rect x="16" y="30" width="64" height="34" rx="17" fill="#FF7A1A"/><rect x="21" y="35" width="54" height="24" rx="12" fill="#FFC27A"/><path d="M28 54l12-15" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".7"/>${face(48, 46, 'd', '', false, 11)}<path d="M43 71q5 4 10 0" ${st(K, 2.4)}/>`),
    A('fox', 'snow', '小狐狸围巾', 'Slope Fox', MINT, `<path d="M22 20l18 14h16l18-14-2 32-24 18-24-18z" fill="#E2622A"/><path d="M22 20l18 14-8 8z" fill="#C24E1C"/><path d="M74 20l-18 14 8 8z" fill="#C24E1C"/><path d="M36 54l12 14 12-14q-12-6-24 0z" fill="${C}"/><ellipse cx="48" cy="58" rx="3.2" ry="2.6" fill="${K}"/>${face(48, 46, 'd', '', true, 9)}<rect x="22" y="70" width="52" height="12" rx="6" fill="#1F5B3F"/><rect x="58" y="74" width="8" height="12" rx="3" fill="#174731"/>`),
    A('bunnyboard', 'snow', '滑板雪兔', 'Snow Bunny Board', SKY, `<g transform="rotate(-8 48 50)"><g fill="${W}"><rect x="34" y="10" width="11" height="28" rx="5.5" transform="rotate(-12 39 34)"/><rect x="51" y="10" width="11" height="28" rx="5.5" transform="rotate(12 57 34)"/><circle cx="48" cy="46" r="17"/><ellipse cx="48" cy="64" rx="13" ry="10"/></g><rect x="37" y="15" width="5" height="18" rx="2.5" fill="#FFB3C1" transform="rotate(-12 39 34)"/><rect x="54" y="15" width="5" height="18" rx="2.5" fill="#FFB3C1" transform="rotate(12 57 34)"/>${face(48, 46, 'd', 's', true, 6)}<rect x="22" y="73" width="52" height="8" rx="4" fill="#FF7A1A"/></g><circle cx="20" cy="82" r="4" fill="${W}"/><circle cx="76" cy="80" r="3" fill="${W}"/><circle cx="14" cy="74" r="2.4" fill="${W}"/>`),
    A('pow', 'snow', '粉雪团子', 'Pow Puff', SKY, `<circle cx="48" cy="50" r="26" fill="${W}"/><path d="M66 32a26 26 0 0 1-30 42 26 26 0 0 0 30-42z" fill="#B9D5EE"/><g fill="${W}"><circle cx="18" cy="28" r="2.6"/><circle cx="80" cy="24" r="3"/><circle cx="82" cy="66" r="2.2"/><circle cx="14" cy="64" r="2"/></g><path d="M20 18v8M16 22h8M78 38v6M75 41h6" ${st(W, 2)}/>${face(48, 50, 'd', 's', true, 8)}`),
    A('beanie', 'snow', '绒球毛线帽', 'Pom-Pom Beanie', SKY, `<circle cx="48" cy="58" r="22" fill="#FFE2C6"/><path d="M24 52a24 24 0 0 1 48 0z" fill="#FF6B5B"/><rect x="22" y="46" width="52" height="11" rx="5.5" fill="#D9483A"/><path d="M30 48v7M38 48v7M46 48v7M54 48v7M62 48v7M70 48v7" stroke="#FF8B7E" stroke-width="2"/><circle cx="48" cy="22" r="8" fill="${C}"/>${face(48, 65, 'd', 's', true, 7)}`),
    A('cocoa', 'snow', '热可可棉花糖', 'Cocoa Cloud', BUTTER, `${steam(62, 26, '#C9A27E')}<rect x="24" y="46" width="44" height="34" rx="8" fill="#7A4A2E"/><path d="M68 54h4a8 8 0 0 1 0 16h-4" stroke="#7A4A2E" stroke-width="5" fill="none"/><rect x="24" y="68" width="44" height="12" rx="6" fill="#5E3820"/><circle cx="34" cy="46" r="9" fill="${W}"/><circle cx="62" cy="46" r="9" fill="${W}"/><circle cx="48" cy="42" r="11" fill="${W}"/>${face(46, 56, 'd', 's', false, 7, C)}`),
    A('flake', 'snow', '小雪花精灵', 'Flake Zip', LILAC, `<g fill="#7E8BEA">${rot(6, a => `<rect x="43" y="16" width="10" height="28" rx="5" transform="rotate(${a} 48 48)"/>`)}<circle cx="48" cy="48" r="17"/></g><circle cx="48" cy="48" r="12" fill="#A9B4FF"/>${face(48, 47, 'd', 's', true, 5)}`),
    A('peak', 'snow', '融化雪糕山', 'Melting Peak', SKY, `<path d="M14 78L48 24l34 54z" fill="#5CC9A7"/><path d="M48 24l34 54H56z" fill="#3FA889"/><path d="M37 42l11-18 11 18q-2 6-5 1-3 8-7 1-3 6-6 0-3 5-4-2z" fill="${W}"/>${face(48, 60, 'd', 's', true, 7)}`),
    A('sled', 'snow', '小雪橇', 'Zoom Sled', MINT, `<ellipse cx="50" cy="74" rx="34" ry="8" fill="${W}"/><path d="M12 40h12M8 50h12M14 60h8" ${st('#6FB9A8', 3)}/><g transform="rotate(-14 52 54)"><rect x="26" y="50" width="50" height="10" rx="5" fill="#D98B3A"/><path d="M76 60q10-2 8-14" ${st('#D98B3A', 7)}/><path d="M30 64h42" ${st('#8A5A2B', 3)}/></g><circle cx="52" cy="36" r="14" fill="#FFE2C6"/><path d="M38 34a14 14 0 0 1 28 0z" fill="#3A7BD5"/>${face(52, 39, 'd', 's', true, 5)}`),
    A('gondola', 'snow', '缆车里的我们', 'Gondola', SKY, `<path d="M16 22L80 12" ${st('#23305E', 3)}/><path d="M48 17v12" ${st('#23305E', 3)}/><rect x="24" y="28" width="48" height="50" rx="12" fill="#E8483A"/><rect x="24" y="64" width="48" height="14" rx="7" fill="#C23A2E"/><rect x="30" y="36" width="36" height="24" rx="6" fill="#FFF3D6"/><g fill="${K}"><ellipse cx="37" cy="45" rx="1.8" ry="2.4"/><ellipse cx="43" cy="45" rx="1.8" ry="2.4"/><ellipse cx="53" cy="45" rx="1.8" ry="2.4"/><ellipse cx="59" cy="45" rx="1.8" ry="2.4"/></g><path d="M37 51q3 3 6 0M53 51q3 3 6 0" ${st(K, 2)}/><g fill="${W}"><circle cx="16" cy="44" r="2.4"/><circle cx="82" cy="40" r="2.4"/><circle cx="80" cy="66" r="2"/><circle cx="14" cy="70" r="2"/></g>`),
    A('globe', 'snow', '雪花水晶球', 'Snow Globe', LILAC, `<circle cx="48" cy="40" r="26" fill="#EAF4FB"/><path d="M30 52l12-16 8 10 6-6 12 12a26 26 0 0 1-38 0z" fill="#8FB8DA"/><path d="M42 36l4 5h-8z" fill="${W}"/><path d="M60 38l-6 12h12z" fill="#2F7D5B"/><g fill="#9FB6D3"><circle cx="38" cy="24" r="1.8"/><circle cx="56" cy="22" r="1.8"/><circle cx="64" cy="30" r="1.6"/><circle cx="32" cy="34" r="1.6"/></g><path d="M34 22a18 18 0 0 1 10-6" ${st(W, 3)}/><path d="M26 64h44l-4 16H30z" fill="#C98B4F"/><rect x="26" y="74" width="44" height="6" rx="3" fill="#A86E38"/>${face(48, 67, 'd', '', true, 6)}`),
    A('warmer', 'snow', '暖宝宝', 'Hand Warmer', BUTTER, `<path d="M38 26q-4-5 0-10M48 26q-4-5 0-10M58 26q-4-5 0-10" ${st('#FF8A3C', 3)}/><rect x="22" y="32" width="52" height="46" rx="16" fill="#F0564A"/><path d="M22 60h52v2a16 16 0 0 1-16 16H38a16 16 0 0 1-16-16z" fill="#CF3E33"/><path d="M28 40q4-4 10-4" ${st('#FF8F85', 3)}/>${face(48, 54, 'd', 's', false, 8, K)}<ellipse cx="34" cy="60" rx="3.6" ry="2.3" fill="#FFC1B8"/><ellipse cx="62" cy="60" rx="3.6" ry="2.3" fill="#FFC1B8"/>`),
    A('moonski', 'snow', '戴雪镜的月亮', 'Moon Ski', NIGHT, `<mask id="cm"><rect width="96" height="96" fill="#FFF"/><circle cx="64" cy="34" r="24" fill="#000"/></mask><circle cx="44" cy="50" r="30" fill="#FFE08A" mask="url(#cm)"/><path d="M14 50a30 30 0 0 0 52 20 30 30 0 0 1-52-20z" fill="#F2C65A"/><rect x="14" y="42" width="44" height="7" rx="3.5" fill="#FF8A3C"/><rect x="20" y="35" width="30" height="20" rx="10" fill="#FF8A3C"/><rect x="23" y="38" width="24" height="14" rx="7" fill="#8FD0F5"/><path d="M27 49l7-8" stroke="${W}" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M31 62q4 3 8 0" ${st(K, 2.4)}/><ellipse cx="25" cy="59" rx="3.4" ry="2.2" fill="#FF8FA3" opacity=".7"/><g fill="#FFE08A"><path d="M76 22l1.8 3.8 3.8 1.8-3.8 1.8-1.8 3.8-1.8-3.8-3.8-1.8 3.8-1.8z"/><circle cx="82" cy="46" r="2"/><circle cx="70" cy="60" r="1.6"/></g>`),
    // ---- animals ----
    A('bunny', 'animals', '雪兔耳朵', 'Bunny Hop', ROSE, `<g fill="${W}"><rect x="31" y="10" width="13" height="38" rx="6.5" transform="rotate(-10 37 40)"/><rect x="52" y="10" width="13" height="38" rx="6.5" transform="rotate(12 59 40)"/><circle cx="48" cy="60" r="23"/></g><rect x="35" y="15" width="5" height="26" rx="2.5" fill="#FFB3C1" transform="rotate(-10 37 40)"/><rect x="56" y="15" width="5" height="26" rx="2.5" fill="#FFB3C1" transform="rotate(12 59 40)"/>${face(48, 60, 'd', '', true, 9)}<path d="M45 64h6l-3 3.5z" fill="#FF7A90"/><path d="M44 69q4 3 8 0" ${st(K, 2.4)}/>`),
    A('bear', 'animals', '松果小熊', 'Pine Cub', BUTTER, `<circle cx="28" cy="34" r="10" fill="#B8643A"/><circle cx="68" cy="34" r="10" fill="#B8643A"/><circle cx="48" cy="54" r="27" fill="#B8643A"/><path d="M26 40q22-24 46-4l-4 6q-18-12-38 2z" fill="#1F5B3F" transform="rotate(-8 48 34)"/><ellipse cx="48" cy="66" rx="12" ry="9" fill="#E8B98F"/><ellipse cx="48" cy="62" rx="4" ry="3" fill="${K}"/>${face(48, 54, 'd', '', true, 11)}<path d="M44 68q4 3 8 0" ${st(K, 2.4)}/>`),
    A('honey', 'animals', '蜂蜜小熊', 'Honey Bear', MINT, `<circle cx="28" cy="32" r="11" fill="#C98B4F"/><circle cx="68" cy="32" r="11" fill="#C98B4F"/><circle cx="28" cy="32" r="5" fill="#FFD873"/><circle cx="68" cy="32" r="5" fill="#FFD873"/><circle cx="48" cy="52" r="27" fill="#C98B4F"/><ellipse cx="48" cy="64" rx="13" ry="10" fill="#F0C995"/><ellipse cx="48" cy="60" rx="4" ry="3" fill="${K}"/>${face(48, 52, 'd', '', true, 11)}<path d="M44 66q4 3 8 0" ${st(K, 2.4)}/>`),
    A('duck', 'animals', '摇摆鸭鸭', 'Waddle Duck', SKY, `<path d="M46 24q-2-10 6-12-2 6 2 10" fill="#FFD93D"/><circle cx="48" cy="52" r="27" fill="#FFD93D"/><path d="M72 62a27 27 0 0 1-48 0z" fill="#F2C12E"/><ellipse cx="48" cy="60" rx="12" ry="6" fill="#FF7A59"/><path d="M39 60h18" ${st('#E05A3A', 2)}/>${face(48, 47, 'd', '', true, 10)}`),
    A('shiba', 'animals', '红颊柴犬', 'Toasty Shiba', MINT, `<path d="M22 40l4-24 16 14M74 40l-4-24-16 14" fill="#D98B4B"/><circle cx="48" cy="52" r="28" fill="#D98B4B"/><path d="M22 58q4 22 26 22 22 0 26-22-10 6-26 2-16 4-26-2z" fill="#FFF1DC"/><circle cx="38" cy="39" r="2" fill="${W}"/><circle cx="58" cy="39" r="2" fill="${W}"/><ellipse cx="48" cy="58" rx="4" ry="3" fill="${K}"/>${face(48, 48, 'd', '', true, 10)}<path d="M44 63q4 3 8 0" ${st(K, 2.4)}/>`),
    A('capy', 'animals', '发呆水豚', 'Chill Capy', BUTTER, `<circle cx="28" cy="36" r="6" fill="#6E4630"/><circle cx="68" cy="36" r="6" fill="#6E4630"/><rect x="18" y="34" width="60" height="50" rx="24" fill="#8A5A3C"/><rect x="30" y="60" width="36" height="20" rx="10" fill="#A97452"/><ellipse cx="42" cy="66" rx="2" ry="1.4" fill="${K}"/><ellipse cx="54" cy="66" rx="2" ry="1.4" fill="${K}"/><circle cx="48" cy="26" r="9" fill="#FF8A1F"/><path d="M48 17q4-6 9-4-4 4-9 4z" fill="#2F7D3B"/>${face(48, 50, 'd', '', false, 12)}`),
    A('octo', 'animals', '泡泡章鱼', 'Bloop Octo', SKY, `<path d="M22 58a26 28 0 0 1 52 0z" fill="#FF8FA3"/><path d="M24 58q-4 14 6 18M40 58q-2 18 8 20M56 58q2 18-8 20M72 58q4 14-6 18" ${st('#F06C86', 8)}/><circle cx="74" cy="22" r="3.4" fill="${W}"/><circle cx="81" cy="32" r="2.2" fill="${W}"/>${face(48, 46, 'd', 's', true, 9)}`),
    A('kitty', 'animals', '双板小猫', 'Twin-Tip Kitty', MINT, `<path d="M24 34l4-18 14 12h12l14-12 4 18v24a24 22 0 0 1-48 0z" fill="${C}"/><path d="M28 16l14 12h-10z" fill="#FFB3C1"/><path d="M68 16l-14 12h10z" fill="#FFB3C1"/><rect x="18" y="32" width="60" height="9" rx="4.5" fill="#FF6B5B"/><path d="M18 62h10M18 68l10-2M78 62h-10M78 68l-10-2" ${st(K, 2)}/>${face(48, 54, 'd', 'w', true, 9)}`),
    A('loafcat', 'animals', '吐司猫', 'Loaf Cat', PEACH, `<path d="M26 32l4-14 10 10M70 32l-4-14-10 10" fill="#F08A3C"/><path d="M16 56q0-30 32-30t32 30v14q0 10-10 10H26q-10 0-10-10z" fill="#F08A3C"/><path d="M16 66h64v4q0 10-10 10H26q-10 0-10-10z" fill="#D06A22"/><ellipse cx="38" cy="78" rx="7" ry="4" fill="#FFE6CF"/><ellipse cx="58" cy="78" rx="7" ry="4" fill="#FFE6CF"/><path d="M42 30v6M48 29v7M54 30v6" ${st('#D06A22', 3)}/>${face(48, 52, 'd', 'w', true, 10)}`),
    A('tabby', 'animals', '打盹橘猫', 'Nap Tabby', LILAC, `<ellipse cx="56" cy="60" rx="28" ry="18" fill="#F4A261"/><path d="M56 42q4 6 0 12M66 43q4 6 0 12M76 47q3 5 0 10" ${st('#D9823F', 3.5)}/><path d="M82 66q4 14-16 14H40" ${st('#D9823F', 7)}/><path d="M16 50l4-22 14 12zM44 50l-4-22-14 12z" fill="#F7B27A"/><path d="M20 34l2 10 7-4zM40 34l-2 10-7-4z" fill="#FFB3C1"/><circle cx="30" cy="58" r="17" fill="#F7B27A"/>${face(30, 58, 'c', 'w', true, 6.5)}<path d="M58 28h7l-7 7h7M68 20h5l-5 5h5" ${st('#7E6BC4', 2.4)}/>`),
    A('hamster', 'animals', '葵花籽仓鼠', 'Seed Hamster', MINT, `<circle cx="30" cy="28" r="9" fill="#E9B872"/><circle cx="66" cy="28" r="9" fill="#E9B872"/><circle cx="30" cy="28" r="4" fill="#FFB3C1"/><circle cx="66" cy="28" r="4" fill="#FFB3C1"/><circle cx="48" cy="52" r="27" fill="#F2C987"/><circle cx="25" cy="58" r="11" fill="#F2C987"/><circle cx="71" cy="58" r="11" fill="#F2C987"/><ellipse cx="48" cy="64" rx="18" ry="15" fill="#FFF1D6"/>${face(48, 46, 'd', '', true, 9)}<path d="M45 52h6l-3 3z" fill="#FF7A90"/><path d="M42 74q6-16 12 0q-6 8-12 0z" fill="#3B3B3B"/><path d="M48 64v14" stroke="${C}" stroke-width="2"/><circle cx="40" cy="70" r="4.5" fill="#F2C987"/><circle cx="56" cy="70" r="4.5" fill="#F2C987"/>`),
    A('sparkham', 'animals', '闪电小仓鼠', 'Spark Hamster', LILAC, `<circle cx="31" cy="30" r="7" fill="#F4C23C"/><circle cx="65" cy="30" r="7" fill="#F4C23C"/><circle cx="31" cy="30" r="3.4" fill="#FFB3C1"/><circle cx="65" cy="30" r="3.4" fill="#FFB3C1"/><path d="M47 14l-6 10h6l-4 8 10-11h-6l4-7z" fill="#FF8A1C"/><circle cx="48" cy="54" r="26" fill="#FFD95A"/><circle cx="25" cy="62" r="12" fill="#FFD95A"/><circle cx="71" cy="62" r="12" fill="#FFD95A"/><ellipse cx="48" cy="66" rx="17" ry="13" fill="#FFF6D6"/>${face(48, 49, 'd', '', false, 9)}<ellipse cx="29" cy="58" rx="4.4" ry="2.8" fill="#FFB59A"/><ellipse cx="67" cy="58" rx="4.4" ry="2.8" fill="#FFB59A"/><path d="M45 55h6l-3 3z" fill="#FF7A90"/><path d="M44 61q4 3 8 0" ${st(K, 2.2)}/><path d="M76 74V52" ${st('#9A8BC9', 3)}/><circle cx="76" cy="46" r="8" fill="#FF8A1C"/><path d="M78 40l-5 7h4l-3 5 6-7h-4l2-5z" fill="#FFF3C4"/><circle cx="70" cy="72" r="5" fill="#FFD95A"/>`),
    A('turtle', 'animals', '薄荷小龟', 'Mint Shell', BUTTER, `<ellipse cx="34" cy="72" rx="6" ry="5" fill="#8BCF8E"/><ellipse cx="62" cy="72" rx="6" ry="5" fill="#8BCF8E"/><path d="M78 62l7 2-6 3z" fill="#8BCF8E"/><path d="M24 66a28 26 0 0 1 56 0z" fill="#4F9E5E"/><path d="M38 46l8-5 8 5v8l-8 5-8-5zM26 60l6-6 6 3v9h-12zM66 57l6-3 6 6v6H66zM54 54l8 2v10H50z" fill="#8BCF8E"/><rect x="22" y="64" width="60" height="6" rx="3" fill="#3E8450"/><circle cx="18" cy="56" r="11" fill="#8BCF8E"/>${face(17, 55, 'd', 's', true, 4.5)}`),
    A('bubbleturtle', 'animals', '泡泡海龟', 'Bubble Turtle', BUTTER, `<g transform="rotate(-18 46 54)"><ellipse cx="24" cy="44" rx="13" ry="6" fill="#7FD8C9" transform="rotate(-35 24 44)"/><ellipse cx="68" cy="44" rx="13" ry="6" fill="#7FD8C9" transform="rotate(35 68 44)"/><ellipse cx="32" cy="76" rx="8" ry="5" fill="#7FD8C9" transform="rotate(35 32 76)"/><ellipse cx="60" cy="76" rx="8" ry="5" fill="#7FD8C9" transform="rotate(-35 60 76)"/><circle cx="46" cy="25" r="10" fill="#7FD8C9"/><ellipse cx="46" cy="56" rx="21" ry="24" fill="#5CC6B5"/><ellipse cx="46" cy="56" rx="17" ry="20" fill="#1F9E8F"/><path d="M46 46l7 4v8l-7 4-7-4v-8z" fill="#5CC6B5"/><path d="M33 46l4 4v8l-6 2M59 46l-4 4v8l6 2M38 70l8-4 8 4" ${st('#5CC6B5', 2.6)}/>${face(46, 25, 'd', 's', false, 4.5)}</g><g fill="none" stroke="#6FAEE0" stroke-width="2.6"><circle cx="72" cy="22" r="6"/><circle cx="83" cy="36" r="4"/><circle cx="78" cy="10" r="3"/></g>`),
    A('croissantcat', 'animals', '可颂猫', 'Croissant Cat', BUTTER, `<path d="M10 78Q10 62 22 58Q24 48 36 48Q48 38 60 48Q72 48 74 58Q86 62 86 78Q80 72 72 74Q60 78 48 78Q36 78 24 74Q16 72 10 78z" fill="#F2AE40"/><path d="M22 58Q28 66 24 74M36 48Q42 62 36 78M60 48Q54 62 60 78M74 58Q68 66 72 74" ${st('#B86E1E', 3.2)}/><path d="M28 34l2-20 14 10zM68 34l-2-20-14 10z" fill="#FBE3C0"/><path d="M31 18l1 10 7-4zM65 18l-1 10-7-4z" fill="#FFB3C1"/><circle cx="48" cy="40" r="18" fill="#FBE3C0"/>${face(48, 40, 'd', 'w', true, 7)}`),
    A('polarcub', 'animals', '雪堆里的北极熊', 'Polar Cub', SKY, `<circle cx="32" cy="30" r="8" fill="#FFFBF2"/><circle cx="64" cy="30" r="8" fill="#FFFBF2"/><circle cx="32" cy="30" r="3.6" fill="#E7D9C6"/><circle cx="64" cy="30" r="3.6" fill="#E7D9C6"/><circle cx="48" cy="50" r="22" fill="#FFFBF2"/><ellipse cx="48" cy="58" rx="9" ry="7" fill="#EFE4D3"/><ellipse cx="48" cy="55" rx="3.4" ry="2.6" fill="${K}"/>${face(48, 47, 'd', '', true, 9)}<path d="M12 76q8-16 22-12 6-8 14-6 10-6 18 4 16-2 18 14z" fill="${W}"/><path d="M12 76h72q-2 6-8 6H20q-6 0-8-6z" fill="#B9D5EE"/><ellipse cx="34" cy="66" rx="6" ry="4.5" fill="#FFFBF2"/><ellipse cx="62" cy="66" rx="6" ry="4.5" fill="#FFFBF2"/>`),
    // ---- food ----
    A('croissant', 'food', '酥脆可颂', 'Flaky Croissant', PEACH, `${steam(40, 20, '#E8A27A')}${steam(56, 18, '#E8A27A')}<path d="M8 70Q8 52 22 48Q24 34 36 34Q48 16 60 34Q72 34 74 48Q88 52 88 70Q80 64 72 66Q60 72 48 72Q36 72 24 66Q16 64 8 70z" fill="#F2AE40"/><path d="M8 70Q16 64 24 66Q36 72 48 72Q60 72 72 66Q80 64 88 70Q84 60 72 60Q60 66 48 66Q36 66 24 60Q12 60 8 70z" fill="#D98A26"/><path d="M22 48Q28 58 24 66M36 34Q42 52 36 70M60 34Q54 52 60 70M74 48Q68 58 72 66" ${st('#B86E1E', 3.4)}/><path d="M42 30q6-4 12 0" ${st('#FFE2A6', 3)}/>${face(48, 46, 'd', 's', true, 5.5)}`),
    A('onigiri', 'food', '三角饭团', 'Onigiri Pop', MINT, `<path d="M48 16q6 0 10 6l22 40q4 10-6 14H22q-10-4-6-14l22-40q4-6 10-6z" fill="${W}"/><path d="M80 62q4 10-6 14H52q20-6 28-14z" fill="#E3ECEA"/><rect x="34" y="62" width="28" height="14" rx="3" fill="#1F3B2D"/>${face(48, 46, 'd', 's', true, 8)}`),
    A('egg', 'food', '溏心荷包蛋', 'Sunny Egg', SKY, `<path d="M22 46q-4-20 16-22 8-10 20-2 18-2 18 16 10 14-6 26-6 14-24 8-24-4-24-22z" fill="${W}"/><circle cx="48" cy="50" r="15" fill="#FFA62B"/><path d="M40 42q4-4 9-3" ${st('#FFD08A', 3)}/>${face(48, 50, 'd', 's', false, 5)}`),
    A('boba', 'food', '珍珠奶茶', 'Boba Cup', PEACH, `<path d="M56 30l12-20" ${st('#2A9D8F', 6)}/><path d="M26 32h44l-6 50H32z" fill="#C9925E"/><rect x="24" y="28" width="48" height="8" rx="4" fill="#A8744A"/><g fill="#3B2418"><circle cx="38" cy="74" r="4"/><circle cx="48" cy="76" r="4"/><circle cx="58" cy="74" r="4"/><circle cx="43" cy="68" r="4"/><circle cx="53" cy="68" r="4"/></g>${face(48, 48, 'd', 's', true, 8)}`),
    A('dumpling', 'food', '胖饺子', 'Dumpling', ROSE, `${steam(66, 24, '#E99AAE')}<path d="M14 60q0-28 34-28t34 28q0 16-34 16T14 60z" fill="#FFF6E5"/><path d="M14 60q0 16 34 16t34-16q-6 8-34 8t-34-8z" fill="#EAD8B8"/><path d="M28 38q2 6-2 10M38 34q2 6-1 10M48 32v10M58 34q-2 6 1 10M68 38q-2 6 2 10" ${st('#E2CBA4', 3)}/>${face(48, 56, 'd', 's', true, 8)}`),
    A('tanghulu', 'food', '糖葫芦', 'Tanghulu', BUTTER, `<g transform="rotate(10 48 50)"><path d="M48 84V10" ${st('#B07A42', 4)}/><circle cx="48" cy="22" r="11" fill="#E63946"/><circle cx="48" cy="44" r="13" fill="#F25C54"/><circle cx="48" cy="68" r="11" fill="#E63946"/><path d="M42 18q3-3 6-3M41 38q3-4 8-4M42 64q3-3 6-3" ${st('#FFFFFF', 2.6)}/>${face(48, 45, 'd', 's', false, 5)}</g>`),
    A('ramen', 'food', '拉面', 'Ramen', PEACH, `<path d="M58 12L46 46M68 14L52 46" ${st('#8B5A2B', 3.5)}/><path d="M44 46q-2-8 2-14t0-12M50 46q-2-8 2-14t0-12M56 46q-2-8 2-14" ${st('#FFC94D', 3)}/><path d="M14 46h68a34 30 0 0 1-68 0z" fill="${W}"/><path d="M16 56h64q-2 6-6 10H22q-4-4-6-10z" fill="#E8543F"/><rect x="14" y="42" width="68" height="6" rx="3" fill="#F4D58D"/><ellipse cx="28" cy="42" rx="8" ry="6" fill="${W}"/><circle cx="28" cy="42" r="3.4" fill="#FFA62B"/>${face(48, 66, 'd', 's', false, 7)}`),
    A('hotpot', 'food', '鸳鸯火锅', 'Hotpot', MINT, `<circle cx="36" cy="18" r="3" fill="#F6B2A8"/><circle cx="58" cy="14" r="2.4" fill="#F6B2A8"/><circle cx="48" cy="22" r="2" fill="#F6B2A8"/><circle cx="14" cy="50" r="6" ${st('#8A6A2A', 3.4)}/><circle cx="82" cy="50" r="6" ${st('#8A6A2A', 3.4)}/><rect x="16" y="36" width="64" height="42" rx="12" fill="#E8B53F"/><rect x="16" y="62" width="64" height="16" rx="8" fill="#C9932A"/><ellipse cx="48" cy="36" rx="32" ry="9" fill="#C9932A"/><ellipse cx="48" cy="36" rx="28" ry="7" fill="#FFF3E0"/><path d="M20 36a28 7 0 0 1 28-7q-6 3.5 0 7t0 7a28 7 0 0 1-28-7z" fill="#E8483A"/><circle cx="30" cy="35" r="1.8" fill="#8E1F14"/><circle cx="38" cy="38" r="1.6" fill="#8E1F14"/><rect x="58" y="33" width="6" height="5" rx="1" fill="#F2DDB8"/>${face(48, 52, 'd', 'o', true, 9)}`),
    A('mochi', 'food', '草莓大福', 'Berry Mochi', ROSE, `<circle cx="48" cy="60" r="24" fill="${W}"/><path d="M72 60a24 24 0 0 1-48 0q24 12 48 0z" fill="#F5E6EA"/><path d="M48 52c-14 0-18-12-14-20 3-6 9-8 14-5 5-3 11-1 14 5 4 8 0 20-14 20z" fill="#E63946"/><g fill="#FFE08A"><circle cx="42" cy="36" r="1.4"/><circle cx="50" cy="34" r="1.4"/><circle cx="56" cy="40" r="1.4"/><circle cx="44" cy="44" r="1.4"/><circle cx="52" cy="46" r="1.4"/></g><path d="M48 28l-8-6 6 1-1-7 3 6 3-6-1 7 6-1z" fill="#3FA34D"/>${face(48, 64, 'd', 's', true, 8)}`),
    A('avo', 'food', '小牛油果', 'Avo Buddy', BUTTER, `<path d="M48 14q16 0 20 24 8 14 6 26-4 20-26 20T22 64q-2-12 6-26 4-24 20-24z" fill="#5E8C2A"/><path d="M48 20q12 0 15 20 7 12 5 22-3 16-20 16T28 62q-2-10 5-22 3-20 15-20z" fill="#DDEFA0"/><circle cx="48" cy="62" r="11" fill="#8B5A2B"/>${face(48, 40, 'd', 's', true, 7)}`),
    A('flan', 'food', '焦糖布丁', 'Jiggly Flan', MINT, `<ellipse cx="48" cy="80" rx="30" ry="6" fill="${W}"/><path d="M30 34h36l8 44H22z" fill="#F6C453"/><path d="M60 34h6l8 44H58z" fill="#E8AE36"/><path d="M30 34h36l2 10q-4 6-7 0-3 8-7 0-4 6-8 0-4 9-8 0-3 6-7 0z" fill="#8B4A1F"/>${face(48, 58, 'd', 's', true, 8)}`),
    // ---- fun ----
    A('ghost', 'fun', '葡萄小幽灵', 'Grape Ghost', MINT, `<g transform="rotate(-8 48 52)"><path d="M20 58q-7 1-7-5 2-6 9-5M76 58q7 1 7-5-2-6-9-5" fill="#B9A2F0"/><path d="M22 50a26 26 0 0 1 52 0v26q-6 8-13 0-6 8-13 0-6 8-13 0-6 8-13 0z" fill="#B9A2F0"/><path d="M66 32a26 26 0 0 1 8 18v26q-6 8-13 0q8-18 5-44z" fill="#A58BE6"/><path d="M33 30a15 13 0 0 1 30 0z" fill="#5CC9A7"/><rect x="31" y="27" width="34" height="6" rx="3" fill="#3FA889"/><circle cx="48" cy="15" r="4.5" fill="#FF8A3C"/>${face(48, 52, 'd', 's', true, 9)}</g>`),
    A('chat', 'fun', '聊天小泡泡', 'Chat Buddy', LILAC, `<path d="M18 30q0-12 12-12h36q12 0 12 12v24q0 12-12 12H38l-14 12 2-12q-8-2-8-12z" fill="${W}"/><path d="M18 50q0 10 8 12l-1 6q14-6 41-4 12 0 12-12v-2z" fill="#E3DDF7"/><ellipse cx="38" cy="38" rx="2.7" ry="3.5" fill="${K}"/><circle cx="37.1" cy="36.6" r="1.05" fill="${W}"/><ellipse cx="58" cy="38" rx="2.7" ry="3.5" fill="${K}"/><circle cx="57.1" cy="36.6" r="1.05" fill="${W}"/><g fill="#7E6BC4"><circle cx="40" cy="50" r="2.6"/><circle cx="48" cy="50" r="2.6"/><circle cx="56" cy="50" r="2.6"/></g><ellipse cx="31" cy="44" rx="3.6" ry="2.3" fill="#FF8FA3" opacity=".7"/><ellipse cx="65" cy="44" rx="3.6" ry="2.3" fill="#FF8FA3" opacity=".7"/>`),
    A('bot', 'fun', '星光小助手', 'Sparkle Bot', LILAC, `<path d="M48 22v-8" ${st('#D4A72C', 3)}/><circle cx="48" cy="11" r="4.5" fill="#FFC43D"/><rect x="20" y="24" width="56" height="52" rx="14" fill="#FFF8EC"/><path d="M20 62h56v0a14 14 0 0 1-14 14H34a14 14 0 0 1-14-14z" fill="#EADFC8"/><rect x="28" y="34" width="40" height="22" rx="8" fill="#7ED9B8"/>${face(48, 43, 'd', 's', false, 8, '#1F3B2D')}<ellipse cx="30" cy="66" rx="3.6" ry="2.3" fill="#FF8FA3"/><ellipse cx="66" cy="66" rx="3.6" ry="2.3" fill="#FF8FA3"/>`),
    A('robopup', 'fun', '机器小狗', 'Robo Pup', MINT, `<path d="M78 50q8-6 6-16" ${st('#7E95AA', 3)}/><circle cx="84" cy="32" r="3.6" fill="#FF8A3C"/><rect x="40" y="46" width="40" height="24" rx="12" fill="#9FB4C7"/><rect x="46" y="66" width="7" height="12" rx="3.5" fill="#7E95AA"/><rect x="66" y="66" width="7" height="12" rx="3.5" fill="#7E95AA"/><rect x="14" y="26" width="38" height="34" rx="12" fill="#B9CCDC"/><path d="M14 34q-6 6-2 16l6-4zM52 34q6 6 2 16l-6-4z" fill="#7E95AA"/><rect x="20" y="32" width="26" height="20" rx="7" fill="#2E3A4A"/><ellipse cx="28" cy="41" rx="2.4" ry="3.2" fill="#7FF0C8"/><ellipse cx="38" cy="41" rx="2.4" ry="3.2" fill="#7FF0C8"/><path d="M30 47q3 2.4 6 0" ${st('#7FF0C8', 2)}/>`),
    A('luckycat', 'fun', '招财猫', 'Lucky Cat', ROSE, `<path d="M64 40V22a6 6 0 0 1 12 0v18z" fill="${W}"/><path d="M64 26h12" ${st('#F3C6CF', 2)}/><path d="M24 30l4-14 12 10M72 30l-4-14-12 10" fill="${W}"/><path d="M27 20l3 6-5 2zM69 20l-3 6 5 2z" fill="#FFB3C1"/><rect x="20" y="24" width="56" height="58" rx="24" fill="${W}"/><path d="M20 62h56v0q0 20-24 20h-8q-24 0-24-20z" fill="#F1E6E9"/><rect x="24" y="52" width="48" height="6" rx="3" fill="#E63946"/><circle cx="48" cy="60" r="4" fill="#FFC43D"/><ellipse cx="38" cy="70" rx="9" ry="7" fill="#FFC43D"/><path d="M38 66v8" ${st('#D99A1E', 2.4)}/>${face(48, 38, 'd', 'w', true, 9)}`),
    A('rocket', 'fun', '小火箭', 'Pocket Rocket', LILAC, `<path d="M42 72q6 16 12 0z" fill="#FF8A1F"/><path d="M48 12q16 14 14 48H34q-2-34 14-48z" fill="${W}"/><path d="M56 22q8 14 6 38h-8q2-24 2-38z" fill="#E6E0F2"/><path d="M34 46l-10 18h10M62 46l10 18H62" fill="#E04E40"/><circle cx="48" cy="34" r="7" fill="#7FB9E8"/>${face(48, 48, 'd', 's', false, 5)}`),
    A('torpedo', 'fun', '冲锋小鱼雷', 'Zippy Torpedo', SKY, `<path d="M8 40h8M6 50h10M8 60h8" ${st('#7FA9D1', 2.6)}/><ellipse cx="20" cy="50" rx="2" ry="6" fill="#4B5D73"/><path d="M26 50l-6-14h8zM26 50l-6 14h8z" fill="#E8483A"/><rect x="24" y="36" width="56" height="28" rx="14" fill="#6C8EAD"/><path d="M24 52h56a14 12 0 0 1-14 12H38a14 12 0 0 1-14-12z" fill="#557693"/><rect x="38" y="36" width="7" height="28" fill="#E8483A"/><path d="M50 41q8-2 14 0" ${st('#A7C3DD', 2.6)}/>${face(66, 48, 'd', 's', false, 5)}`),
    A('watch', 'fun', '滴答手表', 'Tick-Tock Watch', MINT, `<rect x="36" y="10" width="24" height="18" rx="4" fill="#D4A72C"/><rect x="36" y="68" width="24" height="18" rx="4" fill="#D4A72C"/><circle cx="48" cy="48" r="24" fill="${W}" stroke="#D4A72C" stroke-width="4"/><path d="M48 38V30M48 38l7-4" ${st('#D4A72C')}/><circle cx="48" cy="38" r="2.5" fill="#D4A72C"/>${face(48, 50, 'd', 's', true, 8)}`),
    A('camera', 'fun', '胶片小相机', 'Snap Cam', SKY, `<rect x="18" y="32" width="60" height="42" rx="10" fill="#FF7B6B"/><rect x="18" y="32" width="60" height="12" rx="6" fill="${C}"/><rect x="26" y="26" width="14" height="8" rx="3" fill="${C}"/><circle cx="48" cy="56" r="15" fill="${C}"/><circle cx="48" cy="56" r="10" fill="#23305E"/><circle cx="52" cy="52" r="3" fill="${W}"/><path d="M42 70q6 4 12 0" ${st(K, 2.4)}/>`),
    A('plane', 'fun', '纸飞机', 'Paper Dart', BUTTER, `<path d="M12 76q20 6 30-8" stroke="#FF8A7A" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round" fill="none"/><path d="M84 18L20 44l22 8 6 22 10-16 14 8z" fill="${W}"/><path d="M42 52l42-34-26 40" fill="#C9D6F5"/>${face(44, 42, 'd', 's', false, 5)}`),
    A('bean', 'fun', '小太阳豆', 'Sunny Bean', SKY, `<g fill="#FFC43D">${rot(8, a => `<rect x="43" y="10" width="10" height="18" rx="5" transform="rotate(${a} 48 48)"/>`)}</g><circle cx="48" cy="48" r="22" fill="#FFB020"/>${face(48, 48, 'd', 's', true, 8)}`),
    A('cloud', 'fun', '瞌睡云朵', 'Dozy Cloud', NIGHT, `<path d="M70 20a10 10 0 1 0 8 14 8 8 0 0 1-8-14z" fill="#FFD93D"/><path d="M24 70a14 14 0 0 1 2-28 16 16 0 0 1 30-6 14 14 0 0 1 16 20 10 10 0 0 1-4 14z" fill="${W}"/><path d="M24 70a14 14 0 0 1-12-10q10 6 56 4a10 10 0 0 1 0 6z" fill="#D3DDF3"/>${face(46, 54, 'c', 's', true, 8)}`),
  ];
})();
const AV_CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const avKey = v => (AVATARS.find(x => x[4] === v) || [])[0];
const AV_GROUPS = [['snow', '雪地', 'Snow'], ['animals', '动物', 'Animals'], ['food', '吃的', 'Food'], ['fun', '好玩', 'Fun']];
function avatarPickHTML(cur, initial){
  const tile = ([k, , zh, en, u]) => `<button type="button" class="avc-t" data-avc="${k}" aria-pressed="${cur === u}" aria-label="${L(zh, en)}"><img src="${u}" alt=""></button>`;
  return `<div class="avc-box" role="group" aria-label="${L('选头像', 'Pick a picture')}"><div class="avc">
<label class="avc-t avc-up cp ${cur && !avKey(cur) ? 'on' : ''}"><input type="file" accept="image/*" class="sr-only" data-avc-file>${AV_CAM}<span>${L('上传照片', 'Upload a photo')}</span></label>
<button type="button" class="avc-t avc-ini" data-avc="" aria-pressed="${!cur}" aria-label="${L('用名字首字', 'Use my initial')}"><b>${esc(initial)}</b></button></div>
<div class="avc-tabs">${AV_GROUPS.map(([g, zh, en], i) => `<button type="button" class="pill ${i ? '' : 'on'}" data-avg="${g}">${L(zh, en)}</button>`).join('')}</div>
<div class="avc-scroll">${AV_GROUPS.map(([g, zh, en]) => `<p class="avc-h" data-avh="${g}">${L(zh, en)}</p><div class="avc">${AVATARS.filter(a => a[1] === g).map(tile).join('')}</div>`).join('')}</div></div>`;
}
// 选中的小图飞进大圆（FLIP），飞行的那张在最上层，不会被别的东西挡住；「减少动态效果」时直接换
function avMorph(from, to, apply){
  if (to && to._avm) { const prev = to._avm; to._avm = null; prev.cancel(); }   // 快速连点：上一张直接收掉，不会同时出现两张
  const d = durMs('--dur-calm');
  if (!from || !to || !d || !to.animate) { apply(); return; }
  const a = from.getBoundingClientRect(); apply(); const b = to.getBoundingClientRect();
  const g = from.cloneNode(true); g.classList.add('av-ghost'); ['data-avc', 'aria-pressed', 'aria-label'].forEach(n => g.removeAttribute(n)); g.setAttribute('aria-hidden', 'true');
  const host = to.closest('dialog') || document.body;   // 飞行层：固定定位、不占位，换头像时页面一像素都不动
  let lay = [...host.children].find(e => e.classList.contains('av-layer'));
  if (!lay) { lay = document.createElement('div'); lay.className = 'av-layer'; lay.setAttribute('aria-hidden', 'true'); host.appendChild(lay); }
  lay.appendChild(g);
  Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  const r = g.getBoundingClientRect(); g.style.left = (2 * a.left - r.left) + 'px'; g.style.top = (2 * a.top - r.top) + 'px';
  to.style.opacity = '0';
  const cs = getComputedStyle(to);
  const anim = to._avm = g.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})`, backgroundColor: cs.backgroundColor, color: cs.color }], { duration: d, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const end = () => { g.remove(); if (to._avm === anim) { to._avm = null; to.style.opacity = ''; } };
  anim.onfinish = end; anim.oncancel = end;
}
// onPick(值, 错误, 点的那一格)：'' = 用首字；照片读不了时 值 是 null
function bindAvatarPick(root, onPick){
  const sync = v => { root.querySelectorAll('[data-avc]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.avc ? avKey(v) === b.dataset.avc : !v)));
    const up = $('.avc-up', root); if (up) up.classList.toggle('on', !!v && !avKey(v)); };
  root.querySelectorAll('[data-avc]').forEach(b => b.onclick = () => { const v = b.dataset.avc ? AVATARS.find(x => x[0] === b.dataset.avc)[4] : ''; sync(v); onPick(v, null, b); });
  const f = $('[data-avc-file]', root);
  if (f) f.onchange = async () => { const file = f.files[0]; f.value = ''; if (!file) return;
    try { const v = await shrinkImage(file); sync(v); onPick(v, null, null); } catch (ex) { onPick(null, ex); } };
  const sc = $('.avc-scroll', root), tabs = root.querySelectorAll('[data-avg]');
  if (sc) {
    const mark = g => tabs.forEach(t => t.classList.toggle('on', t.dataset.avg === g));
    let lock = 0;   // 点了分组按钮、正在平滑滚动时，不让滚动去改高亮（不然会闪）
    tabs.forEach(t => t.onclick = () => { const h = $(`[data-avh="${t.dataset.avg}"]`, sc); mark(t.dataset.avg); const me = ++lock;
      const unlock = () => { if (lock === me) lock = 0; }; sc.addEventListener('scrollend', unlock, { once: true }); setTimeout(unlock, 900);
      sc.scrollTo({ top: h.offsetTop - 4, behavior: prefersMotion() ? 'smooth' : 'instant' }); });
    let raf = 0; sc.addEventListener('scroll', () => { if (lock) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      let cur = AV_GROUPS[0][0]; sc.querySelectorAll('[data-avh]').forEach(h => { if (h.offsetTop - 8 <= sc.scrollTop) cur = h.dataset.avh; });
      if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) cur = AV_GROUPS[AV_GROUPS.length - 1][0];   // 滚到底：最后一组
      mark(cur); }); }, { passive: true });
    const on = $('[data-avc][aria-pressed="true"]:not([data-avc=""])', sc);   // 打开时直接停在已选的那一组，不滚给人看
    if (on) { sc.scrollTo({ top: Math.max(0, on.parentElement.previousElementSibling.offsetTop - 4), behavior: 'instant' }); mark(on.parentElement.previousElementSibling.dataset.avh); }
  }
  return { initial: t => { const e = $('.avc-ini b', root); if (e) e.textContent = t; } };
}
/* ===== end §avatars ===== */
/* ===== §intro (puppy) ===== 第一次登录的介绍：每项都是用户自己填或点的；可跳过，每个账号只自动出现一次。
   撤销：删掉这段和样式里的 .intro 规则，换回 M0 的三个空函数。 */
function savedVibe(){ try { const v = localStorage.getItem('bim_vibe'); return v === 'i' || v === 'e' ? v : ''; } catch { return ''; } }
let introAsking = false, introVT = null;
// 记住正在进行的换页过渡：介绍一打开就把它跳过，带名字的元素（底部导航、搜索框）才不会浮在介绍上面
if (document.startViewTransition) { const svt = document.startViewTransition.bind(document);
  document.startViewTransition = cb => { const t = svt(cb); introVT = t; t.finished.catch(() => {}).finally(() => { if (introVT === t) introVT = null; }); return t; }; }
const introFree = () => currentDockIndex() != null && !document.querySelector('dialog[open], .sheet-bg, #trip');
function maybeIntro(){
  if (!session || introAsking || !introFree()) return;
  const uid = session.uid;
  try { if (localStorage.getItem('bim_intro:' + uid)) return; } catch { return; }
  if (store.sget('bim_intro_no:' + uid)) return;
  const cached = store.get('snowpass_profile');   // 刚登录时 loadProfile 已经存好最新的资料：空的就直接打开，找雪具页不会先闪一下
  const quick = cached && cached.uid === uid && !(cached.name || cached.avatar || cached.ride || cached.base);
  if (cached && cached.uid === uid && !quick) return;
  if (quick) openIntro({ now:true });
  introAsking = true;   // 资料以服务器为准：缓存说是空的但服务器上有资料（换过设备），就把刚打开的介绍悄悄收起
  api.getProfile().then(p => {
    p = p || {};
    if (p.name || p.avatar || p.ride || p.base) { store.sset('bim_intro_no:' + uid, '1'); document.querySelector('dialog.intro')?.dispatchEvent(new Event('intro-drop')); return; }
    if (!quick && session?.uid === uid && introFree()) openIntro();
  }).catch(() => {}).finally(() => { introAsking = false; });
}
/* ===== §item icons (puppy) ===== 「其他物品」的物品头像：19 个小图标。
   审查 B（2026-12-14）：和单板/双板/雪镜一个画法——24 格单色线条（stroke=currentColor，不填色），放进 .gi 就是橙线 + 浅橙圆角方块，分享海报里由 share2 换成 tokens 的颜色。
   ITEM_ICON_SET = { key: { zh, en, svg } }；helper 3 的读法用 ITEM_ICONS（key → svg）和 ITEM_ICON_NAMES（key → [中, 英]）。
   itemIconPickerHTML(cur) + bindItemIconPicker(root, onPick, target)：一格格的选择，点了图标飞到 target（和头像选择一样的 avMorph），onPick(key) 在落地前调用。 */
const ITEM_ICON_SET = (() => {
  // svg 标签上不放 fill/stroke：页面上由 .gi svg / .iip-i svg 管，海报里 share2 会自己补上
  const I = (k, zh, en, body) => [k, { zh, en, svg: `<svg class="iil" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>` }];
  return Object.fromEntries([
    I('helmet', '头盔', 'Helmet', '<path d="M4 17v-3a8 8 0 0 1 16 0v3z"/><path d="M12 6v4M8.2 7.2l1.5 3M15.8 7.2l-1.5 3M6.5 17v.5a3.5 3.5 0 0 0 3.5 3.5h1.5"/>'),
    I('boots', '雪鞋', 'Boots', '<path d="M8 3h6v8l5 2.5a2 2 0 0 1 1 1.7V18H7z"/><path d="M6 21h15M10 7h4M10 11h4"/>'),
    I('gloves', '手套', 'Gloves', '<path d="M8 17v-4l-2.6-2.8a1.6 1.6 0 0 1 2.3-2.2L9 9.3V7a3.5 3.5 0 0 1 7 0v10"/><rect x="7" y="17" width="10" height="4" rx="1.2"/>'),
    I('poles', '雪杖', 'Poles', '<path d="M8.5 7.5l2.3 13.5M15.5 7.5l-2.3 13.5M7.5 17.5h4.5M12 17.5h4.5"/><rect x="6.5" y="2.5" width="3" height="5" rx="1.5"/><rect x="14.5" y="2.5" width="3" height="5" rx="1.5"/>'),
    I('jacket', '雪服上衣', 'Jacket', '<path d="M9 3l3 2 3-2 5 3-2 5-2-1v11H8V10l-2 1-2-5z"/><path d="M12 5v16"/>'),
    I('pads', '护具（护臀 / 护膝）', 'Pads (hips / knees)', '<path d="M5 4h14l1 16h-6l-2-8-2 8H4z"/><path d="M5 7h14"/><rect x="6.2" y="10" width="2.6" height="4.5" rx="1.3"/><rect x="15.2" y="10" width="2.6" height="4.5" rx="1.3"/>'),
    I('backpack', '背包', 'Backpack', '<rect x="5.5" y="6" width="13" height="15" rx="3.5"/><path d="M9.5 6V4.5a2.5 2.5 0 0 1 5 0V6M9 13h6v4.5H9z"/>'),
    I('boardbag', '雪板包', 'Board bag', '<g transform="rotate(35 12 12)"><rect x="8.5" y="1.5" width="7" height="21" rx="3.5"/><path d="M12 5v14"/></g>'),
    I('gaiter', '围脖面罩', 'Neck gaiter', '<ellipse cx="12" cy="5" rx="6" ry="2"/><path d="M6 5v13c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5M6 11.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5"/>'),
    I('beanie', '毛线帽', 'Beanie', '<circle cx="12" cy="4.5" r="2"/><path d="M5 15a7 7 0 0 1 14 0"/><rect x="4" y="15" width="16" height="5" rx="1.5"/><path d="M8 15v5M12 15v5M16 15v5"/>'),
    I('baselayer', '保暖内衣', 'Base layer', '<path d="M9 3.5h6l5 3V15h-3v-5.5V21H7V9.5V15H4V6.5z"/><path d="M9.5 3.5a2.5 2 0 0 0 5 0"/>'),
    I('socks', '雪地袜', 'Ski socks', '<path d="M8 3h7v9.5l3.8 3.8a2.5 2.5 0 0 1-3.5 3.5L8.9 13.4A3 3 0 0 1 8 11.3z"/><path d="M8 6.5h7"/>'),
    I('warmer', '暖宝宝', 'Hand warmer', '<rect x="6" y="9" width="12" height="12" rx="3"/><path d="M9 3.5q-1 1 0 2t0 2M12 3.5q-1 1 0 2t0 2M15 3.5q-1 1 0 2t0 2M9.5 14h5M9.5 17h5"/>'),
    I('shovel', '雪铲', 'Shovel', '<path d="M10 2.5h4M12 2.5v9"/><path d="M7.5 11.5h9V16a4.5 4.5 0 0 1-9 0z"/>'),
    I('sled', '雪橇', 'Sled', '<path d="M3 15.5A2.5 2.5 0 0 0 5.5 18H19a2 2 0 0 0 2-2"/><rect x="5" y="9.5" width="12" height="3.5" rx="1.5"/><path d="M7.5 13v5M14.5 13v5M17 11.2q3 .3 3.5-3.2"/>'),
    I('actioncam', '运动相机', 'Action cam', '<rect x="3.5" y="6" width="17" height="12" rx="3"/><circle cx="14" cy="12" r="3.5"/><path d="M6.5 9h3M10 18v3h4v-3"/>'),
    I('radio', '对讲机', 'Radio', '<path d="M15 2.5v4"/><rect x="7" y="6.5" width="10" height="15" rx="2.5"/><rect x="9.5" y="9" width="5" height="3.5" rx="1"/><path d="M9.5 15.5h5M9.5 18.5h5"/>'),
    I('card', '卡套', 'Card holder', '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M6 15h6M6 12h3.5M16 7.5v5M13.8 8.75l4.4 2.5M13.8 11.25l4.4-2.5"/>'),
    I('other', '其他', 'Something else', '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9"/>'),
  ]);
})();
const ITEM_ICONS = Object.fromEntries(Object.entries(ITEM_ICON_SET).map(([k, v]) => [k, v.svg]));
const ITEM_ICON_NAMES = Object.fromEntries(Object.entries(ITEM_ICON_SET).map(([k, v]) => [k, [v.zh, v.en]]));
function itemIconPickerHTML(cur){
  return `<div class="iip" role="radiogroup" aria-label="${L('物品头像', 'Item icon')}">${Object.entries(ITEM_ICON_SET).map(([k, v]) =>
    `<button type="button" role="radio" class="iip-t" data-icon="${k}" aria-checked="${cur === k}" aria-label="${esc(L(v.zh, v.en))}" title="${esc(L(v.zh, v.en))}"><span class="iip-i">${v.svg}</span><small aria-hidden="true">${esc(L(v.zh, v.en).replace(/\s*[（(].*$/, ''))}</small></button>`).join('')}</div>`;
}
function bindItemIconPicker(root, onPick, target){
  root.querySelectorAll('.iip [data-icon]').forEach(b => b.onclick = () => {
    root.querySelectorAll('.iip [data-icon]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    const to = typeof target === 'function' ? target() : target;
    avMorph(b.querySelector('.iip-i'), to, () => onPick(b.dataset.icon));
  });
}
/* ===== end §item icons ===== */
