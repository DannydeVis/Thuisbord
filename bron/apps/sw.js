/* Bewaart de app op het toestel, zodat hij snel opent en ook werkt zonder internet. Versie %%VERSIE%% */
const N = 'thuis-%%APP%%', KLEIN = %%KLEIN%%;
const PLAAT = %%PLAAT%%; // elk plaatje met een vingerafdruk, dan valt het op als er een veranderd is
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(N).then((c) => c.addAll(['./', 'manifest.json', 'icoon.png'].map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// Veranderde plaatjes gaan weg, kleine plaatjes komen alvast binnen. De app vraagt hierom na het openen.
async function plaatjes() {
  const c = await caches.open(N), oud = await c.match('plaatjes').then((r) => r && r.json()).catch(() => null) || {};
  for (const p in oud) if (oud[p] !== PLAAT[p]) await c.delete(p);
  await c.put('plaatjes', new Response(JSON.stringify(PLAAT)));
  for (const p of Object.keys(PLAAT)) if (KLEIN.test(p) && !(await c.match(p))) { try { const r = await fetch(p, { cache: 'no-cache' }); if (r.ok) await c.put(p, r); } catch { return; } }
}
self.addEventListener('message', (e) => { if (e.data === 'plaatjes') e.waitUntil(plaatjes()); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), hier = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(hier) || u.pathname.endsWith('versie.json')) return;
  const bewaar = (k, r) => { if (r.ok) { const q = r.clone(); caches.open(N).then((c) => c.put(k, q)); } return r; }, uit = (k) => caches.open(N).then((c) => c.match(k));
  if (u.pathname.startsWith(hier + 'img/')) return e.respondWith(uit(e.request).then((r) => r || fetch(e.request).then((v) => bewaar(e.request, v))));
  const pagina = e.request.mode === 'navigate', sleutel = pagina ? './' : e.request;
  if (pagina && u.pathname !== hier) return;
  const vers = fetch(pagina ? hier : e.request, { cache: 'no-cache' }).then((r) => bewaar(sleutel, r));
  e.respondWith(Promise.race([vers, new Promise((_, nee) => setTimeout(nee, 3500))]).catch(() => uit(sleutel).then((r) => r || vers)));
});
%%EXTRA%%
