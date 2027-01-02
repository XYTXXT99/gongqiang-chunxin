// Five original, locally bundled tracks. AudioContext is unlocked by a real
// user input. Context switches crossfade; volume and mute are device preferences.
export const tracks=Object.freeze({day:'spring-courtyard',night:'lantern-whispers',intrigue:'hidden-currents',feast:'palace-festival',reflection:'years-in-ink'})
export function sceneMusic(life){
  if(life?.affair||life?.scheme&&[0,1,undefined].includes(life.scheme.page))return 'intrigue'
  if(life?.night)return 'night'
  if(['play','offer','result'].includes(life?.festival?.stage)||life?.royal?.kind==='birth')return 'feast'
  if(life?.nursery?.page==='story'||['vow','letter'].includes(life?.royal?.kind)||life?.chronicle?.closed>=0)return 'reflection'
  return 'day'
}
const get=key=>{try{return localStorage.getItem('cx.music.'+key)}catch{return null}}
const set=(key,value)=>{try{localStorage.setItem('cx.music.'+key,String(value))}catch{}}
function readAudio(url){
  if(globalThis.location?.protocol!=='file:')return fetch(url)
  // Local preview files can be loaded by XHR on browsers that permit local
  // assets, whereas Fetch rejects the file scheme entirely.
  return new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest()
    req.open('GET',url);req.responseType='arraybuffer'
    req.onload=()=>resolve({ok:(req.status===0||req.status===200)&&!!req.response,arrayBuffer:async()=>req.response})
    req.onerror=()=>reject(Error('music unavailable'));req.send()
  })
}
export function createMusic({Context=globalThis.AudioContext||globalThis.webkitAudioContext,
  fetchAudio=readAudio,hidden=()=>document.hidden,makeURL=key=>'game/music/'+tracks[key]+'.mp3',
  prefGet=get,prefSet=set}={}){
  let enabled=prefGet('enabled')!=='0',volume=Number(prefGet('volume')??35)
  if(!Number.isFinite(volume))volume=35
  volume=Math.max(0,Math.min(100,volume))
  let context=null,master=null,desired='day',active=null,revision=0,unlocked=false
  const buffers=new Map()
  function track(key){
    if(!buffers.has(key)){
      buffers.set(key,fetchAudio(makeURL(key)).then(r=>{
        if(!r.ok)throw Error('music unavailable')
        return r.arrayBuffer()
      }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{buffers.delete(key);throw error}))
    }
    return buffers.get(key)
  }
  function adjust(){
    if(master&&context)master.gain.setTargetAtTime(enabled&&!hidden()?volume/100:0,context.currentTime,.13)
  }
  function retire(old){
    if(!old||!context)return
    const now=context.currentTime
    try{
      old.gain.gain.cancelScheduledValues(now)
      old.gain.gain.setValueAtTime(old.gain.gain.value,now)
      old.gain.gain.linearRampToValueAtTime(0,now+1.1)
      old.source.stop(now+1.2)
    }catch{}
  }
  async function sync(){
    if(!enabled||!unlocked||!context||hidden()||context.state!=='running')return
    if(active?.key===desired){adjust();return}
    const key=desired,token=++revision
    let buffer
    try{buffer=await track(key)}catch{return}
    if(token!==revision||!enabled||desired!==key||hidden()||context.state!=='running')return
    const source=context.createBufferSource(),gain=context.createGain(),old=active,now=context.currentTime
    source.buffer=buffer
    source.loop=true
    source.connect(gain);gain.connect(master)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(1,now+1.1)
    source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}}
    source.start(now)
    active={source,gain,key};retire(old);adjust()
  }
  async function unlock(){
    if(!enabled||hidden()||!Context)return false
    try{
      if(!context){context=new Context();master=context.createGain();master.gain.value=0;master.connect(context.destination)}
      // resume must be called from the gesture, not after fetching a file.
      if(context.state!=='running')await context.resume()
      unlocked=context.state==='running'
      adjust();await sync();return unlocked
    }catch{return false}
  }
  function scene(key){if(!Object.hasOwn(tracks,key))key='day'
    if(key!==desired){desired=key;revision++;void sync()}
  }
  function toggle(){
    enabled=!enabled;prefSet('enabled',enabled?1:0);revision++;adjust()
    if(enabled)void unlock()
    return enabled
  }
  function setVolume(value){
    if(!Number.isFinite(Number(value)))return volume
    volume=Math.max(0,Math.min(100,Number(value)))
    prefSet('volume',volume);adjust();return volume
  }
  function visibility(){
    revision++;adjust()
    if(hidden()){if(context?.state==='running')void context.suspend().catch(()=>{})}
    else if(unlocked&&enabled&&context){void context.resume().then(sync).catch(()=>{})}
  }
  return {unlock,scene,toggle,setVolume,visibility,state:()=>({enabled,volume,desired,active:active?.key??null,unlocked})}
}
