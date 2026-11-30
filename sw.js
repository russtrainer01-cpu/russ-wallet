const C = 'russwallet-1';
const F = ['./','index.html','estilo.css','app.js','manifest.webmanifest',...['fondo.jpg','corazon.png','mancuerna.png','cerdito.png','icono-180.png','icono-192.png','icono-512.png'].map(f => 'img/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('russwallet-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// primero la red (para recibir mejoras) y sin conexión usa la copia guardada
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
