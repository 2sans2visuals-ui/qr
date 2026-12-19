// À chaque modification du site, augmenter ce numéro : c'est ce qui déclenche la mise à jour chez tout le monde.
const VERSION = 'qr-1';
const FICHIERS = ['./', 'style.css', 'app.js', 'lib/lien.js', 'lib/qr.js', 'lib/recents.js', 'vendor/qrcode.js',
  'manifest.webmanifest', 'icons/icone.svg', 'icons/icone-180.png', 'icons/icone-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION)
    .then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(l => Promise.all(l.filter(n => n.startsWith('qr-') && n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(r => r ?? fetch(e.request)));
});
