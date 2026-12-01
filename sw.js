// sube este número en cada mejora para que aparezca el aviso de nueva versión
const C = 'russwallet-10';
const F = ['./','index.html','estilo.css','app.js','manifest.webmanifest',...['fondo.jpg','corazon.png','mancuerna.png','cerdito.png','icono-180.png','icono-192.png','icono-512.png'].map(f => 'img/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))));
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('russwallet-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// usa la versión guardada (funciona sin internet) hasta que se acepte la nueva
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
