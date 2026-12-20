const CACHE = 'daily-glow-v4'
const BASE = new URL('./', self.location.href)

function asset(path) {
  return new URL(path, BASE).href
}

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './favicon.svg',
].map(asset)

const AVATARS = [
  './avatars/avatar-serve.webp',
  './avatars/avatar-happy.webp',
  './avatars/avatar-neutral.webp',
  './avatars/avatar-sad.webp',
].map(asset)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(PRECACHE).then(() =>
        Promise.all(AVATARS.map((url) => cache.add(url).catch(() => undefined))),
      ),
    ).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (!url.href.startsWith(BASE.href)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(asset('./index.html'), copy))
          return response
        })
        .catch(() =>
          caches.match(asset('./index.html')).then((cached) => cached || caches.match(asset('./'))),
        ),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || fetched
    }),
  )
})
