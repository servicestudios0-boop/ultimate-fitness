// Tiene una copia dell'app sul telefono; i caratteri vengono salvati alla prima apertura.
const CACHE = 'fitness-528862a6';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","style.css","library.js","store.js","app.js"].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fitness-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(e.request.url)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
