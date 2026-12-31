/* Bewaart de app op het toestel, zodat hij snel opent en ook werkt zonder internet. Versie 2304b76ce2 */
const N = 'thuis-eten', KLEIN = /-klein\.jpg$/;
const PLAAT = {"img/avg-klein.jpg":"f44ed5","img/avg.jpg":"e055fe","img/avowrap-klein.jpg":"cca1ed","img/avowrap.jpg":"18251f","img/banaan-klein.jpg":"00ff34","img/banaan.jpg":"22e175","img/boterham-klein.jpg":"8c3198","img/boterham.jpg":"a2c70c","img/chili-klein.jpg":"9f1efe","img/chili.jpg":"6b64bf","img/dip-klein.jpg":"5eca43","img/dip.jpg":"d0eba4","img/eieren-klein.jpg":"d34206","img/eieren.jpg":"f81d1e","img/frittata-klein.jpg":"bcfbd5","img/frittata.jpg":"e2a200","img/fruit-klein.jpg":"cc89ed","img/fruit.jpg":"a0bfb2","img/gnocchi-klein.jpg":"d3e224","img/gnocchi.jpg":"dc9821","img/haverkwark-klein.jpg":"ecc10f","img/haverkwark.jpg":"11290c","img/havermout-klein.jpg":"a2f98f","img/havermout.jpg":"426982","img/haverpot-klein.jpg":"ab9f69","img/haverpot.jpg":"135208","img/hutten-klein.jpg":"3d8437","img/hutten.jpg":"71edef","img/kipburger-klein.jpg":"4d53e5","img/kipburger.jpg":"9697b6","img/kipreep-klein.jpg":"903c24","img/kipreep.jpg":"a4c2ca","img/kipwrap-klein.jpg":"ec382f","img/kipwrap.jpg":"fbdcf1","img/kofta-klein.jpg":"6c3cb2","img/kofta.jpg":"488cf3","img/kwark-klein.jpg":"691fdf","img/kwark.jpg":"595669","img/kwarkijs-klein.jpg":"adcd4a","img/kwarkijs.jpg":"c77177","img/nasi-klein.jpg":"1523a6","img/nasi.jpg":"6ed055","img/omelet-klein.jpg":"13bf61","img/omelet.jpg":"c54218","img/ovenkip-klein.jpg":"bcaeab","img/ovenkip.jpg":"d49a99","img/pudding-klein.jpg":"13b38c","img/pudding.jpg":"a899a3","img/sate-klein.jpg":"d20e20","img/sate.jpg":"d313ee","img/shake-klein.jpg":"e1a8f0","img/shake.jpg":"3167ee","img/soep-klein.jpg":"56fdcf","img/soep.jpg":"be88cf","img/stukfruit-klein.jpg":"e4c24b","img/stukfruit.jpg":"f4be69","img/taco-klein.jpg":"426204","img/taco.jpg":"007386","img/teriyaki-klein.jpg":"40766e","img/teriyaki.jpg":"8256b5","img/tikka-klein.jpg":"260da7","img/tikka.jpg":"236b27","img/wrappizza-klein.jpg":"93a716","img/wrappizza.jpg":"d9b6a2"}; // elk plaatje met een vingerafdruk, dan valt het op als er een veranderd is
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
