// Lets the installed app open without a connection.
// The pages, styles and script come from the network first, so changes show up
// on the next visit. Photos, fonts and icons come from the cache first.
const CACHE = 'vicann-v2';
const PAGES = ['/', '/menu.html', '/combos.html', '/story.html', '/gallery.html', '/visit.html'];
const CORE = [
  ...PAGES, '/vicAnn_Grill.css', '/vicAnn_Grill.js', '/manifest.webmanifest',
  '/fonts/shrikhand.woff2', '/fonts/hanken-grotesk.woff2', '/fonts/cedi.woff2',
  '/burger/crown.webp', '/burger/salad.webp', '/burger/patty.webp', '/burger/base.webp', '/burger/logo.webp',
  '/icons/icon-192.png'
];
// Saved in the background so the menu has its photos offline too
const PHOTOS = [
  'combo', 'classic', 'double-cheese', 'smoky-onion', 'garden-stack',
  'firecracker', 'crispy-chicken', 'crispy-wings', 'sticky-wings', 'fries',
  'herb-fries', 'loaded-fries', 'onion-rings', 'chocolate-shake', 'cookie-shake',
  'strawberry-shake', 'mint-lemonade', 'chicken-combo', 'lunch-box', 'table'
].map(name => `/photos/${name}.webp`);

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
  const key = url.pathname === '/index.html' ? '/' : url.pathname;
  if (page && !PAGES.includes(key)) return;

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
