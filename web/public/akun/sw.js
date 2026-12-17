const V = 'hadir-guru-v1';
const MAX = 120;
const STATIC = /^\/(assets\/|js\/|ill\/|brand\/|tools\/sadira\/pro\/config\.js$|[a-z0-9-]+\.(css|js|png|svg|webmanifest)$)/;
const NEVER = /^\/(api|media|s|admin|donasi)(\/|$)/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.add('/akun/')).catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hadir-guru-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(c) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - MAX; i++) await c.delete(ks[i]);
}

async function put(req, res) {
  if (!res || !res.ok || res.type !== 'basic' || res.headers.get('Cache-Control')?.includes('no-store')) return;
  const c = await caches.open(V);
  await c.put(req, res);
  await trim(c);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || NEVER.test(u.pathname) || u.search.includes('code=')) return;
  if (r.mode === 'navigate') {
    if (u.pathname !== '/akun/' && u.pathname !== '/akun') return;
    e.respondWith(fetch(r).then(res => { e.waitUntil(put(new Request('/akun/'), res.clone())); return res; }).catch(async () => (await caches.match('/akun/')) || Response.error()));
    return;
  }
  if (!STATIC.test(u.pathname)) return;
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { e.waitUntil(put(r, res.clone())); return res; });
    if (hit) { if (!u.pathname.startsWith('/assets/')) e.waitUntil(net.catch(() => undefined)); return hit; }
    return net;
  }));
});
