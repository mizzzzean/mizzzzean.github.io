/* BeforeItMelts service worker: the app shell opens fast even on a slow connection.
   - Only same-origin GET requests are handled. Supabase (its API and auth), Google sign-in and fonts are other
     origins, so they always go straight to the network and are never cached.
   - Network first, with the cache as a fallback (after 3 s, or when offline). The page, styles and scripts are
     always the freshest when the network answers, so a new deploy shows on the next load: no version juggling.
   - version.txt (the page's own update check) is never cached. */
const CACHE = 'bim-shell-v1', WAIT = 3000;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add('./')).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin || /\/version\.txt$/.test(u.pathname)) return;
  const nav = req.mode === 'navigate', key = nav ? './' : req;   // every page is the same index.html (the routes are in the hash)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(res => { if (res.ok && res.type === 'basic') cache.put(key, res.clone()).catch(() => {}); return res; });
    const late = new Promise(r => setTimeout(r, WAIT));
    try {
      const first = await Promise.race([net, late]);
      if (first) return first;   // the network answered in time
      return (await cache.match(key, { ignoreSearch: nav })) || await net;   // slow: the cached copy if there is one
    } catch {
      const hit = await cache.match(key, { ignoreSearch: nav }); if (hit) return hit; throw new Error('offline');
    }
  })());
});
