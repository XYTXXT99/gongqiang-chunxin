import {pickEpisode,startEpisode,finishEpisode,question,branchOf,outcome,isFollow,restoreEpisode} from './royal-episodes.js?v=3100'
import {report} from './retinue.js?v=3100'
import {publicDeed,familyEcho} from './records.js?v=3100'
import {prestige} from './rank.js?v=3100'
import {newChild,restoreChild} from './heirs.js?v=3100'
import {roll} from './character.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {beginMaternal} from './maternal.js?v=3103'
import {gardenScene,gardenChoice} from './garden.js?v=3100'
import {letterScene,vowScene,birthScene,childTitle} from './private-scenes.js?v=3100'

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
const heartSources={audience:'御前求见',night:'夜晚相伴',garden:'园中相见',letter:'递笺与回信',vow:'两人的约定',birth:'皇嗣降生',tribute:'献礼',birthday:'生辰',festival:'节庆',intrigue:'宫中风波、责罚或进谗',court:'家门与前朝事务',fade:'久未相见，感情自然淡去'}
export function moveHeart(h,d,i,delta,source,reason=''){
  const p=d.people[i],old=p.affection
  // A stream of calls alone cannot substitute for sharing a life. Visits,
  // family milestones and private promises still have their full weight.
  const familiar=['garden','letter','audience'].includes(source)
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
export function audienceBlock(d,i){
  const p=d.people[i]
  return p.banUntil>d.turn?'禁足中，暂不能求见。':month(p.lastRoyalAudience??-1)===month(d.turn)?'本月已求见过。':
    p.energy<5?'精力不足，先歇一歇。':!d.ap?'本旬行动已用完。':''
}
function audienceDraw(h,d,i,key){
 let x=(h.seed^Math.imul(d.turn+19,0x9e3779b1)^Math.imul(i+31,0x6d2b79f5)^key)>>>0
 x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97)
 return ((x^(x>>>15))>>>0)/4294967296
}
function audienceAttempt(h,d,i,record){
 const p=d.people[i],tier=tierOf(d,i)
 const ep=pickEpisode(h,d,i,tier,'day',audienceDraw(h,d,i,17))
 p.energy-=5;p.lastRoyalAudience=d.turn
 const chance=clamp(.39+p.office*.037+tier*.043+(ep&&isFollow(ep)?.18:0),.35,.88)
 if(!ep||audienceDraw(h,d,i,29)>=chance){
   if(i===h.me)record(d,'御前求见 · '+(!ep?'今日未有特别安排，皇帝暂不见客。':'内侍回报，陛下正在忙，今日不能相见。')+' 好感不变。',4)
   return event(d,i,'audienceMiss',{answer:0})
 }
 startEpisode(p,ep)
 return event(d,i,'audience',{episode:ep,second:-1,credit:0})
}
function finishAudience(h,d,i,e,record){
 const p=d.people[i],o=outcome(e.episode,e.answer,e.second),q=question(e.episode)
 const pregnant=p.confirmed>=0&&d.turn-p.confirmed<27
 const requested=clamp(o.chat+o.act+2,pregnant?0:-12,24)
 e.delta=moveHeart(h,d,i,requested,'audience',q.title+' · '+o.first+'。'+o.text)
 e.credit=prestige(d,i,clamp(o.credit,pregnant?0:-5,5),'御前求见')
 finishEpisode(p,e.episode,e.answer,e.second,d.turn)
 if(i===h.me)record(d,(q.title+' · '+o.first+'。'+(o.second?o.second+'。':'')+o.text+' 皇帝好感 '+signed(e.delta)+'；威望 '+signed(e.credit)+'。').slice(0,600),4)
}
const event=(d,i,kind,extra={})=>({kind,tier:tierOf(d,i),answer:-1,delta:0,...extra})
export function royalScene(h,d,i,e){
  switch(e.kind){
    case 'audienceMiss':return {title:'今日未能面圣',text:'内侍回报，陛下今日不能相见。此次求见没有改变皇帝好感。',choices:[]}
    case 'audience':{const q=question(e.episode);return {title:q.title,text:q.ask,choices:q.options.map(o=>({label:o.text,reply:o.echo,delta:o.heart}))}}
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
  if(action==='royalVisit'&&e?.kind==='letter'&&e.answer<0){
    const reason=audienceBlock(d,i);if(reason)throw Error(reason)
    d.royal=audienceAttempt(h,d,i,record);return true
  }
  if(e?.kind==='audience'&&action==='royalReply'&&e.answer<0){
    if(!int(n,0,question(e.episode).options.length-1))fail()
    e.answer=n
    if(isFollow(e.episode))finishAudience(h,d,i,e,record)
    return false
  }
  if(e?.kind==='audience'&&action==='royalEpisodeEnd'&&e.answer>=0&&e.second<0&&!isFollow(e.episode)){
    if(!int(n,0,1))fail()
    e.second=n;finishAudience(h,d,i,e,record);return false
  }
  if(action==='royalClose'&&e&&(e.kind==='letter'||e.answer!==-1&&(e.kind!=='audience'||isFollow(e.episode)||e.second>=0))){
    const next=e.kind==='birth'&&e.batch?e.batch[e.batch.indexOf(e.child)+1]:undefined
    d.royal=next===undefined?null:event(d,i,'birth',{child:next,batch:e.batch.slice()})
    return false
  }
  if(action!=='royalReply'||!e||['audience','audienceMiss'].includes(e.kind))throw Error('请先答完眼前的话。')
  resolve(h,d,i,e,n,record)
  return e.kind==='letter'
}
export function npcMail(h,d,r,record){
  const i=r.i,p=d.people[i]
  if(!audienceBlock(d,i)&&audienceDraw(h,d,i,71)<.05){
    const e=audienceAttempt(h,d,i,record)
    if(e.kind==='audience'){
      const q=question(e.episode);e.answer=q.options.map((o,n)=>({n,w:(r.nature===o.style?8:0)+roll(15)+o.heart*.46})).sort((a,b)=>b.w-a.w)[0].n
      if(!isFollow(e.episode))e.second=roll(2)
      finishAudience(h,d,i,e,record)
    }
    p.at=-1;return true
  }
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

// Game-only rarity: 97.9% singleton, 2% twin, 0.1% triplet.
// Fixed by conception, so the resident and the player share the same rules
// and opening the save again does not change how many children are born.
export function birthMultiplicity(h,d,i){
  let x=(h.seed^Math.imul(d.people[i].confirmed+1,0x9e3779b1)^Math.imul(h.rows[i].index+1,0x85ebca6b))>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)>>>0
  x=Math.imul(x^(x>>>15),0x846ca68b)>>>0
  const lot=Math.floor(((x^(x>>>16))>>>0)/4294967296*10000)
  return lot<10?3:lot<210?2:1
}
const birthGroup=count=>count===2?'双胞胎':count===3?'三胞胎':''
export function royalMorning(h,d,record){
  for(const r of h.rows){
    const i=r.i,p=d.people[i]
    if(p.dead||p.confirmed<0||d.turn-p.confirmed!==27)continue
    const count=birthMultiplicity(h,d,i),batch=[]
    for(let n=0;n<count;n++){
      const entry=newChild(h,{mother:i,born:d.turn,boy:roll(2)===0,name:'',...(count>1?{litter:count,birthOrder:n}:{})})
      batch.push(d.children.push(entry)-1)
    }
    const entries=batch.map(j=>d.children[j]),boys=entries.filter(k=>k.boy).length,girls=count-boys
    const childrenText=count===1?'一位'+childTitle(entries[0]):birthGroup(count)+'（'+[boys?boys+'位皇子':'',girls?girls+'位公主':''].filter(Boolean).join('、')+'）'
    // One pregnancy, one birth award. Naming continues separately but
    // additional siblings never grant extra pregnancy / birth rewards.
    const delta=prestige(d,i,22,'皇嗣降生')
    const birth=r.rank+r.name+'平安诞下'+childrenText+'。'
    const loss=beginMaternal(h,d,r,'birth',count)
    publicDeed(d,i,birth)
    if(i===h.me&&loss)record(d,'生产后身子虚弱，体质 −'+loss+'。接下来六旬可通过休息、问诊逐渐恢复。',6)
    familyEcho(d,i,4,1,'诞育皇嗣')
    record(d,'报喜 · '+birth+(i===h.me&&delta?'威望 +'+delta:''),6,true)
    if(i!==h.me)report(d,birth+'报喜的红笺已经送到了。','诞育')
    if(i===h.me)d.royal=event(d,i,'birth',{child:batch[0],...(count>1?{batch}:{})})
    else for(const child of batch)resolve(h,d,i,event(d,i,'birth',{child}),roll(3),record)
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
  if(p.lastRoyalAudience!==undefined){if(!int(p.lastRoyalAudience,-1,t))fail();saved.lastRoyalAudience=p.lastRoyalAudience}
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
  if(!int(beloved,-1,d.people.length-1)||!Array.isArray(children)||children.length>d.turn*3||
    d.people.some((p,i)=>(p.milestone===3)!==(beloved===i)))fail()
  d.beloved=beloved
  // Each delivery is a contiguous group of one to three independent siblings.
  // Older singleton births need no new fields and retain their exact seed.
  let last=-1
  const waiting=e?.kind==='birth'&&Array.isArray(e.batch)?e.batch.slice(e.batch.indexOf(e.child)+(e.answer===-1?0:1)):e?.kind==='birth'&&e.answer===-1?[e.child]:[]
  const groups=new Map()
  d.children=children.map(({mother,born,boy,name,litter,birthOrder},index)=>{
    if(!int(mother,0,d.people.length-1)||!int(born,27,d.turn)||born<last||typeof boy!=='boolean'||
      typeof name!=='string'||name.length>12||!name&&!waiting.includes(index))fail()
    const count=litter??1,order=birthOrder??0,key=mother+':'+born
    if(!int(count,1,3)||!int(order,0,count-1)||count===1&&(litter!==undefined||birthOrder!==undefined)||
      count>1&&(litter===undefined||birthOrder===undefined))fail()
    const group=groups.get(key)||[]
    if(group.length!==order||group.length&&group.at(-1).index!==index-1)fail()
    group.push({count,index});groups.set(key,group)
    last=born
    return restoreChild(h,d,{mother,born,boy,name,...(count>1?{litter:count,birthOrder:order}:{})},children[index],raw.v)
  })
  if([...groups.values()].some(g=>g.length!==g[0].count||g.some(x=>x.count!==g.length)))fail()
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
    }else if(kind==='audienceMiss'){
      if(answer!==0||delta!==0||d.ap>=5||d.people[me].lastRoyalAudience!==d.turn)fail()
    }else if(kind==='audience'){
      const x=restoreEpisode(e.episode,'day')
      if(d.ap>=5||d.people[me].lastRoyalAudience!==d.turn||!int(e.second,-1,1)||!int(e.credit,-5,5)||answer>=question(x).options.length||
        isFollow(x)&&e.second!==-1||answer<0&&e.second!==-1||!isFollow(x)&&e.second<0&&(delta!==0||e.credit!==0))fail()
      clean.episode=x;clean.second=e.second;clean.credit=e.credit
    }else if(kind==='birth'){
      const kid=d.children[e.child]
      if(!int(e.child,0,children.length-1)||kid.mother!==me||kid.born!==d.turn||d.ap!==5||
        (answer===-1)!==!kid.name)fail()
      clean.child=e.child
      if(e.batch!==undefined){
        const group=groups.get(me+':'+d.turn),ids=group?.map(x=>x.index)
        if(!Array.isArray(e.batch)||e.batch.length<2||e.batch.length>3||!ids||ids.length!==e.batch.length||ids.some((j,n)=>j!==e.batch[n])||
          !ids.includes(e.child)||ids.some(j=>j<e.child&&!d.children[j].name||j>e.child&&d.children[j].name))fail()
        clean.batch=e.batch.slice()
      }else if(kid.litter>1)fail()
    }else if(kind==='vow'){
      if(!int(e.step,0,2)||d.ap!==5||answer<0&&(beloved!==-1||e.step!==d.people[me].milestone))fail()
      clean.step=e.step
    }else fail()
  }
  d.royal=clean
}
