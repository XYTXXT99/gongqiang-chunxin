import {dailyAdvice} from './daily-guide.js?v=3100'
import {createMusic,sceneMusic} from './music.js?v=3100'
import {plainProse,polishRendered} from './prose.js?v=3100'
import {mount,warmCast} from './portraits.js?v=3100'
import {casePause} from './inquest.js?v=3100'
import {bookView} from './chronicle-view.js?v=3100'
import {chapter} from './chronicle.js?v=3100'
import {preserve,copies,copyOf,discard} from './safekeeping.js?v=3100'
import {familyHead} from './kin.js?v=3100'
import {official} from './elders.js?v=3100'
import {request as yearRequest} from './years.js?v=3100'
import {namedChild} from './lineage.js?v=3100'
import {birthdayView} from './birthday-view.js?v=3100'
import {birthdayLabel} from './birthday.js?v=3100'
import {candidates} from './weddings.js?v=3100'
import {scenesFor} from './album-hooks.js?v=3100'
import {readAlbum,mergeAlbum,exportAlbum,unreadAlbum,modes} from './album.js?v=3100'
import {exhibit,openAlbum} from './album-view.js?v=3100'
import {ministryView} from './ministry-view.js?v=3100'
import {clanLabel} from './clans.js?v=3100'
import {festivalStage,office,feast,entryFor,giftName,proposal} from './festival.js?v=3100'
import {festivalBook,registry,guestRoll} from './festival-view.js?v=3100'
import {staffStage} from './retinue.js?v=3100'
import {rankBook} from './rank-view.js?v=3100'
import {awaiting} from './rank.js?v=3100'
import './skins.js?v=3100'
import { listSaves, readSave, writeSave, resumeManual, deleteSave, getAllSaves, restoreSaves } from './storage.js?v=3100'
import { portraits, playerFaceCount, attributes, townOf, story, drawFamily, cost, base, two, picture, family,
  nameOf, left, randomName, fresh, allocate, fillPoints, randomize, validName } from './character.js?v=3100'
import { positives, effectsOf, fineOf, ordinaryCount, familyTrait, canPick, traitLimit } from './traits.js?v=3100'
import { startSelection, advance, gateChoice, labelOf } from './selection.js?v=3100'
import { restoreGame, begin, act, costs, HOME, sceneDate, household } from './life.js?v=3102'
import { drugs,plots,scenes } from './intrigue.js?v=3100'
import { renderChamber, profileView, roster, neighborView } from './chamber.js?v=3100'
import { renderPalace, registerOf, visitor } from './palace.js?v=3100'
import { parentOf } from './travel.js?v=3100'
import { VERSION, initUpdates, checkUpdates, updateStatus } from './update.js?v=3102'

const $ = s => document.querySelector(s)
const root = document.documentElement, overlay=$('#overlay'), confirmBox=$('#confirm')
const escape = s => String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const pad = n => String(n).padStart(3,'0')
const entryName = n => n ? '第 '+pad(n)+' 位' : '自动存档'
const getPref = k => { try { return localStorage.getItem('cx.'+k) } catch { return null } }
const setPref = (k,v) => { try { localStorage.setItem('cx.'+k,v) } catch {} }
const {themeNames,skinParts,skinDir}=globalThis.chunxinSkins
const music=createMusic()
// Gesture unlock works in mobile Safari/PWA and does not block game controls.
document.addEventListener('pointerdown',()=>{void music.unlock()},{passive:true})
document.addEventListener('keydown',()=>{void music.unlock()})
document.addEventListener('visibilitychange',()=>music.visibility())
function theme(n) {
  root.dataset.theme=n
  const dir=skinDir(n)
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
root.dataset.reading=getPref('reading')==='large'?'large':'normal'
$('#petals').innerHTML=Array.from({length:10},(_,i)=>
  `<i style="--x:${(i*31+6)%103}%;--t:${10+i%8}s;--d:-${i*3.78}s;--s:${6+i%6}px"></i>`).join('')

let c=null, autoTimer, toastTimer, pending=Promise.resolve(true), listed=[], mode='', page=1, activeSlot=null
let original=null
// Snapshot a specific revision. A concurrent save is never silently used as a replacement.
async function protect(slot,rev){
  if(!rev)return
  const prior=await readSave(slot)
  if(!prior||prior.rev!==rev)throw Error('存档已更改，请重新打开后再操作。')
  await preserve([prior])
}
let recovery=[]
async function recoveryPage(){
  recovery=await copies()
  const rows=recovery.map(({slot,updatedAt,original,summary:s},i)=>
    '<article><h3>'+escape(s.name)+' · '+entryName(slot)+'</h3><p>'+(original?'旧版原档':'上次替换前')+'　'+time(updatedAt)+'</p><p>'+escape([s.label,s.moment].filter(Boolean).join(' · '))+'</p><div class="tools">'+button('retrieve','另存到空位','link',i)+button('getCopy','导出','link',i)+button('dropCopy','移除副本','link',i)+'</div></article>').join('')
  modal('rescue','找回簿','<div class="prefs rescue"><p>每个档位保留首次更新前的存档，以及最近一次覆盖或删除前的存档。自动存档不会每次都留副本。恢复时只写入空档位。</p>'+ (rows||'<p>暂时没有副本。</p>')+'</div>',button('settings','返回设置','link'))
}
async function retrieve(i){
  const old=await copyOf(recovery[i])
  const used=new Set((await listSaves()).map(e=>e.slot))
  let slot=1
  while(used.has(slot))slot++
  if(slot>160)throw Error('没有空档位，请先导出副本。')
  const data=restoreGame(old.data)
  if(!await ask('找回旧档','将「'+nameOf(data)+'」复制到'+entryName(slot)+'，当前进度和原副本均保留。','另存'))return
  await writeSave(slot,data,summary(data),null)
  setPref('page',Math.ceil(slot/20))
  note('已另存到'+entryName(slot)+'，请在读取存档中打开。')
}
async function dropCopy(i){
  const meta=recovery[i]
  if(!await ask('移除副本','只移除找回簿中「'+meta.summary.name+'」的这一份副本，无法撤销。正常档位不变。','移除'))return
  await discard(meta)
  await recoveryPage()
}
let autoRev=null, dirty=false, busy=false, photoMemory=null
const categories=['天资','才艺','交际','处世']
let group=0
const facePageSize=10
let facePage=0
const facePageCount=Math.ceil(playerFaceCount/facePageSize)
const currentFacePage=()=>Math.floor((c.face-1)/facePageSize)
const tabs=['家世','立绘','属性','特质']
const button=(action,txt,cls='',v='',other='')=>
  `<button class="${cls}" data-do="${action}" data-v="${v}" ${other}>${txt}</button>`
const radio=(key,v,text,chosen,extra='')=>button(key,text,'choice'+(chosen?' selected':''),v,'aria-pressed="'+chosen+'" '+extra)
function note(message,error=false){
  const el=$('#notice')
  ;(confirmBox.open?confirmBox:overlay.open?overlay:$('#stage')).append(el)
  el.textContent=plainProse(message)
  el.hidden=false
  el.classList.toggle('error',error)
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{el.hidden=true;el.classList.remove('error')},error?5000:Math.min(5800,Math.max(2100,message.length*100)))
}
function failure(e) { note(e?.message||'操作失败，请重试。',true) }
function ask(title,message,ok='确认',alternative=''){
  const extra=$('#alternative')
  extra.hidden=!alternative
  extra.textContent=alternative
  $('#askTitle').textContent=title
  $('#askText').textContent=plainProse(message)
  $('#yes').textContent=ok
  return new Promise(resolve=>{
    confirmBox.returnValue='cancel'
    confirmBox.addEventListener('close',()=>resolve(alternative&&confirmBox.returnValue==='other'?'other':confirmBox.returnValue==='ok'),{once:true})
    confirmBox.showModal()
  })
}
function modal(kind,title,body,foot='') {
  music.scene(kind==='times'?'reflection':sceneMusic(c?.life))
  const prev=overlay.dataset.kind
  overlay.dataset.kind=kind
  $('#windowTitle').textContent=title
  mount($('#windowContent'),body)
  $('#windowFoot').innerHTML=foot
  polishRendered($('#windowFoot'))
  if(!overlay.open) overlay.showModal()
  if(prev!==kind) $('#windowContent').scrollTop=0
}
function closeModal(){
  music.scene(sceneMusic(c?.life))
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
const nightLabels={intercept:'候驾',welcome:'接驾',talk:'夜谈',art:'献艺',result:'伴驾',pulse:'请脉',alone:'亥时',away:'亥时'}
function summary(data){
  const d=data.life
  const now=d&&sceneDate(d)
  const where=d?.chronicle?.closed>=0?'已收笔':d&&awaiting(d)?'听旨':d&&staffStage(d)?({pick:'挑选宫女',desk:'宫人',news:'回禀',cold:'长门院'})[staffStage(d)]:festivalStage(d)?feast(d).name:d?.nursery?'皇嗣':d?.royal?({garden:'偶遇',birth:'皇嗣',vow:'私语',letter:'御前'})[d.royal.kind]:d?.affair?(d.affair.stage==='result'?'风波':'问话'):d?.scheme?'宫斗':nightLabels[d?.night?.stage]
  const moment=d?now.stamp+' '+(where||now.phase):''
  return {edition:VERSION,moment,label:labelOf(data),name:nameOf(data),family:data.life?.court?clanLabel(data.life.court.clans[data.life.staff.owner]):family(data),face:data.face,custom:!!data.custom,stage:data.stage,age:data.age}
}
function schedule(){
  dirty=true
  clearTimeout(autoTimer)
  autoTimer=setTimeout(flush,300)
}
function flush(){
  clearTimeout(autoTimer)
  if(!c || !dirty) return pending
  const data={...c,stats:c.stats.slice(),traits:c.traits.slice()}
  dirty=false
  pending=pending.then(async()=>{
    try{
      if(original&&original.rev===autoRev){
        await preserve([original])
        original=null
      }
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
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) flush()
  else if(!c&&!overlay.open&&!confirmBox.open) refreshHome()
})
window.addEventListener('pagehide',flush)
window.addEventListener('pageshow',()=>{if(!c) refreshHome()})
async function refreshHome(snapshot){
  const auto=(snapshot??await listSaves().catch(e=>{failure(e);return []})).find(r=>r.slot===0)
  if(c||confirmBox.open) return
  autoRev=auto?.rev??null
  $('#resume').hidden=!auto
  $('#resume').textContent=auto?'继续上回 · '+auto.summary.name:''
}
async function home(){
  if(c && !(await flush()) && !(await ask('自动保存失败','本次修改未能保存。建议取消返回并手动存档，仍要回首页吗？','仍然返回'))) return
  c=null;dirty=false;photoMemory=null;original=null;pending=Promise.resolve(true)
  music.scene('day')
  $('#selection').replaceChildren()
  $('#editor').hidden=true
  $('#home').hidden=false
  $('#portrait').removeAttribute('src')
  delete $('#portrait').dataset.figure
  $('#content').replaceChildren()
  await refreshHome()
  if(updateStatus().startsWith('发现新版')) checkUpdates(false)
}
let lastPicture=-1
flagPictures(unreadAlbum())
function flagPictures(on){
  for(const el of document.querySelectorAll('.cgAccess'))el.classList.toggle('unread',on)
}
async function illustrate(action,n,before){
  const ids=scenesFor(c,action,n,before)
  if(!ids.length)return
  const turn=c.life.turn
  const {shown,saved}=await exhibit(ids,turn,+getPref('cgMode'),turn===lastPicture)
  if(shown)lastPicture=turn
  flagPictures(unreadAlbum())
  if(!saved)note('本机没能保存画卷，退出前请导出备份。',true)
}
function present(data){
  c=data
  lastPicture=-1
  flagPictures(unreadAlbum())
  group=0
  facePage=currentFacePage()
  photoMemory=c.custom
  $('#home').hidden=true
  $('#editor').hidden=false
  showEditor()
}
async function start(){
  if(autoRev && !await ask('新建游戏','新建后会替换“继续上回”的自动档，手动存档全部保留。','新建')) return
  await protect(0,autoRev)
  original=null
  warmCast(null)
  present(fresh())
  schedule()
  await flush()
}
function refreshFigure(){
  const src=picture(c)
  const pic=$('#portrait')
  if(pic.dataset.figure!==src){
    pic.dataset.figure=src
    if(c.custom)pic.src=src
    else {
      // Keep a lightweight preview visible while a newly selected full image loads.
      pic.src=picture(c,true)
      const art=new Image()
      art.decoding='async';art.fetchPriority='high'
      art.onload=()=>{if(pic.dataset.figure===src&&c)pic.src=src}
      art.src=src
    }
  }
  pic.classList.toggle('custom',!!c.custom)
  $('#bioName').textContent=nameOf(c)
  $('#bioFamily').textContent=family(c)+' · '+c.age+' 岁'
  $('#bioPoints').textContent=c.stage==='edit'?'余 '+left(c)+' 点':'待选秀女'
  $('#picTitle').textContent=c.custom?'自选小像':portraits[c.face-1]
  $('#turn').hidden=c.stage==='done'
}
function showEditor(keepScroll=false){
  music.scene(sceneMusic(c.life))
  const done=c.stage==='done'
  const active=!!c.selection
  const back=$('.head .back')
  const royal=c.life?.royal
  const nested=c.life&&staffStage(c.life)==='desk'?true:c.life?.nursery?c.life.nursery.page!=='story':royal?royal.kind==='letter'||royal.answer>=0:!!(c.life&&!c.life.affair&&!c.life.night&&(c.life.scheme||c.life.trip||c.life.at!==HOME)&&!c.life.story&&!c.life.event)
  back.dataset.do=nested?'backScene':'home'
  back.title=nested?'返回':'返回首页'
  back.setAttribute('aria-label',back.title)
  $('.desk').hidden=active
  $('#selection').hidden=!active
  $('#editor').classList.toggle('inCourt',active)
  $('#editor').classList.toggle('finished',done && !active)
  $('#editor').setAttribute('aria-label',c.life?'寝宫':active?'初次选秀':'自定义主控')
  if(active){
    const {title,bg,html,layout=''}=c.life?renderChamber(c):renderPalace(c)
    $('#selection').dataset.view=layout
    $('#selection').classList.toggle('atHome',!!c.life&&!c.life.event&&!c.life.night&&!layout)
    $('#screenTitle').textContent=title
    $('#screenTitle').title=title
    $('.scene').style.backgroundImage='linear-gradient(0deg,#31141155,transparent 68%),url("'+bg+'"),url("game/art/room.webp")'
    mount($('#selection'),html)
    if(!c.life?.staff?.chosen)warmCast(c)
    const plaque=$('#selection .speaker')
    if(plaque && plaque.textContent.trim().length>11)plaque.classList.add('longName')
    $('#selection').scrollTop=0
    return
  }
  $('.scene').style.backgroundImage=''
  $('#selection').replaceChildren()
  $('#screenTitle').textContent=done?'秀女名册':'自定主控'
  refreshFigure()
  const pos=keepScroll?$('#content').scrollTop:0
  $('#tabs').innerHTML=done?'<h2>待选名册</h2>':tabs.map((s,i)=>
    button('tab',s,'tab'+(i===c.tab?' current':''),i,'aria-pressed="'+(i===c.tab)+'"')).join('')
  $('#content').innerHTML=done?review():[identity,faces,abilities,talents][c.tab]()
  polishRendered($('#content'))
  $('#content').scrollTop=pos
  $('#actions').innerHTML=done?
    button('edit','继续修改','btn sub')+button('enter','入殿应选','btn main'):
    button('random','随机人物','btn sub')+button('finish','入殿应选','btn main')
}
function changed(keep=true){
  schedule()
  showEditor(keep)
}
function tab(n) {
  c.tab=n
  if(n===1)facePage=currentFacePage()
  changed(false)
}
function identity(){
  return `<div class="identity">
  <div class="line"><label for="name">姓名</label>
    <input id="name" value="${escape(c.name)}" placeholder="一至八个字" maxlength="8" autocomplete="off" spellcheck="false">
    ${button('name','换个名字','link')}</div>
  <div class="line"><label for="age">年龄</label>
    <select id="age">${Array.from({length:18},(_,i)=>`<option value="${i+18}" ${c.age===i+18?'selected':''}>${i+18} 岁</option>`).join('')}</select>
    <label class="birthdayField">生辰<select id="birthday">${Array.from({length:36},(_,i)=>`<option value="${i}" ${i===c.birthday?'selected':''}>${birthdayLabel(i)}</option>`).join('')}</select></label></div>
  <section class="lineage">
    <div class="origin"><span>家世</span><strong>${family(c)}</strong>
      ${button('reroll','重抽家世','link')}</div>
    <div class="homeTown"><span>家乡</span>${townOf(c).name}　·　${townOf(c).region}</div>
    <p>${story(c)}</p>
    <div class="allowance"><span>余 <b>${left(c)}</b> 点</span>
      ${familyTrait(c)?'<small>'+familyTrait(c).name+' · '+familyTrait(c).detail+'</small>':''}
    </div>
  </section>
  <div class="footnote">${left(c)?button('topUp','一键补齐余点','link'):button('tab','查看加点','link',2)}</div></div>`
}
async function reroll(){
  const next=drawFamily(c)
  const over=left({...c,...next})<0
  const removed=c.traits.length-next.traits.length
  const tip=(removed?'新出身占用一项特质，将退回最后所选的 '+removed+' 项特质。':'')+
    (over?'新家世的点数不足，将重置属性点。':'')
  if(tip && !await ask('重抽家世',tip,'重抽'))return
  if(over)c.stats=[...base]
  Object.assign(c,next)
  changed()
}
function faces(){
  return `<div class="faces">
    <div class="tools">${button('lock',c.locked?'已锁定立绘':'锁定立绘','link '+(c.locked?'marked':''),'','aria-pressed="'+c.locked+'"')}
      <div class="spacer"></div>${button('upload','导入图片','link')}</div>
    <div class="gallery">${portraits.slice(facePage*facePageSize,(facePage+1)*facePageSize).map((s,j)=>{
      const i=facePage*facePageSize+j
      const chosen=!c.custom && c.face===i+1
      return button('face',`<img alt="${s}" src="${picture({face:i+1},true)}" loading="lazy" decoding="async"><span>P${two(i+1)}</span>`,'tile'+(chosen?' picked':''),i+1,'aria-pressed="'+chosen+'"')
    }).join('')}</div>
    <nav class="portraitPages" aria-label="立绘分页">
      ${button('facePage','上一页','link',facePage-1,facePage===0?'disabled':'')}
      <span>${facePage+1} / ${facePageCount} 页 · 共 ${playerFaceCount} 张</span>
      ${button('facePage','下一页','link',facePage+1,facePage===facePageCount-1?'disabled':'')}</nav>
    <div class="tools">${photoMemory?button('localPic','我的小像','link '+(c.custom?'marked':'')):''}
      <small>锁定后，随机人物保留当前立绘。</small></div>
    </div>`
}
function points() {return `<span class="points">余 <strong>${left(c)}</strong> / ${c.budget} 点</span>`}
function abilities(){
  const stats=effectsOf(c).stats, fine=fineOf(c)
  return `<div class="abilities">
    <div class="tools">${points()}<div class="spacer"></div>${button('reset','重置','link')+button('allocate','随机加点','link')}</div>
    <div class="homeTown"><span>家乡</span>${townOf(c).name} · ${townOf(c).region}</div>
    <div class="stats">${attributes.map((s,i)=>{
      const val=c.stats[i], min=base[i]
      return `<div class="stat">
        <div class="statName"><b>${s}</b><small>${fine[i]}</small></div>
        ${button('minus','','circle minus',i,`aria-label="减少${s}" ${val===min?'disabled':''}`)}
        <strong>${val}${stats[i]>val?'<sup class="boost">+1</sup>':''}</strong>
        ${button('plus','','circle plus',i,`aria-label="增加${s}" ${val===8||left(c)===0?'disabled':''}`)}
      </div>`
    }).join('')}</div>
    <div class="footnote">每级增加100点。小字显示加上特质效果后的实际数值。</div>
  </div>`
}
function talents(){
  const selected=i=>c.traits.includes(i)
  const options=positives.map((t,i)=>({...t,i})).filter(t=>group===4?selected(t.i):!t.pending&&categories[group]===t.group)
  return `<div class="talents">
    <div class="tools">${points()}<div class="spacer"></div><small>每项 ${cost} 点　特质 ${ordinaryCount(c)} / ${traitLimit}</small></div>
    <div class="groups">${[...categories,'已选 '+c.traits.length].map((label,i)=>radio('group',i,label,i===group)).join('')}</div>
    ${group===4?`<div class="giftCount" data-no-polish>自选 ${c.traits.length}　·　${familyTrait(c)?.name||"出身 0"}　·　隐性 ${c.hidden.length}</div>`:""}
    <div class="traits">${options.map(t=>radio('trait',t.i,`<b data-no-polish>${t.name}</b><small>${t.detail}</small>`,selected(t.i))).join('')}
    ${!options.length?'<p class="blank">暂无自选特质</p>':''}</div>
    <div class="footnote">出身和隐藏特质也会占用特质名额。再点一次已选项即可返还点数。</div>
  </div>`
}
function review(){
  const values=fineOf(c)
  const names=c.traits.map(i=>positives[i].name)
  return `<div class="review"><div class="scriptName">${escape(c.name)}</div>
  <p>${c.age} 岁 · ${birthdayLabel(c.birthday)} · ${family(c)}</p><div class="ornament"></div>
  <div class="summaryStats">${attributes.map((s,i)=>`<span>${s} <b>${values[i]}</b></span>`).join('')}</div>
  <p class="chosenLine" data-no-polish>${names.length?names.join(' · '):'未选特质'}</p>
  <small>属性已计入特质　·　余 ${left(c)} 点${familyTrait(c)?'　·　'+familyTrait(c).name:''}</small>
  <blockquote>掌事姑姑合上册子。「下一位，该你了。」</blockquote>
  <small>入殿后便不能改动名册了。</small></div>`
}
async function finish(){
  if(!validName(c.name.trim())){
    tab(0);$('#name').focus();note('请填写 1 至 8 个字的姓名。');return
  }
  if(left(c)){
    const choice=await ask('还剩 '+left(c)+' 点','可随机补齐余点，已选属性和特质不变。入殿后不能再改。','补齐入殿','舍弃余点入殿')
    if(!choice)return
    if(choice===true)fillPoints(c)
  }
  c.name=c.name.trim()
  c.selection=startSelection(c)
  c.stage='done'
  changed(false)
  await flush()
}
async function playMove(n){
  c.selection=advance(c,n)
  const arrived=c.selection.step===5&&!c.life
  if(arrived)c.life=begin(c)
  changed(false)
  await flush()
  if(arrived)await illustrate('begin',0,null)
}
async function retry(){
  if(!await ask('再试一局','保留你的人物与加点，另抽皇帝、太后与同届秀女。原局自动进度会被替换，手动存档保留。','再试')) return
  await protect(0,autoRev)
  c.selection=startSelection(c,true)
  changed(false)
  await flush()
}

function saveGrid(reset=false){
  const head=mode==='save'?'保存进度':'读取存档'
  const deleting=activeSlot==='delete'
  const cells=Array.from({length:20},(_,i)=>{
    const slot=20*(page-1)+i+1
    const entry=listed.find(e=>e.slot===slot)
    const s=entry?.summary
    const who=s?.moment?s.label+' '+s.name:s?.name
    const detail=s?.moment||((s?.label||(s?.stage==='done'?'待选':'创建中'))+' · '+(s?.family||''))
    const text=entry?`<i class="avatar${s.custom?' userPic':''}">${s.custom?'绘':`<img src="${picture(s,true)}" alt="">`}</i>
      <span class="slotInfo"><b>${escape(who)}</b><small>${escape(detail)}</small>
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
  if(c && !await flush() && type==='load')
    return note('自动档未能保存。请先手动保存到空档位，再返回首页读取。',true)
  listed=await listSaves()
  if(!c)await refreshHome(listed)
  else if(type==='load' && (listed.find(e=>e.slot===0)?.rev??null)!==autoRev){
    if(overlay.open)closeModal()
    return note('另一页已保存新进度。可先存入空档位，回首页再读取。',true)
  }
  mode=type
  activeSlot=null
  page=Math.min(8,Math.max(1,parseInt(getPref('page'),10)||1))
  saveGrid(true)
}
async function useSlot(slot){
  const prev=listed.find(e=>e.slot===slot)
  if(activeSlot==='delete'){
    if(!prev || !await ask('删除存档',`删除${entryName(slot)}「${prev.summary.name}」？本机会留存替换前的副本。`,'删除')) return
    await protect(slot,prev.rev)
    await deleteSave(slot,prev.rev)
    listed=await listSaves()
    saveGrid()
    note('已删除'+entryName(slot))
    return
  }
  if(mode==='save'){
    if(prev && !await ask('覆盖存档',`将${entryName(slot)}「${prev.summary.name}」替换成「${nameOf(c)}」的当前进度？`,'覆盖')) return
    if(prev)await protect(slot,prev.rev)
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
  const data=restoreGame(entry.data)
  if(slot && (autoRev||c) && !(await ask('读取存档','读取「'+nameOf(data)+'」将替换当前自动进度，所有手动档不变。','读取'))) return
  if(c && !await flush())return note('自动档未能保存，已保留当前进度。请先保存到空档位，再返回首页读取。',true)
  const previous=autoRev
  if(slot){
    try{
      await protect(0,previous)
      const saved=await resumeManual(slot,rev,data,summary(data),previous)
      autoRev=saved.rev
    }catch(e){
      if(overlay.open){
        await openBank('load')
        if(!overlay.open)return
      }else if(!c)await refreshHome()
      throw e
    }
  }
  if(overlay.open) closeModal()
  pending=Promise.resolve(true)
  dirty=false
  original=!slot&&!entry.summary.edition?entry:null
  present(data)
  note(slot?'已读取'+entryName(slot):'已续上回')
}
const device=window.frameElement?.id==='installed-game'?window.frameElement:null
function directionLabel(){
  return device?.classList.contains('wide')?'随设备旋转':'横屏优先'
}
function syncDevice(){
  const key=$('#direction')
  key.hidden=!device
  key.textContent=device?.classList.contains('wide')?'转竖屏':'转横屏'
}
function toggleDevice(){
  if(!device) return
  const wide=device.classList.toggle('wide')
  setPref('upright',wide?'0':'1')
  syncDevice()
  if(overlay.open) settings()
}
syncDevice()
function settings(){
  const sound=music.state()
  modal('settings','设置',`<div class="prefs"><h3>界面样式</h3>
    <div class="styles">${themeNames.map((s,i)=>radio('theme',i,`<i class="swatch hue${i}"></i>${s}`,i===+root.dataset.theme)).join('')}</div>
    ${device?`<div class="tools"><b>画面方向</b><div class="spacer"></div>${button('direction',directionLabel(),'link')}</div>`:''}
    <div class="tools"><b>阅读字号</b><div class="spacer"></div>
      ${button('reading',root.dataset.reading==='large'?'大字':'标准','link')}</div>
    ${document.fullscreenEnabled?'<div class="tools"><b>全屏显示</b><div class="spacer"></div>'+button('fullScreen',document.fullscreenElement?'退出全屏':'进入全屏','link')+'</div>':''}
    <div class="tools"><b>首页落花</b><div class="spacer"></div>
      ${button('motion',root.classList.contains('still')?'已关闭':'已开启','link')}</div>
    <label class="tools"><b>剧情画卷</b><span class="spacer"></span>
      <select data-do="cgMode">${modes.map((s,i)=>'<option value="'+i+'"'+(i===+getPref('cgMode')?' selected':'')+'>'+s+'</option>').join('')}</select></label>
    <div class="tools"><b>背景音乐</b><div class="spacer"></div>
      ${button('toggleMusic',sound.enabled?'已开启':'已关闭','link')}</div>
    <label class="tools musicVolume"><b>音乐音量</b><input id="musicVolume" type="range" min="0" max="100" step="5" value="${sound.volume}" aria-label="音乐音量"><output id="musicValue">${sound.volume}%</output></label>
    <p class="musicHint">游玩时随日常、夜晚和宫斗切换原创配乐。可随时关闭。</p>
    <div class="release">
      <div class="tools"><h3>版本 ${VERSION}</h3><div class="spacer"></div>${button('update','检查更新','link')}</div>
      <small id="updateStatus" aria-live="polite">${escape(updateStatus())}</small>
    </div>
    <div class="tools"><h3>本机存档</h3><div class="spacer"></div>${button('rescue','找回簿 ›','link')}</div>
    <p>自动记录最近一次进度，另有 8 页手动存档，每页 20 位。清理网站数据或使用无痕浏览，可能丢失存档。</p>
    <p>换设备前请导出备份，包含小像与画卷。找回簿只在本机保留，需单独导出。</p>
    <div class="pair">${button('export','导出备份','btn sub')+button('import','导入备份','btn main')}</div>
  </div>`)
}
async function exportFile(){
  if(c && !await flush()) return note('自动档更新失败，请先尝试手动存档。',true)
  const entries=await getAllSaves()
  if(!entries.length) return note('还没有可以导出的存档。')
  downloadEntries(entries)
}
function downloadEntries(entries,suffix=''){
  // Keep the existing backup format, but avoid one giant string for the entire bank.
  const chunks=['{"game":"gongqiang-chunxin","version":1,"album":'+JSON.stringify(exportAlbum())+',"entries":[']
  for(const entry of entries){
    if(chunks.length>1)chunks.push(',')
    chunks.push(new Blob([JSON.stringify(entry)]))
  }
  const blob=new Blob([...chunks,']}'],{type:'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download='宫墙春信-'+time(Date.now()).slice(0,10).replaceAll('.','-')+suffix+'.json'
  overlay.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
async function importFile(file){
  if(file.size>161*2200000) throw new Error('备份文件过大。')
  let input
  try {input=JSON.parse(await file.text())} catch{}
  if(!input || input.game!=='gongqiang-chunxin' || input.version!==1 || !Array.isArray(input.entries) ||
    !input.entries.length || input.entries.length>161) throw new Error('请使用《宫墙春信》导出的存档备份。')
  if (input.entries.some(e=> !e || !Number.isInteger(e.slot) || e.slot<0 || e.slot>160 ||
    !Number.isSafeInteger(e.updatedAt) || e.updatedAt<0 || e.updatedAt>8640000000000000) ||
    new Set(input.entries.map(e=>e.slot)).size!==input.entries.length)
    throw new Error('备份中存在无效或重复的存档位。')
  const list=input.entries.map(({slot,updatedAt,data})=>{
    const cleaned=restoreGame(data)
    return {slot,updatedAt,data:cleaned,summary:summary(cleaned)}
  })
  // Older exports can hold the same portrait in many slots. Decode it just once,
  // before the user can authorize any overwrite. A base64 prefix isn't enough.
  const checked=new Set()
  for(const {slot,data} of list){
    if(!data.custom||checked.has(data.custom))continue
    const img=new Image()
    try{
      img.src=data.custom
      await img.decode()
      if(!img.naturalWidth||!img.naturalHeight)throw Error()
      checked.add(data.custom)
    }catch{
      throw new Error(entryName(slot)+'的自选画像无法读取，未导入任何存档。')
    }finally{img.removeAttribute('src')}
  }
  if(c && !await flush())return note('自动档未能保存，导入已暂停。请先保存到空档位。',true)
  const existing=await listSaves()
  const count=list.filter(e=>existing.some(p=>p.slot===e.slot)).length
  $('#notice').hidden=true
  if(!await ask('导入备份',`导入 ${list.length} 个存档，其中 ${count} 个会覆盖本机对应位置。其余存档保留，导入后回到首页。`,'导入')) return
  const overwrites=new Set(list.map(e=>e.slot))
  const displaced=(await getAllSaves()).filter(e=>overwrites.has(e.slot))
  if(displaced.length!==count||displaced.some(e=>!existing.some(x=>x.slot===e.slot&&x.rev===e.rev)))throw Error('确认期间存档发生了变化，未导入任何内容。请核对后再试。')
  await preserve(displaced)
  await restoreSaves(list,existing)
  const merged=mergeAlbum(input.album)
  flagPictures(unreadAlbum())
  closeModal()
  c=null
  pending=Promise.resolve(true)
  dirty=false
  await home()
  note('已导入 '+list.length+' 个存档'+(merged?'':'，画卷仅在本次打开期间保留'),!merged)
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
// Keep the dialogue usable if a portrait hasn't been cached yet.
document.addEventListener('error',event=>{
  const image=event.target
  if(image.tagName!=='IMG')return
  const host=image.closest('.onstage,.silhouette,.miniature')
  if(!host&&!image.matches('.visitor'))return
  image.hidden=true
  image.dataset.unavailable='1'
  if(!host)return
  host.classList.add('missingArt')
  if(host.matches('.miniature')){
    const name=host.parentElement.querySelector('b')?.textContent?.trim()
    const tag=document.createElement('b')
    tag.textContent=Array.from(name||'宫')[0]
    tag.setAttribute('aria-hidden','true')
    host.append(tag)
  }
},true)
window.addEventListener('online',()=>{
  for(const img of document.querySelectorAll('img[data-unavailable]')){
    const host=img.closest('.missingArt')
    host?.querySelector('b[aria-hidden]')?.remove()
    host?.classList.remove('missingArt')
    delete img.dataset.unavailable
    img.hidden=false
    if(!img.dataset.face)img.src=img.src
  }
  if(c?.life&&!overlay.open&&$('#selection').dataset.view==='atlas')showEditor()
})
function profile(page=0,filter=0){
  const v=profileView(c,page,filter)
  modal('profile',v.title,v.body)
}
let openLady=-1,openClan=-1,clanSource=''
function birthdays(page=0){
  const v=birthdayView(household(c),c.life,page)
  modal('birthday',v.title,v.body,v.foot)
}
function ministry(page=0,i=household(c).me){
  const prev=overlay.dataset.kind
  if(prev!=='ministry'||i!==openClan||page<2)clanSource=prev
  openClan=i
  const v=ministryView(household(c),c.life,page,i,clanSource)
  modal('ministry',v.title,v.body,v.foot)
}
function neighbor(i,page=0){
  openLady=i
  const v=neighborView(c,i,page)
  modal('neighbor',v.title,v.body,v.foot)
}
async function turn(action,n){
  if(action==='courtMove'&&n.n!==0){
    const a=c.life.court.clans[familyHead(c.life,n.i)]
    const what=['','托请复核','婉言举荐','递出风声'][n.n]
    const cost=n.n===1?'用精力 6、银 6 两':'用精力 8'
    if(!await ask(what+' · '+official(a),cost+'，耗行动 1。本月不能再次托话。若惹陛下疑心，会损及圣心、威望和家门。','递话'))return
  }
  if(action==='feastSign'){
    const event=feast(c.life,1,Math.floor(n/4))
    if(!await ask('递上名帖','以「'+giftName(event,proposal(c.life,event,n%4))+'」参加'+event.name+'献礼？报名用 1 行动，递帖子后不可改选。','报名'))return
  }
  if(action==='feastSkip'&&entryFor(c.life,c.life.staff.owner,c.life.turn)&&
    !await ask('辞宴','尚衣局会一起撤下你的节礼，已用的行动不会退回。','辞宴'))return
  if(action==='retinueWork'&&c.life.staff.page<4&&n>=4){
    const s=c.life.staff,m=s.homes[s.owner].crew[s.page]
    if(n===5&&!await ask('调任贴身','将'+m.name+'调到身边，原贴身宫女改任她的差事，忠诚降低 6 点。每月限一次。','调任'))return
    if(n===4&&!await ask('责问','当面训诫'+m.name+'会折损好感与忠诚。仍要责问吗？','责问'))return
  }
  if((action==='heirSeason'||action==='skipSeason')&&!await ask('静度一季','放下手中事务，最多度过九旬。日常照料照旧，遇到临期旧案、复议、等待答复来信、寿帖、托养、伴驾或宫中大事、危险警讯会停下。每旬未用的行动不会保留。','静养'))return
  if(action==='heirWed'){
    const d=c.life,k=d.children[d.nursery.index],list=candidates(household(c),d,k),pick=list[n]
    const warning=list.some(p=>p.liked)&&!pick.liked?'孩子另有所属，恐怕会伤心。':''
    if(!await ask('定下婚事','为'+namedChild(d,k)+'和'+pick.name+'赐婚？'+warning+'用 1 点行动，成婚后不能另择。','赐婚'))return
  }
  if(action==='heirChoose'&&!await ask('自择良缘','由孩子自己从三张名帖里挑选，选定便成婚。用 1 点行动，成婚后不能另择。','依孩子的心意'))return
  if(action==='heirMove'){
    const d=c.life,h=household(c),k=d.children[d.nursery.index],target=h.rows[n]
    const fee=k.offer>=0&&n===h.me?'':'用 1 点行动、4 点精力。'
    const line='让'+namedChild(d,k)+'随'+(n===h.me?'你':target.rank+target.name)+'生活，三旬后可重新安排。'+fee
    if(!await ask('更换抚养人',line,'确定'))return
  }
  if(action==='next'&&c.life.ap>0){
    const stop=casePause(c.life)
    if(!await ask('入夜',(stop?stop+' ':'')+'本旬还剩 '+c.life.ap+' 点行动。入夜后剩余行动不再保留。','入夜'))return
  }
  if(action==='sealYears'&&!await ask('收笔','记下这一刻，暂停时间。仍可另存或随时续写，已有手动存档不会改变。','收笔'))return
  if(action==='writePage'){
    const q=chapter(household(c),c.life)
    if(!q)return
    const {label,effects}=q.opts[n]
    if(!await ask(q.title,'决定「'+label+'」？用 1 点行动'+(effects.silver?'、'+(-effects.silver)+' 两银':'')+'，落笔后无法重选。','落笔'))return
  }
  if(action==='talk'&&n===6&&!await ask('当众责难','当着别人的面揭她的短，恐怕要结下深怨。仍要开口吗？','开口'))return
  if(action==='royalReply'&&c.life.royal?.kind==='vow'&&c.life.royal.step===2&&n===2&&
    !await ask('归还画卷','将画送回后，往后就不再有落款之约。仍要送回吗？','归还'))return
  if(action==='schemeCommit'){
    const s=c.life.scheme,h=household(c),other=h.rows[s.target]
    const verb=plots.find(v=>v.id===s.kind).label
    const prepare=s.kind==='poison'&&s.drug===3&&!(c.life.people[h.me].lethalPlan?.target===s.target&&c.life.turn>c.life.people[h.me].lethalPlan.at&&c.life.turn<=c.life.people[h.me].lethalPlan.at+3)
    const effect=prepare?'本次只作准备，不消耗药物。对方会收到警讯，下一旬才可继续。':s.kind==='poison'?'将耗去一份「'+drugs[s.drug].label+'」。得手后，'+drugs[s.drug].desc+'。':''
    const hear=s.kind==='slander'||s.kind==='divide'?'，说给'+(s.listener===-2?'皇帝':s.listener===-1?'太后':h.rows[s.listener].name)+'听':''
    if(!await ask(verb+' · '+other.name,scenes[s.scene].label+hear+'，花 1 点行动和 6 点精力。'+effect+'即使失手也可能败露。','确认出手'))return
  }
  const scroll=$('.plotBody')
  const pos=scroll?.scrollTop
  const before=c.life
  const info=act(c,action,n)
  const notice=$('#notice')
  clearTimeout(toastTimer)
  notice.classList.remove('error')
  notice.hidden=true
  if(overlay.open)closeModal()
  changed(false)
  if(pos&&c.life.scheme&&action!=='schemeTab'&&$('.plotBody'))$('.plotBody').scrollTop=pos
  await flush()
  await illustrate(action,n,before)
  if(!c.life.event&&!c.life.affair&&!c.life.royal&&!awaiting(c.life)&&!staffStage(c.life)&&!festivalStage(c.life)&&(!c.life.nursery||action==='heirSeason')&&info.message&&!notice.classList.contains('error'))note(info.message)
  if(action==='birthdaySet')birthdays()
  if(action==='writePage'&&c.life.ap&&!c.life.event&&!c.life.affair&&!staffStage(c.life)&&!awaiting(c.life)&&!festivalStage(c.life)){
    chronicles(0)
  }
  if(action==='birthdayInvite'||action==='birthdayRespond'){
    birthdays()
    const target=action==='birthdayInvite'?household(c).me:Math.floor(n/10)-2
    $('.birthBook [data-bday="'+target+'"]')?.scrollIntoView({block:'start'})
  }
  if(action==='feastTea')showGuests()
  if((action==='feastSign'||action==='feastPrep')&&c.life.ap)openRegistry()
}
function showGuests(){
  modal('feasts','同席礼单',guestRoll(household(c),c.life),'<div class="storyBar">'+button('close','回席','btn sub')+button('feastDone','散席回宫','btn main')+'</div>')
  $('#windowContent').scrollTop=0
}
function openRegistry(){
  const {body,foot}=registry(household(c),c.life)
  modal('feasts','尚衣局 · 节礼名帖',body,foot)
}
function chooseFace(n){if(!Number.isInteger(n)||n<1||n>playerFaceCount)return;c.face=n;c.custom=null;facePage=currentFacePage();changed()}
function chronicles(n=0){
  modal('times','流年册',bookView(household(c),c.life,n))
  $('#windowContent').scrollTop=0
}
function arts(){
  const attr=fineOf(c,c.life.people[c.life.staff.owner].gains)
  const d=c.life,p=d.people[d.staff.owner]
  const blocked=i=>i===4?p.energy>=100:attr[6+i]>=999||p.energy<costs[i]
  modal('arts','闲日 · 日常安排','<p class="paperHint">剩余 '+d.ap+' 次行动 · 精力 '+p.energy+'。连续安排仍消耗每次行动，遇到新剧情或要事即停止。</p><div class="routinePlanner">'+['练琴','习舞','读书','刺绣','歇息'].map((x,i)=>
    '<article class="dailyPlan"><div><b>'+x+'</b><small>'+(i===4?'回复精力':attr[6+i]+' / 999 · 精力 '+costs[i])+'</small></div><div class="dailyPlanButtons">'+
    button('activity','1次','choice',i,!d.ap||blocked(i)?'disabled':'')+
    [2,3].map(n=>button('routineBatch',n+'次','choice',i*4+n,d.ap<n||blocked(i)?'disabled':'')).join('')+
    '</div></article>'
  ).join('')+'</div>')
}
function almanac(){
  const entries=[
    ['feastCalendar','节历','赴宴与献礼'],['birthdayOpen','生辰','生辰簿与邀帖'],
    ['courtOpen','前朝','家门与朝局'],['skipSeason','静度','至多九旬，遇事停下']
  ]
  modal('arts','宫历','<div class="pageAnswers">'+entries.map(([a,l,h])=>
    button(a,l+'<small>'+h+'</small>','answer pageOption')).join('')+'</div>')
}
function guide(){
  const advice=c?.life?dailyAdvice(household(c),c.life):[]
  const d=c?.life,p=d?.people[d.staff.owner]
  const suggestions=advice.length?'<div class="dailySummary"><h3>本旬可以做什么</h3><p>剩余 '+d.ap+' 次行动 · 精力 '+p.energy+' · 银两 '+p.silver+'</p><div class="pageAnswers">'+advice.map(x=>button(x.action,escape(x.label)+'<small>'+escape(x.detail)+'</small>','answer pageOption',x.n,x.disabled?'disabled':'')).join('')+'</div></div>':''
  modal('arts',advice.length?'本旬待办':'初入宫',suggestions+`<details class="guideBasics"><summary>基础玩法</summary><div class="firstSteps">
    <p><b>一旬五次行动。</b>可以提前入夜，但会放弃剩余行动。精力不够时回寝宫休息。</p>
    <p><b>想结识人</b>，查看地图不消耗行动。每旬可以邀请同一人一次、拜访一次，两种机会互不影响。</p>
    <p><b>想晋封</b>，点击威望条查看宫务和晋升条件。皇帝、太后、家世和孩子都会影响晋升。</p>
    <p><b>想慢慢过日子</b>，在闲日练习才艺，在宫历查看生日和宴会。想快速跳过一段时间，可以静度一季。</p>
    </div></details>`,button('close','知道了','btn main'))
}
const actions={
  almanac,guide,
  chronicle:chronicles,arts,writePage:n=>turn('writePage',n),sealYears:n=>turn('sealYears',n),
  skipSeason:()=>turn('skipSeason'),routineBatch:n=>turn('routineBatch',n),unseal:()=>turn('unseal'),
  coldFiles:async()=>{await turn('schemeOpen',-1);if(c.life.scheme)await turn('schemeTab',3)},
  album:async()=>{
    const saved=await openAlbum(readAlbum())
    flagPictures(unreadAlbum())
    if(!saved)note('本机没能保存画卷，退出前请导出备份。',true)
  },
  cgMode:n=>{
    setPref('cgMode',n)
    if(n===3)note('新画直接入册，标为「未展」。')
  },
  new:start,home,continue:()=>loadSlot(0,autoRev),load:()=>openBank('load'),save:()=>openBank('save'),
  deleteMode:()=>{activeSlot=activeSlot?null:'delete';saveGrid()},
  page:n=>{page=n;setPref('page',n);saveGrid(true)},slot:useSlot,close:closeModal,
  settings,direction:toggleDevice,update:()=>{checkUpdates(true)},theme:n=>{theme(n);setPref('theme',n);settings()},
  toggleMusic:()=>{music.toggle();settings()},
  motion:()=>{setPref('still',root.classList.toggle('still')?'1':'0');settings()},
  reading:()=>{root.dataset.reading=root.dataset.reading==='large'?'normal':'large';setPref('reading',root.dataset.reading);settings()},
  fullScreen:async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();settings()},
  rescue:recoveryPage,retrieve,dropCopy,
  getCopy:async i=>downloadEntries([await copyOf(recovery[i])],'-副本-'+pad(recovery[i].slot)),
  export:exportFile,import:()=>$('#backup').click(),
  enter:finish,answer:playMove,proclaim:()=>playMove(),settle:()=>playMove(),retry,
  yearRead:()=>{
    const q=yearRequest(household(c),c.life)
    if(!q)return
    const opt=(n,label)=>button('yearAnswer',escape(label),'answer',n,n===0&&c.life.people[c.life.staff.owner].silver<q.price?'disabled':'')
    modal('birthday',q.title,'<article class="birthEvent"><div class="birthPlan"><div><h3>'+escape(q.name)+' 来笺</h3><p>「'+escape(q.text)+'」</p>'+(q.hint?'<p>'+escape(q.hint)+'</p>':'')+'<p class="birthNote">余 '+q.days+' 旬 · 回信不耗行动</p></div><div class="birthOptions">'+opt(0,q.a+' · '+q.price+' 两')+opt(1,q.b)+opt(2,'婉言回绝')+'</div></div></article>',button('journal','先看近事','link',0))
  },
  yearAnswer:n=>turn('yearAnswer',n),
  birthdayOpen:()=>birthdays(),birthdayPage:n=>birthdays(n),
  birthdayChoose:async()=>{
    const day=Number($('#oldBirthday').value)
    if(await ask('补录生辰','记作'+birthdayLabel(day)+'，落笔后便不能再改。','落笔'))await turn('birthdaySet',day)
  },
  birthdayInvite:n=>turn('birthdayInvite',n),birthdayRespond:n=>turn('birthdayRespond',n),
  courtFamily:()=>ministry(4),courtOpen:()=>ministry(),courtRoster:()=>ministry(1),courtClan:i=>ministry(2,i),courtPetition:i=>ministry(3,i),
  courtChoice:n=>turn('courtMove',{i:openClan,n}),courtLady:i=>neighbor(i,1),ladyPage:n=>neighbor(openLady,n),
  profile,neighbor,journal:n=>profile(4,n),royalJournal:()=>profile(4,5),
  ...Object.fromEntries(['Open','Back','Home','Tab','Select','Study','Plan','Care','Notes','Foster','Move',
    'Decline','Answer','Season','Contest','Counsel','Marriage','Wed','Choose','Visit'].map(v=>['heir'+v,n=>turn('heir'+v,n)])),
  heirJournal:()=>profile(4,6),
  ...Object.fromEntries(['Pick','Select','Open','Listen','Answer','Hear','Tab','Work','Back'].map(v=>['retinue'+v,n=>turn('retinue'+v,n)])),
  feastCalendar:()=>{
    const {body,foot}=festivalBook(household(c),c.life)
    modal('feasts','岁时节历',body,foot)
    $('#windowContent').scrollTop=0
  },
  feastVisit:async()=>{
    if(staffStage(c.life)==='news')await turn('retinueHear')
    if(c.life.at!==office)await turn('go',office)
    openRegistry()
  },
  feastBook:openRegistry,feastGuests:showGuests,feastTea:n=>turn('feastTea',n),
  ...Object.fromEntries(['Sign','Prep','Attend','Skip','Play','Offer','Done'].map(v=>['feast'+v,n=>turn('feast'+v,n)])),
  rankBook:()=>modal('rank','位分与宫务',rankBook(household(c),c.life)),
  rankDuty:n=>turn('rankDuty',n),rankPlea:n=>turn('rankPlea',n),rankShare:n=>turn('rankShare',n),rankAccept:()=>turn('rankAccept'),queenReply:n=>turn('queenReply',n),
  royalOpen:()=>turn('royalOpen'),royalVisit:()=>turn('royalVisit'),royalEpisodeEnd:n=>turn('royalEpisodeEnd',n),royalReply:n=>turn('royalReply',n),royalClose:()=>turn('royalClose'),
  visits:()=>modal('roster','择人下帖',roster(c,true)),
  activity:n=>turn('do',n),go:n=>turn('go',n),explore:n=>turn('explore',n),story:n=>turn('story',n),
  walkTo:peer=>turn('call',{peer,invite:false}),sendTo:peer=>turn('call',{peer,invite:true}),
  switchCall:()=>turn('switchCall'),storyVisit:n=>turn('storyVisit',n),
  knock:()=>turn('knock'),talk:n=>turn('talk',n),dismiss:()=>turn('dismiss'),
  ...Object.fromEntries(['Open','Shop','Protect','Tab','Kind','Target','Listener','Scene','Drug','Buy','Maid','Guard',
    'Commit','Defend','Plead','Finish','Close','Inquire','LetGo','Reply','Pledge','Publish','Return'].map(v=>['scheme'+v,n=>turn('scheme'+v,n)])),
  backScene:()=>staffStage(c.life)==='desk'?turn('retinueBack'):c.life.nursery?turn('heirBack'):c.life.royal?turn('royalClose'):c.life.scheme?turn('schemeClose'):c.life.trip?turn('dismiss'):turn('go',parentOf(c.life.at)),
  resolve:n=>turn('resolve',n),nextTurn:()=>turn('next'),
  observe:()=>turn('observe'),intercept:n=>turn('intercept',n),welcome:n=>turn('welcome',n),talkNight:n=>turn('talkNight',n),
  showArt:n=>turn('showArt',n),nightAfter:n=>turn('nightAfter',n),pulse:()=>turn('pulse'),rise:()=>turn('rise'),
  gate:async n=>{c.selection=gateChoice(c,n);changed(false);await flush()},
  roster:()=>modal('roster','诸宫名册',roster(c)),
  register:()=>modal('register','留牌名册',registerOf(c)),
  lady:n=>{const v=visitor(c,n);modal('lady',v.name,v.body,v.footer)},
  tab,finish,edit:()=>{c.stage='edit';changed(false)},
  name:()=>{c.name=randomName();changed()},
  random:async()=>{
    if(!await ask('随机人物','重新抽取姓名、年龄、出身、属性与特质。'+(c.locked?'已锁定当前立绘。':'立绘也会随机更换。'),'随机'))return
    randomize(c);facePage=currentFacePage();changed()
  },
  reroll,group:n=>{group=n;showEditor(false)},
  pictures:()=>tab(1),face:chooseFace,facePage:n=>{if(Number.isInteger(n)&&n>=0&&n<facePageCount){facePage=n;showEditor(false)}},prev:()=>chooseFace((c.face+playerFaceCount-2)%playerFaceCount+1),next:()=>chooseFace(c.face%playerFaceCount+1),
  zoom:()=>{modal('zoom',c.custom?'自选小像':portraits[c.face-1],'<img id="full" alt="完整立绘">');$('#full').onerror=()=>{const img=$('#full');if(img&&!c.custom&&img.getAttribute('src')!==picture(c,true))img.src=picture(c,true)};$('#full').src=picture(c)},
  lock:()=>{c.locked=!c.locked;changed()},
  upload:()=>$('#upload').click(),localPic:()=>{c.custom=photoMemory;changed()},
  topUp:()=>{fillPoints(c);tab(2)},
  reset:()=>{c.stats=[...base];changed()},allocate:()=>{allocate(c);changed()},
  minus:n=>{if(c.stats[n]>base[n]){c.stats[n]--;changed()}},
  plus:n=>{if(left(c)>0 && c.stats[n]<8){c.stats[n]++;changed()}},
  trait:n=>{
    if(c.traits.includes(n)) c.traits=c.traits.filter(i=>i!==n)
    else {
      if(positives[n].pending)return
      if(ordinaryCount(c)>=traitLimit)return note('常规特质最多六项，出身和隐性特质也占名额。')
      if(!canPick(c,n))return note('与已有特质相冲，无法兼得。')
      if(left(c)<cost) return note('点数不够，请先取消一些已选属性或特质。')
      c.traits=[...c.traits,n]
    }
    changed()
  }
}
async function run(fn){
  if(busy) return
  busy=true
  try {await fn()} catch(e) {failure(e)}
  finally {busy=false}
}
// A second physical tap must not answer the *next* question. Track the original
// target across DOM replacement and dialog boundaries. Leave keyboard navigation,
// repeated stat +/− presses, scrolling and taps elsewhere responsive.
let recentTap=null
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.repeat&&!busy&&!document.querySelector('dialog[open]')&&c?.life&&$('.head .back').dataset.do==='backScene'){
    e.preventDefault();run(actions.backScene);return
  }
  if(e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.closest('button')){
    e.preventDefault();e.stopImmediatePropagation()
  }
},true)
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn||btn.disabled||!e.detail)return
  const t=performance.now(),prev=recentTap
  const repeat=['plus','minus'].includes(btn.dataset.do)&&prev?.btn.dataset.do===btn.dataset.do&&prev.btn.dataset.v===btn.dataset.v
  if(prev&&t-prev.t<400&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<32&&
    !repeat&&(prev.btn!==btn||btn.id==='yes')&&(btn.value!=='cancel')){
    e.preventDefault();e.stopImmediatePropagation()
    prev.t=t
    return
  }
  recentTap={btn,t,x:e.clientX,y:e.clientY}
},true)
document.addEventListener('click',event=>{
  const el=event.target.closest('button[data-do]')
  if(!el || el.disabled || confirmBox.open || !Object.hasOwn(actions,el.dataset.do)) return
  if(!$('#notice').classList.contains('error'))$('#notice').hidden=true
  run(()=>actions[el.dataset.do](Number(el.dataset.v)))
})
document.addEventListener('compositionend',e=>{
  if(c&&e.target.id==='name'){c.name=e.target.value;refreshFigure();schedule();flush()}
})
document.addEventListener('input',e=>{
  if(e.target.id==='musicVolume'){const n=music.setVolume(e.target.value);$('#musicValue').textContent=n+'%';return}
  if(e.target.id==='findYear'){
    const value=e.target.value.trim(),items=overlay.querySelectorAll('.trailList article')
    let found=0
    for(const a of items){a.hidden=!a.textContent.includes(value);if(!a.hidden)found++}
    $('#noMatch').hidden=!!found
  }
  if(e.target.id==='name' && c){
    c.name=e.target.value
    refreshFigure()
    if(!e.isComposing){schedule();flush()}
  }
})
document.addEventListener('change',e=>{
  if(e.target.matches('select[data-do]'))return run(()=>actions[e.target.dataset.do](Number(e.target.value)))
  if(e.target.id==='birthday'){c.birthday=+e.target.value;changed()}
  if(e.target.id==='age'){c.age=+e.target.value;changed()}
  if(e.target.id==='name'&&c&&c.name!==e.target.value){c.name=e.target.value;schedule();flush()}
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  run(()=>e.target.id==='backup'?importFile(file):importPicture(file))
})
refreshHome().finally(()=>{
  for(const el of document.querySelectorAll('[data-boot-disabled]')){el.disabled=false;el.removeAttribute('data-boot-disabled')}
  $('#bootStatus').hidden=true
})

initUpdates({
  beforeReload:async manual=>!confirmBox.open && !document.querySelector('.cgScene[open],.cgLibrary[open]') && (c ? manual && await flush() : !overlay.open || manual),
  onStatus:(message,manual)=>{
    const out=$('#updateStatus')
    if(out)out.textContent=message
    if(manual || message.startsWith('发现新版')) note(message)
  }
})
