// Lets the installed app open without a connection.
// The page, styles and script come from the network first, so changes show up
// on the next visit. Photos, fonts and icons come from the cache first.
const CACHE = 'vicann-v1';
const CORE = [
  '/', '/vicAnn_Grill.css', '/vicAnn_Grill.js', '/manifest.webmanifest',
  '/fonts/shrikhand.woff2', '/fonts/hanken-grotesk.woff2', '/fonts/cedi.woff2',
  '/burger/crown.webp', '/burger/salad.webp', '/burger/patty.webp', '/burger/base.webp', '/burger/logo.webp',
  '/icons/icon-192.png'
];
// Saved in the background so the menu has its photos offline too
const PHOTOS = ['/doublecheeseburger.jpeg', '/spicyburger.jpeg', '/veganburger.jpeg', '/fries.jpeg', '/onionrings.jpeg', '/burger_month.jpeg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
    const cache = await caches.open(CACHE);
    await Promise.allSettled(PHOTOS.map(async p => await cache.match(p) || cache.add(p)));
  })());
});

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  const page = request.mode === 'navigate';
  if (page && url.pathname !== '/' && url.pathname !== '/index.html') return;
  const key = page ? '/' : url.pathname;

  const fresh = fetch(request).then(async res => {
    if (res.status === 200) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));

  const saved = () => caches.match(key);
  if (page || /\.(css|js|webmanifest)$/.test(key)) {
    // Give a slow connection three seconds before using the saved copy
    const slow = new Promise(r => setTimeout(r, 3000)).then(saved).then(hit => hit || fresh);
    e.respondWith(Promise.race([fresh, slow]).catch(async () => await saved() || Response.error()));
  } else {
    e.respondWith(saved().then(hit => hit || fresh));
  }
});
