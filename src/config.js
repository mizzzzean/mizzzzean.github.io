/* SCRIPT
   Contents (search for "§N" to jump; the section markers are navigation only):
     §1 Config
     §2 Gear types and language
     §3 Utilities and local storage
     §4 Auth and session
     §5 Supabase layer (all server calls)
     §6 DEMO backend (data in the browser)
     §7 Shared snippets
     §8 Sign-in page
     §9 Find page (找雪具)
     §10 My listings (我的雪具)
     §11 Profile
     §12 Privacy page
     §13 Publish / edit sheet
     §14 Admin
     §15 Router and boot
   New JS from a helper goes in its own marked block next to the section it belongs to,
   e.g. "===== §admin gate (puppy) =====" … "===== end §admin gate =====", each as a block comment.
*/
/* ===== §1 Config ===== */
/* ================= 配置 =================
   接好 Supabase 后，把下面两项换成你自己项目的值
   （Supabase 后台 → Project Settings → API）。
   留空时网站以「预览模式」运行，数据只存在当前浏览器里。 */
const SUPABASE_URL = 'https://rwevaewycrwvdxtddoox.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5z__96qJsmZHZK5zfocj6g_HDqvUKb0';   // 公开钥匙，本来就是给网页用的
const BUILD = '20261209090723';   // 上线时由 deploy.sh 换成版本号；网页发现线上有新版本会自己刷新
const GOOGLE_ON = true;   // Google 登录已在 Google Cloud（项目 be4itmelts）和 Supabase 登记好
const AI_ON = false;       // AI 助手（小暗号）：服务器那头还没建，先整块藏起来。改成 true 就回来

/* ===== §2 Gear types and language ===== */
/* ================= 物品类型和语言 ================= */
// 数据库里的 pass_brand 现在存物品类型；选「其他」时 pass_product 存用户自己写的名字。旧的雪卡（epic / ikon / summit）页面不再显示
const GEAR = { snowboard:['单板', 'Snowboard'], ski:['双板', 'Skis'], pants:['雪裤', 'Pants'], goggles:['雪镜', 'Goggles'], other:['其他物品', 'Something else'] };   // ZZ 12/9：只留这五种
const GEAR_KEYS = Object.keys(GEAR);
let lang = (() => { try { return localStorage.getItem('bim_lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })();
const L = (zh, en) => lang === 'en' ? en : zh;
function setLang(v){ lang = v; try { localStorage.setItem('bim_lang', v); } catch {} route(); }
const contacts = () => [ ['wechat', L('微信', 'WeChat')], ['instagram', 'Instagram'], ['xhs', L('小红书', 'RedNote')] ];
const WD = () => L(['日','一','二','三','四','五','六'], ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']);
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];


