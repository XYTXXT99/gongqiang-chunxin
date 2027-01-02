import {usedCall} from './visits.js?v=3100'
import {revisit} from './visit-tales.js?v=3100'
import {attributes,grades,townOf} from './character.js?v=3100'
import {clanLabel,postTitle} from './clans.js?v=3100'
import {natures,tier,tiers} from './exchanges.js?v=3100'
import {confined} from './intrigue.js?v=3100'
import {maternalLabel} from './maternal.js?v=3103'
import {condition,pregnancyInfo} from './lantern.js?v=3100'
import {calendar} from './life.js?v=3100'
import {portraitOf} from './palace.js?v=3100'
import {cold} from './retinue.js?v=3100'
import {childrenBook} from './royal-view.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {familyHead,kinName,relation,ageAt} from './kin.js?v=3100'
import {confidences} from './lives.js?v=3100'
import {sharedLetter} from './years.js?v=3100'
import {birthdayOf,birthdayLabel} from './birthday.js?v=3100'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const button=(action,label,cls,i,more='')=>`<button data-do="${action}" data-v="${i}" class="${cls}" ${more}>${label}</button>`
const line=(label,text)=>`<div class="lineDetail"><small>${esc(label)}</small>${esc(text)}</div>`
const join=(...words)=>words.filter(Boolean).join(' · ')

function visits(d,me,i){
  if(d.people[i].dead)return '<small>故人已逝。</small>'
  const blocked=confined(d,i)||confined(d,me)?'禁足期间不便走动。':
    !d.ap?'本旬行动已用尽。':''
  const walked=usedCall(d.people[me],i,false),sent=usedCall(d.people[me],i,true)
  const call=blocked?'':button('walkTo',walked?'已拜访':'前往寝殿','choice',i,walked?'disabled':'')+
    button('sendTo',sent?'已下帖':'邀来小坐','choice',i,sent?'disabled':'')
  const scheme=d.ap&&!confined(d,me)?button('schemeOpen','向她设局','choice',i):''
  return `<div class="ladyVisit">${call||scheme?`<div class="visitChoices">${call+scheme}</div>`:''}
    <small>${blocked||(walked&&sent?'下旬再来。':revisit(d.people[i],d.turn)?'再见时，或能听到上回的下文。':'每旬可各登门、下帖一次。')}</small></div>`
}

function portrait(d,h,r,clan){
  const {me,rows}=h,{i,p}=r,other=d.people[i],self=rows[me]
  const home=townOf(p),values=fineOf(p,other.gains)
  const look=k=>grades[k][Math.max(0,Math.min(7,Math.floor(values[k]/100)-1))]
  const status=join(pregnancyInfo(d,other)?.label,
    confined(d,i)&&!cold(d,i)&&'禁足',other.gains[1]<0&&'容貌受损')
  const face=join('容貌'+look(1),'举止'+look(2),other.acquainted&&natures[r.nature])
  const birthday=birthdayOf(h,d,i)
  const age=other.dead?'已故':ageAt(p.age,birthday,d.turn,r.joined)+' 岁'
  return `<div class="particulars">
    <div class="biotop"><span>${other.dead?'状态':'年岁'} <b>${esc(age)}</b></span><span>交情 <b>${tiers[tier(d.links[me][i])]}</b></span></div>
    ${line('生辰',birthdayLabel(birthday))}
    ${other.serviceBook?.voice?.retired>=0?line('曾掌凤印',calendar(other.serviceBook.voice.retired).stamp+' 归印荣养'):''}
    ${line('入宫',calendar(r.joined??0).stamp)}
    ${line('家世',join(clanLabel(clan),kinName[relation(d,i,me)]))}
    ${line('家乡',join(home.name,home.region,p.town===self.p.town&&'同乡'))}
    ${line(other.dead?'旧居':'住所',join(r.place,r.palace===self.palace&&'同宫',!other.dead&&status))}
    ${line('风仪',face)}
    ${!other.dead?line('身子',join('体质'+look(0),other.acquainted&&String(values[0]),maternalLabel(d,other)&&(other.maternal.kind==='birth'?'产后调养':'小产调养'))):''}
    ${childrenBook(d,i)}
    ${visits(d,me,i)}
    ${confidences(h,d,r).length?button('ladyPage',other.dead?'再读故人往事 ›':'听她说近况 ›','link ladyHear',3):''}
  </div>`
}

function relatives(h,d,i){
  const groups={sister:[],clan:[],marriage:[]}
  for(const [j,a] of d.court.clans.entries()){
    const kind=relation(d,i,j)
    if(!kind)continue
    const r=h.rows[j]
    const name=r?esc(r.rank+r.name):esc(a.name)
    groups[kind].push(j===h.me?'你':button(r?'courtLady':'courtClan',name+' ›','link familyLink',j))
  }
  return Object.entries(groups).map(([kind,links])=>links.length?
    '<div class="lineDetail"><small>'+kinName[kind]+'</small><span>'+links.join('　')+'</span></div>':'').join('')
}
function familyPage(h,d,a,i){
  const [mother,name]=a.mother.split(' '),heir=d.court.clans[familyHead(d,i)].successor
  return `<div class="particulars">
    <div class="biotop"><b>${esc(clanLabel(a))}</b>${button('courtClan','前朝名册 ›','link',i)}</div>
    ${line(a.birth===2?'养父':'父亲',join(a.name,heir?'已交棒':postTitle(a)))}
    ${heir?line('现任',join(heir.name,postTitle(a))):''}
    ${line(mother,name)}
    ${line('手足',a.siblings)}
    ${relatives(h,d,i)}
    <p class="ladyOrigin">${esc(a.origin)}</p>
  </div>`
}

// Only dated, public notices belong here. Private journal entries can refer
// to several people and names are not unique identifiers.
function notices(events){
  return events.map(e=>`<article class="ladyNotice">
    <h3>${esc(calendar(e.turn).stamp)}　${e.family?'家门':e.kind==='festival'?'席间献礼':'宫中'}</h3>
    <p>${esc(e.text)}</p>
  </article>`).join('')
}
function recent(h,d,i){
  const court=d.court,head=familyHead(d,i)
  const family=court.news.filter(e=>e.i===head||e.peer===head).map(e=>({...e,family:true}))
  const events=[...court.deeds[i],...family].sort((a,b)=>b.turn-a.turn)
  const stories=confidences(h,d,h.rows[i])
  const old=sharedLetter(h,d,i)
  if(old)stories.push(old)
  const privateLines=stories.length?'<section class="lifeMemo"><h3>'+(d.people[i].dead?'旧日片语':'私下说过的话')+
    '</h3>'+stories.map(text=>'<p>'+esc(text)+'</p>').join('')+'</section>':''
  return privateLines+notices(events)||'<p class="quiet">近来没有她的消息。</p>'
}
const arts=[
  ['略识宫商','指法娴熟','弦外有余音'],
  ['初通舞步','进退合拍','回袖如流云'],
  ['略通文墨','辞章清雅','落笔自成章'],
  ['初识针法','针脚匀细','绣鸟似欲飞']
]
function talents(d,h,r){
  const {i}=r,other=d.people[i],shows=d.court.deeds[i].filter(e=>e.kind==='festival')
  const close=other.acquainted&&d.links[h.me][i]>=30
  let note=other.dead?'生前往来不多，无从细说。':'还没同她说过话，不知她平日爱习哪一门。'
  if(other.acquainted){
    const values=fineOf(r.p,other.gains).slice(6)
    const best=values.indexOf(Math.max(...values))
    note=arts.map((words,j)=>!close&&j!==best?'':line(attributes[j+6],words[values[j]<300?0:values[j]<600?1:2])).join('')
    if(!close)note+='<small>只知她最熟悉这一门，其他的还不甚清楚。</small>'
  }
  if(!close&&!other.dead)note+=button('ladyPage','与她往来 ›','link',0)
  return `<div class="ladyArts">${note}</div>${notices(shows)}`
}

export function ladyView(c,h,i,page=0){
  const d=c.life,r=h.rows[i],court=d.court,a=court.clans[i]
  const pages=['小传','家世','才艺','近事']
  const navigation=pages.map((label,j)=>button('ladyPage',label,'tab'+(page===j?' current':''),j,'aria-pressed="'+(page===j)+'"')).join('')
  const section=[()=>portrait(d,h,r,a),()=>familyPage(h,d,a,i),()=>talents(d,h,r),()=>recent(h,d,i)][page]()
  const full=page===3
  const body=`<div class="folio ladyFolio${full?' wideFolio':''}">
    <nav class="chapters">${navigation}</nav>
    <div class="leaf scroll">${section}</div>
    ${full?'':`<div class="silhouette"><img src="${esc(portraitOf(c,r))}" alt="${esc(r.name)}" fetchpriority="high"></div>`}
  </div>`
  const foot=`<div class="storyBar">${button('profile','人际','btn sub',1)+button('close','返回','btn main',0)}</div>`
  return {title:r.rank+'　'+r.name,body,foot}
}
