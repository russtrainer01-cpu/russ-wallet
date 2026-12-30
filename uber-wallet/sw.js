// sube este número en cada mejora para que aparezca el aviso de nueva versión
const C = 'uberwallet-7';
const F = ['./', 'index.html', 'estilo.css', 'app.js', 'manifest.webmanifest', 'img/icono-180.png', 'img/icono-192.png', 'img/icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))));
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('uberwallet-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// usa la versión guardada (funciona sin internet) hasta que se acepte la nueva
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});

// avisos al celular (los manda la función de Supabase)
// el tag dice de qué es el aviso: uw-fijo| pagos fijos, uw-venc| vencimientos, lo demás es de la agenda
const adonde = d => { const t = String(d.tag || ''); return t.startsWith('uw-deuda|') ? './?ir=deudas' : t.startsWith('uw-fijo|') ? './?ir=auto' : t.startsWith('uw-venc|') || t.startsWith('uw-mant|') || t.startsWith('uw-km|') ? './?ir=mant' : d.ir === 'agenda' ? './?ir=agenda' : './'; };
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {title: 'Uber Wallet', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Uber Wallet', {
    body: d.body || '', tag: d.tag || 'uberwallet', renotify: true,
    icon: 'img/icono-192.png', badge: 'img/icono-192.png',
    data: {url: new URL(adonde(d), self.registration.scope).href}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => {
    const w = l.find(c => c.url.startsWith(self.registration.scope));
    if (w) return w.focus().then(c => c && c.navigate ? c.navigate(url) : c);
    return self.clients.openWindow(url);
  }));
});
