import {report} from './retinue.js?v=3000'
import {publicDeed,familyEcho} from './records.js?v=3000'
import {prestige} from './rank.js?v=3000'
import {newChild,restoreChild} from './heirs.js?v=3000'
import {roll} from './character.js?v=3000'
import {fineOf} from './traits.js?v=3000'
import {gardenScene,gardenChoice} from './garden.js?v=3000'
import {letterScene,vowScene,birthScene,childTitle} from './private-scenes.js?v=3000'

export const stages=['厌弃','生疏','留意','亲近','眷恋','情深','倾心','真爱']
const cutoffs=[0,100,300,500,700,900]
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const signed=n=>n>0?'+'+n:String(n)
const month=t=>Math.floor(t/3)
const gardens=[0,1,3,7]
const fail=()=>{throw Error('御前往来记录不完整，无法读取。')}

export const tierOf=(d,i)=>d.beloved===i?7:cutoffs.filter(c=>d.people[i].affection>=c).length
export function initialHeart(p){
  // Carry over existing audiences, without manufacturing promises or births.
  const visits=Math.min(36,p.visits)
  return {affection:clamp(10+2*p.honor+2*p.impression+visits*11,-100,600),
    nights:p.visits,walks:0,letters:0,resonance:0,lastMail:-1,lastGarden:-1,
    milestone:0,keepsake:0,since:-1,declined:false,acquainted:false}
}
const heartSources={night:'夜晚相伴',garden:'园中相见',letter:'递笺与回信',vow:'两人的约定',birth:'皇嗣降生',tribute:'献礼',birthday:'生辰',festival:'节庆',intrigue:'宫中风波、责罚或进谗',court:'家门与前朝事务',fade:'久未相见，感情自然淡去'}
export function moveHeart(h,d,i,delta,source,reason=''){
  const p=d.people[i],old=p.affection
  // A stream of calls alone cannot substitute for sharing a life. Visits,
  // family milestones and private promises still have their full weight.
  const familiar=source==='garden'||source==='letter'
  const factor=delta<=0?1:!familiar?
    (source==='night'&&old>=700?.68:
     ['tribute','birthday','festival'].includes(source)&&old>=480?(old>=820?.15:old>=650?.32:.62):1):old>=900?.045:old>=700?.13:old>=500?.30:
    old>=300?.62:source==='letter'?.8:1
  p.affection=clamp(old+Math.round(delta*factor),-100,1000)
  if(source==='garden'&&delta>=14&&p.impression<12)p.impression++
  if(source==='night')p.nights++
  if(source==='garden'){p.walks++;p.lastGarden=d.turn}
  if(source==='letter'){p.letters++;p.lastMail=d.turn}
  if(['garden','night','letter'].includes(source)){
    // A meaningful answer still counts if affection is already capped.
    if(delta>=12)p.resonance++
    else if(delta<=-6)p.resonance=Math.max(0,p.resonance-1)
  }
  const actual=p.affection-old
  if(i===h.me&&actual&&Object.hasOwn(heartSources,source)){
    const ledger=p.heartLedger??=[]
    ledger.unshift({turn:d.turn,source,delta:actual,after:p.affection,reason:String(reason||heartSources[source]).slice(0,180)})
    if(ledger.length>40)ledger.length=40
  }
  return actual
}

export function mailBlock(d,i){
  const p=d.people[i]
  return p.banUntil>d.turn?'禁足中，暂不能递笺。':month(p.lastMail)===month(d.turn)?'本月已递过笺。':
    p.energy<4?'精力不足，先歇一歇。':''
}
const event=(d,i,kind,extra={})=>({kind,tier:tierOf(d,i),answer:-1,delta:0,...extra})
export function royalScene(h,d,i,e){
  switch(e.kind){
    case 'letter':return letterScene(h,d,i,e.tier)
    case 'vow':return vowScene(h,d,i,e.step)
    case 'birth':return birthScene(h,d,i,d.children[e.child],e.tier)
    case 'garden':return gardenScene(h,d,i,e.at,e.variant,e.tier)
  }
  fail()
}
function resolve(h,d,i,e,answer,record){
  const scene=royalScene(h,d,i,e),o=scene.choices[answer]
  if(!int(answer,0,2)||!o||e.answer!==-1)throw Error('请重新选择。')
  const p=d.people[i]
  switch(e.kind){
    case 'letter':{
      const reason=mailBlock(d,i)
      if(reason)throw Error(reason)
      p.energy-=4
      break
    }
    case 'vow':{
      if(d.beloved!==-1||p.milestone!==e.step)fail()
      p.since=d.turn
      if(e.step===0&&answer<2)p.keepsake=answer+1
      if(e.step===2){
        if(answer===0){
          p.milestone=3
          d.beloved=i
        }else if(answer===2)p.declined=true
      }else if(answer<2)p.milestone++
      break
    }
    case 'birth':d.children[e.child].name=o.name;break
  }
  e.delta=moveHeart(h,d,i,o.delta,e.kind,scene.title+' · '+o.label+'。'+o.reply)
  e.answer=answer
  const reward=e.kind==='birth'?0:e.kind==='garden'?e.delta>=12?3:e.delta<0?-3:e.delta>=5?1:0:
    e.kind==='letter'?e.delta>=8?2:e.delta<0?-2:0:e.delta>0?4:-2
  const prestigeDelta=prestige(d,i,reward,({letter:'御前递笺',vow:'御前私语',garden:'园中应答'})[e.kind])
  if(i!==h.me)return
  const birth=e.kind==='birth'?'诞下'+childTitle(d.children[e.child])+'，乳名「'+o.name+'」。':''
  const line=[scene.title+' · '+birth,scene.text,o.label+'。',o.reply,'皇帝好感 '+signed(e.delta)+(prestigeDelta?'　威望 '+signed(prestigeDelta):'')].join('\n')
  record(d,line.slice(0,600),4)
}

// The caller advances a paid action once, after the choice. Reading and
// closing the private book and answering an existing event cost nothing.
export function royalAct(h,d,action,n,record){
  const e=d.royal,i=h.me
  if(action==='royalOpen'&&!e&&d.ap&&d.at===-1&&!d.people[i].dead){
    d.royal=event(d,i,'letter')
    return false
  }
  if(action==='royalClose'&&e&&(e.kind==='letter'||e.answer!==-1)){
    d.royal=null
    return false
  }
  if(action!=='royalReply'||!e)throw Error('请先答完眼前的话。')
  resolve(h,d,i,e,n,record)
  return e.kind==='letter'
}
export function npcMail(h,d,r,record){
  const i=r.i,p=d.people[i]
  if(mailBlock(d,i)||roll(100)>=[6,10,8,7,12][r.nature])return false
  const e=event(d,i,'letter')
  const choices=royalScene(h,d,i,e).choices
  const best=choices.map((o,n)=>({n,w:(r.nature===o.style?8:0)+roll(15)+o.delta*.46}))
    .sort((a,b)=>b.w-a.w)[0]
  resolve(h,d,i,e,best.n,record)
  p.at=-1
  return true
}
export function tryGarden(h,d,i,at,record){
  const idx=gardens.indexOf(at),p=d.people[i]
  if(idx<0||p.lastGarden>=0&&month(p.lastGarden)===month(d.turn)||p.banUntil>d.turn||p.dead)return false
  const tier=tierOf(d,i),fortune=fineOf(h.rows[i].p,p.gains)[5]
  // The emperor has a changing itinerary, not a permanent camping spot.
  const stop=((h.seed>>>5)+Math.floor(d.turn/3)*3+h.emperorId)%4
  const rate=[14,13,12,10][idx]+(fortune-500)/90+[-5,0,1,2,3,4,5,8][tier]+(stop===idx?10:0)+
    ([0,3,7,1,0,3][h.emperorId]===at?6:0)
  if(roll(100)>=rate)return false
  const variant=(p.walks+(h.seed%3)+i+Math.floor(d.turn/36))%3
  const e=event(d,i,'garden',{at,variant})
  if(i===h.me)d.royal=e
  else resolve(h,d,i,e,gardenChoice(h,d,i,at,variant,tier),record)
  return true
}

// One promise per reign, after several meetings separated in time. Neither
// having a child nor being the highest ranked is required. A refusal stands.
function canInvite(d,p){
  if(p.dead||p.banUntil>d.turn||p.recoverUntil>d.turn||p.declined||p.milestone>=3)return false
  const n=p.milestone
  const wait=p.since<0?d.turn:d.turn-p.since
  return d.turn>=[6,15,27][n]&&wait>=[4,6,9][n]&&p.affection>=[320,630,920][n]&&
    p.nights>=[1,3,6][n]&&p.walks+Math.floor(p.letters/2)>=[1,2,4][n]&&
    p.resonance>=[2,5,9][n]&&p.impression>=[-14,-6,0][n]
}
function privateInvitation(h,d,record){
  if(d.beloved!==-1||d.royal)return
  const candidates=h.rows.filter(r=>canInvite(d,d.people[r.i]))
  if(!candidates.length)return
  const rated=candidates.map(r=>{
    const p=d.people[r.i]
    return {r,value:p.affection+Math.min(100,p.resonance*3)+p.impression*2+roll(70)}
  })
  const {r}=rated.sort((a,b)=>b.value-a.value)[0]
  const i=r.i,p=d.people[i],step=p.milestone,e=event(d,i,'vow',{step})
  if(i===h.me){d.royal=e;return}
  const trust=clamp(76+Math.floor(p.impression/2)+h.world.king.style[r.nature]*3,60,96)
  const answer=step<2?(roll(100)<trust?roll(2):2):roll(100)<trust?0:1
  resolve(h,d,i,e,answer,record)
  // Nobody outside this scene sees which choice she made or a love flag.
}

// The existing 27-xun pregnancy is followed by three xun of recovery.
// Only this transition creates a child, never rendering or loading a save.
export function royalMorning(h,d,record){
  for(const r of h.rows){
    const i=r.i,p=d.people[i]
    if(p.dead||p.confirmed<0||d.turn-p.confirmed!==27)continue
    const entry=newChild(h,{mother:i,born:d.turn,boy:roll(2)===0,name:''})
    const child=d.children.push(entry)-1
    const delta=prestige(d,i,22,'皇嗣降生')
    const birth=r.rank+r.name+'平安诞下一位'+childTitle(entry)+'。'
    publicDeed(d,i,birth)
    familyEcho(d,i,4,1,'诞育皇嗣')
    record(d,'报喜 · '+birth+(i===h.me&&delta?'威望 +'+delta:''),6,true)
    if(i!==h.me)report(d,birth+'报喜的红笺已经送到了。','诞育')
    const e=event(d,i,'birth',{child})
    if(i===h.me)d.royal=e
    else{
      resolve(h,d,i,e,roll(3),record)

    }
  }
  if(d.children.at(-1)?.born!==d.turn)privateInvitation(h,d,record)
}

export function restoreHeart(p,favor,raw){
  if(raw.v<5)return initialHeart(favor)
  const {affection,nights,walks,letters,resonance,lastMail,lastGarden,milestone,keepsake,since,declined,acquainted}=p
  const t=raw.turn
  if(!int(affection,-100,1000)||!int(nights,0,t+1)||!int(walks,0,t+1)||!int(letters,0,month(t)+1)||
    !int(resonance,0,nights+walks+letters)||!int(lastMail,-1,t)||!int(lastGarden,-1,t)||
    !int(milestone,0,3)||!int(keepsake,0,2)||!int(since,-1,t)||typeof declined!=='boolean'||
    typeof acquainted!=='boolean'||(milestone>0)!==(keepsake>0)||declined&&milestone!==2)fail()
  const saved={affection,nights,walks,letters,resonance,lastMail,lastGarden,milestone,keepsake,since,declined,acquainted}
  if(p.heartLedger!==undefined){
    const a=p.heartLedger
    if(!Array.isArray(a)||a.length>40||a.some((x,j)=>!x||!int(x.turn,0,t)||j>0&&x.turn>a[j-1].turn||!Object.hasOwn(heartSources,x.source)||
      !int(x.delta,-1100,1100)||!x.delta||!int(x.after,-100,1000)||!int(x.after-x.delta,-100,1000)||typeof x.reason!=='string'||!x.reason||x.reason.length>180))fail()
    saved.heartLedger=a.map(({turn,source,delta,after,reason})=>({turn,source,delta,after,reason}))
  }
  return saved
}
export function restoreRoyal(d,raw,me,h){
  if(raw.v<5)return
  const {beloved,children,royal:e}=raw
  if(!int(beloved,-1,d.people.length-1)||!Array.isArray(children)||children.length>d.turn||
    d.people.some((p,i)=>(p.milestone===3)!==(beloved===i)))fail()
  d.beloved=beloved
  let last=-1
  d.children=children.map(({mother,born,boy,name},index)=>{
    if(!int(mother,0,d.people.length-1)||!int(born,27,d.turn)||born<=last||typeof boy!=='boolean'||
      typeof name!=='string'||name.length>12||!name&&!(e?.kind==='birth'&&e.child===index&&e.answer===-1))fail()
    last=born
    return restoreChild(h,d,{mother,born,boy,name},children[index],raw.v)
  })
  if(e===null)return
  if(!e||raw.night||d.event||d.story||d.trip||d.scheme||d.affair||d.people[me].dead||
    !int(e.tier,0,7)||!int(e.answer,-1,2)||!int(e.delta,-100,100)||e.answer<0&&e.delta!==0)fail()
  const {kind,tier,answer,delta}=e,clean={kind,tier,answer,delta}
  if(kind==='garden'){
    if(!gardens.includes(e.at)||e.at!==d.at||!int(e.variant,0,2)||d.ap>=5)fail()
    clean.at=e.at;clean.variant=e.variant
  }else{
    if(d.at!==-1)fail()
    if(kind==='letter'){
      if(answer<0&&!d.ap||answer>=0&&d.ap>=5)fail()
    }else if(kind==='birth'){
      const kid=d.children[e.child]
      if(!int(e.child,0,children.length-1)||kid.mother!==me||kid.born!==d.turn||d.ap!==5||
        (answer===-1)!==!kid.name)fail()
      clean.child=e.child
    }else if(kind==='vow'){
      if(!int(e.step,0,2)||d.ap!==5||answer<0&&(beloved!==-1||e.step!==d.people[me].milestone))fail()
      clean.step=e.step
    }else fail()
  }
  d.royal=clean
}
