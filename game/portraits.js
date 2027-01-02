import {polishRendered} from './prose.js?v=3000'
import {baseFaces,isNewFace} from './face-catalog.js?v=3000'
// One small contact sheet per role. The large portrait is upgraded only if its
// original element is still on screen, even when the player taps several names.
const folder='game/art/faces/'
const atlases=new Map(), ready=new Map(), previews=new Map()
const reduce=()=>navigator.connection?.saveData||['2g','slow-2g'].includes(navigator.connection?.effectiveType)
const redraw=(group,n)=>group==='consorts'&&(n===127||n===134)?'?v=2700':''
const src=(group,n)=>folder+group+'-'+String(n).padStart(3,'0')+'.webp'+redraw(group,n)
const legacy=(group,n)=>'assets/portraits/'+group+'/'+String(n).padStart(3,'0')+'.png'+redraw(group,n)
function load(url,priority){
  const image=new Image()
  image.fetchPriority=priority
  image.decoding='async'
  return new Promise(resolve=>{
    image.onload=async()=>{try{await image.decode()}catch{}resolve(image.naturalWidth?image:null)}
    image.onerror=()=>resolve(null)
    image.src=url
  })
}
function sheet(group,n=1){
  const key=isNewFace(group,n)?group+'-extra':group
  let task=atlases.get(key)
  if(task){atlases.delete(key);atlases.set(key,task);return task}
  task=load(folder+key+'.webp','high').then(img=>{
    if(!img&&atlases.get(key)===task)atlases.delete(key)
    return img
  })
  atlases.set(key,task)
  // Decoded contact sheets can be much larger than the WebP transfer.
  // Bound their in-memory lifetime without losing already rendered previews.
  if(atlases.size>5)atlases.delete(atlases.keys().next().value)
  return task
}
function full(group,n,priority='high'){
  const key=src(group,n)
  if(!ready.has(key)){
    const task=load(key,priority).then(img=>img||load(legacy(group,n),priority)).then(img=>{
      if(!img)ready.delete(key)
      return img
    })
    ready.set(key,task)
    if(ready.size>20)ready.delete(ready.keys().next().value)
  }
  return ready.get(key)
}
async function small(group,n){
  const key=src(group,n)
  if(previews.has(key))return previews.get(key)
  const atlas=await sheet(group,n)
  const i=isNewFace(group,n)?n-baseFaces[group]-1:n-1
  if(!atlas)return ''
  try{
    const c=document.createElement('canvas')
    c.width=120;c.height=168
    c.getContext('2d').drawImage(atlas,(i%5)*120,Math.floor(i/5)*168,120,168,0,0,120,168)
    const value=c.toDataURL()
    if(previews.size>=48)previews.delete(previews.keys().next().value)
    previews.set(key,value)
    return value
  }catch{return ''} // Some browsers isolate local file origins.
}
function paint(img){
  const [group,idx]=img.dataset.face.split('/'),n=Number(idx)
  const host=img.closest('.miniature,.onstage,.silhouette')||img.parentElement
  const thumb=!!img.closest('.miniature')
  if(isNewFace(group,n))img.dataset.extra='1'
  let done=false
  const swap=(url,final)=>{
    if(done||!img.isConnected)return
    if(final)done=true
    img.src=url
    img.hidden=false
    img.classList.remove('faceWaiting')
    host.classList.remove('etching','missingArt')
    delete img.dataset.unavailable
    if(!final&&!thumb)img.dataset.quick='1'
    else delete img.dataset.quick
  }
  host.classList.add('etching')
  img.classList.add('faceWaiting')
  const low=group==='player'?load('game/art/t'+idx+'.webp','high').then(pic=>pic?.src):small(group,n)
  const large=priority=>group==='player'?load('game/art/P'+idx+'.webp',priority):full(group,n,priority)
  // On constrained mobile networks, first paint the thumbnail and only then
  // upgrade the still-visible portrait. Normal connections still load both.
  const high=thumb?null:reduce()?low.then(url=>img.isConnected?large(url?'low':'high'):null):large('high')
  low.then(url=>{if(url)swap(url,false)})
  high?.then(art=>{if(art)swap(art.src,true)})
  Promise.all([low,high]).then(async([url,art])=>{
    if(!img.isConnected||done)return
    if(thumb&&!url){const backup=await full(group,n,'low');if(backup)swap(backup.src,true)}
    if(!done&&!url){
      host.classList.remove('etching');host.classList.add('missingArt')
      img.dataset.unavailable='1';img.hidden=true
    }
  })
}
export function mount(root,html){
  // Keep raw HTML renderers usable in headless tests and old exports.
  root.innerHTML=html.replace(/\bsrc="assets\/portraits\/(maids|consorts|emperors|dowagers|eunuchs|guards|physicians)\/(\d{3})\.png"/g,'data-face="$1/$2"')
  polishRendered(root)
  for(const img of root.querySelectorAll('.onstage img[src^="game/art/P"],.silhouette img[src^="game/art/P"]')){
    const id=img.getAttribute('src').match(/^game\/art\/P(\d{2})\.webp$/)?.[1]
    if(id){img.removeAttribute('src');img.dataset.face='player/'+id}
  }
  for(const img of root.querySelectorAll('img[data-face]'))paint(img)
}
export function warmCast(c){
  if(!c?.selection){sheet('maids');return}
  const s=c.selection
  if(s.step<5){
    sheet('maids')
    if(s.step<4){
      if(!reduce()){full('emperors',s.king.face,'low');full('dowagers',s.mother.face,'low')}
      sheet('emperors',s.king.face);sheet('dowagers',s.mother.face)
    }
  }
  const staff=c.life?.staff
  if(staff&&!staff.chosen){
    for(const m of staff.homes[staff.owner].crew){sheet('maids',m.face);if(!reduce())full('maids',m.face,'low')}
  }
}
window.addEventListener('online',()=>{
  for(const img of document.querySelectorAll('img[data-face][data-quick],img[data-face][data-unavailable]'))paint(img)
})
