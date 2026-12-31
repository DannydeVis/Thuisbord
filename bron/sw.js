/* Bewaart de pagina, zodat het bord ook opstart als de wifi er even niet is. */
const N = 'thuisbord';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(N).then((c) => c.addAll(['./', 'icoon.png']))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('versie.json') || /\/(recepten|sport)\//.test(u.pathname)) return; // de andere apps regelen dit zelf
  const pagina = e.request.mode === 'navigate', sleutel = pagina ? './' : e.request;
  const vers = fetch(pagina ? u.href.split('#')[0] : e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(N).then((c) => c.put(sleutel, k)); } return r; });
  const oud = () => caches.match(sleutel);
  e.respondWith(Promise.race([vers, new Promise((_, nee) => setTimeout(nee, 5000))]).catch(() => oud().then((r) => r || vers)));
});
