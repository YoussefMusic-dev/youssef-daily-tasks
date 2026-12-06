/* Youssef Daily Tasks service worker: offline shell + notification actions. */
const VERSION = 'ydt-v1'
const PRECACHE = [
  "./",
  "./assets/index-DCAIYAkU.js",
  "./assets/style-lQ0-jWwP.css",
  "./assets/vendor-BTtp65hk.js",
  "./fonts/inter-latin-var.woff2",
  "./icons/badge-72.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest"
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(VERSION).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(async () => (await caches.match('./index.html')) || (await caches.match('./')) || Response.error()),
    )
    return
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached
      return fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone()
            caches.open(VERSION).then((c) => c.put(req, copy))
          }
          return res
        })
        .catch(() => cached || Response.error())
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {}
  const action = event.action || 'open'
  event.notification.close()
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const target = allClients.find((c) => 'focus' in c)
      if (action !== 'open') {
        if (target) {
          target.postMessage({ type: 'notification-action', action, taskId: data.taskId, occId: data.occId })
          return target.focus()
        }
        return self.clients.openWindow(`./?action=${encodeURIComponent(action)}&task=${encodeURIComponent(data.taskId || '')}&reminder=${encodeURIComponent(data.occId || '')}`)
      }
      if (target) return target.focus()
      return self.clients.openWindow('./')
    })(),
  )
})

self.addEventListener('notificationclose', () => {
  /* nothing to do: the app records the reminder when it fires */
})
