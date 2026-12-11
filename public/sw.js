const VERSION = 'eai-v3'
const RUNTIME = VERSION + '-runtime'

self.addEventListener('install', (e) => {
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return
  const hashed = /\/assets\/.+-[A-Za-z0-9_-]{8,}\.(js|css|woff2?|png|svg|webp)$/.test(url.pathname)
  if (hashed) {
    e.respondWith(
      (async () => {
        const c = await caches.open(RUNTIME)
        const hit = await c.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok) c.put(req, res.clone())
        return res
      })(),
    )
    return
  }
  e.respondWith(
    (async () => {
      const c = await caches.open(RUNTIME)
      try {
        const res = await fetch(req)
        if (res.ok) c.put(req, res.clone())
        return res
      } catch {
        const hit = await c.match(req)
        if (hit) return hit
        const fallback = await c.match(new URL('./', self.location.href).href)
        if (fallback && req.mode === 'navigate') return fallback
        throw new Error('offline')
      }
    })(),
  )
})
