import {cards,artURL} from './album.js?v=1800'
import {calendar} from './life.js?v=1800'

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const number=id=>String(id).padStart(3,'0')
const previewURL=new URL('./art/cg/previews.webp',import.meta.url).href
const kinURL=new URL('./art/cg/kin.webp',import.meta.url).href
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))

// The game's normal overlay can stay open underneath, including a choice the
// player hasn't made. These controls have no game actions or timing effects.
function panel(cls,label,body){
  const dialog=document.createElement('dialog')
  dialog.className=cls
  dialog.setAttribute('aria-label',label)
  dialog.innerHTML=body
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
function thumbnail(card,entry){
  const i=card.id-1
  const title=entry?esc(card.title):'未收录'
  const serial=number(card.id)
  if(!entry)return '<div class="cgTile cgLocked"><div class="cgMini"><i></i></div><span>'+serial+'　'+title+'</span></div>'
  // The original 10×10 sheet stays cached when a new volume comes out.
  const position=i<100?(i%10)*100/9+'% '+Math.floor(i/10)*100/9+'%':
    (i-100)%3*50+'% '+Math.floor((i-100)/3)*100+'%;background-size:300% 200%;background-image:url('+kinURL+')'
  return '<button type="button" class="cgTile" data-cg="'+card.id+'"><span class="cgMini" style="background-position:'+position+'"></span>'+
    '<span><small>'+serial+'</small>'+title+'</span></button>'
}
export function openAlbum(book){
  const total=cards.filter(c=>book[c.id]).length
  const chapters=[...new Set(cards.map(c=>c.chapter))]
  const groups=chapters.map((name,i)=>{
    const list=cards.filter(c=>c.chapter===name)
    return '<option value="'+i+'">'+esc(name)+'　'+list.filter(c=>book[c.id]).length+' / '+list.length+'</option>'
  }).join('')
  const d=panel('cgLibrary','宫墙拾影',
    '<section class="paper cgBook"><header><h2>宫墙拾影</h2><span>已收录 <b>'+total+'</b> / '+cards.length+'</span>'+
    '<button class="circle close" aria-label="合上画卷"></button></header>'+
    '<div class="cgFilters"><select aria-label="画卷分卷"><option value="-1">全部画卷</option>'+groups+'</select>'+
    '<button class="cgSeen" aria-pressed="false">只看已收录</button></div>'+
    '<div class="scroll cgShelf" aria-label="画卷目录"></div></section>')
  const chapter=d.querySelector('select'),filter=d.querySelector('.cgSeen'),shelf=d.querySelector('.cgShelf')
  let seen=false,list=[]
  function paint(){
    const name=chapters[+chapter.value]
    list=cards.filter(c=>(!name||c.chapter===name)&&(!seen||book[c.id]))
    shelf.innerHTML=list.map(c=>thumbnail(c,book[c.id])).join('')||
      '<p class="cgBlank">尚未收录画卷。<br>待故事走到此处，再来翻看。</p>'
    shelf.scrollTop=0
  }
  if(total){
    const atlas=new Image()
    atlas.onload=()=>shelf.style.setProperty('--cg-preview','url("'+previewURL+'")')
    atlas.src=previewURL
  }
  chapter.onchange=paint
  filter.onclick=()=>{
    seen=!seen
    filter.setAttribute('aria-pressed',String(seen))
    paint()
  }
  shelf.onclick=e=>{
    const tile=e.target.closest('button[data-cg]')
    if(tile)inspect(book,Number(tile.dataset.cg),list.filter(c=>book[c.id]))
  }
  d.onclick=e=>{if(e.target===d||e.target.closest('.close'))d.close()}
  paint()
  return new Promise(resolve=>{d.onclose=()=>{d.remove();resolve()}})
}

export function showScene(book,id){
  return inspect(book,id,null)
}

// Translation is bounded by the actual painted rectangle, not the blurred
// matte around it. At 1x the whole painting always fits, including on rotation.
function gestures(mat,flip,toggle){
  const pointers=new Map()
  let x=0,y=0,scale=1,source=null,start=null,pair=null
  function draw(){
    if(!source)return
    const w=mat.clientWidth,h=mat.clientHeight
    const ratio=Math.min(w/source.naturalWidth,h/source.naturalHeight)*scale
    const dx=Math.max(0,(source.naturalWidth*ratio-w)/2)
    const dy=Math.max(0,(source.naturalHeight*ratio-h)/2)
    x=clamp(x,-dx,dx);y=clamp(y,-dy,dy)
    source.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
    mat.dataset.zoomed=String(scale>1)
    mat.setAttribute('aria-label',scale>1?'拖动画卷，轻点显隐题签':'轻点显隐题签')
  }
  function change(value,offsetX=0,offsetY=0){
    const next=clamp(value,1,4)
    x=offsetX+(x-offsetX)*next/scale
    y=offsetY+(y-offsetY)*next/scale
    scale=next
    draw()
  }
  function distance(){
    const [a,b]=pointers.values()
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
      length:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
  }
  mat.onpointerdown=e=>{
    if(!source||e.button!==0)return
    mat.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,e)
    start=pointers.size===1?e:null
    if(pointers.size===2)pair=distance()
  }
  mat.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old)return
    pointers.set(e.pointerId,e)
    if(pointers.size===2&&pair){
      const now=distance(),box=mat.getBoundingClientRect()
      x+=now.x-pair.x;y+=now.y-pair.y
      change(scale*now.length/pair.length,now.x-box.left-box.width/2,now.y-box.top-box.height/2)
      pair=now
    }else if(pointers.size===1&&scale>1){
      x+=e.clientX-old.clientX;y+=e.clientY-old.clientY
      draw()
    }
  }
  mat.onpointerup=mat.onpointercancel=e=>{
    pointers.delete(e.pointerId)
    pair=null
    if(!start||e.type==='pointercancel'){start=null;return}
    const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY
    start=null
    if(Math.hypot(dx,dy)<10)toggle()
    else if(scale===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5)flip(dx<0?1:-1)
  }
  const observer=new ResizeObserver(draw)
  observer.observe(mat)
  return {
    attach(img){
      pointers.clear();start=pair=null
      source=img;scale=1;x=y=0
      mat.dataset.zoomed='false'
      draw()
    },
    zoom(){if(source)change(scale>1?1:2.4)},
    close(){observer.disconnect()}
  }
}

function inspect(book,id,list){
  let current=cards.find(c=>c.id===id)
  if(!current)return Promise.resolve()
  const manual=!!list,many=list?.length>1
  const d=panel('cgScene','赏画',
    '<div class="cgMist"></div><div class="cgMat" role="button" tabindex="0" aria-label="轻点显隐题签"></div>'+
    '<div class="cgStatus" role="status"><p></p><button class="btn sub" hidden>重新载入</button></div>'+
    '<header class="cgTitle"><div aria-live="polite"><small></small><h2></h2></div>'+
    '<button class="circle close" aria-label="'+(manual?'返回画册':'继续剧情')+'"></button></header>'+
    '<footer class="cgLegend"><p></p><small></small><nav>'+
    (many?'<button class="circle prev" aria-label="上一幅"></button>':'')+
    '<button class="cgZoom"><span>放大</span><span>还原</span></button>'+
    '<button class="btn main">'+(manual?'回画册':'继续')+'</button>'+
    (many?'<button class="circle next" aria-label="下一幅"></button>':'')+'</nav></footer>')
  const find=q=>d.querySelector(q)
  const mat=find('.cgMat'),zoom=find('.cgZoom'),status=find('.cgStatus'),retry=status.querySelector('button')
  const title=find('h2'),caption=find('footer p'),stamp=find('footer small')
  let image,timer
  function toggle(){
    if(!status.hidden)return
    d.classList.toggle('cgBare')
    mat.focus({preventScroll:true})
  }
  function flip(direction){
    if(many)load(list[(list.indexOf(current)+direction+list.length)%list.length])
  }
  const view=gestures(mat,flip,toggle)
  function load(card){
    current=card
    clearTimeout(timer)
    view.attach(null)
    mat.replaceChildren()
    d.classList.remove('cgBare')
    find('.cgMist').style.backgroundImage=''
    title.textContent=card.title
    find('header small').textContent=card.chapter+'　·　'+number(card.id)
    caption.textContent=card.caption
    const entry=book[card.id]
    stamp.textContent=manual&&entry?(entry.turn<0?'旧档补录':'初见于'+calendar(entry.turn).stamp)+'　·　共遇 '+entry.count+' 次':''
    zoom.disabled=true
    status.hidden=false
    status.querySelector('p').textContent='画卷徐展…'
    retry.hidden=true
    const img=image=new Image()
    img.alt=card.title
    img.onload=()=>{
      if(img!==image||!d.open)return
      clearTimeout(timer)
      status.hidden=true
      zoom.disabled=false
      mat.replaceChildren(img)
      view.attach(img)
      find('.cgMist').style.backgroundImage='url("'+img.src+'")'
    }
    img.onerror=()=>{
      if(img!==image||!d.open)return
      clearTimeout(timer)
      status.querySelector('p').textContent='画卷未能载入，请联网重试。'
      retry.hidden=false
    }
    timer=setTimeout(img.onerror,12000)
    img.src=artURL(card.id)
  }
  zoom.onclick=view.zoom
  retry.onclick=()=>load(current)
  if(many){
    find('.prev').onclick=()=>flip(-1)
    find('.next').onclick=()=>flip(1)
  }
  d.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')flip(e.key==='ArrowLeft'?-1:1)
    else if(e.key==='z'||e.key==='Z')view.zoom()
    else if(e.target===mat&&(e.key===' '||e.key==='Enter'))toggle()
    else return
    e.preventDefault()
  }
  find('.main').onclick=find('.close').onclick=()=>d.close()
  load(current)
  return new Promise(resolve=>{d.onclose=()=>{
    clearTimeout(timer)
    view.close()
    image=null
    d.remove()
    resolve()
  }})
}
