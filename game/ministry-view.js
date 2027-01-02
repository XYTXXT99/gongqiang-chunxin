import {official} from './elders.js?v=3000'
import {namedChild} from './lineage.js?v=3000'
import {family,towns} from './character.js?v=3000'
import {clanLabel,postTitle} from './clans.js?v=3000'
import {caseTitle,father,moveOptions} from './ministry.js?v=3000'
import {COURT} from './lantern.js?v=3000'
import {calendar} from './life.js?v=3000'
import {atDesk} from './rank.js?v=3000'
import {familyHead,relation,kinName,parentDay,ageAt} from './kin.js?v=3000'
import {birthdayLabel} from './birthday.js?v=3000'
import {ranks} from './selection.js?v=3000'
import {candidates} from './weddings.js?v=3000'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const btn=(action,label,i=0,cls='link',attr='')=>'<button data-do="'+action+'" data-v="'+i+'" class="'+cls+'" '+attr+'>'+label+'</button>'
const date=t=>calendar(t).stamp
const clanLink=(d,i)=>btn('courtClan',esc(official(d.court.clans[i]))+' ›',i)
const daughters=(h,d,i)=>h.rows.filter(r=>familyHead(d,r.i)===familyHead(d,i))
const lady=(h,d,i)=>daughters(h,d,i).map(r=>r.i===h.me?'自家':esc(r.rank+r.name)).join('、')
const bio=(h,d,r)=>btn(r.i===h.me?'profile':'neighbor',esc(r.rank+r.name)+(d.people[r.i].dead?'（故）':'')+' ›',r.i===h.me?0:r.i)
const line=(label,text)=>'<div class="caseLine"><small>'+label+'</small><span>'+text+'</span></div>'
const heading=text=>'<h3 class="caseHeader">'+text+'</h3>'
function stories(d,entries,links=false){
  return entries.map(x=>'<article class="courtEntry">'+heading(date(x.turn)+(links?'　'+clanLink(d,x.i):''))+
    '<p>'+esc(x.text)+'</p></article>').join('')
}
function hearing(h,d){
  const {news,docket:q}=d.court
  const now=news.filter(e=>Math.floor(e.turn/3)===Math.floor(d.turn/3))
  const i=q?.i??now[0]?.i
  const a=d.court.clans[i]
  const later=news.slice(now.length).filter(x=>x.turn%3===2)
  const stage=['上旬呈报','中旬核查','下旬定议'].map((s,j)=>'<span class="'+(d.turn%3===j?'now':'')+'">'+s+'</span>').join('')
  const steps='<div class="courtSteps">'+stage+'</div>'
  const lead=a?'<div class="caseIntro">'+heading(q?caseTitle(q):'本月定议')+
    '<div class="caseSubject">'+clanLink(d,i)+'<span>'+esc(postTitle(a))+'</span><small>'+lady(h,d,i)+'</small></div>'+
    now.slice().reverse().map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</div>':
    '<p class="caseIntro">本月的奏折已归档，下月上旬再来了解新消息。</p>'
  const peer=q?.peer>=0?line('具疏',clanLink(d,q.peer)+'　'+esc(postTitle(d.court.clans[q.peer]))):''
  const heard=d.court.heard===d.turn
  const hint=heard&&q&&d.court.day?.hint
  const done=Math.floor(d.court.moves[h.me].last/3)===Math.floor(d.turn/3)
  const note=done?'本月已经干预过一次，下个月才能再试。':heard?'这一旬听过早朝，打听过消息，干预更容易成功。':'早晨去宣政殿听朝，这一旬干预朝政会更有把握。'
  const aside='<aside>'+peer+(hint?'<p class="courtNote">'+esc(hint)+'</p>':'')+
    (a&&!done?btn('courtPetition',q?'斟酌干预':'为日后筹谋',i,'btn main'):'')+'<p class="courtHint">'+note+'</p></aside>'
  const latest=d.succession?.news[0]
  const succession=d.children.some(k=>k.boy&&k.destiny)?'<div class="courtNote">'+
    (atDesk(d)?btn('heirOpen','东宫议册 ›',2):'东宫议册')+'　'+esc(latest?.text||'礼部将在下季讨论太子人选。')+'</div>':''
  return steps+'<div class="courtColumns">'+lead+aside+'</div>'+succession+
    (later.length?'<details class="courtPast"><summary>往月定议　'+later.length+' 则</summary>'+stories(d,later,true)+'</details>':'')
}
function officials(h,d){
  const c=d.court
  const rows=c.clans.map((a,i)=>({a,i})).filter(x=>familyHead(d,x.i)===x.i)
    .sort((x,y)=>(x.a.rank||10)-(y.a.rank||10)||x.i-y.i)
  return '<div class="courtList">'+rows.map(({a,i})=>btn('courtClan',
    '<b>'+esc(official(a))+'</b><span>'+esc(postTitle(a))+'</span><small>'+(lady(h,d,i)||'外臣')+'</small> ›',i,
    'clanRow'+(i===familyHead(d,h.me)?' own':'')+(c.docket?.i===i?' pending':''))).join('')+'</div>'
}
function householdPage(h,d,i){
  const a=d.court.clans[i],r=h.rows[i],head=familyHead(d,i)
  const related=d.court.news.filter(x=>x.i===head||x.peer===head)
  const person=daughters(h,d,i).map(row=>bio(h,d,row)).join('　')
  const familyTitle=r?father(a):a.successor?'旧任':'姓名'
  const day=parentDay(h,d,i,a.name),age=ageAt(a.age,day,d.turn,h.rows[head]?.joined)
  const [title,name]=a.mother.split(' ')
  const heir=d.court.clans[head].successor
  const current=heir?line('族中接任',esc(heir.name)+'　'+ageAt(heir.age,heir.day,d.turn,heir.since)+' 岁 · '+date(heir.since)+'起'):''
  const publicNote=a.echo?line('近况',esc(a.echo)):''
  const voice=d.succession?.voices.find(v=>v.clan===head&&(!heir||heir.since<=d.succession.last))
  const signed=voice?line('荐疏',date(d.succession.last)+'，曾上疏举荐皇子'+esc(d.children[voice.i].name)+'。'):''
  return '<div class="courtColumns"><div>'+heading(esc(towns[a.town].name)+'　'+(r?'家世':'家眷'))+
    line(familyTitle,esc(a.name)+(heir?'　已交棒':'　'+age+' 岁'))+line('生辰',birthdayLabel(day))+current+line('现职',esc(postTitle(a)))+
    line(esc(title),esc(name))+line(r?'手足':'儿女',esc(a.siblings))+
    (r?line('宫中',person)+(family(r.p)===clanLabel(a)?line('出身',esc(clanLabel(a))):line('入宫',esc(family(r.p)))+line('如今',esc(clanLabel(a)))):'')+'</div>'+
    '<aside><p class="clanOrigin">'+esc(a.origin)+'</p>'+publicNote+signed+btn('courtPetition','斟酌干预',i,'btn main')+'</aside></div>'+
    (related.length?stories(d,related):'<p class="courtHint">还没有和这个家族有关的奏报。</p>')
}
function intervention(h,d,i){
  const {me}=h,p=d.people[me],c=d.court,m=c.moves[me]
  const available=moveOptions(h,d,me,i).filter(o=>o.show)
  const risk=m.risk>=2?'最近多次干预朝政，已经引起注意了。':''
  const location=d.at!==-1&&d.at!==COURT?'请先回寝宫或去宣政殿。':''
  const stop=location||(available.every(x=>x.block)?available[0].block:'')
  const active=c.docket?.i===familyHead(d,i)
  const help=c.heard===d.turn?'已听朝，较易寻得门路。':''
  return '<div class="caseSubject">'+clanLink(d,i)+'<span>'+(active?caseTitle(c.docket):'留到以后考核')+'</span></div>'+
    '<p class="courtHint">'+(stop||risk+help+'每月限一次，耗行动 1。')+'　余精力 '+p.energy+' · 银 '+p.silver+' 两'+'</p>'+
    '<div class="courtChoices">'+available.map(x=>btn('courtChoice','<b>'+x.name+'</b><em>'+
      (x.block&&!stop?x.block:'精力 '+x.energy+(x.silver?' · 银 '+x.silver+' 两':''))+'</em>'+
      '<span>'+x.hint+'</span>',x.n,'courtChoice',x.block||location?'disabled':'')).join('')+'</div>'
}
const fold=(title,body)=>'<details class="courtPast"><summary>'+title+'</summary>'+body+'</details>'
function kinBook(h,d){
  const ties=[]
  for(const [i,a] of d.court.clans.entries()){
    const kind=relation(d,h.me,i)
    if(!kind)continue
    const r=h.rows[i]
    ties.push(line(kinName[kind],r?bio(h,d,r):clanLink(d,i)+'　'+esc(postTitle(a))))
  }
  const clan=d.court.clans[h.me]
  const home=heading('本家与宫亲')+line(father(clan),btn('courtClan',esc(clan.name)+' ›',h.me))+
    (clan.successor?line('现任',clanLink(d,h.me)):'')+
    (ties.length?ties.slice(0,4).join(''):'<p class="courtHint">目前没有登记在册的同族亲人或姻亲。</p>')+
    (ties.length>4?fold('其余亲眷 · '+(ties.length-4)+' 人',ties.slice(4).join('')):'')
  const next=(cycle,month)=>{
    const first=(cycle-1)*36+(month-3)*3
    return date(first+(Math.floor((d.turn-first)/(cycle*36))+1)*cycle*36)
  }
  const schedule=heading('下次选秀')+line('在宫',d.people.filter(p=>!p.dead).length+' 人 · 后宫满30人则暂停选秀')+
    line('三年小选',next(3,3)+' · 至多五人')+line('五年大选',next(5,8)+' · 一至十人，根据空缺决定入选人数')
  const close=[],others=[]
  d.children.forEach((k,i)=>{
    const w=d.weddings[i]
    if(!w)return
    const spouse=candidates(h,d,k)[w.choice]
    const house=spouse.clan<0?esc(spouse.house):clanLink(d,spouse.clan)+' 一族'
    const text=line(k.boy?'皇子':'公主',esc(namedChild(d,k))+' 与 '+esc(spouse.name)+'　'+house)
    if(k.mother===h.me||k.guardian===h.me)close.push(text)
    else others.push(text)
  })
  const matches=heading('皇室姻缘')+(close.slice(0,3).join('')||'<p class="courtHint">膝下儿女尚未结亲。</p>')+
    (close.length>3?fold('其余儿女 · '+(close.length-3)+' 桩',close.slice(3).join('')):'')+
    (others.length?fold('各宫婚书 · '+others.length+' 桩',others.join('')):'')
  const entries=new Map([[0,h.rows.slice(0,h.initial??h.rows.length)]])
  for(const r of h.rows.slice(h.initial??h.rows.length)){
    if(!entries.has(r.joined))entries.set(r.joined,[])
    entries.get(r.joined).push(r)
  }
  const histories=Array.from(entries).reverse().map(([turn,group])=>
    fold(date(turn)+'　'+(turn===0?'首届大选':calendar(turn).month===3?'小选':'大选')+' · '+group.length+' 人',
      group.map(r=>line('初封'+ranks[r.initialLevel],bio(h,d,r))).join(''))).join('')
  return '<div class="courtColumns"><div>'+home+'</div><aside>'+schedule+'</aside></div>'+
    '<div class="courtEntry">'+matches+'</div><div class="courtEntry">'+heading('历届选秀')+
    histories+'</div>'
}
export function ministryView(h,d,page=0,i=h.me,from=''){
  const current=page===2&&familyHead(d,i)!==familyHead(d,h.me)?1:page===3?-1:page===4?3:page
  const tabs=[['courtOpen','朝议'],['courtRoster','名册'],['courtClan','自家'],['courtFamily','家谱']].map(([act,label],k)=>
    btn(act,label,h.me,'tab'+(k===current?' current':''),'aria-pressed="'+(k===current)+'"')).join('')
  const content=[hearing,officials,householdPage,intervention,kinBook][page](h,d,i)
  const title=page===3?'斟酌干预':page===2?official(d.court.clans[i])+' · 家门':h.era+' · 前朝'
  const body='<section class="folio wideFolio minBook"><nav class="chapters">'+tabs+'</nav><div class="leaf scroll">'+content+'</div></section>'
  const back=page===3?btn('courtClan','回看家门',i,'btn sub'):page===2&&from==='neighbor'&&h.rows[i]?btn('courtLady','回看小传',i,'btn sub'):
    page===2&&from==='profile'?btn('profile','个人',0,'btn sub'):page===2&&i!==h.me?btn('courtRoster','名册',0,'btn sub'):''
  const foot=back?'<div class="storyBar">'+back+btn('close','合卷',0,'btn main')+'</div>':''
  return {title,body,foot}
}
