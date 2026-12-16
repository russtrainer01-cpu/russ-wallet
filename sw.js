// sube este número en cada mejora para que aparezca el aviso de nueva versión
const C = 'russwallet-23';
const F = ['./','index.html','estilo.css','app.js','manifest.webmanifest',...['fondo.jpg','corazon.png','mancuerna.png','cerdito.png','icono-180.png','icono-192.png','icono-512.png','aviso-tarjeta.png','aviso-fijo.png','aviso-deben.png','aviso-semanal.png','aviso-gasto.png','aviso-insignia.png','cartera.png','maletin.png','moneda.png'].map(f => 'img/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))));
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('russwallet-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// usa la versión guardada (funciona sin internet) hasta que se acepte la nueva
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});

// avisos al celular (los manda la función de Supabase; mismo sistema que Russ Trainer)
// el tag dice de qué es el aviso y adónde abrir al tocarlo
const TIPOS = {'rw-tarj': 'tarjeta', 'rw-fijo': 'fijo', 'rw-deben': 'deben', 'rw-sem': 'semanal', 'rw-gasto': 'gasto'};
const adonde = tag => {
  const p = String(tag || '').split('|'), v = s => encodeURIComponent(s || '');
  return p[0] === 'rw-tarj' ? './?ir=tarjetas&v=' + v(p[2]) : p[0] === 'rw-fijo' ? './?ir=pagar&v=' + v(p[1]) : p[0] === 'rw-deben' ? './?ir=deben' : p[0] === 'rw-sem' ? './?ir=pagos' : p[0] === 'rw-gasto' ? './?ir=gasto' : './';
};
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {title: 'Russ Wallet', body: e.data ? e.data.text() : ''}; }
  const tipo = TIPOS[String(d.tag || '').split('|')[0]];
  e.waitUntil(self.registration.showNotification(d.title || 'Russ Wallet', {
    body: d.body || '', tag: d.tag || 'russwallet', renotify: true,
    icon: tipo ? 'img/aviso-' + tipo + '.png' : 'img/icono-192.png', badge: 'img/aviso-insignia.png',
    data: {url: new URL(adonde(d.tag), self.registration.scope).href}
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
