import {title,namedChild} from './lineage.js?v=2800'
import {counsel} from './succession.js?v=2800'
import {wed,chooseMatch,familyVisit,npcFamily} from './weddings.js?v=2800'
import {roll} from './character.js?v=2800'
import {inherited,restoreGrowth,growMonth,interact,subjects,siblingVisit} from './upbringing.js?v=2800'
import {milestones,childTale,taleChoice,applyTale,grownDestiny} from './heir-tales.js?v=2800'

const valid=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const invalid=()=>{throw Error('皇嗣名册不完整，无法读取。')}
const refuse=reason=>{throw Error(reason||'请先处理眼前的事。')}
const month=t=>Math.floor(t/3)
const sameMonth=(d,t)=>month(d.turn)===month(t)
const alive=(d,i)=>!!d.people[i]&&!d.people[i].dead
const confined=(d,i)=>d.people[i]?.banUntil>d.turn
const active=k=>!k.destiny
const due=(d,k)=>active(k)&&d.turn-k.born>=milestones[k.stage]
export const familyOf=(k,i)=>k.mother===i||k.guardian===i
export const offerOpen=(d,k)=>k.offer>=0&&k.offer+3>d.turn
export const childAge=(d,k)=>Math.floor((d.turn-k.born)/36)
export function ageLabel(d,k){
  const months=month(d.turn-k.born),years=Math.floor(months/12)
  return !months?'未满月':years?years+' 岁'+(months%12?' '+months%12+' 个月':''):months+' 个月'
}
export const identity=(h,i)=>i<0?'尚宫局':h.rows[i].rank+h.rows[i].name
export function newChild(h,base){
  return {...base,...inherited(h,base),stage:0,destiny:'',visits:h.rows.map(()=>-1),
    lastCourt:-1,changed:-1,planned:-1,offer:-1,notes:[]}
}
function note(d,k,text,record,kept=false){
  k.notes.unshift({turn:d.turn,text:text.slice(0,410),kept})
  let daily=0
  k.notes=k.notes.filter(e=>e.kept||++daily<=16)
  if(record)record(d,(namedChild(d,k)+' · '+text).slice(0,600),5)
}
function friendship(d,i,j,inc){
  if(i===j||!alive(d,i)||!alive(d,j))return
  d.links[i][j]=d.links[j][i]=Math.min(100,Math.max(-100,d.links[i][j]+inc))
}

// Only the people involved receive a private account. A change of residence
// and an appointment at coming of age are public matters.
const parting=[
  ['离开时，襁褓里还裹着旧日那床薄被。','乳母换了只手抱，孩子便从睡梦中惊醒。','摇篮别的小银铃也一起取走了。','宫女把缝了一半的小衣塞进包袱。'],
  ['走到门口，孩子又折回来拿那只布虎。','孩子不肯坐轿，一步一回头地走过长廊。','一路上都在问，旧院的猫能不能也跟来。','小手紧攥着一根绣线，到了新住处才松开。'],
  ['孩子把旧书夹进包袱，连一张废纸都舍不得丢。','临走前，孩子又量了一次门框上标的身高。','长廊走到一半，孩子停下，朝旧日的窗子行了礼。','孩子亲手收好最后一页字帖，没让宫人代劳。']
]
function place(h,d,k,to,record){
  const from=k.guardian
  k.guardian=to;k.changed=d.turn;k.offer=-1;k.planned=-1
  if(to>=0){
    k.bonds[to]=Math.min(100,Math.max(8,k.bonds[to])+3)
    friendship(d,k.mother,to,3)
  }
  const parted=from>=0&&k.bonds[from]>=55
  k.mood=Math.max(0,k.mood-(parted?9:3))
  const text=to===k.mother?'随生母'+identity(h,to)+'回宫。':
    to<0?'暂由尚宫局照料。':'迁往'+identity(h,to)+'宫中，由她抚养。'
  if(from===h.me||familyOf(k,h.me)){
    const years=childAge(d,k),options=parting[years<2?0:years<7?1:2]
    const start=k.seed%options.length
    const pool=options.slice(start).concat(options.slice(0,start))
    const scene=pool.find(line=>!d.children.some(x=>x.notes?.[0]?.turn===d.turn&&x.notes[0].text.endsWith(line)))
    const line=parted||to<0?scene||'':''
    note(d,k,text+line,record)
  }
  else record(d,'内廷传话，'+namedChild(d,k)+text,2)
  return text
}

export function mendHousehold(h,d,record){
  for(const k of d.children){
    if(!active(k))continue
    if(k.guardian>=0&&!alive(d,k.guardian)){
      place(h,d,k,alive(d,k.mother)?k.mother:-1,record)
    }
    if(k.offer>=0&&(!offerOpen(d,k)||!alive(d,k.mother)||d.people[h.me].dead))k.offer=-1
  }
}

const load=(d,i)=>d.children.filter(k=>k.guardian===i&&active(k)).length
export function moveBlock(d,k,i,to){
  if(!active(k)||due(d,k))return '先办妥孩子眼下的事。'
  if(!alive(d,i)||!alive(d,to)||to===k.guardian)return '眼下不能这样安排。'
  if(k.changed>=0&&d.turn-k.changed<3)return '刚刚安顿，需过三旬再迁居。'
  if(confined(d,i)||confined(d,to))return '禁足期间不便迁居。'
  if(i!==k.mother&&i!==k.guardian&&to!==i)return '须得生母应允。'
  if(i===k.guardian&&i!==k.mother&&to!==k.mother)return '只可交还生母。'
  if(to!==k.mother){
    if(k.guardian!==k.mother&&k.guardian!==-1)return '先接回身边，再另作安排。'
    if(load(d,to)>=3)return '膝下已有三位未成年的孩子。'
    if(k.guardian===k.mother){
      const trust=d.links[k.mother][to]
      if(trust<0)return '彼此尚有嫌隙。'
      if(i===to&&!offerOpen(d,k)&&trust<12)return '生母尚不放心，待交情深些再提吧。'
    }
  }
  return ''
}
const charge=(d,i,energy)=>{
  const p=d.people[i]
  if(p.energy<energy)refuse('精力不足，歇一歇再来吧。')
  p.energy-=energy
  p.at=-1
}
export const costsOfCare=[4,6,6]
export function careBlock(d,k,i,n){
  if(!valid(n,0,2)||!alive(d,i)||!familyOf(k,i))return '不能替别宫做主。'
  if(!active(k)&&n!==0)return '孩子已成年。'
  if(k.guardian!==i&&n!==0)return '日常教导由养母安排。'
  if(k.guardian!==i&&(confined(d,i)||confined(d,k.guardian)))return '禁足中，暂不能探望。'
  if(n===2&&confined(d,i))return '禁足中，不能往御前去。'
  if(n===2&&sameMonth(d,k.lastCourt))return '本月已见过父皇。'
  if(sameMonth(d,k.visits[i]))return '本月已陪过这孩子。'
  return d.people[i].energy<costsOfCare[n]?'精力不足。':''
}
function care(h,d,k,i,n,record){
  const block=careBlock(d,k,i,n)
  if(block)refuse(block)
  charge(d,i,costsOfCare[n])
  k.visits[i]=d.turn
  if(n===2)k.lastCourt=d.turn
  const former=[k.bonds[i],k.mood,k.favor]
  let line=interact(h,d,k,i,n)
  if(i===h.me){
    const changes=[k.bonds[i],k.mood,k.favor].map((value,j)=>{
      const diff=value-former[j]
      return diff?['亲近','心绪','父皇好感'][j]+(diff>0?' +':' −')+Math.abs(diff):''
    }).filter(Boolean)
    if(changes.length)line+='\n'+changes.join('，')
  }
  if(i===h.me)note(d,k,line,record)
  else if(k.guardian===h.me&&i===k.mother)note(d,k,'生母'+h.rows[i].name+'今天来看孩子，坐到掌灯才回去。')
  return line
}
function setFocus(h,d,k,i,n){
  if(k.guardian!==i||!active(k)||!valid(n,0,4)||sameMonth(d,k.planned)||k.focus===n)
    refuse('本月的教养安排已定。')
  k.focus=n;k.planned=d.turn
  if(i===h.me)note(d,k,'定下教养方向，往后以「'+subjects[n]+'」为主。')
}

function decide(h,d,k,n,record){
  const stage=k.stage
  if(!valid(n,0,2)||!due(d,k))refuse()
  const scene=childTale(h,d,k,stage)
  const outcome=applyTale(h,d,k,stage,n)
  k.stage++
  k.destiny=outcome.destiny
  if(k.destiny)k.offer=-1
  const line=scene.title+' · '+scene.choices[n].label+'\n'+outcome.text
  if(k.guardian===h.me)note(d,k,line,record,true)
  else if(k.mother===h.me)note(d,k,'传来家书，'+scene.title+'。'+(k.destiny?'孩子已成年，'+k.destiny+'。':'养母已代为安排。'),record,true)
  else if(k.destiny)record(d,identity(h,k.mother)+'所出的'+title(d,k)+k.name+'成年，'+k.destiny+'。',2)
  return line
}

// The palace runs on xun, whereas a child's first month and birthdays
// are relative to their own day of birth. Opening a page never grows a child.
export function nurseryMorning(h,d,record){
  mendHousehold(h,d,record)
  for(const k of d.children){
    const age=d.turn-k.born
    if(age>0&&age%36===0&&familyOf(k,h.me)&&!k.notes.some(x=>x.turn===d.turn&&x.text.startsWith('生辰 · '))){
      const years=age/36
      const lines=years<4?['两手捧着寿桃，咬了半天，只留下两点小小的牙印。','抓起一根长面不肯松手，逗得宴席上的人都笑了。']:
        years<12?['悄悄把最大的一块寿糕藏在袖里，说要留给母妃。','吹过灯又把两手合上，「刚才的愿望忘了带上母妃，再许一回。」']:
        years<18?['去年量的衣裳已短了半截，孩子说不必扔，拆下袖上的绣片还能做个香囊。','将幼时收的长命锁取出，问起当年是谁替自己系上的。']:
        years<25?['府里捎来一张旧方子，想照着宫里从前的做法煮寿面。','家书末尾多写了一行，问母妃还要不要记得从前分吃的那碗寿面。']:
        years<35?['送来的寿饼上压着故乡的花样。','家书落款添了句「今年，换我给您做面。」','翻出来一幅旧日练字。「这一个寿字，竟写了半天。」']:
        ['家书里夹着半页发黄的日历，记着从前办寿宴的菜色。','「鬓边添了几根白发，我却总想起幼时那根红绳。」','临窗看花，给旧年故人各写了一封信。']
      const line=lines[(years+k.seed)%lines.length]+(k.favor>=300?'御前也送来一方亲题的寿笺。':'')
      note(d,k,'生辰 · '+years+' 岁。'+line,record)
    }
    if(!active(k)||!age||age%3)continue
    const bulletin=growMonth(h,d,k)
    if(bulletin&&familyOf(k,h.me))note(d,k,bulletin)
    if(due(d,k)&&k.guardian!==h.me)decide(h,d,k,taleChoice(h,d,k,k.stage),record)
  }
  // A shared afternoon is recorded from each family's point of view.
  if(d.turn%18===0){
    const byHome=new Map()
    for(const k of d.children){
      if(k.guardian<0||childAge(d,k)<3||childAge(d,k)>=18)continue
      if(!byHome.has(k.guardian))byHome.set(k.guardian,[])
      byHome.get(k.guardian).push(k)
    }
    for(const group of byHome.values()){
      if(group.length<2)continue
      const visit=siblingVisit(d,group)
      if(!visit)continue
      for(const k of visit.pair)if(familyOf(k,h.me))note(d,k,visit.text)
    }
  }
  promptChild(h,d)
}
export function promptChild(h,d){
  if(d.nursery||d.royal||d.night||d.ap!==5||d.at!==-1||d.people[h.me].dead)return
  const index=d.children.findIndex(k=>k.guardian===h.me&&due(d,k))
  if(index>=0)d.nursery={page:'story',index,filter:0}
}

// An NPC spends one ordinary time slot, with the same energy, consent,
// visiting, course and monthly limits as the player.
export function npcParent(h,d,r,record){
  const i=r.i
  if(!d.children.length||d.people[i].energy<4)return false
  const orphan=d.children.find(k=>k.guardian===-1&&active(k)&&d.turn-k.changed>=3&&
    d.links[i][k.mother]>=10&&!moveBlock(d,k,i,i))
  if(orphan&&roll(1000)<(r.nature===3?8:3)){
    charge(d,i,4);place(h,d,orphan,i,record)
    return true
  }
  const children=d.children.filter(k=>k.name&&active(k)&&familyOf(k,i)&&!sameMonth(d,k.visits[i])&&!due(d,k))
  // The child in her wish gets a greater share of ordinary visits. No
  // extra action, energy, companionship or monthly allowance is created.
  const a=d.people[i].past?.aim
  const target=a?.kind==='child'?d.children[a.child]:null
  const tending=target?.guardian===i&&children.includes(target)&&
    (a.start>=90?a.visits<3:a.visits<1||target.bonds[i]<a.start+10)
  if(!children.length||roll(100)>=(4+(children.length-1)*3+(r.nature===3?3:0)+(tending?2:0)))return npcFamily(h,d,r)
  const k=tending&&roll(4)!==0?target:children[roll(children.length)]
  if(!(tending&&k===target)&&k.guardian===i&&i===k.mother&&!offerOpen(d,k)&&
    (k.changed<0||d.turn-k.changed>=18)&&roll(100)<(load(d,i)>=2?10:3)){
    const others=h.rows.filter(o=>!moveBlock(d,k,i,o.i)&&d.links[i][o.i]>=10)
    const other=others.sort((a,b)=>d.links[i][b.i]-d.links[i][a.i])[0]
    if(other){
      charge(d,i,4)
      if(other.i===h.me){
        k.offer=d.turn;k.visits[i]=d.turn
        record(d,r.name+'捎信来，想托你照料'+namedChild(d,k)+'。三旬内可在「皇嗣」回话。',5)
      }else place(h,d,k,other.i,record)
      return true
    }
  }
  if(k.mother===i&&k.guardian!==i&&d.turn-k.changed>=18&&
    roll(100)<(k.mood<35?38:5)&&!moveBlock(d,k,i,i)){
    charge(d,i,4);place(h,d,k,i,record)
    return true
  }
  if(k.guardian===i&&!sameMonth(d,k.planned)&&(k.planned<0||d.turn-k.planned>=36)){
    const focus=roll(3)?k.interest:[2,4,3,1,4][r.nature]
    if(focus!==k.focus)setFocus(h,d,k,i,focus)
  }
  const n=k.guardian!==i||tending&&k===target&&roll(3)>0?0:roll(4)===0?2:roll(2)
  if(careBlock(d,k,i,n))return false
  care(h,d,k,i,n,record)
  return true
}

export function openBook(h,d){
  const mine=d.children.some(k=>familyOf(k,h.me)||offerOpen(d,k))
  d.nursery={page:'list',filter:mine?0:1,index:-1}
}
export function nurseryAct(h,d,action,n,record){
  const a=d.nursery,i=h.me
  if(!a){
    if(action!=='heirOpen'||!d.ap||d.at!==-1||!alive(d,i))refuse()
    openBook(h,d)
    if(n===2)d.nursery.filter=2
    return false
  }
  const k=d.children[a.index]
  const go=(page,index=a.index)=>{d.nursery={page,index,filter:a.filter}}
  const show=(text,paid=false,automatic=false)=>{
    d.nursery={page:'result',index:a.index,filter:a.filter,text,paid,automatic}
    return paid
  }
  if(a.page==='story'){
    if(action!=='heirAnswer'||k.guardian!==i)refuse()
    return show(decide(h,d,k,n,record),false,true)
  }
  if(action==='heirBack'||action==='heirHome'){
    if(!d.ap||action==='heirHome'||a.page==='list'||a.automatic)d.nursery=null
    else if(a.page==='file'||a.page==='contest'&&a.filter===2)go('list',-1)
    else go('file')
    if(!d.nursery)promptChild(h,d)
    return false
  }
  if(!d.ap)refuse()
  if(action==='heirContest'&&(a.page==='file'&&n===a.index||a.page==='list'&&a.filter===2)){
    const prince=d.children[n]
    if(!valid(n,0,d.children.length-1)||!prince.boy||!prince.destiny||!familyOf(prince,i))refuse()
    go('contest',n)
  }else if(a.page==='contest'&&action==='heirCounsel'){
    return show(counsel(h,d,a.index,n),true)
  }else if(a.page==='file'&&action==='heirMarriage'&&k.destiny&&(familyOf(k,i)||d.weddings[a.index])){
    go('marriage')
  }else if(a.page==='marriage'&&action==='heirWed'){
    return show(wed(h,d,k,n),true)
  }else if(a.page==='marriage'&&action==='heirChoose'){
    return show(chooseMatch(h,d,k),true)
  }else if(a.page==='marriage'&&action==='heirVisit'){
    return show(familyVisit(h,d,k,n),true)
  }else if(a.page==='list'){
    if(action==='heirTab'&&valid(n,0,2))a.filter=n
    else if(action==='heirSelect'&&valid(n,0,d.children.length-1))go('file',n)
    else refuse()
  }else if(a.page==='file'&&action==='heirNotes'&&familyOf(k,i))go('notes')
  else if(a.page==='file'&&action==='heirStudy'&&k.guardian===i&&active(k))go('study')
  else if(a.page==='study'&&action==='heirPlan'){
    setFocus(h,d,k,i,n)
    go('file')
  }else if(a.page==='file'&&action==='heirCare'){
    return show(care(h,d,k,i,n,record),true)
  }else if(a.page==='file'&&action==='heirFoster'&&i===k.mother&&k.guardian===i&&active(k))go('move')
  else if(a.page==='file'&&action==='heirDecline'&&offerOpen(d,k)){
    k.offer=-1
    return show('你请宫女带回一句谢意，婉辞了这回托付。')
  }else if(action==='heirMove'&&(a.page==='file'||a.page==='move')){
    if(!valid(n,0,d.people.length-1))refuse()
    const reason=moveBlock(d,k,i,n)
    if(reason)refuse(reason)
    const invited=n===i&&offerOpen(d,k)
    if(!invited)charge(d,i,4)
    const message=place(h,d,k,n,record)
    return show(k.name+message,!invited)
  }else refuse()
  return false
}

export function restoreChild(h,d,base,raw,version){
  if(version<6){
    // Reconstruct only ordinary growth. A previous release did not record
    // parenting choices, so there are no invented decisions or histories.
    const k=newChild(h,base)
    if(!alive(d,k.mother))k.guardian=-1
    const end=Math.min(d.turn,k.born+648)
    const clock={people:d.people,turn:k.born}
    for(clock.turn+=3;clock.turn<=end;clock.turn+=3)growMonth(h,clock,k)
    k.stage=milestones.filter(t=>t<=d.turn-k.born).length
    if(k.stage===milestones.length)k.destiny=grownDestiny(h,k)
    return k
  }
  const growth=restoreGrowth(h,raw,d.turn)
  const {stage,destiny,visits,lastCourt,changed,planned,offer,notes}=raw
  const expected=milestones.filter(t=>t<=d.turn-base.born).length
  const stamp=x=>x===-1||valid(x,base.born,d.turn)
  if(!valid(stage,0,milestones.length)||(stage!==expected&&!(stage===expected-1&&
      growth.guardian===h.me&&base.born+milestones[stage]===d.turn))||
    typeof destiny!=='string'||destiny.length>32||!!destiny!==(stage===milestones.length)||
    !Array.isArray(visits)||visits.length!==h.rows.length||!visits.every(stamp)||
    ![lastCourt,changed,planned,offer].every(stamp)||!Array.isArray(notes)||notes.length>16+stage||
    notes.filter(e=>e?.kept).length>stage||notes.filter(e=>!e?.kept).length>16||
    !destiny&&growth.guardian>=0&&!alive(d,growth.guardian)||
    offer!==-1&&(base.mother===h.me||growth.guardian!==base.mother||!!destiny||offer+3<=d.turn))invalid()
  return {...base,...growth,stage,destiny,visits:visits.slice(),lastCourt,changed,planned,offer,
    notes:notes.map(entry=>{
      if(!entry||!valid(entry.turn,base.born,d.turn)||typeof entry.text!=='string'||entry.text.length>410)invalid()
      if(typeof entry.kept!=='boolean'||entry.kept&&!milestones.includes(entry.turn-base.born))invalid()
      return {turn:entry.turn,text:entry.text,kept:entry.kept}
    })}
}
export function restoreBook(h,d,raw){
  const a=raw.nursery
  if(raw.v<6||a===null)return
  if(!a||d.people[h.me].dead||d.royal||raw.night||d.affair||d.scheme||d.story||d.event||d.trip||d.at!==-1)invalid()
  const {page,index,filter,text,paid,automatic}=a
  if(!['list','file','move','study','notes','story','result','contest','marriage'].includes(page)||!valid(filter,0,2)||
    (page==='list'?index!==-1:!valid(index,0,d.children.length-1))||!d.ap&&page!=='result')invalid()
  const k=d.children[index]
  if(page==='contest'&&(!k.boy||!k.destiny||!familyOf(k,h.me))||
    page==='marriage'&&(!k.destiny||!familyOf(k,h.me)&&!d.weddings[index]))invalid()
  if(page==='story'&&(d.ap!==5||!due(d,k)||k.guardian!==h.me)||
    page==='study'&&(k.guardian!==h.me||!active(k))||
    page==='notes'&&!familyOf(k,h.me)||
    page==='move'&&(k.mother!==h.me||k.guardian!==h.me||!active(k)))invalid()
  d.nursery={page,index,filter}
  if(page==='result'){
    if(typeof text!=='string'||text.length>600||typeof paid!=='boolean'||typeof automatic!=='boolean'||
      paid&&d.ap===5||!paid&&!d.ap||automatic&&(d.ap!==5||paid))invalid()
    Object.assign(d.nursery,{text,paid,automatic})
  }
}
