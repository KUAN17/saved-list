// 離線快取。版本號由 build.mjs 填入，資料更新後會換新快取。
const VERSION = '2026-12-15-mxoupcrm';
const CACHE = `ss-${VERSION}`;
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'data.enc',
  'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/leaflet.markercluster.js', 'vendor/MarkerCluster.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const TILE_CACHE = 'ss-tiles';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k !== CACHE && k !== TILE_CACHE).map((k) => caches.delete(k)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // 地圖圖磚：先用快取，沒有再抓，最多存 600 張
  if (url.hostname.endsWith('basemaps.cartocdn.com')) {
    e.respondWith(caches.open(TILE_CACHE).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) {
        c.put(e.request, res.clone());
        c.keys().then((ks) => { if (ks.length > 600) ks.slice(0, ks.length - 600).forEach((k) => c.delete(k)); });
      }
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 自己的檔案：先抓網路（拿到最新資料），失敗才用快取
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
