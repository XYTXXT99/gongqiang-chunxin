import {dangerActive} from './intrigue.js?v=3100'
import {usedCall} from './visits.js?v=3100'
import {caseSignal} from './inquest.js?v=3100'
import {due,canFinish} from './chronicle.js?v=3100'
import {closedView} from './chronicle-view.js?v=3100'
import {sealCase,taskBlock} from './rank.js?v=3100'
import {request,lifeRetrospect} from './years.js?v=3100'
import {birthdayLabel,hasBirthday,birthdayHint} from './birthday.js?v=3100'
import {ageAt,relation as kinship,kinName} from './kin.js?v=3100'
import {ladyView} from './lady-view.js?v=3100'
import {clanLabel} from './clans.js?v=3100'
import {festivalStage} from './festival.js?v=3100'
import {festivalView} from './festival-view.js?v=3100'
import {cold,staffStage} from './retinue.js?v=3100'
import {renderStaff} from './staff-view.js?v=3100'
import {awaiting} from './rank.js?v=3100'
import {progress,rankScene} from './rank-view.js?v=3100'
import {latestImportant} from './bulletins.js?v=3100'
import {nurseryView} from './heir-view.js?v=3100'
import {attributes,family,picture,grades,townOf} from './character.js?v=3100'
import {fineOf,traitsOf} from './traits.js?v=3100'
import {results} from './selection.js?v=3100'
import {head,portraitOf} from './palace.js?v=3100'
import {maternalLabel} from './maternal.js?v=3103'
import {condition,pregnancyInfo} from './lantern.js?v=3100'
import {nightView} from './night-view.js?v=3100'
import {journal,highlight} from './journal.js?v=3100'
import {renderTravel} from './travel.js?v=3100'
import {household,calendar,sceneDate,points,HOME,CITY} from './life.js?v=3100'
import {tiers,tier,encounters} from './exchanges.js?v=3100'

import {intrigueView} from './intrigue-view.js?v=3100'
import {royalView,royalInfo,heartHistory,childrenBook} from './royal-view.js?v=3100'
import {confined} from './intrigue.js?v=3100'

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
  if(d.chronicle?.closed>=0)return closedView(h,d)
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
  const letter=request(h,d)
  const last=urgent?.text||d.echo?.text||d.log[0]?.text||'帘外传来几声鸟鸣。'
  const signal=caseSignal(d,me),danger=dangerActive(d,me)
  const top=p.office===9,book=p.serviceBook,order=sealCase(h,d,self)
  const entrusted=d.people.some(p=>!p.dead&&d.turn<p.serviceBook.petition+3&&p.serviceBook.ruling?.n===1&&p.serviceBook.ruling.j===me&&p.serviceBook.ruling.consent===0)
  const warning=book.notice>=0&&d.turn-book.notice<9
  const signalText=entrusted?'托付待答':warning?'复审余'+(book.notice+9-d.turn)+'旬':book.ruling?'余'+Math.max(0,book.petition+3-d.turn)+'旬回禀':
    book.voice.loss>=0&&book.voice.decided<book.voice.loss&&d.turn-book.voice.loss<18?'旧部候问':order&&!taskBlock(d,me)?(top?'中宫待裁':'协理待办'):''
  const locked=confined(d,me)
  const cell=(a,l,n,disabled=false,hint='',cls='')=>b(a,'<b>'+l+'</b>'+(hint?'<small>'+esc(hint)+'</small>':''),'routine '+cls,n,disabled?'disabled':'')
  const tools=cell('go','出门',CITY,locked,locked?'禁足中':'')+
    cell('visits','邀约',7,locked,locked?'禁足中':'')+cell('arts','闲日',0)+
    cell('activity','歇息',4,!d.ap)+cell('activity',p.doctor?'已问诊':'问诊',5,!d.ap||p.doctor)+
    cell('chronicle','流年',0,false,due(d)?'有新页':canFinish(d,me)?'可收笔':'',due(d)?'letterSeal':'')
  const birthday=hasBirthday(d)||d.pickBirthday,preg=pregnancyInfo(d,p)
  const short=(key,text,img,n=0)=>b(key,icon(img)+text,'quick',n)
  const title=top?'凤仪宫 · '+(confined(d,me)?'禁足余'+(p.banUntil-d.turn)+'旬':'掌印'):cold(d,me)?'冷宫 · 余'+(p.banUntil-d.turn)+'旬':self.place.split(' · ')[0]+(confined(d,me)?' · 禁足余'+(p.banUntil-d.turn)+'旬':p.wardUntil>d.turn?' · 已设防':'')
  const html=cast(picture(c),self.rank+' · '+c.name,true,!!c.custom)+
  `<section class="paper chamber">
    <div class="roomDate"><strong>${era}${t.stamp}</strong><span>${t.phase}</span>
      ${b('almanac',birthday?'宫历 · 生辰':'宫历','feastDate'+(birthday?' offered':''),0,'title="'+esc(birthdayHint(h,d)||'节历、生辰与前朝')+'"')+b('guide',d.turn<3?'初入宫':'待办','feastDate')}
      <div class="seals" aria-label="剩余行动 ${d.ap} 点"><small>行动 ${d.ap}</small>${stamps}</div>
    </div>
    <div class="roomNumbers"><span>精力 <b>${p.energy}</b>${preg?'<small class="pregBadge">'+esc(preg.label)+'</small>':''}</span><span>银两 <b>${p.silver}</b></span>${progress(p,true,true,d.turn,signalText)}<div class="roomBooks">${b('royalOpen','御前','toRoyal')}${b('heirOpen','皇嗣','toRoyal'+(d.children.some(k=>k.offer>=0)?' offered':''))}</div></div>
    <div class="routines">${tools}</div>
    ${danger&&p.wardUntil<=d.turn?b('schemeProtect','<span>警讯</span><em>接下来可能遇险，先安排防备</em> ›','snippet urgent dangerNotice',0,d.ap?'':'disabled'):letter?b('yearRead','<span>来笺</span><em>'+esc(letter.name+' · '+letter.title+'　余 '+letter.days+' 旬')+'</em> ›','snippet urgent'):b(urgent?'journal':'profile','<span>'+(urgent?'重要':'近事')+'</span><em>'+highlight(last)+'</em> ›',urgent?'snippet urgent':'snippet',urgent?8:4)}
    <div class="roomFoot">
      ${short('profile','个人','person')+short('roster','诸宫','hall')+short('retinueOpen','宫人','flower')+(danger?b('schemeProtect','宫斗<small>'+(p.wardUntil>d.turn?'已设防':'警讯')+'</small>','quick caseDue',0,d.ap?'':'disabled'):signal?b('coldFiles','宫斗<small>'+esc(signal)+'</small>','quick caseDue'):short('schemeOpen','宫斗','book',-1))}
      ${b('nextTurn','入夜','btn main')}
    </div>
  </section>`
  return {title,bg:scene(self.scene===11?9:self.scene,t),html}
}

function stats(c,self,state){
  const current=state?condition(c.life,state):{}
  const values=fineOf(c,state?.gains),home=townOf(c),gifts=traitsOf({...c,...current})
  const age=ageAt(c.age,c.birthday,c.life?.turn??0)
  const stat=(i)=>`<div class="traitValue"><span>${attributes[i]}</span><b>${grade(values[i],i)}</b> <em>${values[i]}</em></div>`
  const clan=c.life?.court?.clans[self.i]
  const known=self.rank?self.place:'赐花归家'
  const preg=state?pregnancyInfo(c.life,state):null
  const spirit=state?.dead?'已故':current.recovering?'小产静养':preg?preg.label:current.postpartum?'调养':state?state.energy<25?'疲乏':state.energy<55?'微倦':'安好':'安好'
  return `<div class="particulars">
    <div class="biotop"><span>年岁 <b>${age}</b></span><span>状态 <b>${spirit}</b></span>${state?progress(state,true):'<span>威望 <b>'+(self.rank?self.honor:'—')+'</b></span>'}</div>
    ${preg?'<div class="lineDetail pregnancyDetail"><small>孕期</small><span>'+esc(preg.label+' · 预计'+calendar(preg.dueTurn).stamp+'分娩（游戏内估算）')+'</span></div>':''}
    <div class="lineDetail"><small>家世</small>${clan?b('courtClan',esc(clanLabel(clan))+' ›','link familyLink',self.i):family(c)}</div>
    <div class="lineDetail"><small>生辰</small>${birthdayLabel(c.birthday)}</div>
    <div class="lineDetail"><small>家乡</small>${home.name} · ${home.region}</div>
    <div class="lineDetail"><small>住所</small>${known}</div>
    ${state?`<div class="lineDetail eveningCount"><span><small>侍寝</small> 本月 ${state.visitsMonth} 次 · 共 ${state.visits} 次</span><span><small>太后好感</small> ${self.regard}</span></div>`:''}
    ${state?'<div class="royalStats">'+royalInfo(c.life,self.i)+'</div>'+heartHistory(c.life,self.i)+childrenBook(c.life,self.i):''}
    ${state&&maternalLabel(c.life,state)?'<div class="lineDetail"><small>调养</small><span>'+esc(maternalLabel(c.life,state))+'</span></div>':''}
    <div class="measure">${[0,1,2,3,4,5].map(stat).join('')}</div>
    <div class="lineDetail"><small>特质</small><span class="traitNames" data-no-polish>${gifts.map(g=>'<span class="traitTag" data-trait-id="'+g.id+'">'+esc(g.name)+'</span>').join('')||'无'}</span></div>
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
    ${gifts.map(t=>`<div class="giftRow"><span><b data-no-polish data-trait-id="${t.id}">${esc(t.name)}</b> <small>${t.group}</small></span><small>${t.detail}</small></div>`).join('')||'<p>尚无特质</p>'}</div>`
}
function rollCall(c,h,listOnly=false,invite=false){
  const {rows,me}=h,d=c.life
  const ordered=listOnly?rows:rows.filter(r=>r.i!==me).sort((a,b)=>d.links[me][b.i]-d.links[me][a.i])
  if(!ordered.length)return '<div class="quiet">这回只留了你一人。<br>宫里还没有旁的妃嫔。</div>'
  return `<div class="residents">${ordered.map(r=>{
    const self=r.i===me,f=d.links[me][r.i]
    const person=d.people[r.i],bond=kinName[kinship(d,me,r.i)]||match(r,rows[me])
    const stamped=invite&&usedCall(d.people[me],r.i,true)
    const tag=stamped?'已下帖':person.dead?'已故':person.serviceBook?.voice?.retired>=0?'荣养':cold(d,r.i)?'冷宫':confined(d,r.i)?'禁足':self?'自己':listOnly&&bond?bond:relation(f)
    const sub=listOnly?address(r):[r.place.split(' · ')[0],bond].filter(Boolean).join(' · ')
    return b(self?'profile':invite?'sendTo':'neighbor',
      `<span class="miniature">${head(c,r)}</span><span class="neighborInfo">
        <b>${esc(r.name)}　${r.rank}</b><small>${sub}</small></span><span class="bond${f<0?' cold':''}">${tag}</span> ›`,
      'listed',self?0:r.i,invite&&(stamped||person.dead||confined(d,r.i))?'disabled':'')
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
  const section=[()=>stats(c,self,state)+(h?lifeRetrospect(h,c.life,h.me):''),()=>rollCall(c,h),()=>talents(c,state),()=>giftsPage(c,state),()=>journal(c.life,filter)][page]()
  const full=page===4||page===1
  const navigation=pages.map((label,i)=>!h&&[1,4].includes(i)?'':b('profile',label,'tab'+(i===page?' current':''),i,'aria-pressed="'+(i===page)+'"')).join('')
  const body=`<div class="folio${full?' wideFolio':''}">
    <nav class="chapters">${navigation}</nav>
    <div class="leaf scroll">${section}</div>
    ${full?'':`<div class="silhouette">${personImg(picture(c),c.name)}</div>`}
  </div>`
  return {title:(self.rank||'秀女')+'　'+c.name,body}
}
export function neighborView(c,i,page=0){
  return ladyView(c,household(c),i,page)
}
