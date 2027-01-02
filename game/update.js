// Update checks never read or rewrite character records. The game owns save/leave policy.
export const VERSION = '0.31.0'
const BUILD = 3100
let status = '当前版本 ' + VERSION
let config = {}, started = false, ongoing = null, navigating = false
let registration

export function updateStatus() { return status }

function publish(message, manual) {
  status = message
  config.onStatus?.(message, manual)
  return message
}

function registerWorker() {
  if (location.protocol === 'file:') return null
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return null
  // The root here is the project folder, not the whole github.io origin.
  return navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
    .catch(() => null)
}

async function latest() {
  const url = new URL('version.json', document.baseURI)
  url.searchParams.set('check', Date.now())
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 9000)
  try {
    const r = await fetch(url, {cache:'no-store', signal:controller.signal})
    if (!r.ok) throw new Error('unavailable')
    const item = await r.json()
    if (!/^\d+\.\d+\.\d+$/.test(item?.version) || !/^\d{1,10}$/.test(item?.build))
      throw new Error('invalid version')
    return item
  } finally { clearTimeout(timer) }
}

async function check(manual) {
  if (navigating) return status
  if (manual) publish('正在检查更新…', false)
  if (navigator.onLine === false)
    return publish('当前离线，联网后再检查更新。', manual)
  let release
  try { release = await latest() }
  catch { return publish('暂时无法检查更新，请稍后重试。', manual) }

  const newer = Number(release.build) > BUILD
  if (manual || newer) {
    const reg = await registration
    if (reg) reg.update().catch(() => {})
  }
  if (!newer)
    return publish('已是最新版本 ' + VERSION, manual)

  const url = new URL(location.href)
  const target = String(release.build)
  // A partially published release or stale CDN must not trigger a reload loop.
  if (url.searchParams.get('cx-update') === target && !manual)
    return publish('新版本正在发布，请稍后再试。', false)
  if (document.hidden && !manual) return status
  let ready = false
  try { ready = await config.beforeReload?.(manual) }
  catch {}
  if (!ready)
    return publish('发现新版 ' + release.version + '，请先保存进度，再回首页检查更新。', manual)
  if (document.hidden && !manual) return status
  navigating = true
  url.searchParams.set('v', target)
  url.searchParams.set('cx-update', target)
  if (manual) url.searchParams.set('retry', Date.now())
  publish('正在更新到 ' + release.version, manual)
  const host=window.frameElement?.id==='installed-game' ? window.parent : window
  url.searchParams.delete('cx-frame')
  host.location.replace(url.href)
  return status
}

export function checkUpdates(manual = true) {
  if(location.protocol === 'file:'){
    status='本地试玩包 '+VERSION+' · 更新请使用新版安装包'
    if(manual)publish(status,true)
    return Promise.resolve(status)
  }
  if (ongoing) {
    if (!manual) return ongoing
    return ongoing.then(() => navigating ? status : checkUpdates(true))
  }
  ongoing = check(manual).finally(() => { ongoing = null })
  return ongoing
}

export function initUpdates(options = {}) {
  if (started || typeof window === 'undefined') return
  started = true
  config = options
  registration = registerWorker()
  if (registration) {
    Promise.all([registration, document.readyState === "complete" ? null :
      new Promise(resolve => window.addEventListener("load", resolve, {once:true}))])
      .then(async ([reg]) => {
        if (!reg) return
        const ready = await navigator.serviceWorker.ready
        const warm=()=>{
          if(navigator.onLine===false)return
          const urls=performance.getEntriesByType("resource").map(r=>r.name)
            .filter(u=>u.startsWith(reg.scope+'game/art/faces/')||['portraits','scenes','maps'].some(dir=>u.startsWith(reg.scope+'assets/'+dir+'/')))
          const worker=navigator.serviceWorker.controller||ready.active
          if(urls.length)worker?.postMessage({type:'cx-warm',urls:[...new Set(urls)]})
        }
        navigator.serviceWorker.addEventListener('controllerchange',warm)
        window.addEventListener('online',warm)
        warm()
      }).catch(() => {})
  }
  const resume = () => { if (!document.hidden) checkUpdates(false) }
  window.addEventListener('online', resume)
  window.addEventListener('pageshow', e => { if (e.persisted) resume() })
  document.addEventListener('visibilitychange', resume)
  resume()
}
