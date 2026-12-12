/* ===== §5 Supabase layer (all server calls) ===== */
/* ================= 后端：Supabase ================= */
const supa = {
  async headers(){ const t = await auth.token(); return { apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${t}`, 'Content-Type':'application/json' }; },
  async get(path){
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: await this.headers() });
    if (!r.ok) throw new Error(L('加载失败，请刷新重试', 'Could not load. Refresh and try again'));
    return r.json();
  },
  async rpc(fn, body, anon){
    const headers = anon ? { apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type':'application/json' } : await this.headers();
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method:'POST', headers, body: JSON.stringify(body) });
    const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch {}
    if (!r.ok) { const e = new Error((data && data.message) || ''); e.code = data && data.code; throw e; }   // code: PGRST202 = 数据库里还没有这个函数
    return data;
  },
};
const realApi = {
  listPublic: () => supa.get('public_listings?select=*&order=pinned.desc,updated_at.desc'),
  listGuest: async () => { const r = await fetch(`${SUPABASE_URL}/rest/v1/guest_listings?select=*&order=pinned.desc,updated_at.desc`, { headers:{ apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}` } }); if (!r.ok) throw new Error(L('加载失败，请刷新重试', 'Could not load. Refresh and try again')); return r.json(); },
  myListings: () => supa.rpc('my_listings', {}),
  getProfile: () => supa.rpc('my_profile', {}),
  setEmailOn: v => supa.rpc('set_email_on', { v }),
  setLevel: v => supa.rpc('set_level', { v }),
  myAlerts: () => supa.rpc('my_alerts', {}),
  addAlert: (pass_product, day, gender, intro) => supa.rpc('add_alert', { pass_product, day, gender, intro: intro || '' }),
  myWishes: () => supa.rpc('my_wishes', {}),
  deleteAlert: alert_id => supa.rpc('delete_alert', { alert_id }),
  report: (listing_id, reason) => supa.rpc('report_listing', { listing_id, reason }),
  adminReports: pw => supa.rpc('admin_reports', { pw }, !session),
  adminUsers: pw => supa.rpc('admin_users', { pw }, !session),
  adminCloseReport: (pw, report_id) => supa.rpc('admin_close_report', { pw, report_id }, !session),
  saveProfile: (name, avatar, ride, base) => supa.rpc('save_profile', { name, avatar, ride, base }),
  myKey: () => supa.rpc('my_api_key', {}),
  createKey: () => supa.rpc('create_api_key', {}),
  setKeyOn: v => supa.rpc('set_api_key_active', { v }),
  book: (listing_id, days, note) => supa.rpc('book_days', { listing_id, days, note }),
  myBookings: () => supa.rpc('my_bookings', {}),
  cancelBooking: (listing_id, day) => supa.rpc('cancel_booking', { listing_id, day }),
  approveBooking: (listing_id, day) => supa.rpc('approve_booking', { listing_id, day }),
  create: (listing, days, website) => supa.rpc('create_listing', { listing, days, website }),
  update: (listing_id, listing, days) => supa.rpc('update_listing', { listing_id, listing, days }),
  setStatus: (listing_id, new_status) => supa.rpc('set_listing_status', { listing_id, new_status }),
  remove: listing_id => supa.rpc('delete_listing', { listing_id }),
  adminList: pw => supa.rpc('admin_list', { pw }, !session),
  adminCreate: (pw, listing, days) => supa.rpc('admin_create', { pw, listing, days }, !session),
  adminUpdate: (pw, listing_id, listing, days) => supa.rpc('admin_update', { pw, listing_id, listing, days }, !session),
  adminSetStatus: (pw, listing_id, new_status) => supa.rpc('admin_set_status', { pw, listing_id, new_status }, !session),
  adminDelete: (pw, listing_id) => supa.rpc('admin_delete', { pw, listing_id }, !session),
  /* ===== §security (puppy): calls added with migrations 202612091000–202612091030 ===== */
  isAdmin: () => supa.rpc('is_admin', {}, !session),
  approveRequest: request_id => supa.rpc('approve_request', { request_id }),
  declineRequest: request_id => supa.rpc('decline_request', { request_id }),
  /* ===== end §security ===== */
};

