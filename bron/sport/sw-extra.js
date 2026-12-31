// Een melding van de server, bijvoorbeeld dat je rust erop zit. Een nieuwe vervangt de vorige.
self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { /* dan de gewone tekst */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Rust voorbij', { body: n.body || '', tag: n.tag || 'rust', renotify: true, lang: 'nl', icon: 'icoon.png', data: { adres: n.navigate || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((c) => c.url.startsWith(self.registration.scope)); return w ? w.focus() : self.clients.openWindow((e.notification.data || {}).adres || './'); }));
});
