/* Keeps a copy of the app page on the phone, so it opens fast and also without internet.
   With internet, the newest page is used. Staff and salary data never pass through here. */
const NAME = 'bcpay-1';
const FILES = ['./', 'manifest.json', 'icon-180.png', 'icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(all => Promise.all(all.filter(k => k.startsWith('bcpay-') && k !== NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(NAME);
    const saved = await cache.match(url.pathname);
    const newest = fetch(url.pathname, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(url.pathname, r.clone());
      return r;
    });
    if (!saved) return newest;
    // on a slow line, do not wait more than 1.5 seconds for the newest page
    return Promise.race([newest.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 1500))]);
  })());
});
