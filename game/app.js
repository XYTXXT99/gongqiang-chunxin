import { listSaves, readSave, writeSave, deleteSave, getAllSaves, restoreSaves } from './storage.js'
import { portraits, attributes, grades, traits, jobs, births, ranks, base, two, picture, family,
  nameOf, left, randomName, fresh, allocate, randomize, validName, validate } from './character.js'

const $ = s => document.querySelector(s)
const root = document.documentElement, overlay=$('#overlay'), confirmBox=$('#confirm')
const escape = s => String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const pad = n => String(n).padStart(3,'0')
const entryName = n => n ? '第 '+pad(n)+' 位' : '自动存档'
const getPref = k => { try { return localStorage.getItem('cx.'+k) } catch { return null } }
const setPref = (k,v) => { try { localStorage.setItem('cx.'+k,v) } catch {} }
const themeNames = ['玉兰朱砂','青瓷听雨','玄夜鎏金']
const skinParts = {main:'04_主按钮',sub:'05_副按钮',plate:'03_姓名牌',flower:'15_花饰',rule:'11_分隔纹样',
  back:'18_返回',close:'19_关闭',arrow:'20_翻页',save:'28_存档',book:'25_卷宗',gear:'29_设置',
  minus:'35_减少',plus:'36_增加',chosen:'33_选定印',tab:'16_页签',active:'17_页签选中'}
function theme(n) {
  root.dataset.theme=n
  const dir='assets/ui/0'+(n+1)+'_'+themeNames[n]+'/'
  for(const [key,file] of Object.entries(skinParts))
    root.style.setProperty('--img-'+key, 'url("'+new URL(dir+file+'.svg', document.baseURI).href+'")')
  // Warm up the smaller controls before the first visit to the editor.
  for (const name of ['plus','minus','back','save','book','arrow','tab','active','close']){
    const asset=new Image()
    asset.fetchPriority='low'
    asset.src=dir+skinParts[name]+'.svg'
  }
  $('meta[name=theme-color]').content=['#f8e9d6','#d7eee7','#192339'][n]
}
theme([1,2].includes(+getPref('theme'))?+getPref('theme'):0)
root.classList.toggle('still',getPref('still')==='1')
$('#petals').innerHTML=Array.from({length:17},(_,i)=>
  `<i style="--x:${(i*31+6)%103}%;--t:${10+i%8}s;--d:-${i*3.78}s;--s:${6+i%6}px"></i>`).join('')

let c=null, autoTimer, toastTimer, pending=Promise.resolve(true), listed=[], mode='', page=1, activeSlot=null
let autoRev=null, dirty=false, busy=false, photoMemory=null
const tabs=['家世','立绘','属性','特质']
const button=(action,txt,cls='',v='',other='')=>
  `<button class="${cls}" data-do="${action}" data-v="${v}" ${other}>${txt}</button>`
const radio=(key,v,text,chosen,extra='')=>button(key,text,'choice'+(chosen?' selected':''),v,'aria-pressed="'+chosen+'" '+extra)
function note(message,error=false){
  const el=$('#notice')
  ;(confirmBox.open?confirmBox:overlay.open?overlay:$('#stage')).append(el)
  el.textContent=message
  el.hidden=false
  el.classList.toggle('error',error)
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.hidden=true,error?5000:2100)
}
function failure(e) { note(e?.message||'操作失败，请重试。',true) }
function ask(title,message,ok='确认'){
  $('#askTitle').textContent=title
  $('#askText').textContent=message
  $('#yes').textContent=ok
  return new Promise(resolve=>{
    confirmBox.returnValue='cancel'
    confirmBox.addEventListener('close',()=>resolve(confirmBox.returnValue==='ok'),{once:true})
    confirmBox.showModal()
  })
}
function modal(kind,title,body,foot='') {
  const prev=overlay.dataset.kind
  overlay.dataset.kind=kind
  $('#windowTitle').textContent=title
  $('#windowContent').innerHTML=body
  $('#windowFoot').innerHTML=foot
  if(!overlay.open) overlay.showModal()
  if(prev!==kind) $('#windowContent').scrollTop=0
}
function closeModal(){
  overlay.close()
  overlay.dataset.kind=''
  $('#windowContent').replaceChildren()
  $('#windowFoot').replaceChildren()
}
overlay.addEventListener('cancel',event=>{event.preventDefault();closeModal()})
overlay.addEventListener('click',e=>{ if(e.target===overlay) closeModal() })
function time(ms) {
  const d=new Date(ms)
  return `${d.getFullYear()}.${two(d.getMonth()+1)}.${two(d.getDate())}　${two(d.getHours())}:${two(d.getMinutes())}`
}
function summary(data){
  return {name:nameOf(data),family:family(data),face:data.face,custom:!!data.custom,stage:data.stage,age:data.age}
}
function schedule(){
  dirty=true
  clearTimeout(autoTimer)
  autoTimer=setTimeout(flush,300)
}
function flush(){
  clearTimeout(autoTimer)
  if(!c || !dirty) return pending
  const data={...c,stats:c.stats.slice()}
  dirty=false
  pending=pending.then(async()=>{
    try{
      const r=await writeSave(0,data,summary(data),autoRev)
      autoRev=r.rev
      return true
    }catch(e){
      dirty=true
      if(!overlay.open) failure(e)
      return false
    }
  })
  return pending
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) flush() })
window.addEventListener('pagehide',flush)
window.addEventListener('pageshow',()=>{if(!c) refreshHome()})
async function refreshHome(){
  const auto=(await listSaves().catch(e=>{failure(e);return []})).find(r=>r.slot===0)
  if(c) return
  autoRev=auto?.rev??null
  $('#resume').hidden=!auto
  $('#resume').textContent=auto?'继续上回 · '+auto.summary.name:''
}
async function home(){
  if(c && !(await flush()) && !(await ask('自动保存失败','本次修改未能保存。建议取消返回并手动存档，仍要回首页吗？','仍然返回'))) return
  c=null;dirty=false;photoMemory=null
  $('#editor').hidden=true
  $('#home').hidden=false
  $('#portrait').removeAttribute('src')
  $('#content').replaceChildren()
  await refreshHome()
}
function present(data){
  c=data
  photoMemory=c.custom
  $('#home').hidden=true
  $('#editor').hidden=false
  showEditor()
}
async function start(){
  if(autoRev && !await ask('新建游戏','新建后会替换“继续上回”的自动档，手动存档全部保留。','新建')) return
  present(fresh())
  schedule()
}
function refreshFigure(){
  const src=picture(c)
  const pic=$('#portrait')
  if(pic.getAttribute('src')!==src) pic.setAttribute('src',src)
  pic.classList.toggle('custom',!!c.custom)
  $('#bioName').textContent=nameOf(c)
  $('#bioFamily').textContent=family(c)+' · '+c.age+' 岁'
  $('#bioPoints').textContent=c.stage==='edit'?'余 '+left(c)+' 点':'待选秀女'
  $('#picTitle').textContent=c.custom?'自选小像':portraits[c.face-1]
  $('#turn').hidden=c.stage==='done'
}
function showEditor(keepScroll=false){
  const done=c.stage==='done'
  $('#editor').classList.toggle('finished',done)
  $('#screenTitle').textContent=done?'秀女名册':'自定主控'
  refreshFigure()
  const pos=keepScroll?$('#content').scrollTop:0
  $('#tabs').innerHTML=done?'<h2>入选名册</h2>':tabs.map((s,i)=>
    button('tab',s,'tab'+(i===c.tab?' current':''),i,'aria-pressed="'+(i===c.tab)+'"')).join('')
  $('#content').innerHTML=done?review():[identity,faces,abilities,talents][c.tab]()
  $('#content').scrollTop=pos
  $('#actions').innerHTML=done?
    button('edit','继续修改','btn sub')+button('save','保存名册','btn main'):
    button('random','随机人物','btn sub')+button('finish','完成创建','btn main')
}
function changed(keep=true){
  schedule()
  showEditor(keep)
}
function tab(n) {
  c.tab=n
  changed(false)
}
function identity(){
  return `<div class="identity">
  <div class="line"><label for="name">姓名</label>
    <input id="name" value="${escape(c.name)}" placeholder="一至八个字" maxlength="8" autocomplete="off" spellcheck="false">
    ${button('name','换个名字','link')}</div>
  <div class="line"><label for="age">年龄</label>
    <select id="age">${Array.from({length:18},(_,i)=>`<option value="${i+18}" ${c.age===i+18?'selected':''}>${i+18} 岁</option>`).join('')}</select>
    <span class="muted ageHint">年满十八，方可应选</span></div>
  <div class="line"><b>家世</b><div class="options">${jobs.map((s,i)=>radio('job',i,s,c.job===i)).join('')}</div></div>
  ${c.job===2?'':`<div class="line"><b>父职</b><select aria-label="父职品级" id="rank">${[...ranks].map((s,i)=>`<option value="${i+1}" ${c.rank===i+1?'selected':''}>${s}品</option>`).join('')}</select><div class="rankset">${[...ranks].map((s,i)=>radio('rank',i+1,s+'品',c.rank===i+1)).join('')}</div></div>`}
  <div class="line"><b>出身</b><div class="options">${births.map((s,i)=>c.job===2&&i===1?'':radio('birth',i,c.job===2&&i===0?'亲女':s,c.birth===i)).join('')}</div></div>
  <div class="footnote">初封位分将由家世与殿选表现共同决定。</div></div>`
}
function faces(){
  return `<div class="faces">
    <div class="tools">${button('lock',c.locked?'已锁定立绘':'锁定立绘','link '+(c.locked?'marked':''),'','aria-pressed="'+c.locked+'"')}
      <div class="spacer"></div>${button('upload','导入图片','link')}</div>
    <div class="gallery">${portraits.map((s,i)=>{
      const chosen=!c.custom && c.face===i+1
      return button('face',`<img alt="${s}" src="${picture({face:i+1},true)}"><span>P${two(i+1)}</span>`,'tile'+(chosen?' picked':''),i+1,'aria-pressed="'+chosen+'"')
    }).join('')}</div>
    <div class="tools">${photoMemory?button('localPic','我的小像','link '+(c.custom?'marked':'')):''}
      <small>锁定后，随机人物保留当前立绘。</small></div>
    </div>`
}
function points() {return `<span class="points">剩余 <strong>${left(c)}</strong> 点</span>`}
function abilities(){
  return `<div class="abilities">
    <div class="tools">${points()}<div class="spacer"></div>${button('reset','重置','link')+button('allocate','随机加点','link')}</div>
    <div class="stats">${attributes.map((s,i)=>{
      const val=c.stats[i], min=base[i]
      return `<div class="stat">
        <div class="statName"><b>${s}</b><small>${grades[i][val-1]}</small></div>
        ${button('minus','','circle minus',i,`aria-label="减少${s}" ${val===min?'disabled':''}`)}
        <strong>${val}</strong>
        ${button('plus','','circle plus',i,`aria-label="增加${s}" ${val===8||left(c)===0?'disabled':''}`)}
      </div>`
    }).join('')}</div>
    <div class="footnote">每项上限 8 点 · 特质与属性共用 20 点</div>
  </div>`
}
function talents(){
  return `<div class="talents"><div class="tools">${points()}<div class="spacer"></div><small>限选一项 · 消耗 2 点</small></div>
    <div class="traits">${traits.map(([s,txt],i)=>radio('trait',i,`<b>${s}</b><small>${txt}</small>`,i===c.trait)).join('')}</div>
    <div class="footnote">轻点已选特质，可取消并返还点数。</div></div>`
}
function review(){
  return `<div class="review"><div class="scriptName">${escape(c.name)}</div>
  <p>${c.age} 岁　·　${family(c)}</p><div class="ornament"></div>
  <div class="summaryStats">${attributes.map((s,i)=>`<span>${s} <b>${c.stats[i]}</b></span>`).join('')}</div>
  <p>特质　${c.trait<0?'无':traits[c.trait][0]}　·　余 ${left(c)} 点</p>
  <blockquote>檐下的海棠落了一瓣，恰巧停在你的名字旁。<br>名册已封，只待宫中传来殿选的日子。</blockquote>
  <small>本次试玩至此，名册仍可修改。</small></div>`
}
async function finish(){
  if(!validName(c.name.trim())){
    tab(0);$('#name').focus();note('请填写 1 至 8 个字的姓名。');return
  }
  if(left(c) && !await ask('还剩 '+left(c)+' 点','仍有点数未用完，先将姓名录入名册吗？之后还可以修改。','录入')) return
  c.name=c.name.trim();c.stage='done';changed(false)
  await flush()
}

function saveGrid(reset=false){
  const head=mode==='save'?'保存进度':'读取存档'
  const deleting=activeSlot==='delete'
  const cells=Array.from({length:20},(_,i)=>{
    const slot=20*(page-1)+i+1
    const entry=listed.find(e=>e.slot===slot)
    const s=entry?.summary
    const text=entry?`<i class="avatar${s.custom?' userPic':''}">${s.custom?'绘':`<img src="${picture(s,true)}" alt="">`}</i>
      <span class="slotInfo"><b>${escape(s.name)}</b><small>${s.stage==='done'?'待选':'创建中'} · ${escape(s.family)}</small>
      <time><span>${time(entry.updatedAt).slice(0,5)}</span>${time(entry.updatedAt).slice(5)}</time></span>`:'<span class="empty">空档</span>'
    return button('slot',`<em>${pad(slot)}</em>${text}`,'slot'+(entry?' occupied':''),slot,
      (entry?'':(mode==='load'||deleting?'disabled':'')))
  }).join('')
  modal('bank',deleting?'删除存档':head,`<div class="slots">${cells}</div>`,
    `<nav class="pages" aria-label="存档页">${Array.from({length:8},(_,i)=>button('page',i+1,'number'+(page===i+1?' active':''),i+1,'aria-pressed="'+(page===i+1)+'"')).join('')}</nav>
    <div class="bankBar"><small>${deleting?'点选要删除的存档':`本机存档　${listed.filter(e=>e.slot).length} / 160`}</small>
    ${button('deleteMode',deleting?'退出删除':'删除存档','link')}</div>`)
  if(reset) $('#windowContent').scrollTop=0
}
async function openBank(type){
  if(c) await flush()
  listed=await listSaves()
  mode=type
  activeSlot=null
  page=Math.min(8,Math.max(1,parseInt(getPref('page'),10)||1))
  saveGrid(true)
}
async function useSlot(slot){
  const prev=listed.find(e=>e.slot===slot)
  if(activeSlot==='delete'){
    if(!prev || !await ask('删除存档',`删除${entryName(slot)}「${prev.summary.name}」？删除后无法恢复。`,'删除')) return
    await deleteSave(slot,prev.rev)
    listed=await listSaves()
    saveGrid()
    note('已删除'+entryName(slot))
    return
  }
  if(mode==='save'){
    if(prev && !await ask('覆盖存档',`将${entryName(slot)}「${prev.summary.name}」替换成「${nameOf(c)}」的当前进度？`,'覆盖')) return
    await writeSave(slot,c,summary(c),prev?.rev??null)
    closeModal()
    note('已保存到'+entryName(slot))
    return
  }
  if(prev) await loadSlot(slot,prev.rev)
}
async function loadSlot(slot,rev){
  const entry=await readSave(slot)
  if(!entry || rev!==entry.rev) {
    if(overlay.open) await openBank('load')
    else await refreshHome()
    return note('存档已更改，请重新选择。',true)
  }
  const data=validate(entry.data)
  if(slot && (autoRev||c) && !(await ask('读取存档','读取「'+nameOf(data)+'」将替换当前自动进度，所有手动档不变。','读取'))) return
  if(c) await flush()
  if(overlay.open) closeModal()
  present(data)
  if(slot) schedule()
  note(slot?'已读取'+entryName(slot):'已续上回')
}
function settings(){
  modal('settings','设置',`<div class="prefs"><h3>界面样式</h3>
    <div class="styles">${themeNames.map((s,i)=>radio('theme',i,`<i class="swatch hue${i}"></i>${s}`,i===+root.dataset.theme)).join('')}</div>
    <div class="tools"><b>首页落花</b><div class="spacer"></div>
      ${button('motion',root.classList.contains('still')?'已关闭':'已开启','link')}</div>
    <h3>本机存档</h3>
    <p>自动记录最近一次进度，另有 8 页手动存档，每页 20 位。清理网站数据或使用无痕浏览，可能丢失存档。</p>
    <p>换设备前请导出备份。备份会包含已保存的自选图片，请妥善保管。</p>
    <div class="pair">${button('export','导出备份','btn sub')+button('import','导入备份','btn main')}</div>
  </div>`)
}
async function exportFile(){
  if(c && !await flush()) return note('自动档更新失败，请先尝试手动存档。',true)
  const entries=await getAllSaves()
  if(!entries.length) return note('还没有可以导出的存档。')
  const blob=new Blob([JSON.stringify({game:'gongqiang-chunxin',version:1,entries})],{type:'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download='宫墙春信-'+new Date().toISOString().slice(0,10)+'.json'
  overlay.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
async function importFile(file){
  if(file.size>265000000) throw new Error('备份文件过大。')
  let input
  try {input=JSON.parse(await file.text())} catch{}
  if(!input || input.game!=='gongqiang-chunxin' || input.version!==1 || !Array.isArray(input.entries) ||
    !input.entries.length || input.entries.length>161) throw new Error('请使用《宫墙春信》导出的存档备份。')
  if (input.entries.some(e=> !e || !Number.isInteger(e.slot) || e.slot<0 || e.slot>160 ||
    !Number.isSafeInteger(e.updatedAt) || e.updatedAt<0 || e.updatedAt>8640000000000000) ||
    new Set(input.entries.map(e=>e.slot)).size!==input.entries.length)
    throw new Error('备份中存在无效或重复的存档位。')
  const list=input.entries.map(({slot,updatedAt,data})=>{
    const cleaned=validate(data)
    return {slot,updatedAt,data:cleaned,summary:summary(cleaned)}
  })
  if(c) await flush()
  const existing=await listSaves()
  const count=list.filter(e=>existing.some(p=>p.slot===e.slot)).length
  if(!await ask('导入备份',`导入 ${list.length} 个存档，其中 ${count} 个会覆盖本机对应位置。其余存档保留，导入后回到首页。`,'导入')) return
  await restoreSaves(list)
  closeModal()
  c=null
  pending=Promise.resolve(true)
  dirty=false
  await home()
  note('已导入 '+list.length+' 个存档')
}
async function importPicture(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>16000000)
    throw new Error('请选择 16 MB 以内的 PNG、JPG 或 WebP 图片。')
  const img=new Image()
  img.src=URL.createObjectURL(file)
  try { await img.decode() }
  catch {throw new Error('无法读取该图片，请换一张试试。')}
  finally {URL.revokeObjectURL(img.src)}
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const ratio=Math.min(1,840/img.width,1260/img.height)
  for(const scale of [1,.73,.5,.36]){
    canvas.width=Math.max(1,Math.round(img.width*ratio*scale))
    canvas.height=Math.max(1,Math.round(img.height*ratio*scale))
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    const value=canvas.toDataURL('image/webp',.9)
    if(value.length>100 && value.length<=1600000){
      c.custom=photoMemory=value
      c.locked=true
      changed()
      note('小像已导入并锁定，仅保存在本机。')
      return
    }
  }
  throw new Error('图片过大，请换一张尺寸较小的图片。')
}
function chooseFace(n){c.face=n;c.custom=null;changed()}
const actions={
  new:start,home,continue:()=>loadSlot(0,autoRev),load:()=>openBank('load'),save:()=>openBank('save'),
  deleteMode:()=>{activeSlot=activeSlot?null:'delete';saveGrid()},
  page:n=>{page=n;setPref('page',n);saveGrid(true)},slot:useSlot,close:closeModal,
  settings,theme:n=>{theme(n);setPref('theme',n);settings()},
  motion:()=>{setPref('still',root.classList.toggle('still')?'1':'0');settings()},
  export:exportFile,import:()=>$('#backup').click(),
  tab,finish,edit:()=>{c.stage='edit';changed(false)},
  name:()=>{c.name=randomName();changed()},
  random:async()=>{
    if(!await ask('随机人物','重新抽取姓名、年龄、出身、属性与特质。'+(c.locked?'已锁定当前立绘。':'立绘也会随机更换。'),'随机'))return
    randomize(c);changed()
  },
  job:n=>{c.job=n;if(n===2 && c.birth===1)c.birth=0;changed()},
  rank:n=>{c.rank=n;changed()},birth:n=>{c.birth=n;changed()},
  pictures:()=>tab(1),face:chooseFace,prev:()=>chooseFace((c.face+8)%10+1),next:()=>chooseFace(c.face%10+1),
  zoom:()=>{modal('zoom',c.custom?'自选小像':portraits[c.face-1],'<img id="full" alt="完整立绘">');$('#full').src=picture(c)},
  lock:()=>{c.locked=!c.locked;changed()},
  upload:()=>$('#upload').click(),localPic:()=>{c.custom=photoMemory;changed()},
  reset:()=>{c.stats=[...base];changed()},allocate:()=>{allocate(c);changed()},
  minus:n=>{if(c.stats[n]>base[n]){c.stats[n]--;changed()}},
  plus:n=>{if(left(c)>0 && c.stats[n]<8){c.stats[n]++;changed()}},
  trait:n=>{
    if(c.trait===-1 && left(c)<2)return note('点数不足，请在属性页留出 2 点。')
    c.trait=c.trait===n?-1:n
    changed()
  }
}
async function run(fn){
  if(busy) return
  busy=true
  try {await fn()} catch(e) {failure(e)}
  finally {busy=false}
}
document.addEventListener('click',event=>{
  const el=event.target.closest('button[data-do]')
  if(!el || el.disabled || confirmBox.open) return
  run(()=>actions[el.dataset.do](Number(el.dataset.v)))
})
document.addEventListener('input',e=>{
  if(e.target.id==='name' && c){
    c.name=e.target.value
    refreshFigure()
    if(!e.isComposing) schedule()
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='rank'){c.rank=+e.target.value;changed()}
  if(e.target.id==='age'){c.age=+e.target.value;changed()}
  if(e.target.id==='name'){c.name=e.target.value;schedule()}
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  run(()=>e.target.id==='backup'?importFile(file):importPicture(file))
})
refreshHome()

