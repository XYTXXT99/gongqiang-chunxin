// Offline resources are scoped to this game. Never touch saves or sibling sites.
const BUILD = '601'
const ROOT = self.registration.scope
const PREFIX = 'gongqiang-chunxin:' + new URL(ROOT).pathname + ':'
const CACHE = PREFIX + BUILD
const asset = path => new URL(path, ROOT).href
const HOME = asset('./?v=' + BUILD)
const shell = [
  HOME,
  ...['app.js', 'character.js', 'traits.js', 'lantern-lines.js', 'lantern.js', 'night-view.js', 'alignment.css', 'lamps.css', 'journal.js', 'journal.css', 'travel.js', 'travel.css', 'outings.js', 'exchanges.js', 'life.js', 'chamber.js', 'chamber.css', 'selection.js', 'audience.js', 'palace.js', 'palace.css', 'storage.js', 'update.js', 'style.css', 'song.woff']
    .map(name => asset('game/' + name + '?v=' + BUILD)),
  ...['cover.webp','cover-tall.webp','brand.webp','room.webp','city.webp','P01.webp']
    .map(name => asset('game/art/' + name))
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    // Do not take control until an entire working shell has been received.
    await cache.addAll(shell.map(url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))
  })())
})

function artwork(url) {
  return url.startsWith(asset('game/art/')) || url.startsWith(asset('assets/ui/')) ||
    url.startsWith(asset('assets/portraits/')) || url.startsWith(asset('assets/scenes/')) || url.startsWith(asset('assets/maps/'))
}

// The first visit paints before a worker controls the tab. Keep only artwork
// that was actually requested, including the player's chosen set of controls.
self.addEventListener('message', event => {
  if (event.data?.type !== 'cx-warm' || !Array.isArray(event.data.urls)) return
  const urls = event.data.urls.filter(u => typeof u === 'string' && artwork(u)).slice(0,80)
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await Promise.allSettled(urls.map(async url => {
      const u = new URL(url)
      if (!artwork(u.href) || await cache.match(u.href)) return
      await cache.add(u.href)
    }))
  })())
})

async function navigate(request) {
  try {
    const r = await fetch(request, {cache:'no-store'})
    if (r.ok) return r
  } catch {}
  const cache = await caches.open(CACHE)
  return await cache.match(HOME) || Response.error()
}

async function staticFile(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok && response.status === 200 && !response.redirected)
    await cache.put(request, response.clone()).catch(() => {})
  return response
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(ROOT) || req.headers.has('Range')) return
  const url = new URL(req.url)
  const path = url.pathname.slice(new URL(ROOT).pathname.length)
  if (req.mode === 'navigate' && (!path || path === 'index.html')) {
    event.respondWith(navigate(req))
    return
  }
  // Version metadata, updates and anything outside this game always use the network.
  if (artwork(url.href) || /^game\/[^/]+\.(?:js|css|woff)$/.test(path) || path === 'manifest.webmanifest')
    event.respondWith(staticFile(req))
})
