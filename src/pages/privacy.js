/* ===== §12 Privacy page ===== */
/* ================= 隐私政策和免责声明 ================= */
const CONTACT_EMAIL = 'hello@beforeitmelts.fyi';   // 上线前要先把这个邮箱设好（Cloudflare 免费转发）
const POLICY = () => L([
  ['', ['这一页说清楚 BeforeItMelts 存了什么、谁能看到、数据去了哪里、怎么删掉。']],
  ['我们存什么', [
    '账户：你的邮箱。用 Google 登录时，Google 会把你的名字、邮箱和头像给我们，我们拿不到你的 Google 密码。',
    '个人资料：你填的名字、上传的头像、单板还是双板、段位、常驻城市和 zip&nbsp;code（选填）。头像会被裁成小图，照片里的位置信息不会保留。',
    ...(AI_ON ? ['AI 助手钥匙：我们只存一份打乱后的指纹，存不下钥匙本身。'] : []),
    '你发布的雪具：物品类型、称呼、联系方式（微信、Instagram、小红书）、价格、交接城市和 zip&nbsp;code、备注、可租日期。',
    '预约：你约了哪几天、给对方留的话。',
    '提醒：你想要的物品类型和日期。',
    '举报：你举报了哪一条和写的原因，最多保留一年。',
    '登录状态和语言选择只存在你自己的浏览器里。']],
  ['谁能看到', [
    guestAreaOn ? '没登录的访客只能看到有哪些雪具，以及邮编前三位代表的大概区域；看不到名字、城市、日期、价格和联系方式。' : '没登录的访客：只能看到有哪些东西在出租，看不到称呼、城市、日期、价格和联系方式。',   // §guest area (puppy)
    '登录用户：还能看到称呼、交接城市、可租日期、价格和备注。',
    '联系方式：只有对方同意了你的预约之后，你才能看到对方的联系方式。',
    '你预约时，对方能看到你的邮箱、要去的雪场和留言。除此之外，你的邮箱不会显示给别人。',
    '头像、常驻城市和提醒只有你自己能看到。',
    '举报只有管理员能看到，被举报的人不会知道是谁举报的。']],
  ['邮件', ['我们只发四种邮件：登录验证码、有人预约了你的雪具、你的预约被同意了、你设了提醒的东西出现了。后三种可以在「我的资料」里关掉。没有广告邮件。']],
  ...(AI_ON ? [['AI 助手', ['你可以在「我」里生成一把钥匙交给自己的 AI 助手。它能替你查哪天有雪具、管理你的提醒、发预约，拿不到别人的联系方式和邮箱。钥匙随时可以关掉。']]] : []),
  ['用到的服务', [
    'Supabase（数据库和登录）、Google（Google 登录）、Brevo（发邮件，会收到你的邮箱和邮件内容）、GitHub Pages 和 Cloudflare（网站托管和域名）、Google Fonts（字体）。',
    '我们不卖数据，没有广告，没有第三方统计，本站也不经手任何付款。']],
  ['保留和删除', [
    '你随时可以修改或删除自己发布的雪具、取消预约、删除提醒、改名字和头像。',
    `想删除整个账户，发邮件到 ${CONTACT_EMAIL}。这是人工处理的，可能要几天。`]],
  ['免责声明', [
    'BeforeItMelts 只是一个信息展示平台，内容均由用户自行发布。本站不参与、不担保任何交易，不收取任何费用，也不对信息的真实性负责。',
    '物品的状况、尺码和是否适合你，请在交接时当面确认。使用租来的装备滑雪有受伤和损坏的风险，相关后果由双方自行承担。',
    '交易前请自行核实对方身份，谨防诈骗。']],
  ['变更和联系', [`这一页有改动时，我们会更新内容和上面的日期。有问题请发邮件到 ${CONTACT_EMAIL}。`]],
], [
  ['', ['This page says what BeforeItMelts keeps, who can see it, where the data goes and how to remove it.']],
  ['What we keep', [
    'Account: your email address. If you sign in with Google, Google gives us your name, email and picture. We never receive your Google password.',
    'Profile: the name you enter, the picture you upload, whether you ski or snowboard, and an optional home city and zip&nbsp;code. The picture is cropped to a small image and any location stored in the photo is not kept.',
    ...(AI_ON ? ['AI assistant key: we keep only a scrambled fingerprint of it, never the key itself.'] : []),
    'Gear you post: item type, display name, contacts (WeChat, Instagram, RedNote), price, handoff city and zip&nbsp;code, notes and open dates.',
    'Bookings: the days you asked for and the note you left.',
    'Alerts: the item type and day you asked to be told about.',
    'Reports: which post you reported and the reason you wrote, kept for up to a year.',
    'Your sign-in state and language choice are stored only in your own browser.']],
  ['Who can see it', [
    guestAreaOn ? 'Visitors who are not signed in only see which items are listed and the rough area from the first three digits of the ZIP. They cannot see names, cities, dates, prices or contacts.' : 'Visitors who are not signed in: only which items are listed. They cannot see names, cities, dates, prices or contacts.',   // §guest area (puppy)
    'Signed-in members: also the display name, handoff city, open dates, price and notes.',
    'Contacts: you see the other person’s contacts only after they accept your booking.',
    'When you request a booking, the other person sees your email and your note. Otherwise your email is not shown to anyone.',
    'Your picture, home city and alerts are visible only to you.',
    'Reports go only to the admin. The person reported is not told who sent it.']],
  ['Emails', ['We send only four kinds of email: sign-in codes, a notice that someone requested your gear, a notice that your request was accepted, and a notice that something matching your alert showed up. You can turn the last three off under My profile. No marketing email.']],
  ...(AI_ON ? [['AI assistants', ['Under Me you can create a key for your own AI assistant. It can look up open days, manage your alerts and send booking requests for you. It never gets other people’s contacts or email addresses. You can switch the key off at any time.']]] : []),
  ['Services we use', [
    'Supabase (database and sign-in), Google (Google sign-in), Brevo (sends email, so it receives your address and the email text), GitHub Pages and Cloudflare (hosting and domain), Google Fonts (fonts).',
    'We do not sell data, show ads or use third-party analytics, and no payment goes through this site.']],
  ['Keeping and deleting', [
    'You can edit or delete your own posts, cancel bookings, remove alerts, and change your name and picture at any time.',
    `To delete your whole account, email ${CONTACT_EMAIL}. This is done by hand and can take a few days.`]],
  ['Disclaimer', [
    'BeforeItMelts is only a place to show information, and everything here is posted by its users. The site takes no part in any deal, guarantees nothing, charges nothing, and is not responsible for whether a post is accurate.',
    'Check the condition, the size and whether the item suits you in person at handoff. Riding with rented gear carries a risk of injury and damage, and both sides accept the consequences themselves.',
    'Check who you are dealing with before any deal, and watch out for scams.']],
  ['Changes and contact', [`When this page changes, we update it and the date above. Questions go to ${CONTACT_EMAIL}.`]],
]);
function viewPrivacy(){
  setDock(-1);   // 导航条每页都在（Ian 2026-12-14）
  setTimeout(() => { const bk = $('#app .band .back'); if (bk) bk.onclick = e => { if (navPrev != null && navPrev !== 'privacy') { e.preventDefault(); history.back(); } }; }, 0);   // ‹返回 回到刚才那页
  $('#app').innerHTML = band(`<a class="back" href="#/">‹ ${L('返回', 'Back')}</a><h1>${L('隐私政策和免责声明', 'Privacy policy and disclaimer')}</h1><p class="sub">${L('最后更新：2026 年 12 月 8 日', 'Last updated December 8, 2026')}</p>`)
    + `<div class="policy">${POLICY().map(([h, ps]) => `${h ? `<h2>${h}</h2>` : ''}${ps.map(p => `<p>${esc(p)}</p>`).join('')}`).join('')}<p class="mt-5 copy">${COPY()}</p></div>`;
  bindTop();
}

