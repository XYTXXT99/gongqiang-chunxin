// Offline resources are scoped to this game. Never touch saves or sibling sites.
const BUILD = '3103'
const BASE_BUILD = '3100'
importScripts('./game/skins.js?v='+BASE_BUILD)
const ROOT = self.registration.scope
const PREFIX = 'gongqiang-chunxin:' + new URL(ROOT).pathname + ':'
const CACHE = PREFIX + BUILD
// Keep location and cast images that the player has actually seen across code releases.
const GALLERY = PREFIX + 'gallery'
const isGallery = url => url.startsWith(asset('game/art/P')) && /P(?:1[1-9]|[2-9][0-9])\.webp$/.test(url) || url.startsWith(asset('game/art/faces/')) && /-\d{3}\.webp$/.test(url) || ['portraits','maps','scenes'].some(dir=>url.startsWith(asset('assets/'+dir+'/'))) ||
  url.startsWith(asset('game/art/cg/')) && /\/\d{3}\.webp$/.test(url)
const asset = path => new URL(path, ROOT).href
const HOME = asset('./?v=' + BUILD)
const shell = [
  HOME, asset('manifest.webmanifest'),
  ...['spring-courtyard','lantern-whispers','hidden-currents','palace-festival','years-in-ink'].map(name=>asset('game/music/'+name+'.mp3')), ...self.chunxinSkins.paths.map(asset),
  ...['daily-guide.js','chronicle-stories.js','dialogue-variety.js','royal-dialogue.js','royal-episodes.js','royal-episodes-01.js','royal-episodes-02.js','royal-episodes-03.js','romance-night.js','place-stories-01.js','place-stories-02.js','prose.js','music.js','visit-tales.js','visit-stories-01.js','visit-stories-02.js','visits.js','portraits.js','face-catalog.js','portrait.css','editorial.css','chronicle.js','chronicle-view.js','casebook.js','safekeeping.js','mandates.js','promises.js','elders.js','inquest.js','seal.js','late-letters.js','lives.js','lineage.js','echoes.js','years.js','birthday.js','birthday-view.js','birthday.css','kin.js','intake.js','succession.js','weddings.js','dynasty-view.js','dynasty.css','album.js','album-view.js','album-lines.js','album-hooks.js','album.css','clans.js','lady-view.js','lady.css','ministry.js','ministry-view.js','ministry.css','festival.js','festival-view.js','festival-tales.js','tribute.js','festival.css','retinue.js','service.js','maid-tales.js','maid.js','staff-view.js','staff.css','rank.js','rank-view.js','rank.css','records.js','maternal.js','bulletins.js','heirs.js','heir-tales.js','upbringing.js','heir-view.js','heir-art.js','heirs.css','heart.js','royal-view.js','private-scenes.js','garden.js','intrigue.js', 'intrigue-view.js', 'intrigue.css', 'judgment.js', 'skins.js', 'app.js', 'character.js', 'traits.js', 'lantern-lines.js', 'lantern.js', 'night-view.js', 'alignment.css', 'lamps.css', 'journal.js', 'journal.css', 'travel.js', 'travel.css', 'outings.js', 'exchanges.js', 'life.js', 'chamber.js', 'chamber.css', 'selection.js', 'audience.js', 'palace.js', 'palace.css', 'storage.js', 'update.js', 'style.css', 'song.woff']
    .map(name => asset('game/' + name + '?v=' + (name==='editorial.css'?'3101':['app.js','update.js','life.js','intrigue.js','records.js','maternal.js'].includes(name)?BUILD:BASE_BUILD))),
  ...['life.js','intrigue.js','records.js'].map(name=>asset('game/'+name+'?v='+BASE_BUILD)),
  ...['maids','guards','eunuchs','emperors','dowagers','consorts'].flatMap(n=>[n,n+'-extra']).concat('physicians-extra').map(n=>asset('game/art/faces/'+n+'.webp')),
  ...['cg/previews.webp','cg/kin.webp','feast.webp','physician.webp','lake-hd.webp','hill-hd.webp','heirs-girls.webp','heirs-boys.webp','cover.webp','cover-tall.webp','brand.webp','room.webp','city.webp','garden.webp','app-180.png','app-192.png','app-512.png',
    ...Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0')).map(n=>'P'+n+'.webp'),
    ...Array.from({length:50},(_,i)=>String(i+1).padStart(2,'0')).map(n=>'t'+n+'.webp')]
    .map(name => asset('game/art/' + name))
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    // Limit parallel downloads on mobile. Retry only the missing resource.
    // The current worker stays in charge until the new shell is complete.
    const queue = shell.slice()
    async function download() {
      while (queue.length) {
        const url = queue.shift()
        const fetchOne = () => cache.add(new Request(url, {cache:'reload'}))
        try { await fetchOne() }
        catch (error) {
          if (self.navigator.onLine === false || error.name === 'QuotaExceededError') throw error
          await new Promise(resolve => setTimeout(resolve, 450))
          await fetchOne()
        }
      }
    }
    await Promise.all(Array.from({length:8}, download))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    const keys = await caches.keys()
    const gallery=await caches.open(GALLERY)
    for(const key of keys){
      if(!key.startsWith(PREFIX)||!/^\d+$/.test(key.slice(PREFIX.length))||Number(key.slice(PREFIX.length))>=Number(BUILD))continue
      const old=await caches.open(key)
      try {
        for(const req of await old.keys()) {
          if(!isGallery(req.url)||await gallery.match(req))continue
          const response=await old.match(req)
          if(response)await gallery.put(req,response)
        }
        await caches.delete(key)
      } catch {} // Storage pressure must not prevent activation or remove the only copy.
    }
  })())
})

function artwork(url) {
  return url.startsWith(asset('game/art/')) || url.startsWith(asset('assets/ui/')) ||
    url.startsWith(asset('assets/portraits/')) || url.startsWith(asset('assets/scenes/')) || url.startsWith(asset('assets/maps/'))
}

// Capture location and portrait requests made before the worker took control.
self.addEventListener('message', event => {
  if (event.data?.type !== 'cx-warm' || !Array.isArray(event.data.urls)) return
  const urls = event.data.urls.filter(u => typeof u === 'string' && artwork(u)).slice(0,140)
  event.waitUntil((async () => {
    const cache=await caches.open(CACHE), gallery=await caches.open(GALLERY)
    for(let i=0;i<urls.length;i+=6)await Promise.allSettled(urls.slice(i,i+6).map(async url=>{
      const u=new URL(url)
      if(!artwork(u.href))return
      const store=isGallery(u.href)?gallery:cache
      if(!await store.match(u.href))await store.add(u.href)
    }))
  })())
})

async function navigate(request) {
  const cache=await caches.open(CACHE)
  const saved=await cache.match(HOME)
  const target=new URL(request.url)
  // App launches can render immediately. An explicit version change must
  // reach the network so an older worker cannot pin the player to its build.
  const requested=target.searchParams.get('v')
  if(saved&&(self.navigator.onLine===false||(!target.searchParams.has('cx-update')&&
    (!requested||requested===BUILD))))return saved
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),6000)
  try {
    const r=await fetch(request,{cache:'no-store',signal:controller.signal})
    if(r.ok)return r
  } catch {} finally {clearTimeout(timer)}
  return saved||Response.error()
}

async function staticFile(request,event) {
  const cache = await caches.open(isGallery(request.url)?GALLERY:CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  let response
  try { response = await fetch(request) }
  catch {
    if(request.url.startsWith(asset('assets/maps/'))){
      const fallback=request.url.startsWith(asset('assets/maps/M01/'))?'city':request.url.startsWith(asset('assets/maps/M02/'))?'lake-hd':'hill-hd'
      return await (await caches.open(CACHE)).match(asset('game/art/'+fallback+'.webp')) || Response.error()
    }
    return Response.error()
  }
  if (response.ok && response.status === 200 && !response.redirected)
    event.waitUntil(cache.put(request, response.clone()).catch(() => {}))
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
  if (artwork(url.href) || path.startsWith('game/music/') || /^game\/[^/]+\.(?:js|css|woff)$/.test(path) || path === 'manifest.webmanifest')
    event.respondWith(staticFile(req,event))
})
