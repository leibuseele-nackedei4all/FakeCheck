const CACHE_NAME = 'fakecheck-shell-v1';
const SHARE_CACHE = 'fakecheck-share-v1';
const SHARE_KEY = new URL('/__fakecheck_share', self.location.origin).href;
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key !== CACHE_NAME && key !== SHARE_CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function handleShareTarget(request) {
  try {
    const formData = await request.formData();
    const shared = {
      title: String(formData.get('title') || '').slice(0, 500),
      text: String(formData.get('text') || '').slice(0, 16000),
      url: String(formData.get('url') || '').slice(0, 2048),
    };
    const cache = await caches.open(SHARE_CACHE);
    await cache.put(SHARE_KEY, new Response(JSON.stringify(shared), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }));
    return Response.redirect(new URL('/share-target?shared=1', self.location.origin).href, 303);
  } catch {
    return Response.redirect(new URL('/share-target?shared=1&error=share', self.location.origin).href, 303);
  }
}

async function readSharedPayload() {
  const cache = await caches.open(SHARE_CACHE);
  const response = await cache.match(SHARE_KEY);
  if (response) await cache.delete(SHARE_KEY);
  return response || new Response(JSON.stringify({}), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname === '/share-target' && request.method === 'POST') {
    event.respondWith(handleShareTarget(request));
    return;
  }
  if (url.pathname === '/__fakecheck_share') {
    event.respondWith(readSharedPayload());
    return;
  }
  if (request.method !== 'GET' || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/').then((response) => response || new Response('Offline', { status: 503 }))),
    );
    return;
  }

  // Network-first keeps development and new releases visible; the shell is the offline fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
