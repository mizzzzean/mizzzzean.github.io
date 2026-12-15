/* ===== §6 DEMO backend (data in the browser) ===== */
/* ================= 后端：预览模式（存在浏览器里）================= */
const DEMO_PW = 'demo1234';
const demoApi = (() => {
  const KEY = 'snowpass_demo_v14', PKEY = 'snowpass_demo_profiles', AKEY = 'snowpass_demo_alerts', RKEY = 'snowpass_demo_reports';
  const rid = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const now = () => new Date().toISOString();
  function seed(){
    const t = new Date(); const d = n => ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate()+n));
    const A = n => ({ day:d(n), status:'available' });
    const R = (n, renter, price, dep, back) => ({ day:d(n), status:'rented', renter, price, deposit:!!dep, deposit_amount:dep || null, deposit_back:!!back, note:'' });
    const L = (o, days) => ({ id:rid(), owner:'demo:someone', status:'active', created_by:'holder', created_at:now(), updated_at:now(),
      pass_product:'', city:'', price:null, currency:'USD', notes:'', wechat:'', instagram:'', xhs:'', ...o, days });
    return [
      L({ gender:'f', pass_brand:'snowboard', size:'146', resorts:['Winter Park', 'Copper Mountain'], city:'Denver 80202', specs:{ len:146, bind:'S', stance:52, angF:15, angB:-6, foot:'regular' }, nickname:'Lily', wechat:'lily_ski_demo', price:25, rules:['wax_ok','late_tell','damage_pay'], pickup_slot:'am', return_slot:'eve', notes:'Burton 146，固定器 S 码。丹佛市区当面交接。' },
        [A(0),A(1),A(2),A(5),A(6),A(7),A(12),A(13),A(14)]),
      L({ gender:'m', vibe:'e', pass_brand:'ski', size:'170', resorts:['Crystal Mountain', 'Stevens Pass', 'The Summit at Snoqualmie'], city:'西雅图98105', specs:{ len:170, din:'7', bsl:305 }, nickname:'阿杰', xhs:'阿杰滑雪中', instagram:'ajie.rides', rules:['还之前打个蜡，擦干再还。只能自己用，别转借。'], return_city:'Bellevue 98004', pickup_slot:'pm', return_slot:'pm', price:30, price_weekend:40, notes:'170 全能板，带雪杖。UW 附近自取。', notes_weekend:'170 全能板，带雪杖。UW 附近自取。' },
        [A(0),A(2),A(3),A(4),A(8),A(9),A(15),A(16)]),
      L({ gender:'', vibe:'i', pass_brand:'goggles', size:'均码', city:'Bellevue 98004', specs:{ size:'均码' }, nickname:'Momo', wechat:'momo_demo', price:8, notes:'Smith 柱面镜，很新。' },
        [A(0),A(1),A(3),A(4),A(10),A(11),A(20),A(21),A(22)]),
      L({ gender:'m', pass_brand:'pants', size:'M', city:'Salt Lake City 84101', specs:{ size:'M', fit:'m' }, nickname:'Kevin', instagram:'kevin.shreds', price:10, notes:'Burton 背带裤，M 码。' },
        [A(1),A(3),A(4),A(9),A(23),A(24)]),
      // v11：其他物品 + 多几块板，按日子、尺码、雪场筛选时都有东西（示例数据，人名和账号都是编的）
      L({ gender:'f', pass_brand:'snowboard', size:'152', resorts:['Crystal Mountain'], city:'Seattle 98115', specs:{ len:152, bind:'M', stance:54, foot:'goofy' }, nickname:'Coco', wechat:'coco_board_demo', price:28, price_weekend:32, notes:'Jones 全山板，软硬适中，适合刚会换刃。固定器 M 码。' },
        [A(0),A(1),A(4),A(5),A(6),A(11),A(12)]),
      L({ gender:'m', pass_brand:'ski', size:'177', resorts:['Brighton', 'Solitude', 'Snowbird'], city:'Salt Lake City 84106', specs:{ len:177, din:'8.5', bsl:315 }, nickname:'Dan', instagram:'dan.turns.demo', price:35, price_weekend:45, notes:'Salomon 双板，雪鞋 27.5 能直接上。周末价高一点。' },
        [A(2),A(3),A(5),A(6),A(9),A(16)]),
      L({ gender:'', pass_brand:'snowboard', size:'158', city:'Bellevue 98004', specs:{ len:158, bind:'L', angF:12, angB:-12 }, nickname:'Yuki', xhs:'Yuki滑雪日记', price:30, notes:'Capita 公园板，板底刚打过蜡。' },
        [A(1),A(2),A(6),A(7),A(13),A(14)]),
      L({ gender:'', pass_brand:'other', pass_product:'头盔', size:'M 55–59cm', resorts:['Stevens Pass'], city:'Seattle 98103', item_icon:'helmet', specs:{ size:'M' }, nickname:'Mina', wechat:'mina_helmet_demo', price:8, notes:'Smith 头盔，带 MIPS，可调大小。' },
        [A(0),A(1),A(2),A(5),A(6),A(9)]),
      L({ gender:'m', pass_brand:'other', pass_product:'雪鞋', size:'26.5', city:'Bellevue 98004', item_icon:'boots', specs:{ size:'26.5' }, nickname:'Leo', instagram:'leo.boots.demo', price:12, notes:'Burton 单板鞋，BOA 快穿，穿过一季。' },
        [A(1),A(2),A(3),A(7),A(8),A(13)]),
      L({ gender:'', pass_brand:'other', pass_product:'雪杖', size:'120 cm', resorts:['Winter Park', 'Eldora'], city:'Denver 80205', item_icon:'poles', specs:{ size:'120 cm' }, nickname:'Nora', wechat:'nora_poles_demo', price:5, notes:'铝合金雪杖一对，长度不能调。' },
        [A(0),A(2),A(4),A(5),A(12)]),
      L({ gender:'f', pass_brand:'other', pass_product:'护具 护臀裤', size:'S', city:'Salt Lake City 84102', item_icon:'pads', specs:{ size:'S' }, nickname:'Jun', xhs:'阿君不摔跤', price:6, notes:'Demon 护臀裤，洗干净了，第一次滑板很有用。' },
        [A(3),A(4),A(5),A(10),A(11)]),
      L({ gender:'', pass_brand:'other', pass_product:'手套', size:'M', city:'Seattle 98122', item_icon:'gloves', specs:{ size:'M' }, nickname:'Ruby', wechat:'ruby_gloves_demo', price:4, notes:'防水分指手套，里面有内胆。' },
        [A(0),A(1),A(2),A(3),A(4),A(6),A(7)]),
      L({ gender:'', pass_brand:'other', pass_product:'滑雪背包', size:'25L', resorts:['Copper Mountain', 'Breckenridge'], city:'Denver 80202', item_icon:'backpack', specs:{ size:'25L' }, nickname:'Owen', instagram:'owen.packs.demo', price:7, notes:'Dakine 背包，背后能挂板，有水袋仓。' },
        [A(5),A(6),A(7),A(8)]),
      // v14：卡片图标的其他物品（是装雪票的臂带卡套，不是雪票本身：雪票不能转借）
      L({ gender:'', pass_brand:'other', pass_product:'雪卡卡套（臂带）', size:'均码', resorts:['Stevens Pass', 'Crystal Mountain'], city:'Seattle 98105', item_icon:'card', specs:{ size:'均码' }, nickname:'Kai', wechat:'kai_armband_demo', price:2, notes:'套在胳膊上的卡套，雪票放进去，过闸时抬手一刷就行，不用脱手套掏口袋。有伸缩扣，套在雪服外面也够长。' },
        [A(0),A(1),A(2),A(5),A(6),A(12),A(13)]),
    ];
  }
  const load = () => sweep(store.get(KEY) || (() => { const s = seed(); store.set(KEY, s); return s; })());
  // §security (puppy): 48 小时没同意的预约自动变回可租（和数据库里的 _expire_holds 一样）
  const sweep = all => { const n = Date.now(); all.forEach(l => (l.days || []).forEach(d => { if (d.status === 'pending' && d.expires_at && Date.parse(d.expires_at) < n) {
    Object.assign(d, { status:'available', note:'' }); ['booked_by', 'booker_email', 'booked_at', 'expires_at', 'request_id'].forEach(k => delete d[k]); } })); return all; };
  const save = all => store.set(KEY, all);
  const pub = l => { const { owner, days, ...rest } = l; const t = todayStr();
    const { wechat, instagram, xhs, ...open } = rest;
    return { ...open, is_mine: !!session && owner === session.uid, available_days: days.filter(x => x.status === 'available' && x.day >= t).map(x => x.day).sort() }; };
  const full = l => { const { owner, ...rest } = l; const o = JSON.parse(JSON.stringify(rest)); o.days.forEach(d => delete d.booked_by); return o; };
  const keepBooked = (l, days) => { const b = (l.days || []).filter(d => d.status === 'booked' || d.status === 'pending'); const taken = new Set(b.map(d => d.day)); return [...cleanDays(days).filter(d => !taken.has(d.day)), ...b]; };
  const clean = p => {
    if (p.pass_brand === 'other' && !p.pass_product) throw new Error('请写一下是什么东西');
    if (!p.nickname?.trim()) throw new Error('请填写称呼');
    if (!p.wechat && !p.instagram && !p.xhs) throw new Error('微信、Instagram、小红书至少填一个');
    return { ...p, price: p.price === '' || p.price == null ? null : Number(p.price), price_weekend: p.price_weekend === '' || p.price_weekend == null ? null : Number(p.price_weekend) };
  };
  const num = v => v === '' || v == null ? null : Number(v);
  const cleanDays = days => days.map(x => ({ ...x, price:num(x.price), deposit_amount:num(x.deposit_amount) }));
  const wait = v => new Promise(r => setTimeout(() => r(v), 80));
  const me = () => { if (!session) throw new Error('请先登录'); return session.uid; };
  const mine = (all, id) => { const l = all.find(x => x.id === id && x.owner === me()); if (!l) throw new Error('找不到这件东西'); return l; };
  const chkPw = pw => { if (pw !== DEMO_PW) throw new Error('管理员密码错误（预览模式密码：demo1234）'); };
  return {
    async getProfile(){ return wait((store.get(PKEY) || {})[me()] || {}); },
    async saveProfile(name, avatar, ride, base){ const all = store.get(PKEY) || {}; all[me()] = { ...all[me()], name:String(name).slice(0, 30), avatar:avatar || '', ride:ride || '', base:String(base || '').slice(0, 60) }; store.set(PKEY, all); return wait(null); },
    async myKey(){ const k = (store.get(PKEY) || {})[me()]?.key; return wait(k ? { prefix:k.prefix, active:k.active } : null); },
    async createKey(){ const all = store.get(PKEY) || {}; const key = 'bim_' + rid().slice(0, 24); all[me()] = { ...all[me()], key:{ prefix:key.slice(0, 8), active:true } }; store.set(PKEY, all); return wait(key); },
    async setKeyOn(v){ const all = store.get(PKEY) || {}; if (all[me()]?.key) all[me()].key.active = !!v; store.set(PKEY, all); return wait(null); },
    async setLevel(v){ const all = store.get(PKEY) || {}; all[me()] = { ...all[me()], level:v || '' }; store.set(PKEY, all); return wait(null); },
    async setEmailOn(v){ const all = store.get(PKEY) || {}; all[me()] = { ...all[me()], email_on:!!v }; store.set(PKEY, all); return wait(null); },
    async myAlerts(){ const u = me(), t = todayStr(); return wait((store.get(AKEY) || []).filter(a => a.user === u && a.day >= t).sort((a,b) => a.day.localeCompare(b.day))); },
    async myWishes(){ const u = me(); const mine = load().filter(l => l.owner === u && l.status === 'active'); const t = todayStr();
      return wait((store.get(AKEY) || []).filter(a => a.day >= t && mine.some(l => l.pass_brand === a.pass_product && (!a.gender || !l.gender || a.gender === l.gender)))); },
    async addAlert(pass_product, day, gender, intro){ const u = me(); const all = store.get(AKEY) || [];
      if (day <= todayStr()) throw new Error('请选明天或以后的日期');
      if (all.some(a => a.user === u && a.day === day && a.pass_product === pass_product && a.gender === gender)) throw new Error('这个提醒已经有了');
      if (all.filter(a => a.user === u).length >= 20) throw new Error('提醒太多了，先删掉几个');
      all.push({ id:rid(), user:u, pass_product:pass_product || '', gender:gender || '', day, intro:String(intro || '').slice(0, 150) }); store.set(AKEY, all); return wait(null); },
    async deleteAlert(id){ const u = me(); store.set(AKEY, (store.get(AKEY) || []).filter(a => !(a.id === id && a.user === u))); return wait(null); },
    async report(id, reason){ me(); const l = load().find(x => x.id === id); if (!l) throw new Error('找不到这件东西');
      const all = store.get(RKEY) || []; all.push({ id:rid(), listing_id:id, pass_product:l.pass_product, nickname:l.nickname, reason:String(reason).slice(0, 300), reporter_email:session.email, created_at:now() }); store.set(RKEY, all); return wait(null); },
    async adminUsers(pw){ chkPw(pw); return wait([{ email:'a@b.co', name:'阿杰', created_at:'2026-12-08T10:00:00Z', last_sign_in_at:'2026-12-08T12:00:00Z', google:false, passes:1, bookings:2 }, { email:'lily@example.com', name:'', created_at:'2026-12-07T10:00:00Z', last_sign_in_at:null, google:true, passes:0, bookings:0 }]); },
    async adminReports(pw){ chkPw(pw); return wait((store.get(RKEY) || []).slice().reverse()); },
    async adminCloseReport(pw, id){ chkPw(pw); store.set(RKEY, (store.get(RKEY) || []).filter(r => r.id !== id)); return wait(null); },
    async listGuest(){ const t = todayStr(); return wait(load().filter(l => l.status === 'active' && l.days.some(x => x.status === 'available' && x.day >= t)).map(pub).map(({ wechat, instagram, xhs, price, price_weekend, currency, notes, available_days, nickname, city, ...rest }) => GUEST_AREA ? { ...rest, area: (String(city || '').normalize('NFKC').match(/(?:^|\D)(\d{3})\d{2}(?:-\d{4})?(?!\d)/) || [])[1] || null } : rest).sort((a,b) => b.updated_at.localeCompare(a.updated_at))); },
    async listPublic(){ me(); return wait(load().filter(l => l.status === 'active').map(pub).sort((a,b) => b.updated_at.localeCompare(a.updated_at))); },
    async myListings(){ const u = me(); return wait(load().filter(l => l.owner === u).map(full).sort((a,b) => b.created_at.localeCompare(a.created_at))); },
    async create(listing, days, website){ if (website) throw new Error('提交失败'); const all = load();
      const l = { id:rid(), owner:me(), status:'active', created_by:'holder', created_at:now(), updated_at:now(), ...clean(listing), days:cleanDays(days) };
      all.push(l); save(all); return wait(l.id); },
    async update(id, listing, days){ const all = load(); const l = mine(all, id); Object.assign(l, clean(listing), { days:keepBooked(l, days), updated_at:now() }); save(all); return wait(null); },
    async book(id, days, note){ const u = me(); const all = load(); const l = all.find(x => x.id === id && x.status === 'active');
      if (!l) throw new Error('找不到这件东西'); if (l.owner === u) throw new Error('不能预约自己的东西');
      if (!days.length) throw new Error('请先选日期');
      const uq = [...new Set(days)].sort(); if (uq.length !== spanDays(uq[0], uq[uq.length - 1]).length) throw new Error('要选连着的日子，中间不能断开');   // 和服务器 202612121000 一样
      const hit = days.map(d => l.days.find(x => x.day === d && x.status === 'available'));
      if (hit.some(x => !x)) throw new Error('有的日期刚被别人约走了，请刷新再选');
      const request_id = rid(), expires_at = new Date(Date.now() + 48 * 3600e3).toISOString();
      hit.forEach(x => Object.assign(x, { status:'pending', booked_by:u, booker_email:session.email, note:String(note || '').slice(0, 200), booked_at:now(), expires_at, request_id }));
      save(all); return wait({ request_id, expires_at }); },
    async myBookings(){ const u = me(); const out = [];
      load().forEach(l => l.days.forEach(d => { if ((d.status === 'booked' || d.status === 'pending') && d.booked_by === u) out.push({ listing_id:l.id, day:d.day, status:d.status, note:d.note, expires_at:d.status === 'pending' ? d.expires_at || null : null, request_id:d.request_id || null, pass_brand:l.pass_brand, pass_product:l.pass_product, gender:l.gender || '', size:l.size || '', specs:l.specs || null, nickname:l.nickname, city:l.city, price:l.price, price_weekend:l.price_weekend, currency:l.currency, rules:l.rules || [], return_city:l.return_city || null, pickup_slot:l.pickup_slot || '', return_slot:l.return_slot || '', ...(d.status === 'booked' ? { wechat:l.wechat, instagram:l.instagram, xhs:l.xhs } : {}) }); }));
      return wait(out.sort((a,b) => a.day.localeCompare(b.day))); },
    async cancelBooking(id, day){ const u = me(); const all = load(); const l = all.find(x => x.id === id); const d = l && l.days.find(x => x.day === day && (x.status === 'booked' || x.status === 'pending'));
      if (!d || (d.booked_by !== u && l.owner !== u)) throw new Error('找不到这个预约');
      Object.assign(d, { status:'available', note:'' }); delete d.booked_by; delete d.booker_email; delete d.booked_at; delete d.expires_at; delete d.request_id; save(all); return wait(null); },
    async approveBooking(id, day){ const all = load(); const d = mine(all, id).days.find(x => x.day === day && x.status === 'pending');
      if (!d) throw new Error('找不到这个预约'); d.status = 'booked'; delete d.expires_at; save(all); return wait(null); },
    /* ===== §security (puppy): DEMO versions of the new calls ===== */
    async isAdmin(){ const e = new Error('Could not find the function public.is_admin'); e.code = 'PGRST202'; throw e; },   // 预览模式照旧用密码 demo1234
    async approveRequest(rq){ const all = load(); const ds = all.filter(l => l.owner === me()).flatMap(l => l.days).filter(d => d.request_id === rq && d.status === 'pending');
      if (!ds.length) throw new Error('这个预约已经过期或被取消了'); ds.forEach(d => { d.status = 'booked'; delete d.expires_at; }); save(all); return wait({ days:ds.length }); },
    async declineRequest(rq){ const all = load(); const ds = all.filter(l => l.owner === me()).flatMap(l => l.days).filter(d => d.request_id === rq && d.status === 'pending');
      if (!ds.length) throw new Error('这个预约已经过期或被取消了');
      ds.forEach(d => { Object.assign(d, { status:'available', note:'' }); ['booked_by', 'booker_email', 'booked_at', 'expires_at', 'request_id'].forEach(k => delete d[k]); }); save(all); return wait({ days:ds.length }); },
    /* ===== end §security ===== */
    // §rentals (puppy)：预览模式给「我的租赁」放几条例子（每个账号一次）：等回复、已同意、以前的、一条没约成，和一件别人想约的我的雪具
    async seedRentals(){ const u = me(), k = 'bim_demo_rentals2:' + u; if (store.get(k)) return; const all = load();
      const t = new Date(), d = n => ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n)), others = all.filter(l => l.owner !== u);
      const take = (l, n, extra) => { let x = l.days.find(y => y.day === d(n)); if (!x) { x = { day:d(n), status:'available' }; l.days.push(x); }
        Object.assign(x, { booked_by:u, booker_email:session.email, note:L('去 Crystal Mountain', 'Going to Crystal Mountain'), booked_at:now(), request_id:rid() }, extra); };
      if (others[0]) { const rq = rid(); [5, 6].forEach(n => take(others[0], n, { status:'pending', request_id:rq, expires_at:new Date(Date.now() + 31 * 3600e3).toISOString() })); }
      if (others[1]) take(others[1], 9, { status:'booked' });
      if (others[2]) take(others[2], -8, { status:'booked' });
      all.push({ id:rid(), owner:u, status:'active', created_by:'holder', created_at:now(), updated_at:now(), pass_brand:'goggles', pass_product:'', gender:'', size:'S', specs:{ size:'S' }, city:'Seattle 98105', nickname:displayName() || 'Me', wechat:'me_demo', instagram:'', xhs:'', price:6, currency:'USD', notes:L('Oakley 雪镜，粉色镜片。', 'Oakley goggles, pink lens.'),
        days:[{ day:d(3), status:'pending', booked_by:'demo:pat', booker_email:'pat@example.com', note:L('去 Stevens Pass；第一次滑双板', 'Going to Stevens Pass; first time on skis'), booked_at:now(), expires_at:new Date(Date.now() + 20 * 3600e3).toISOString(), request_id:rid() }, { day:d(4), status:'available' }, { day:d(10), status:'available' }] });
      // my own gear (v2): one lent out and in use now, one lent out and coming up, two posted but never rented yet
      const mineL = (o, days) => all.push({ id:rid(), owner:u, status:'active', created_by:'holder', created_at:now(), updated_at:now(), gender:'', pass_product:'', currency:'USD', wechat:'me_demo', instagram:'', xhs:'',
        nickname:displayName() || 'Me', city:'Seattle 98105', ...o, days });
      const lent = (n, who, email, note, rq) => ({ day:d(n), status:'booked', booked_by:'demo:' + who, booker_email:email, note, booked_at:now(), request_id:rq });
      const free = n => ({ day:d(n), status:'available' });
      { const rq = rid(); mineL({ pass_brand:'snowboard', size:'150', gender:'f', specs:{ len:150, bind:'M', stance:52, foot:'regular' }, resorts:['Stevens Pass'], price:24, price_weekend:28, notes:L('Burton 全山板，固定器 M 码。刚打过蜡。', 'Burton all-mountain board, M bindings, freshly waxed.') },
        [lent(-1, 'ivy', 'ivy@example.com', L('去 Stevens Pass 两天', 'Two days at Stevens Pass'), rq), lent(0, 'ivy', 'ivy@example.com', L('去 Stevens Pass 两天', 'Two days at Stevens Pass'), rq), free(9), free(10)]); }
      { const rq = rid(); mineL({ pass_brand:'ski', size:'165', gender:'m', specs:{ len:165, din:'6.5', bsl:300 }, resorts:['Crystal Mountain', 'The Summit at Snoqualmie'], price:30, notes:L('Rossignol 双板，适合中级，雪鞋 26 码能直接穿上。', 'Rossignol skis for intermediates; fits a 26 boot.') },
        [lent(4, 'leo', 'leo@example.com', L('周末去 Crystal，第二次滑', 'Crystal this weekend, my second time'), rq), lent(5, 'leo', 'leo@example.com', L('周末去 Crystal，第二次滑', 'Crystal this weekend, my second time'), rq), free(11)]); }
      mineL({ pass_brand:'other', pass_product:L('雪卡卡套（臂带）', 'Pass holder armband'), item_icon:'card', size:'均码', specs:{ size:'均码' }, price:2, notes:L('臂带卡套，雪票放进去抬手就能刷，有两个。', 'Armband holder for your pass; I have two.') }, [free(1), free(2), free(6), free(13)]);
      mineL({ pass_brand:'pants', size:'S', gender:'f', specs:{ size:'S', fit:'f' }, price:8, notes:L('黑色雪裤，S 码，膝盖有加厚。', 'Black snow pants, size S, padded knees.') }, [free(2), free(3), free(7), free(8)]);
      save(all); store.set(k, 1);
      try { localStorage.setItem('bim_req:' + u, JSON.stringify({ seedgone: { key:'seedgone', listing_id:'gone', days:[d(2)], status:'pending', expires_at:null, item:L('双板', 'Skis'), who:'Sam', seenAt:Date.now() } })); } catch {}
      return wait(null); },
    async setStatus(id, s){ const all = load(); mine(all, id).status = s; save(all); return wait(null); },
    async remove(id){ const all = load(); mine(all, id); save(all.filter(l => l.id !== id)); return wait(null); },
    async adminList(pw){ chkPw(pw); return wait(load().map(full).sort((a,b) => b.created_at.localeCompare(a.created_at))); },
    async adminCreate(pw, listing, days){ chkPw(pw); const all = load(); const l = { id:rid(), owner:null, status:'active', created_by:'admin', created_at:now(), updated_at:now(), ...clean(listing), days:cleanDays(days) }; all.push(l); save(all); return wait(l.id); },
    async adminUpdate(pw, id, listing, days){ chkPw(pw); const all = load(); const l = all.find(x => x.id === id); Object.assign(l, clean(listing), { days:keepBooked(l, days), updated_at:now() }); save(all); return wait(null); },
    async adminSetStatus(pw, id, s){ chkPw(pw); const all = load(); all.find(x => x.id === id).status = s; save(all); return wait(null); },
    async adminDelete(pw, id){ chkPw(pw); save(load().filter(l => l.id !== id)); return wait(null); },
  };
})();
const api = DEMO ? demoApi : realApi;
// 头像右上角的小红点：自己的雪具里有人申请预约、还没点同意；或者我发出去的预约对方回复了（同意 / 没同意），我还没看
// 按预约算（一个预约选了两天也只算一个），和「我的租赁」里的卡片数一样
let pendN = 0, pendAt = 0, w2Own = 0, w2Rep = 0;
const w2DotText = () => w2Own && w2Rep ? L(`${w2Own} 个等你回复 · ${w2Rep} 个有回复了`, `${w2Own} waiting for you · ${w2Rep} replied`)
  : w2Own ? L(`${w2Own} 个预约等你回复`, `${w2Own} waiting for your reply`) : w2Rep ? L(`${w2Rep} 个预约有回复了`, `${w2Rep} ${w2Rep === 1 ? 'request has' : 'requests have'} a reply`) : L('我租的、我借出的', 'What I rent and what I lend');
function w2PaintDot(){ pendN = w2Own + w2Rep;
  document.querySelectorAll('#meDot,.tb .dot,.pf-rent-dot').forEach(e => e.hidden = !pendN);
  document.querySelectorAll('.dock .tb a[href$="#/rentals"], .dock .tb a[href$="%2Frentals"]').forEach(a => a.classList.toggle('w2-dot', !!pendN));
  const rs = document.querySelector('.pf-rent-tx small'); if (rs) rs.textContent = w2DotText(); }
const setDot = mine => { const t = todayStr(), ks = new Set();
  (mine || []).forEach(l => (l.days || []).forEach(d => { if (d.status === 'pending' && d.day >= t) ks.add(d.request_id || l.id + (d.booker_email || d.day)); }));
  w2Own = ks.size; pendAt = Date.now(); w2PaintDot(); };
function w2SetReplies(n){ w2Rep = n || 0; w2PaintDot(); }
// 只显示雪具，不显示旧雪卡。数据库跑了 202612091010_retire_pass_items 以后，服务器本来就不返回雪卡，这几行什么也不做；
// 在她的数据库跑这个迁移之前留着当保险，跑完以后也可以留着。/ Gear-only filter: a no-op once the pass migration has run.
{ const raw = api.myListings.bind(api); api.myListings = async () => { const r = ((await raw()) || []).filter(isGear); setDot(r); return r; }; }
['listPublic', 'listGuest', 'myBookings'].forEach(k => { const raw = api[k].bind(api); api[k] = async (...a) => ((await raw(...a)) || []).filter(isGear); });
// 在「我的租赁」里改过、下架过的那件：重画时回到那张卡（见 rentals.js w2Edit）；保存 / 删除以后由 route() 重画，编辑窗的关闭就不用再画一次
{ const up = api.update.bind(api), rm = api.remove.bind(api);
  api.update = async (id, ...a) => { const r = await up(id, ...a); if (typeof w2Edit === 'object') Object.assign(w2Edit, { id, at:Date.now(), open:null }); return r; };
  api.remove = async (id, ...a) => { const r = await rm(id, ...a); if (typeof w2Edit === 'object') Object.assign(w2Edit, { id:null, open:null }); return r; }; }
