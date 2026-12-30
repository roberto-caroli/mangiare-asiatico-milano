'use strict';
// Risponde subito dalla copia salvata e, se c'è rete, la aggiorna in sottofondo:
// una modifica pubblicata su GitHub compare dalla seconda apertura.
// Se aggiungi, rinomini o togli un file, aggiorna FILE e cambia il numero in CACHE.
const CACHE = 'asiatico-milano-v1';
const FILE = [
  './', 'index.html', 'app.css', 'app.js', 'data.json', 'manifest.webmanifest',
  'fonts/zen-kaku-gothic-new-latin-400-normal.woff2',
  'fonts/zen-kaku-gothic-new-latin-700-normal.woff2',
  'fonts/zen-kaku-gothic-new-latin-900-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png'
];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())
));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('asiatico-milano-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const chiave = r.mode === 'navigate' ? self.registration.scope : url.origin + url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const salvata = await cache.match(chiave);
    const rete = fetch(chiave, { cache: 'no-cache' }).then(async n => {
      if (n.ok) await cache.put(chiave, n.clone());
      return n;
    });
    if (salvata) { e.waitUntil(rete.catch(() => { })); return salvata; }
    return rete;
  })());
});
