/* ===== §8 Sign-in page ===== */
/* ================= 登录页 ================= */
const SLOGAN = () => L('嘘，山上下雪了', "Shh. It's snowing up there.");
/* ===== §site copy (puppy) ===== */
// 网站是做什么的：一句标题 + 一句说明，只在这里改（<head> 里的 title / description / og 也要跟着改）
const SITE_COPY = {
  head: () => L('雪季很短，装备别闲着', "The season is short — don't let gear sit idle."),
  sub: () => '',   // 第二句先空着，等她挑（候选在 helper3/BOARD.md）；空着就不显示
  where: () => L('去哪滑呀？❄️', 'Where are we riding? ❄️'),   // 落地页标题
  what: () => L('跟附近的雪友借雪具，按天算钱。', 'Borrow gear from riders nearby, by the day.'),   // 落地页标题下面，只给没登录的人看（和 <head> 的 description 一样）
};
/* ===== end §site copy ===== */
const GICON = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`;
function viewSignIn(next){
  next = safeNext(next);
  // ‹：回到来的那一页（不带「登录后预约」，也不带为登录后留着的日子 held）；要登录才能看的页面回去会又被弹回来，就回首页
  const pub = /^#\/(find|i\/|privacy|\?|$)/.test(next), cold = routeN <= 1 || siCold === next;   // 要登录的页面（＋、我的…）：登录页就在来的那一页上面，‹ = 后退
  const back = pub ? next.replace(/[?&]held=1/.test(next) ? /([?&])(item|book|held|from|to)=[^&]*/g : /([?&])(item|book)=[^&]*/g, '$1').replace(/[?&]+$/, '').replace(/&{2,}/g, '&').replace('?&', '?') : '#/';
  setDock(-1);   // 导航条每页都在（Ian 2026-12-14）
  document.body.classList.add('signin');
  let email = store.sget('snowpass_email') || '';
  const app = $('#app');
  const draw = (step, move = '') => {   // move: 'si-fwd' email → code, 'si-back' code → email (§2.3)
    // both steps share one grid cell (the other one is an invisible, id-free copy), so switching never moves the page
    const emailH = `
          <div class="title">${L('登录', 'Sign in')}</div>
          <form id="f1"><div class="field"><input type="email" id="email" inputmode="email" autocomplete="email" aria-label="${L('邮箱', 'Email')}" placeholder="${L('你的邮箱', 'Your email')}" value="${esc(email)}"></div>
          <button class="btn or block" id="go">${L('发送验证码', 'Email me a code')}</button><p class="hint mt-2 mb-0">${L('收一个 6 位验证码，不用设密码。', 'We send a 6-digit code. No password needed.')}</p><div class="err" id="err">${esc(oauthErr)}</div></form>
          ${DEMO || GOOGLE_ON ? `<div class="or-line"><span>${L('或者', 'or')}</span></div>
          <button class="btn block gg mt-0" id="googleGo">${GICON}<span>${L('用 Google 登录', 'Continue with Google')}</span></button>` : ''}`;
    const codeH = `
          <div class="title">${L('输入 6 位验证码', 'Enter the 6-digit code')}</div><p class="hint mt-1 mb-0">${L(`已发到 ${esc(email)}，可能在垃圾邮件里。`, `Sent to ${esc(email)}. Check spam too.`)}</p>
          <form id="f2"><div class="field"><input type="text" id="code" class="code" inputmode="numeric" autocomplete="one-time-code" aria-label="${L('6 位验证码', '6-digit code')}" maxlength="6"></div>
          <button class="btn or block" id="go">${L('登录', 'Sign in')}</button><div class="err" id="err"></div></form>
          <p class="hint mt-2 mb-0">${DEMO ? L('预览模式：随便输 6 位数字就行。', 'Preview mode: any 6 digits work.') : ''} <button class="linkbtn" id="backEmail">${L('换个邮箱 / 重新发送', 'Change email / resend')}</button></p>`;
    app.innerHTML = `<div class="si"><a class="me si-home" href="${esc(back)}" data-dir="back" aria-label="${back === '#/' ? L('回首页', 'Back to home') : L('返回', 'Back')}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 4l-6 6 6 6"/></svg></a><div class="si-lang">${langBtn()}</div><div class="si-word" role="heading" aria-level="1">BeforeItMelts</div>${sceneHTML('strip')}
        <p class="si-tag">${SLOGAN()}</p><p class="si-def"><b>${SITE_COPY.head()}</b>${SITE_COPY.sub()}</p>${demoNote()}
        <div class="si-steps"><div class="si-step ${move}">${step === 'email' ? emailH : codeH}</div><div class="si-ghost${move ? ' leaving ' + (move === 'si-fwd' ? 'to-l' : 'to-r') : ''}" aria-hidden="true" inert>${(step === 'email' ? codeH : emailH).replace(/\sid="[^"]*"/g, '')}</div></div>
        <p class="si-foot"><a href="#/privacy">${L('隐私政策和免责声明', 'Privacy policy and disclaimer')}</a></p>
      </div>`;
    oauthErr = '';
    bindTop();
    $('.si-home', app).onclick = e => { e.preventDefault(); if (!pub && !cold) history.back(); else location.replace(back); };   // 顶替登录页这一条：后退不会又回到登录页
    if (step === 'email') {
      if ($('#googleGo')) $('#googleGo').onclick = async () => { store.sset('bim_next', next); try { await auth.google(); if (DEMO) { store.sset('bim_next', null); location.replace(next); } } catch (ex) { $('#err').textContent = emsg(ex.message); } };
      $('#f1').onsubmit = async e => { e.preventDefault(); email = $('#email').value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return $('#err').textContent = L('邮箱格式不对', 'That email does not look right');
        const b = $('#go'); b.disabled = true; b.textContent = L('发送中…', 'Sending…');
        try { await auth.send(email); store.sset('snowpass_email', email); draw('code', 'si-fwd'); } catch (ex) { $('#err').textContent = emsg(ex.message); b.disabled = false; b.textContent = L('发送验证码', 'Email me a code'); } };
    } else {
      $('#backEmail').onclick = () => { store.sset('snowpass_email', null); draw('email', 'si-back'); };
      $('#f2').onsubmit = async e => { e.preventDefault(); const code = $('#code').value.trim();
        const b = $('#go'); b.disabled = true; b.textContent = L('登录中…', 'Signing in…');
        try { await auth.verify(email, code); store.sset('snowpass_email', null); await loadProfile(); location.replace(next); } catch (ex) { $('#err').textContent = emsg(ex.message); b.disabled = false; b.textContent = L('登录', 'Sign in'); } };   // replace：登录页这一条换成 next，后退不会回到登录页
    }
  };
  draw(store.sget('snowpass_email') ? 'code' : 'email');
}

