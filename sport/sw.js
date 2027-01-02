/* Bewaart de app op het toestel, zodat hij snel opent en ook werkt zonder internet. Versie 501b3d984c */
const N = 'thuis-sport', KLEIN = /-[01]\.webp$/;
const PLAAT = {"img/bay-0.webp":"d1444a","img/bay-1.webp":"6d627a","img/bay.webp":"851fcd","img/brug-0.webp":"e2f79e","img/brug-1.webp":"be175f","img/brug.webp":"82feb2","img/crow-0.webp":"d3f416","img/crow-1.webp":"cdc9a7","img/crow.webp":"97e4a3","img/crunch-0.webp":"7af774","img/crunch-1.webp":"50c9ff","img/crunch.webp":"e1e3bb","img/curl-0.webp":"8cc9ae","img/curl-1.webp":"6745b9","img/curl.webp":"359b2d","img/ext-0.webp":"35b028","img/ext-1.webp":"9a8d4e","img/ext.webp":"0e8e18","img/ham-0.webp":"b1565b","img/ham-1.webp":"06e06e","img/ham.webp":"718869","img/incl-0.webp":"610e98","img/incl-1.webp":"160528","img/incl.webp":"5062e7","img/kabelneer-0.webp":"298861","img/kabelneer-1.webp":"dfdefa","img/kabelneer.webp":"b20743","img/kabelzij-0.webp":"4bca2f","img/kabelzij-1.webp":"3b0323","img/kabelzij.webp":"c6ed18","img/kever-0.webp":"d8d930","img/kever-1.webp":"545c18","img/kever.webp":"6c972e","img/kuitpers-0.webp":"2780e1","img/kuitpers-1.webp":"05f28b","img/kuitpers.webp":"1fec04","img/lat-0.webp":"dfd88a","img/lat-1.webp":"4c12fc","img/lat.webp":"7612a1","img/lean-0.webp":"e17427","img/lean-1.webp":"bc2f0b","img/lean.webp":"f77733","img/leg-0.webp":"eca9a7","img/leg-1.webp":"a5d2cf","img/leg.webp":"be70dd","img/low-0.webp":"ba8412","img/low-1.webp":"cd2c15","img/low.webp":"23ba8b","img/ohp-0.webp":"6f4071","img/ohp-1.webp":"a0e3cb","img/ohp.webp":"2c3c55","img/press-0.webp":"ee97e0","img/press-1.webp":"3c9269","img/press.webp":"729194","img/pull-0.webp":"a884e1","img/pull-1.webp":"cf9b5b","img/pull.webp":"84cf37","img/push-0.webp":"8605cd","img/push-1.webp":"f780c7","img/push.webp":"38f329","img/raise-0.webp":"b267c4","img/raise-1.webp":"98d6cf","img/raise.webp":"a7089d","img/rear-0.webp":"9e2bb9","img/rear-1.webp":"9a3247","img/rear.webp":"76da92","img/row-0.webp":"002a36","img/row-1.webp":"788705","img/row.webp":"12c247","img/side2-0.webp":"3ae10b","img/side2-1.webp":"e0fe34","img/side2.webp":"1db59d","img/split-0.webp":"a3b51c","img/split-1.webp":"2669d8","img/split.webp":"e8bb38","img/sup-0.webp":"98fe5b","img/sup-1.webp":"4843ff","img/sup.webp":"c763ef","img/tri-0.webp":"298413","img/tri-1.webp":"b1d15d","img/tri.webp":"de759e","img/vogel-0.webp":"34adc6","img/vogel-1.webp":"889418","img/vogel.webp":"76202e","img/wrist-0.webp":"9ddfb7","img/wrist-1.webp":"a47177","img/wrist.webp":"512043","img/wrist2-0.webp":"b5cc2b","img/wrist2-1.webp":"2dcb5d","img/wrist2.webp":"b068c4","img/zijplank-0.webp":"a6b0d6","img/zijplank-1.webp":"6fc7e4","img/zijplank.webp":"4f3fce"}; // elk plaatje met een vingerafdruk, dan valt het op als er een veranderd is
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
// Een melding van de server, bijvoorbeeld dat je rust erop zit. Een nieuwe vervangt de vorige.
self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { /* dan de gewone tekst */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Rust voorbij', { body: n.body || '', tag: n.tag || 'rust', renotify: true, lang: 'nl', icon: 'icoon.png', data: { adres: n.navigate || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((c) => c.url.startsWith(self.registration.scope)); return w ? w.focus() : self.clients.openWindow((e.notification.data || {}).adres || './'); }));
});
