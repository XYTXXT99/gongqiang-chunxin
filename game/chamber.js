import {festivalStage} from './festival.js?v=1200'
import {festivalView} from './festival-view.js?v=1200'
import {cold,staffStage} from './retinue.js?v=1200'
import {renderStaff} from './staff-view.js?v=1200'
import {awaiting} from './rank.js?v=1200'
import {progress,rankScene} from './rank-view.js?v=1200'
import {latestImportant} from './bulletins.js?v=1200'
import {nurseryView} from './heir-view.js?v=1200'
import {attributes,family,picture,grades,townOf} from './character.js?v=1200'
import {fineOf,traitsOf} from './traits.js?v=1200'
import {results} from './selection.js?v=1200'
import {head,portraitOf} from './palace.js?v=1200'
import {condition} from './lantern.js?v=1200'
import {nightView} from './night-view.js?v=1200'
import {journal,highlight} from './journal.js?v=1200'
import {renderTravel} from './travel.js?v=1200'
import {household,calendar,sceneDate,acts,costs,points,HOME,CITY} from './life.js?v=1200'
import {natures,tiers,tier,encounters} from './exchanges.js?v=1200'

import {intrigueView} from './intrigue-view.js?v=1200'
import {royalView,royalInfo,childrenBook} from './royal-view.js?v=1200'
import {confined} from './intrigue.js?v=1200'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const b=(doIt,label,cls,v=0,more='')=>`<button data-do="${doIt}" class="${cls}" data-v="${v}" ${more}>${label}</button>`
const icon=name=>`<i class="roomIcon" style="--symbol:var(--img-${name})"></i>`
const scene=(id,t)=>'assets/scenes/S'+String(id).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png'
const personImg=(src,name)=>`<img src="${esc(src)}" alt="${esc(name)}" fetchpriority="high">`
const kin=(p,q)=>p.town===q.town?'同乡':''
const relation=x=>tiers[tier(x)]+' '+(x>0?'+'+x:x)
const skillNames=['音律','舞艺','才学','刺绣']
const grade=(n,i)=>n>=900?'绝伦':n<100?'生疏':grades[i][Math.floor(n/100)-1]
const address=r=>r.place
const match=(r,me)=>[kin(r.p,me.p),r.palace===me.palace?'同宫':''].filter(Boolean).join(' · ')
function cast(src,name,canClick,custom=false){
  return `<div class="cast">
    <div class="onstage${custom?' imported':''}">${personImg(src,name)}</div>
    ${canClick?b('profile',esc(name),'speaker',0,'aria-label="查看个人资料"'):`<span class="speaker">${esc(name)}</span>`}
  </div>`
}
function eventScreen(c,rows,t){
  const {peer,id}=c.life.event,r=rows[peer],e=encounters[id]
  const garden=e.when==='garden',title=garden?'照水苑':'寝宫来客'
  return {title,bg:scene(garden?3:11,t),html:cast(portraitOf(c,r),r.rank+' · '+r.name,false)+
    `<section class="paper script">
      <div class="actTitle"><span>${t.stamp} · ${t.phase}</span><b>${garden?'水苑偶遇':'有人来访'}</b></div>
      <div class="scriptText">${c.life.news?'<p class="narration">'+highlight(c.life.news)+'</p>':''}<p class="lineSpoken">${esc(e.text.replaceAll('{她}',r.name))}</p></div>
      <div class="answers">${e.options.map((o,i)=>b('resolve',esc(o.text),'answer',i)).join('')}</div></section>`}
}
export function renderChamber(c){
  const h=household(c),{rows,me,era}=h,d=c.life,self=rows[me],p=d.people[me]
  const t=sceneDate(d)
  if(d.scheme||d.affair||p.dead)return intrigueView(c,h,t)
  if(awaiting(d))return rankScene(c,h,t)
  if(staffStage(d))return renderStaff(h,d,t)
  if(festivalStage(d))return festivalView(c,h,t)
  if(d.nursery)return nurseryView(h,d,t)
  if(d.royal)return royalView(c,h,t)
  if(d.night)return nightView(c,h,t)
  if(d.event)return eventScreen(c,rows,t)
  if(d.trip||d.at!==HOME)return renderTravel(c)
  const stamps=Array.from({length:points},(_,i)=>icon(i<d.ap?'filled':'empty')).join('')
  const urgent=latestImportant(d)
  const last=urgent?.text||d.log[0]?.text||'帘外传来几声鸟鸣。'
  const art=fineOf(c,p.gains)
  const tools=acts.map((label,i)=>{
    const hint=i<4?skillNames[i]+' '+art[i+6]:i===4?'恢复精力':i===5?(p.doctor?'已请过脉':'请平安脉'):i===6?'宫城地图':'下帖相请'
    if(i>=6&&confined(d,me))return b('go','<b>'+label+'</b><small>禁足中</small>','routine',HOME,'disabled')
    return b(i===6?'go':i===7?'visits':'activity',`<b>${label}</b><small>${hint}</small>`,'routine',i===6?CITY:i,
      i>=6?'':(i!==7&&(d.ap===0||i===5&&p.doctor)?'disabled ':'')+`title="${label} · 行动 1${costs[i]?' · 精力 '+costs[i]:''}"`)
  }).join('')
  const short=(key,text,img,n=0)=>b(key,icon(img)+text,'quick',n)
  const title=cold(d,me)?'冷宫 · 余'+(p.banUntil-d.turn)+'旬':self.place.split(' · ')[0]+(confined(d,me)?' · 禁足余'+(p.banUntil-d.turn)+'旬':p.wardUntil>d.turn?' · 已设防':'')
  const html=cast(picture(c),self.rank+' · '+c.name,true,!!c.custom)+
  `<section class="paper chamber">
    <div class="roomDate"><strong>${era}${t.stamp}</strong><span>${t.phase}</span>
      ${b('feastCalendar','节历 ›','feastDate')}
      <div class="seals" aria-label="剩余行动 ${d.ap} 点"><small>行动 ${d.ap}</small>${stamps}</div>
    </div>
    <div class="roomNumbers"><span>精力 <b>${p.energy}</b></span><span>银两 <b>${p.silver}</b></span>${progress(p,true)}<div class="roomBooks">${b('royalOpen','御前','toRoyal')}${b('heirOpen','皇嗣','toRoyal'+(d.children.some(k=>k.offer>=0)?' offered':''))}</div></div>
    <div class="routines">${tools}</div>
    ${b(urgent?'journal':'profile','<span>'+(urgent?'重要':'近事')+'</span><em>'+highlight(last)+'</em> ›',urgent?'snippet urgent':'snippet',urgent?8:4)}
    <div class="roomFoot">
      ${short('profile','个人','person')+short('profile','人际','fan',1)+short('roster','诸宫','hall')+short('retinueOpen','宫人','flower')+short('schemeOpen','宫斗','book',-1)}
      ${b('nextTurn','入夜','btn main')}
    </div>
  </section>`
  return {title,bg:scene(self.scene===11?9:self.scene,t),html}
}

function stats(c,self,state){
  const current=state?condition(c.life,state):{}
  const values=fineOf(c,state?.gains),home=townOf(c),gifts=traitsOf({...c,...current})
  const years=c.life?calendar(c.life.turn).years:0
  const stat=(i)=>`<div class="traitValue"><span>${attributes[i]}</span><b>${grade(values[i],i)}</b> <em>${values[i]}</em></div>`
  const known=self.rank?self.place:'赐花归家'
  const spirit=state?.dead?'已故':current.recovering?'小产静养':current.pregnant?'有孕':current.postpartum?'调养':state?state.energy<25?'疲乏':state.energy<55?'微倦':'安好':'安好'
  return `<div class="particulars">
    <div class="biotop"><span>年岁 <b>${c.age+years}</b></span><span>状态 <b>${spirit}</b></span>${state?progress(state,true):'<span>威望 <b>'+(self.rank?self.honor:'—')+'</b></span>'}</div>
    <div class="lineDetail"><small>家世</small>${family(c)}</div>
    <div class="lineDetail"><small>家乡</small>${home.name} · ${home.region}</div>
    <div class="lineDetail"><small>住所</small>${known}</div>
    ${state?`<div class="lineDetail eveningCount"><span><small>侍寝</small> 本月 ${state.visitsMonth} 次 · 共 ${state.visits} 次</span><span><small>太后好感</small> ${self.regard}</span></div>`:''}
    ${state?'<div class="royalStats">'+royalInfo(c.life,self.i)+'</div>'+childrenBook(c.life,self.i):''}
    <div class="measure">${[0,1,2,3,4,5].map(stat).join('')}</div>
    <div class="lineDetail"><small>特质</small><span>${gifts.map(g=>g.name).join('　')||'无'}</span></div>
  </div>`
}
function talents(c,state){
  const values=fineOf(c,state?.gains)
  return `<div class="learning">${skillNames.map((name,i)=>{
    const val=values[i+6],gain=state?.gains[i+6]||0
    return `<div class="skillRow"><div><b>${name}</b><span>${grade(val,i+6)}　${val}</span></div>
      <div class="inkBar"><span style="width:${val/9.99}%"></span></div>
      <small>入宫以来　+${gain}</small></div>`
  }).join('')}</div>`
}
function giftsPage(c,state){
  const gifts=traitsOf(state?{...c,...condition(c.life,state)}:c)
  return `<div class="giftsPage"><small>常规特质　${gifts.filter(g=>!g.special).length} / 6</small>
    ${gifts.map(t=>`<div class="giftRow"><span><b>${t.name}</b> <small>${t.group}</small></span><small>${t.detail}</small></div>`).join('')||'<p>尚无特质</p>'}</div>`
}
function rollCall(c,h,listOnly=false,invite=false){
  const {rows,me}=h,d=c.life
  const ordered=listOnly?rows:rows.filter(r=>r.i!==me).sort((a,b)=>d.links[me][b.i]-d.links[me][a.i])
  if(!ordered.length)return '<div class="quiet">这回只留了你一人。<br>宫里还没有旁的妃嫔。</div>'
  return `<div class="residents">${ordered.map(r=>{
    const self=r.i===me,f=d.links[me][r.i]
    const person=d.people[r.i]
    const tag=person.dead?'已故':cold(d,r.i)?'冷宫':confined(d,r.i)?'禁足':self?'自己':listOnly?match(r,rows[me]):relation(f)
    const sub=listOnly?address(r):[r.place.split(' · ')[0],match(r,rows[me])].filter(Boolean).join(' · ')
    return b(self?'profile':invite?'sendTo':'neighbor',
      `<span class="miniature">${head(c,r)}</span><span class="neighborInfo">
        <b>${esc(r.name)}　${r.rank}</b><small>${sub}</small></span><span class="bond${f<0?' cold':''}">${tag}</span> ›`,
      'listed',self?0:r.i,invite&&(person.dead||confined(d,r.i))?'disabled':'')
  }).join('')}</div>`
}
export function roster(c,invite=false){
  const h=household(c)
  return rollCall(c,h,!invite,invite)
}
export function profileView(c,page=0,filter=0){
  const h=c.life?household(c):null
  const self=h?h.rows[h.me]:results(c).self,state=h&&c.life.people[h.me]
  const pages=['属性','人际','才艺','特质','近事']
  if(!h&&[1,4].includes(page))page=0
  const section=[()=>stats(c,self,state),()=>rollCall(c,h),()=>talents(c,state),()=>giftsPage(c,state),()=>journal(c.life,filter)][page]()
  const full=page===4||page===1
  const navigation=pages.map((label,i)=>!h&&[1,4].includes(i)?'':b('profile',label,'tab'+(i===page?' current':''),i,'aria-pressed="'+(i===page)+'"')).join('')
  const body=`<div class="folio${full?' wideFolio':''}">
    <nav class="chapters">${navigation}</nav>
    <div class="leaf scroll">${section}</div>
    ${full?'':`<div class="silhouette">${personImg(picture(c),c.name)}</div>`}
  </div>`
  return {title:(self.rank||'秀女')+'　'+c.name,body}
}
export function neighborView(c,i){
  const {rows,me}=household(c),r=rows[i],p=rows[me],d=c.life,state=d.people[me]
  const f=d.links[me][i],home=townOf(r.p)
  const other=d.people[i]
  const also=condition(d,other)
  const status=[other.dead?'已故':also.pregnant?'有孕':also.recovering?'小产静养':also.postpartum?'产后调养':'',
    other.gains[1]<0?'容貌受损':'',confined(d,i)?(cold(d,i)?'冷宫余 ':'禁足余 ')+(other.banUntil-d.turn)+' 旬':''].filter(Boolean)
  const blocked=other.dead?'故人已逝。':confined(d,i)||confined(d,me)?'禁足期间不便走动。':''
  const canCall=!blocked&&d.ap>0&&!state.seen.includes(i)
  const caption=blocked?blocked:d.ap===0?'本旬行动已用尽。':state.seen.includes(i)?'本旬已递过话。':'登门或下帖之后，见了面才能交谈。'
  const menu=canCall?`<div class="visitChoices">${b('walkTo','前往寝殿','choice',i)+b('sendTo','邀来小坐','choice',i)}</div>`:''
  return {title:r.rank+'　'+r.name,body:`<div class="visitPage">
      <div class="visitBody scroll"><div class="meetingNote">${r.place}　${match(r,p)}</div>
      <p>${home.name}人${other.acquainted?'　·　'+natures[r.nature]:''}　·　<b>${relation(f)}</b></p>
      ${status.length?'<p>'+status.join(' · ')+'</p>':''}
      ${menu}<small>${caption}</small>
      ${!other.dead&&d.ap&&!confined(d,me)?b('schemeOpen','向她设局 ›','link schemeEntry',i):''}</div>
      <div class="silhouette">${personImg(portraitOf(c,r),r.name)}</div>
    </div>`,foot:`<div class="storyBar">${b('profile','人际','btn sub',1)+b('close','返回','btn main')}</div>`}
}
