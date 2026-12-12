/* ===== §3 Utilities and local storage ===== */
/* ================= 工具 ================= */
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayStr = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const md = s => { const d = parseYmd(s); return `${d.getMonth()+1}/${d.getDate()}`; };
const wd = s => L('周', '') + WD()[parseYmd(s).getDay()];
const fmtDay = s => `${md(s)} ${wd(s)}`;
const monthKey = d => ({ y:d.getFullYear(), m:d.getMonth() });
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sym = c => c === 'RMB' ? '¥' : '$';
function toast(msg){ const t=$('#toast'); t.textContent=msg;
  const top = !!document.querySelector('dialog[open]') && !!t.showPopover;   // 有对话框开着：放到最上层，不被挡住
  if (top) { t.popover = 'manual'; try { t.hidePopover(); } catch {} try { t.showPopover(); } catch {} }
  t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(()=>{ t.classList.remove('show'); if (top) setTimeout(() => { try { t.hidePopover(); } catch {} }, 250); },1800); }
async function copy(text){
  try { await navigator.clipboard.writeText(text); toast(L('已复制', 'Copied')); }
  catch { const i=document.createElement('textarea'); i.value=text; document.body.appendChild(i); i.select(); try{document.execCommand('copy'); toast(L('已复制', 'Copied'));}catch{toast(L('复制失败，请长按手动复制', 'Could not copy. Press and hold to copy it yourself'));} i.remove(); }
}
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  sget(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k,v){ try { v==null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,v); } catch {} },
};

/* ===== §motion (puppy) ===== 动画小工具（抄自 Elsewhere public/motion.js，去掉 export）；Dev A 在 M0 之后维护 */
const prefersMotion = () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeInOut = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (from, to, t) => Array.isArray(from) ? from.map((v, i) => lerp(v, to[i], t)) : lerp(from, to, t);
function tween(duration, onFrame, { ease = easeInOut, onDone } = {}){
  if (!prefersMotion() || duration <= 0) { onFrame(1); onDone?.(); return () => {}; }
  let raf = 0, cancelled = false; const start = performance.now();
  const step = now => { if (cancelled) return; const t = Math.min(1, (now - start) / duration); onFrame(ease(t)); if (t < 1) raf = requestAnimationFrame(step); else onDone?.(); };
  raf = requestAnimationFrame(step);
  return () => { cancelled = true; cancelAnimationFrame(raf); };
}
function replay(el, className){ if (!el || !prefersMotion()) return; el.classList.remove(className); void el.getBoundingClientRect(); el.classList.add(className); el.addEventListener('animationend', () => el.classList.remove(className), { once:true }); }
// 读一个时长 token，返回毫秒（「减少动态效果」时是 0）
function durMs(name){ const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); const n = parseFloat(v) || 0; return /ms$/.test(v) ? n : n * 1000; }
/* ===== end §motion ===== */
