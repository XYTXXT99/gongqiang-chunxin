import {polishRendered} from './prose.js?v=3100'
import {cards,artURL,collect,readAlbum,pendingAlbum,viewed} from './album.js?v=3100'
import {calendar} from './life.js?v=3100'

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
  polishRendered(dialog)
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
function thumbnail(card,entry){
  const i=card.id-1,serial=number(card.id)
  if(!entry)return '<div class="cgTile cgLocked"><div class="cgMini"><i></i></div><span>'+serial+'　未收录</span></div>'
  const label=entry.source==='legacy'?'旧藏':entry.source==='kept'?'未展':''
  const mark=label?'<em>'+label+'</em>':''
  const position=i<100?(i%10)*100/9+'% '+Math.floor(i/10)*100/9+'%':
    (i-100)%3*50+'% '+Math.floor((i-100)/3)*100+'%;background-size:300% 200%;background-image:url('+kinURL+')'
  return '<button type="button" class="cgTile" data-cg="'+card.id+'"><span class="cgMini" style="background-position:'+position+'">'+mark+'</span>'+
    '<span><small>'+serial+'</small>'+esc(card.title)+'</span></button>'
}
export function openAlbum(book){
  const chapters=[...new Set(cards.map(c=>c.chapter))]
  const groups=chapters.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')
  const d=panel('cgLibrary','宫墙拾影',
    '<section class="paper cgBook"><header><h2>宫墙拾影</h2><span>已收录 <b></b> / '+cards.length+'</span>'+
    '<button class="circle close" aria-label="合上画卷"></button></header>'+
    '<div class="cgFilters"><select aria-label="画卷分卷"><option value="-1">全部画卷</option>'+groups+'</select>'+
    '<button class="cgSeen" aria-pressed="false">只看已收录</button></div>'+
    '<button type="button" class="cgWaiting" hidden></button>'+
    '<div class="scroll cgShelf" aria-label="画卷目录"></div></section>')
  const chapter=d.querySelector('select'),filter=d.querySelector('.cgSeen'),shelf=d.querySelector('.cgShelf')
  const waiting=d.querySelector('.cgWaiting')
  let seen=false,list=[],saved=true,atlas
  function paint(keep=false){
    const scroll=keep?shelf.scrollTop:0
    const focused=keep?document.activeElement?.dataset?.cg:null
    const pending=Object.keys(pendingAlbum()).length
    waiting.hidden=!pending
    waiting.textContent='待展 '+pending+' 幅　·　点此看画入册 ›'
    const name=chapters[+chapter.value]
    list=cards.filter(c=>(!name||c.chapter===name)&&(!seen||book[c.id]))
    const total=cards.filter(c=>book[c.id]).length
    d.querySelector('header b').textContent=total
    chapters.forEach((name,i)=>{
      const group=cards.filter(c=>c.chapter===name)
      chapter.options[i+1].textContent=name+'　'+group.filter(c=>book[c.id]).length+' / '+group.length
    })
    if(total&&!atlas){
      atlas=new Image()
      atlas.onload=()=>shelf.style.setProperty('--cg-preview','url("'+previewURL+'")')
      atlas.src=previewURL
    }
    shelf.innerHTML=list.map(c=>thumbnail(c,book[c.id])).join('')||
      '<p class="cgBlank">尚未收录画卷。<br>待故事走到此处，再来翻看。</p>'
    shelf.scrollTop=scroll
    if(focused)shelf.querySelector('[data-cg="'+focused+'"]')?.focus({preventScroll:true})
  }
  chapter.onchange=()=>paint()
  filter.onclick=()=>{
    seen=!seen
    filter.setAttribute('aria-pressed',String(seen))
    paint()
  }
  async function browse(id,choices){
    const result=await inspect(book,id,choices)
    saved=saved&&result.saved
    book=readAlbum()
    paint(true)
  }
  waiting.onclick=()=>{
    const pending=pendingAlbum(),choices=cards.filter(c=>pending[c.id])
    if(choices.length)browse(choices[0].id,choices)
    else{book=readAlbum();paint(true)}
  }
  shelf.onclick=e=>{
    const tile=e.target.closest('button[data-cg]')
    if(tile)browse(Number(tile.dataset.cg),list.filter(c=>book[c.id]))
  }
  d.onclick=e=>{if(e.target===d||e.target.closest('.close'))d.close()}
  paint()
  return new Promise(resolve=>{d.onclose=()=>{d.remove();resolve(saved)}})
}

// Queue first, reveal in story order. A failed fetch, background tab or
// early close leaves a recoverable pending picture without awarding it.
export async function exhibit(ids,turn,mode,already){
  const plan=collect(ids,turn,mode,already)
  let shown=false,saved=plan.saved
  for(const [i,id] of plan.show.entries()){
    const result=await inspect(readAlbum(),id,null,i,plan.show.length)
    shown=shown||result.shown
    saved=saved&&result.saved
  }
  return {shown,saved}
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
    mat.setAttribute('aria-label',scale>1?'拖动画卷，轻点显隐标签':'轻点显隐题签')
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

function inspect(book,id,list,index=0,total=1){
  let current=cards.find(c=>c.id===id)
  if(!current)return Promise.resolve({shown:false,saved:true})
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
  let image,timer,frame,saved=true,shown=false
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
    cancelAnimationFrame(frame)
    view.attach(null)
    mat.replaceChildren()
    d.classList.remove('cgBare')
    find('.cgMist').style.backgroundImage=''
    title.textContent=card.title
    find('header small').textContent=card.chapter+'　·　'+number(card.id)+
      (total>1?'　'+(index+1)+' / '+total:'')
    caption.textContent=card.caption
    const entry=book[card.id]
    stamp.textContent=manual&&entry?(entry.turn<0?'旧藏':'初遇于'+calendar(entry.turn).stamp)+'　·　共遇 '+entry.count+' 次':''
    const pending=!entry
    const leave=find('.main')
    leave.textContent=manual?'回画册':pending?'稍后看':'继续'
    zoom.disabled=true
    status.hidden=false
    status.querySelector('p').textContent='画卷徐展…'
    retry.hidden=true
    const img=image=new Image()
    img.alt=card.title
    img.fetchPriority='high'
    const active=()=>image===img&&d.open
    function commit(){
      if(!active())return
      if(document.hidden||!img.clientWidth||!img.clientHeight){
        frame=requestAnimationFrame(commit)
        return
      }
      shown=true
      if(!viewed(card.id))saved=false
      book=readAlbum()
      leave.textContent=manual?'回画册':index+1<total?'下一幅':'继续'
      if(pending)stamp.textContent='已收录'
    }
    img.onload=async()=>{
      if(!active())return
      try{await img.decode?.()}catch{if(active())img.onerror();return}
      if(!active()||!img.naturalWidth||!img.naturalHeight)return
      clearTimeout(timer)
      status.hidden=true
      zoom.disabled=false
      mat.replaceChildren(img)
      view.attach(img)
      find('.cgMist').style.backgroundImage='url("'+img.src+'")'
      // Give the newly attached picture a paint opportunity. If a tap on
      // "later" has already closed the dialog there is nothing to commit.
      frame=requestAnimationFrame(()=>{if(active())frame=requestAnimationFrame(commit)})
    }
    img.onerror=()=>{
      if(!active())return
      clearTimeout(timer)
      status.querySelector('p').textContent=pending?'还没入册，可重试或到画卷中补看。':'画卷未能载入，请联网重试。'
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
    cancelAnimationFrame(frame)
    view.close()
    image=null
    d.remove()
    resolve({shown,saved})
  }})
}
