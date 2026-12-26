// 资源改动时更新版本。完整写入后才允许这版接管页面。
const version = 'roof-game-v2';
const assets = ['/', '/style.css', '/hero.svg', '/city.svg', '/main.js', '/game.js',
  '/art.js', '/prank.js', '/audio.js', '/controls.js'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('roof-game-') && k !== version);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'check') return;
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    const files = await Promise.all(assets.map(path => cache.match(path)));
    event.source.postMessage({offlineReady:files.every(file => file?.ok)});
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (req.method !== 'GET' || url.origin !== self.location.origin || !assets.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const file = await cache.match(path);
    if (file) return file;
    const response = await fetch(req);
    if (response.ok) await cache.put(path,response.clone());
    return response;
  })());
});
