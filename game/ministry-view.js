import {family,towns} from './character.js?v=1500'
import {clanLabel,postTitle} from './clans.js?v=1500'
import {caseTitle,father,moveOptions} from './ministry.js?v=1500'
import {COURT} from './lantern.js?v=1500'
import {calendar} from './life.js?v=1500'
import {atDesk} from './rank.js?v=1500'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const btn=(action,label,i=0,cls='link',attr='')=>'<button data-do="'+action+'" data-v="'+i+'" class="'+cls+'" '+attr+'>'+label+'</button>'
const date=t=>calendar(t).stamp
const clanLink=(d,i)=>btn('courtClan',esc(d.court.clans[i].name)+' ›',i)
const lady=(h,i)=>i===h.me?'自家':h.rows[i]?esc(h.rows[i].rank+h.rows[i].name):''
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
    '<div class="caseSubject">'+clanLink(d,i)+'<span>'+esc(postTitle(a))+'</span><small>'+lady(h,i)+'</small></div>'+
    now.slice().reverse().map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</div>':
    '<p class="caseIntro">本月奏疏已收存。下月上旬，再来听新议。</p>'
  const peer=q?.peer>=0?line('具疏',clanLink(d,q.peer)+'　'+esc(postTitle(d.court.clans[q.peer]))):''
  const heard=d.court.heard===d.turn
  const hint=heard&&q&&d.court.day?.hint
  const done=Math.floor(d.court.moves[h.me].last/3)===Math.floor(d.turn/3)
  const note=done?'本月已托过话，且等下月。':heard?'本旬听过朝，递话更有把握。':'辰时去宣政殿听朝，本旬行事更稳妥。'
  const aside='<aside>'+peer+(hint?'<p class="courtNote">'+esc(hint)+'</p>':'')+
    (a&&!done?btn('courtPetition',q?'斟酌干预':'为日后筹谋',i,'btn main'):'')+'<p class="courtHint">'+note+'</p></aside>'
  const latest=d.succession?.news[0]
  const succession=d.children.some(k=>k.boy&&k.destiny)?'<div class="courtNote">'+
    (atDesk(d)?btn('heirOpen','东宫议册 ›',2):'东宫议册')+'　'+esc(latest?.text||'礼部将于下季议储。')+'</div>':''
  return steps+'<div class="courtColumns">'+lead+aside+'</div>'+succession+
    (later.length?'<details class="courtPast"><summary>往月定议　'+later.length+' 则</summary>'+stories(d,later,true)+'</details>':'')
}
function officials(h,d){
  const c=d.court
  const rows=c.clans.map((a,i)=>({a,i})).sort((x,y)=>(x.a.rank||10)-(y.a.rank||10)||x.i-y.i)
  return '<div class="courtList">'+rows.map(({a,i})=>btn('courtClan',
    '<b>'+esc(a.name)+'</b><span>'+esc(postTitle(a))+'</span><small>'+(lady(h,i)||'外臣')+'</small> ›',i,
    'clanRow'+(i===h.me?' own':'')+(c.docket?.i===i?' pending':''))).join('')+'</div>'
}
function householdPage(h,d,i){
  const a=d.court.clans[i],r=h.rows[i]
  const related=d.court.news.filter(x=>x.i===i||x.peer===i)
  const person=r?btn(i===h.me?'profile':'neighbor',esc(r.rank+r.name)+' ›',i===h.me?0:i):''
  const familyTitle=r?father(a):'姓名'
  const [title,name]=a.mother.split(' ')
  const publicNote=a.echo?line('近况',esc(a.echo)):''
  const voice=d.succession?.voices.find(v=>v.clan===i)
  const signed=voice?line('荐疏',date(d.succession.last)+'，曾上疏举荐皇子'+esc(d.children[voice.i].name)+'。'):''
  return '<div class="courtColumns"><div>'+heading(esc(towns[a.town].name)+'　'+(r?'家世':'家眷'))+
    line(familyTitle,esc(a.name)+'　'+(a.age+calendar(d.turn).years)+' 岁')+line('现职',esc(postTitle(a)))+
    line(esc(title),esc(name))+line(r?'手足':'儿女',esc(a.siblings))+
    (r?line('宫中',person)+(family(r.p)===clanLabel(a)?line('出身',esc(clanLabel(a))):line('入宫',esc(family(r.p)))+line('如今',esc(clanLabel(a)))):'')+'</div>'+
    '<aside><p class="clanOrigin">'+esc(a.origin)+'</p>'+publicNote+signed+btn('courtPetition','斟酌干预',i,'btn main')+'</aside></div>'+
    (related.length?stories(d,related):'<p class="courtHint">尚无涉及此家的奏报。</p>')
}
function intervention(h,d,i){
  const {me}=h,p=d.people[me],c=d.court,m=c.moves[me]
  const available=moveOptions(h,d,me,i).filter(o=>o.show)
  const risk=m.risk>=2?'近日几番递话，已惹人注意。':''
  const location=d.at!==-1&&d.at!==COURT?'须回寝宫或前往宣政殿。':''
  const stop=location||(available.every(x=>x.block)?available[0].block:'')
  const active=c.docket?.i===i
  const help=c.heard===d.turn?'已听朝，较易寻得门路。':''
  return '<div class="caseSubject">'+clanLink(d,i)+'<span>'+(active?caseTitle(c.docket):'留待日后考评')+'</span></div>'+
    '<p class="courtHint">'+(stop||risk+help+'每月限一次，耗行动 1。')+'　余精力 '+p.energy+' · 银 '+p.silver+' 两'+'</p>'+
    '<div class="courtChoices">'+available.map(x=>btn('courtChoice','<b>'+x.name+'</b><em>'+
      (x.block&&!stop?x.block:'精力 '+x.energy+(x.silver?' · 银 '+x.silver+' 两':''))+'</em>'+
      '<span>'+x.hint+'</span>',x.n,'courtChoice',x.block||location?'disabled':'')).join('')+'</div>'
}
export function ministryView(h,d,page=0,i=h.me,from=''){
  const current=page===2&&i!==h.me?1:page===3?-1:page
  const tabs=[['courtOpen','朝议'],['courtRoster','名册'],['courtClan','自家']].map(([act,label],k)=>
    btn(act,label,h.me,'tab'+(k===current?' current':''),'aria-pressed="'+(k===current)+'"')).join('')
  const content=[hearing,officials,householdPage,intervention][page](h,d,i)
  const title=page===3?'斟酌干预':page===2?d.court.clans[i].name+' · 家门':h.era+' · 前朝'
  const body='<section class="folio wideFolio minBook"><nav class="chapters">'+tabs+'</nav><div class="leaf scroll">'+content+'</div></section>'
  const back=page===3?btn('courtClan','回看家门',i,'btn sub'):page===2&&from==='neighbor'?btn('courtLady','回看小传',i,'btn sub'):
    page===2&&from==='profile'?btn('profile','个人',0,'btn sub'):page===2&&i!==h.me?btn('courtRoster','名册',0,'btn sub'):''
  const foot=back?'<div class="storyBar">'+back+btn('close','合卷',0,'btn main')+'</div>':''
  return {title,body,foot}
}
