/* ===== §4 Auth and session ===== */
/* ================= 登录 ================= */
const DEMO = !SUPABASE_URL;
let session = store.get('snowpass_session');
const isGuest = () => !session;   // 没登录 = 游客（落地页和找雪具都能看）
// 去登录，登录完回到现在这一页
function toSignIn(){ cache = null; const h = location.hash || '#/'; if (/^#\/?signin/.test(h)) return route(); location.hash = '#/signin?next=' + encodeURIComponent(h); }
// 登录后去哪：只接受站内的 #/ 地址
const safeNext = n => typeof n === 'string' && /^#\/(?!signin)/.test(n) ? n : '#/find';
const auth = {
  async send(email){
    // 同一个邮箱 60 秒内只发一次验证码（服务器那边也有同样的限制）
    const k = 'bim_otp_' + String(email).trim().toLowerCase(); let last = 0;
    try { last = Number(localStorage.getItem(k)) || 0; } catch (e) {}
    const left = Math.ceil((last + 60000 - Date.now()) / 1000);
    if (left > 0) return;   // 刚发过：不再发，直接让用户去填刚才那个验证码
    const mark = () => { try { localStorage.setItem(k, Date.now()); } catch (e) {} };
    if (DEMO) return mark();
    const r = await fetch(`${SUPABASE_URL}/auth/v1/otp`, { method:'POST', headers:{ apikey:SUPABASE_ANON_KEY, 'Content-Type':'application/json' }, body: JSON.stringify({ email, create_user:true }) });
    if (r.ok) mark();
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(r.status === 429 ? L('发得太频繁了，请稍等一会儿再试', 'Too many tries. Wait a bit and try again') : L('验证码发送失败，请检查邮箱', 'Could not send the code. Check the email address')); }
  },
  async verify(email, code){
    if (DEMO) { if (!/^\d{6}$/.test(code)) throw new Error(L('请输入 6 位数字', 'Enter 6 digits')); return saveSession({ email, uid:'demo:' + email, access_token:'demo', refresh_token:'demo', expires_at:Date.now()/1000 + 1e9 }); }
    const r = await fetch(`${SUPABASE_URL}/auth/v1/verify`, { method:'POST', headers:{ apikey:SUPABASE_ANON_KEY, 'Content-Type':'application/json' }, body: JSON.stringify({ type:'email', email, token:code }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(L('验证码不对或已过期，请重新获取', 'That code is wrong or expired. Get a new one'));
    return saveSession({ email, uid:j.user?.id, access_token:j.access_token, refresh_token:j.refresh_token, expires_at:j.expires_at || (Date.now()/1000 + (j.expires_in || 3600)) });
  },
  // Google 登录：真站跳去 Google，回来时地址里带着登录凭证（见 boot）
  async google(){
    if (DEMO) return saveSession({ email:'demo.google@gmail.com', uid:'demo:google', gname:'Demo Rider', access_token:'demo', refresh_token:'demo', expires_at:Date.now()/1000 + 1e9 });
    location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
  },
  async fromOAuth(q){
    const access_token = q.get('access_token');
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers:{ apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${access_token}` } });
    if (!r.ok) throw new Error(L('Google 登录没有成功，请再试一次', 'Google sign-in did not go through. Please try again'));
    const u = await r.json(); const m = u.user_metadata || {};
    return saveSession({ email:u.email, uid:u.id, gname:m.full_name || m.name || '', access_token, refresh_token:q.get('refresh_token'), expires_at:Date.now()/1000 + Number(q.get('expires_in') || 3600) });
  },
  async token(){
    if (!session) throw new Error('请先登录');
    if (DEMO || session.expires_at - 60 > Date.now()/1000) return session.access_token;
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method:'POST', headers:{ apikey:SUPABASE_ANON_KEY, 'Content-Type':'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (!r.ok) { signOut(); throw new Error(L('登录已过期，请重新登录', 'Your sign-in expired. Please sign in again')); }
    const j = await r.json();
    saveSession({ ...session, access_token:j.access_token, refresh_token:j.refresh_token, expires_at:j.expires_at || (Date.now()/1000 + (j.expires_in || 3600)) });
    return session.access_token;
  },
};
function saveSession(s){ session = s; cache = null; store.set('snowpass_session', s); setTimeout(() => refreshDot(), 0); return s; }
function signOut(){ session = null; pendN = 0; pendAt = 0; store.set('snowpass_session', null); store.sset('snowpass_email', null); setProfile(null); cache = null; location.hash = '#/'; route(); }

/* 个人资料：名字和头像。没设名字时用 Google 名字或邮箱前半段；没头像时显示名字首字母大写 */
let profile = store.get('snowpass_profile') || {};
function setProfile(p){ profile = p || {}; store.set('snowpass_profile', p && session ? { ...p, uid:session.uid } : null); }
if (session && profile.uid !== session.uid) profile = {};
const displayName = () => profile.name || session?.gname || (session?.email || '').split('@')[0] || '?';
const initial = () => ([...displayName()][0] || '?').toUpperCase();
async function loadProfile(){ if (!session) return; try { setProfile(await api.getProfile() || {}); } catch {} }

