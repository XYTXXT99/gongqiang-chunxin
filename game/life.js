import {usedCall,spendCall,callCost,callUsed,readCallKinds,rankWeight,audienceResult,rebukeCost,titles} from './visits.js?v=3100'
import {restoreTale,decideVisit,availableMemory,recallVisit} from './visit-tales.js?v=3100'
import {openYears,readYears,decide,takeNotes,canFinish,dueAt} from './chronicle.js?v=3100'
import {casePause,caseMorning,canPlot,usePlot,npcInquiry} from './inquest.js?v=3100'
import {faithOf} from './promises.js?v=3100'
import {attendMother} from './mandates.js?v=3100'
import {turnFavor,petitionSeat,npcRecommend} from './rank.js?v=3100'
import {hasBirthday,birthdayAct,birthdayEnd,birthdayMorning,startBirthdays,restoreBirthdays} from './birthday.js?v=3100'
import {kinBond,openingFamily,syncFamily} from './kin.js?v=3100'
import {readAdmissions,appendAdmissions,intake} from './intake.js?v=3100'
import {newSuccession,successionMorning,npcCounsel,restoreSuccession} from './succession.js?v=3100'
import {weddingMorning,restoreWeddings,weddingBranches} from './weddings.js?v=3100'
import {beginCourt,ministryMorning,npcPetition,petition,restoreCourt} from './ministry.js?v=3100'
import {startFestival,festivalMorning,festivalStage,attendFeast,deskAction,npcFestival,closePending,restoreFestival} from './festival.js?v=3100'
import {buildStaff,restoreStaff,staffStage,staffSceneAction,staffMorning,cold} from './retinue.js?v=3100'
import {buildService,restoreService,npcService} from './service.js?v=3100'
import {workAtHome,npcMaid} from './maid.js?v=3100'
import {startRank,restoreRank,restoreWrits,residence,payScale,prestige,reviewRanks,atDesk,awaiting,accept,initiative,npcTask,task} from './rank.js?v=3100'
import {record,restorePublicInjuries,publicDeed} from './records.js?v=3103'
import {maternalMorning,restoreMaternal} from './maternal.js?v=3103'
import {pregnancyNews} from './bulletins.js?v=3100'
import {nurseryAct,promptChild,nurseryMorning,npcParent,restoreBook,mendHousehold,offerOpen} from './heirs.js?v=3100'
import {roll,attributes} from './character.js?v=3100'
import {fineOf,effectsOf} from './traits.js?v=3100'
import {results,courtOf,restoreCharacter,ranks} from './selection.js?v=3100'
import {encounters,response} from './exchanges.js?v=3100'

import {initialFavor,beginNight,continueNight,canRise,restoreNight,restoreFavor,COURT,audience} from './lantern.js?v=3100'
import {yearSummary,blankPast,restorePast,yearMorning,intention,answer as writeBack} from './years.js?v=3100'
import {newWalks,restoreWalks,drawStory,rememberStory} from './echoes.js?v=3100'
import {places} from './outings.js?v=3100'

import {initialHeart,restoreHeart,restoreRoyal,royalMorning,npcMail,tryGarden,royalAct,moveHeart} from './heart.js?v=3100'
import {initialMonth,restoreMonth,initialPlots,confined,schemeAction,duskActor,duskPlot,restorePlots,restoreScheme,dangerActive,clearExpiredPeril,npcRespondToPeril} from './intrigue.js?v=3103'

const pick=a=>a[roll(a.length)]
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const bruise=n=>n>0?'+'+n:String(n)
export const points=5
export const acts=['练琴','习舞','读书','刺绣','歇息','问诊','出门','邀约']
export const costs=[12,16,10,10,0,0,6,8]
export const calls=['清谈','赠礼','切磋','奚落','赔礼','邀赴茶会','当众责难']
export const kinds=['chat','gift','art','snub','mend']
export const HOME=-1, CITY=-2, LAKE=-3, HILL=-4
// In old saves, 14 meant a visit to another residence, before the court was added.
const VISITING=15
export const region=at=>[0,1,4,5].includes(at)?LAKE:[2,3,9].includes(at)?HILL:CITY
export const activityCost=costs[6]
const phases=['辰时','巳时','午时','申时','酉时','亥时']
const sayings=[
  ['把昨天总弹错的几小节拆开，慢慢抚了一遍。','换了根新弦，音总算调准了。','曲子弹到一半，窗外的鸟也跟着叫。'],
  ['跟着鼓点转过身去，这回裙摆没绊住脚。','把长袖挽起来，单练了半个时辰的步子。','身段练过几遍，鬓边一层薄汗。'],
  ['读到一句喜欢的诗，随手抄在了扇背。','一卷读罢，案上的茶也凉了。','书页间掉出一片旧叶子。你捡起来，夹回原处。'],
  ['细细绣出一对燕子，还剩半扇竹帘。','针尖在绷上起落，绣成了小半枝桃花。','拆掉一圈不齐的针脚，另拣了两股丝线。']
]
const strolls=[
  '池边的锦鲤全围了过来。你摊开空空的掌心，它们便散了。',
  '小径尽头有架秋千，四下无人，你坐了一会儿。',
  '从回廊数着柱子走到尽头，正巧撞见一只打盹的花猫。',
  '园丁剪下几枝花，问你要不要带回去插瓶。'
]
function eventFor(when,h,d,peer){
  const common=[],personal=[]
  encounters.forEach((e,id)=>{
    if(e.when!==when)return
    if(d?.encounterLog?.some(a=>a[0]===id&&d.turn-a[1]<36))return
    if(!e.available)common.push(id)
    else if(h&&e.available(h,d,peer))personal.push(id)
  })
  if(personal.length&&(!common.length||roll(5)<3))return pick(personal)
  return common.length?pick(common):-1
}
const stipend=r=>payScale[r.level]
export function calendar(turn,ap=points){
  const t=turn+6,month=Math.floor(t/3)%12+1,years=Math.floor(t/36)
  return {years,month,season:['spring','summer','autumn','winter'][Math.floor((month-1)/3)],
    time:ap<=1?'night':'day',phase:phases[points-ap],
    stamp:(years?years+1+'年':'元年')+month+'月'+['上','中','下'][turn%3]+'旬'}
}
// While a paid action still has a choice pending, it belongs to the hour
// when it began. The next slot is shown only after resolving that choice.
export function sceneDate(d){
  const working=d.nursery?.paid||['garden','audience','audienceMiss'].includes(d.royal?.kind)||d.royal?.kind==='letter'&&d.royal.answer>=0||d.affair||d.event||d.story||(d.trip&&d.trip.phase!=='gate')
  return calendar(d.turn,Math.min(points,d.ap+(working?1:0)))
}
// Index every resident, including the player, by the order of the edict.
// Life never writes back into the frozen audition attributes.
export function household(c,raw){
  const {accepted,self}=results(c),a=courtOf(c.selection)
  const rows=accepted.map((r,i)=>{
    const p=r.entry.slot<0?c:{...c.court[r.entry.slot],name:r.name}
    const nature=r.entry.slot<0?a.question.options[r.entry.moves[2]].style:r.entry.nature
    return {...r,i,p,nature,initialLevel:r.level,initialRegard:r.regard,e:effectsOf(p),joined:0}
  })
  const h={rows,order:c.selection.rooms,me:accepted.indexOf(self),era:a.era,world:a,emperorId:c.selection.king.id,
    seed:Math.floor(c.selection.mood*4294967296)>>>0,session:c.selection,pool:c.court,initial:rows.length,family:openingFamily(rows)}
  if(raw)h.admissions=readAdmissions(h,raw)
  else appendAdmissions(h,c.life)
  for(const r of rows){
    const i=r.i,resident=c.life?.people[i]
    const regard=clamp(r.regard+(resident?.elder??0),0,100)
    const level=resident?.office??(r.level-(resident?.demotions??0))
    const home=c.life&&cold(c.life,i)?{palace:-2-i,wing:0,alone:true,place:'长门院 · 冷宫',scene:49}:residence(resident,r)
    Object.assign(r,home,{level,rank:ranks[level],regard,honor:resident?.honor??r.honor})
  }
  return h
}
function change(d,i,j,n){
  const old=d.links[i][j],v=clamp(old+n,-100,100)
  d.links[i][j]=d.links[j][i]=v
  return v-old
}
const ordinaryImpact=delta=>Math.sign(delta)*Math.ceil(Math.abs(delta)/4)
function seedFriend(a,b){
  const kin=a.p.town===b.p.town?8:0
  const shared=a.palace===b.palace?2:0
  return clamp(roll(10)+a.e.firstFriendship+b.e.firstFriendship+kin+shared,-100,100)
}
function newResident(r){
  const favor=initialFavor(r),rank=startRank(r,favor)
  return {...favor,...initialHeart(favor),...initialPlots(),...rank,rankTurn:r.joined,hold:r.joined,ready:rank.ready===0?r.joined:-1,
    past:blankPast(),walksBook:newWalks(),energy:90,silver:stipend(r)+r.e.silver,gains:Array(10).fill(0),last:-1,elder:0,doctor:false,seen:[],callKinds:[],at:HOME,practice:[0,0,0,0]}
}
export function begin(c){
  const h=household(c),{rows,me}=h
  if(me===-1)throw Error('尚未留牌。')
  const d={v:12,encounterLog:[],important:[],writs:[],nursery:null,royal:null,beloved:-1,children:[],scheme:null,affair:null,planner:[],schemeMonth:initialMonth(h,0),night:null,at:HOME,trip:null,story:null,news:'',years:[],ids:rows.map(r=>r.index),turn:0,ap:points,
    people:rows.map(newResident),family:h.family.map(x=>({...x})),admissions:[],
    links:rows.map(()=>rows.map(()=>0)),log:[],event:null,met:false,rumor:false}
  d.staff=buildStaff(h,d,buildService)
  d.weddings={}
  d.succession=newSuccession(h)
  beginCourt(h,d)
  startFestival(h,d)
  const self=rows[me]
  const gate=c.selection.gate
  for(const a of rows)for(const b of rows)if(a.i<b.i){
    change(d,a.i,b.i,seedFriend(a,b)+kinBond(d,a.i,b.i,me))
    if(a.i!==me&&b.i!==me&&roll(9)===0){
      const e=encounters[eventFor('gate')]
      change(d,a.i,b.i,ordinaryImpact(pick(e.options).delta))
    }
  }
  if(gate){
    const other=(self.index+1)%c.selection.entrants.length
    const person=rows.find(r=>r.index===other)
    const choice=encounters[gate.event].options[gate.choice]
    const name=c.selection.entrants[other].name
    if(person){
      d.people[person.i].acquainted=true
      const delta=change(d,me,person.i,ordinaryImpact(choice.delta))
      record(d,'候旨时，'+choice.after+'　与'+person.name+'情谊 '+bruise(delta),1)
    }else record(d,'廊下遇到的'+name+'没能留牌，散时已不见她的人影。',1)
  }
  const nearby=rows.filter(r=>r.i!==me&&r.palace===self.palace)
  const note=nearby.length?'同住的还有'+nearby.map(r=>r.name).join('、')+'。':'目前这座宫里只有你一位妃嫔。'
  const mark=self.senior<4.35?'太后那边再没捎话来。':self.senior<6.26?'太后让人按惯例送来两匹宫绸。':'太后还记得你，特意赏了你一把白玉梳。'
  record(d,mark)
  record(d,'你受封'+self.rank+'，住进了'+(self.alone?self.place.split(' · ')[0]:self.place.replace(' · ',''))+'。'+note)
  d.base=d.people[me].gains.slice(6)
  startBirthdays(h,d)
  d.chronicle=openYears(h,d)
  return d
}

// Rank-specific etiquette is paid only when voluntarily choosing a gift or
// tea gathering. Junior stipends are protected; everyone sees the same price.
export function giftPrice(r){return Math.max(1,Math.round((6+Math.max(0,r.level-4))*r.e.purchaseRate))}
export function teaPrice(r){return 8+Math.max(0,r.level-4)*2}
function improve(r,state,idx,n){
  const current=fineOf(r.p,state.gains)[idx]
  const add=Math.min(n,999-current)
  state.gains[idx]+=add
  return add
}
// Three focused sessions per xun for a full year average 198 points below 650.
function rehearse(r,state,idx){
  const prior=state.practice[idx-6]++
  const value=fineOf(r.p,state.gains)[idx]
  const pace=[2.5,2,1][prior]??.2
  const chance=pace*(value>=850?.4:value>=650?.7:1)*r.e.practiceRate
  return improve(r,state,idx,Math.floor(chance+Math.random()))
}
function pay(state,action){
  if(state.energy<costs[action])throw Error('有些乏了，先歇一歇吧。')
  state.energy-=costs[action]
  state.last=action
  state.at=action===6?0:HOME
}
function pastime(d,r,action){
  const state=d.people[r.i]
  if(action===5 && state.doctor)throw Error('这一旬已经请过太医。')
  pay(state,action)
  if(action<4){
    const idx=action+6,value=fineOf(r.p,state.gains)[idx]
    const add=rehearse(r,state,idx)
    return pick(sayings[action])+'　'+attributes[idx]+(value===999?'已至上限':add?' +'+add:'暂无进益')
  }
  const old=state.energy
  if(action===4){
    state.energy=Math.min(100,old+Math.round(32*r.e.restRate))
    return (old===100?'你闭目养神，听了一会儿檐铃。':'撂下帘子小睡了一觉。')+'　精力 +'+(state.energy-old)
  }
  if(action===5){
    state.doctor=true
    state.energy=Math.min(100,old+10)
    const v=fineOf(r.p,state.gains)[0]
    const desc=v<400?'脉象略虚，要按时用膳。':old<40?'近来劳神，早些歇下吧。':'身体没什么大碍，照常生活就好。'
    return '太医收了脉枕。「'+desc+'」　体质 '+v+'，精力 +'+(state.energy-old)+(state.maternal?'；本旬已安排调养，下旬额外恢复体质。':'')
  }
  const plus=improve(r,state,0,roll(6)===0?1:0)
  return pick(strolls)+(plus?'　体质 +1':'')
}

// A social action pays for the trip or the letter, even on a failed call.
// The ensuing conversation belongs to that action. Arrival is persistent.
function approach(d,from,to,invite){
  const a=d.people[from.i],b=d.people[to.i],value=d.links[from.i][to.i]
  if(usedCall(a,to.i,invite))throw Error(callUsed(invite))
  const cost=callCost(invite)
  if(a.energy<cost)throw Error('有些乏了，先歇一歇吧。')
  a.energy-=cost
  spendCall(a,to.i,invite);a.last=7;a.at=invite?HOME:VISITING
  if(b.at!==HOME)return 'out'
  // Invitation requires a trip, so an acquaintance more often accepts a call at home.
  const base=invite?40:77
  const tendency=[-6,1,2,10,0][to.nature]
  const odds=clamp(base+value*(value<0?1.35:.86)+tendency+rankWeight(a,b,value,invite)+
    (from.palace===to.palace?6:0)+(from.p.town===to.p.town?5:0)-
    (b.energy<25?25:0)-(d.ap===1?13:0),3,98)
  if(b.energy<(invite?8:3)||roll(100)>=odds)return 'no'
  b.at=invite?VISITING:HOME;b.energy-=invite?4:1
  return 'met'
}
const teaLines=['茶留半盏，果然比头一道香。','这茶倒好，下次换我做东。','说好了，下次还要一道来。','带了几块栗糕，你也尝尝。','光有茶哪够，下次我带把琴来。']
const reproach=['我记住了。劳烦诸位也记得今天这番话。','当着这么多人说这话，可别后悔。','有凭有据，咱们就到御前说去！','我竟不知，你会叫我这样难堪。','你拿我立威，也得瞧瞧时候。']
function socialize(d,from,to,n,seed=0,me=-1){
  const i=from.i,j=to.i,s=d.people[i],t=d.people[j],old=d.links[i][j]
  const price=n===1?giftPrice({...from,level:s.office}):n===5?teaPrice({...from,level:s.office}):0
  if(s.silver<price)throw Error('手头的银两不够。')
  if(n===4&&old>=0)throw Error('彼此并无嫌隙。')
  const type=to.nature
  let delta=0,side=''
  if(price){s.silver-=price;side='　银两 −'+price}
  if(n===0)delta=old<0?roll(3)-1:roll(100)<(type===3?80:65)?1:0
  if(n===1)delta=old>=70?roll(2):1+roll(2)+(type===4?1:0)
  if(n===2){
    const art=6+roll(4)
    const gain=improve(from,s,art,roll(3)===0?1:0)
    improve(to,t,art,roll(3)===0?1:0)
    side=gain?'　'+attributes[art]+' +1':''
    delta=roll(2)+([0,1].includes(type)?1:0)
  }
  if(n===3)delta=-2-roll(3)-(type===2?1:0)
  if(n===4)delta=Math.min(-old,1+roll(3))
  if(n===5)delta=old<0?1+roll(3):old>=75?1+roll(3):old>=45?3+roll(4):5+roll(5)
  if(n===6){
    if(!canPlot(d,i,'minor'))throw Error('本月风声已紧，不适合再当众责难。')
    usePlot(d,i,'minor')
    delta=-14-roll(10)-(type===2?2:0)
    const drop=prestige(d,i,-rebukeCost(s,t),'当众失仪')
    if(drop)side+='　威望 '+bruise(drop)
  }
  // An apology from a superior matters. A formal gift to a senior
  // earns little affection until the two know each other.
  if(n===4&&s.office>t.office)delta=Math.min(-old,delta+1)
  if(n===3&&s.office<t.office)delta-=2
  if(n===1&&s.office<t.office&&old<10)delta=Math.max(1,delta-1)
  if(delta>0)delta=Math.floor(delta*from.e.visitRate+Math.random())
  const m=[0,2,5].includes(n)&&i===me?recallVisit(t,d.turn,old):null
  if(m){delta+=m.bonus;side+='　'+m.line}
  const actual=change(d,i,j,delta)
  const quote=n===5?teaLines[type]:n===6?reproach[type]:response(type,old,kinds[n],{turn:d.turn,person:j,seed})
  return {delta:actual,side,quote:audienceResult(s,t,type,n,old,quote)}
}
const others=(rows,i)=>rows.filter(r=>r.i!==i)
function partner(h,d,i,busy){
  const p=d.people[i],pool=[]
  for(const r of others(h.rows,i)){
    if(busy.has(r.i)||d.people[r.i].dead||confined(d,r.i))continue
    if(usedCall(p,r.i,false)&&(r.i===h.me||usedCall(p,r.i,true)))continue
    const val=d.links[i][r.i]
    let weight=2+Math.ceil(faithOf(p.past,r.i)/3)+(h.rows[i].palace===r.palace?2:0)+(h.rows[i].p.town===r.p.town?1:0)+Math.floor(Math.abs(val)/25)
    if(p.past.aim?.kind==='friend'&&p.past.aim.peer===r.i)weight+=12
    if(r.i===h.me&&val>=15&&availableMemory(p,d.turn,val))weight+=3
    while(weight-->0)pool.push(r)
  }
  return pick(pool)
}
const rumorLines=[
  (a,b,invite)=>a+(invite?'请了':'去找')+b+(invite?'来':'')+'说话，茶都续了两回。',
  (a,b)=>a+'给'+b+'送了盒点心。',
  (a,b)=>a+'和'+b+'在一处切磋才艺。',
  (a,b)=>a+'同'+b+'拌了几句嘴，隔着院墙都听见到。',
  (a,b,invite)=>invite?a+'把'+b+'请到宫里，当面赔了礼。':a+'亲自上门，向'+b+'赔了礼。',
  (a,b)=>a+'和'+b+'一道赴了茶会。',
  (a,b)=>a+'当众数落了'+b+'，惹得满院子的人都不敢出声。'
]
function npcAction(h,d,r,busy){
  const {rows,me}=h,i=r.i,s=d.people[i],nature=r.nature
  if(npcRespondToPeril(h,d,i))return
  if(s.maternal?.remaining>0&&!s.doctor&&roll(3)!==0){pastime(d,r,5);return}
  if(s.maternal?.remaining>0&&s.energy<75){pastime(d,r,4);return}
  if(s.energy<16 || s.energy<45&&roll(4)===0){pastime(d,r,4);return}
  if(s.serviceBook?.voice?.retired>=0){
    if(!npcInquiry(h,d,r,record)&&!npcParent(h,d,r,record)&&!npcService(h,d,i))pastime(d,r,s.energy<32?4:roll(4))
    return
  }
  const aim=intention(h,d,r)
  if(npcInquiry(h,d,r,record)||npcRecommend(h,d,r,aim))return
  if(aim==='guard'&&npcService(h,d,i))return
  if(aim==='office'&&npcTask(h,d,r,true))return
  if(aim==='family'&&npcPetition(h,d,r))return
  if(aim==='child'&&npcParent(h,d,r,record))return
  if(npcFestival(h,d,r)||npcCounsel(h,d,r)||aim!=='family'&&npcPetition(h,d,r)||
    aim!=='child'&&npcParent(h,d,r,record)||aim!=='office'&&npcTask(h,d,r)||
    (aim==='favor'||roll(4)===0)&&npcMail(h,d,r,record)||
    aim!=='guard'&&npcService(h,d,i)||npcMaid(h,d,i))return
  if(roll(100)<[17,26,24,30,25][nature]+(aim==='friend'?15:0)){
    const peer=partner(h,d,i,busy)
    if(peer){
      const j=peer.i,invite=j!==me&&(usedCall(s,j,false)||!usedCall(s,j,true)&&roll(3)===0)
      const phase=approach(d,r,peer,invite)
      if(phase!=='met')return
      busy.add(j)
      const val=d.links[i][j]
      if(j===me){
        d.met=true;s.acquainted=true
        const id=eventFor('door',h,d,i)
        if(id>=0)d.event={id,peer:i}
        else{
          // An ordinary call can pass without another forced choice. It
          // still costs the visitor her journey and occupies this hour.
          s.at=HOME
          if(val>=30){
            const m=recallVisit(s,d.turn,val),gain=m?change(d,i,j,m.bonus):0
            record(d,r.name+'过来坐了片刻，见你正忙，替你续了一盏茶才走。'+(m?m.line+(gain?' 情谊 '+bruise(gain)+'。':''):''),1)
          }
        }
        return
      }
      const tension=val<0?21:val>=30?2:[7,11,16,4,14][nature]
      const n=roll(100)<tension?(val<-10&&roll(8)===0&&canPlot(d,i,'minor')?6:3):val<0&&roll(2)===0?4:
        s.silver>=teaPrice({...r,level:s.office})&&val>=10&&roll(12)===0?5:s.silver>=giftPrice({...r,level:s.office})&&roll(6)===0?1:roll(2)?0:2

      socialize(d,r,peer,n,h.seed,h.me)
      if(!d.rumor&&(n>=5||n===3||roll(3)===0)){
        d.rumor=true
        record(d,'听说'+rumorLines[n](r.name,peer.name,invite),2)
      }
      return
    }
  }
  const choice=roll(10)
  if(choice<2||aim==='favor'&&choice<=4){
    const place=aim==='favor'?pick([0,1,3,7]):roll(places.length),opt=pick(places[place].actions)
    if(s.silver+(opt.effect.silver||0)>=0){
      pay(s,6);s.at=place
      const repeat=s.walksBook.today.includes(place)
      s.walksBook.today.push(place)
      applyEffect(h,d,r,walkEffect(opt.effect,repeat))
      if(place===7&&!repeat&&opt===places[7].actions[0])attendMother(h,d,r)
      if(!repeat&&!tryGarden(h,d,i,place,record)&&roll(100)<35){
        const id=drawStory(places,s,place,d.turn),choices=places[place].events[id].options
        const utility=o=>(o.elder||0)*(r.regard<50?8:2)+(o.prestige||0)*3+
          (o.energy||0)*(s.energy<40?1:.1)+(o.stat===r.entry.moves[1]+6?2:0)+Math.random()*4
        const n=choices.map((o,n)=>({n,value:utility(o.effect)})).sort((a,b)=>b.value-a.value)[0].n
        rememberStory(places,s,place,id,n,d.turn)
        applyEffect(h,d,r,choices[n].effect)
      }
      return
    }
  }
  const train=initiative(h,r)>.81&&choice>=4
  const arts=train?fineOf(r.p,s.gains).slice(6):null
  const activity=choice===2&&!s.doctor?5:train?arts.indexOf(Math.min(...arts)):choice<6?r.entry.moves[1]:roll(4)
  pastime(d,r,activity)
}
function step(h,d,allowDoor=true,companion=-1){
  const busy=new Set([companion])
  if(confined(d,h.me)||!allowDoor||d.met||d.event||d.at!==HOME||d.trip||d.story)busy.add(h.me)
  if(d.ap===1){
    d.planner=duskActor(h,d,busy)
    for(const actor of d.planner)busy.add(actor)
  }
  const crowd=others(h.rows,h.me).filter(r=>!d.people[r.i].dead)
  while(crowd.length){
    const r=crowd.splice(roll(crowd.length),1)[0]
    if(!busy.has(r.i)){
      if(confined(d,r.i)){
        if(!npcRespondToPeril(h,d,r.i)&&!npcParent(h,d,r,record)&&!npcService(h,d,r.i)&&!npcMaid(h,d,r.i))pastime(d,r,d.people[r.i].energy<20?4:roll(4))
      }
      else npcAction(h,d,r,busy)
    }
    busy.add(r.i)
  }
  d.ap--
}
function nextTurn(h,d){
  birthdayEnd(h,d)
  d.night=null
  d.turn++
  clearExpiredPeril(d)
  const first=d.turn%3===0
  if(first)d.schemeMonth=initialMonth(h,d.turn)
  d.ap=points;d.met=false;d.rumor=false
  d.at=HOME;d.news=''
  for(const r of h.rows){
    const s=d.people[r.i]
    if(s.dead){s.visitsMonth=0;delete s.maternal;continue}
    if(s.banUntil===d.turn&&d.staff.homes[r.i].cold!==d.turn)record(d,r.name+'解了禁足，已可照常走动。',3)
    const recovering=s.maternal?.remaining||0
    const kind=s.maternal?.kind
    const recovered=maternalMorning(d,r)
    if(r.i!==h.me&&recovering&&!s.maternal)publicDeed(d,r.i,r.name+(kind==='birth'?'产后':'小产后')+'调养期结束，'+(recovering>recovered?'身子仍需慢慢将养。':'身子已经恢复。'))
    if(r.i===h.me&&recovering){
      if(recovered)record(d,'将养了一旬，体质 +'+recovered+'。',1)
      if(!s.maternal)record(d,'调养期结束。'+(recovering>recovered?'仍有 '+(recovering-recovered)+' 点体质尚未恢复，往后可以继续锻炼、调养。':'体质已经恢复到生产或小产前的水平。'),1)
    }
    s.energy=Math.min(100,s.energy+22+r.e.nightEnergy)
    s.walksBook.today=[];s.doctor=false;s.seen=[];s.callKinds=[];s.practice=[0,0,0,0]
    if(first)s.visitsMonth=0
    s.at=confined(d,r.i)||r.i===h.me||roll(6)!==0?HOME:roll(places.length)
    if(first){
      s.silver=Math.min(20000000,s.silver+stipend(r))
      // Attention fades differently from a formal bond. Ordinary ritual
      // gifts cannot leave the whole court at maximum favour for decades.
      const reg=s.elder+r.initialRegard
      if(reg>48&&d.turn-s.serviceBook.voice.tea>9&&d.turn%9===0){
        const fade=reg>84?3:reg>66?2:1
        s.elder-=fade
        if(r.i===h.me)record(d,'长宁宫久未叙话，太后好感 −'+fade+'。',4)
      }
      if(s.affection>180&&s.lastVisit<d.turn-6&&d.beloved!==r.i){
        const loss=Math.floor(s.affection/126)+Math.ceil(Math.max(0,s.affection-550)/105)
        const delta=moveHeart(h,d,r.i,-loss,'fade','已经许多旬未相见，感情自然淡去。')
        if(r.i===h.me&&delta)record(d,'许久没有相见，御前的问候淡了些。皇帝好感 '+bruise(delta)+'。',4)
      }
    }
  }
  const grant=first?'本月例银已送到，得 '+stipend(h.rows[h.me])+' 两。':''
  const t=calendar(d.turn)
  if(t.month===1&&first){
    const curr=d.people[h.me].gains.slice(6)
    const arts=curr.map((g,i)=>g-d.base[i])
    const best=arts.indexOf(Math.max(...arts))
    const friends=d.links[h.me].filter((x,i)=>x>=30&&!d.people[i].dead).length
    const text=yearSummary(h,d)||((arts[best]>0?'这一年，'+attributes[best+6]+'进益最多，长了 '+arts[best]+' 点。':'这一年，四艺未见进益。')+
      (friends?'宫中相交的朋友已有 '+friends+' 人。':''))
    d.years.unshift({turn:d.turn-1,text,kind:0})
    d.years.length=Math.min(100,d.years.length)
    d.base=curr
  }
  if(grant)record(d,grant)
  intake(h,d,newResident,seedFriend)
  staffMorning(h,d)
  royalMorning(h,d,record)
  nurseryMorning(h,d,record)
  ministryMorning(h,d)
  weddingMorning(h,d)
  successionMorning(h,d)
  caseMorning(h,d,record)
  reviewRanks(h,d)
  yearMorning(h,d)
  festivalMorning(h,d)
  birthdayMorning(h,d)
  return t.stamp+'　'+(grant||'辰时')
}
function applyEffect(h,d,r,fx={}){
  const s=d.people[r.i],notes=[]
  if(fx.silver){
    if(s.silver+fx.silver<0)throw Error('没有足够的银两。')
    s.silver+=fx.silver;notes.push('银两 '+bruise(fx.silver))
  }
  if(fx.energy){
    const old=s.energy
    s.energy=clamp(old+fx.energy,0,100)
    if(old!==s.energy)notes.push('精力 '+bruise(s.energy-old))
  }
  if(fx.stat!=null){
    const a=fx.stat
    const add=a>=6?rehearse(r,s,a):improve(r,s,a,roll(100)<(a===0||a===2?24:10)?1:0)
    if(add)notes.push(attributes[a]+' +'+add)
  }
  if(fx.elder){
    const prior=s.elder||0
    const next=clamp(prior+fx.elder,-r.initialRegard,100-r.initialRegard)
    if(next!==(s.elder||0))notes.push('太后好感 '+bruise(next-(s.elder||0)))
    s.elder=next
    const delta=prestige(d,r.i,2*(next-prior),fx.elder>0?'侍奉太后':'失欢于太后')
    if(delta)notes.push('威望 '+bruise(delta))
  }
  if(fx.prestige){
    const delta=prestige(d,r.i,fx.prestige,fx.prestige>0?'宫中行善':'处置失当')
    if(delta)notes.push('威望 '+bruise(delta))
  }
  return notes.length?'　'+notes.join('，'):''
}
function walkEffect(fx,repeat){
  if(!repeat)return fx
  // A second tour costs the usual energy but generates no more free resources.
  return {energy:Math.min(0,fx.energy||0),silver:Math.min(0,fx.silver||0)}
}
function excursion(h,d,r,n){
  const place=places[d.at],opt=place?.actions[n],s=d.people[h.me]
  if(!opt)throw Error('这里没有这项活动。')
  if(s.energy<activityCost)throw Error('精力不足，回去歇一歇吧。')
  s.energy-=activityCost;s.last=6;s.at=d.at
  const initial=s.energy+activityCost
  const repeat=s.walksBook.today.includes(d.at),fx=walkEffect(opt.effect,repeat)
  s.walksBook.today.push(d.at)
  const extras=applyEffect(h,d,r,{...fx,energy:0})+(d.at===7&&!n&&!repeat?attendMother(h,d,r):'')
  s.energy=clamp(s.energy+(fx.energy||0),0,100)
  d.news=(repeat?'这一旬已经来过这里了，你稍坐了一会儿便回去了。':opt.line)+extras+(initial!==s.energy?'　精力 '+bruise(s.energy-initial):'')
  record(d,place.name+' · '+opt.label+'　'+d.news)
  if(repeat){step(h,d,false);return}
  if(tryGarden(h,d,h.me,d.at,record)){step(h,d,false);return}
  const company=others(h.rows,h.me).filter(a=>!d.people[a.i].dead&&!confined(d,a.i)&&d.people[a.i].at===d.at)
  let peer=-1
  if(company.length&&d.at===0&&roll(2)===0){
    peer=pick(company).i
    d.people[peer].acquainted=true
    const id=eventFor('garden',h,d,peer)
    if(id>=0)d.event={peer,id}
    else if(roll(100)<35)d.story={id:drawStory(places,s,d.at,d.turn)}
    d.met=true
  }else if(roll(100)<35){
    d.story={id:drawStory(places,s,d.at,d.turn)}
  }
  step(h,d,false,peer)
}
function receive(h,d,r,j,invite){
  const peer=h.rows[j]
  if(!peer||j===r.i||d.people[j].dead)throw Error('该人不在宫中。')
  if(confined(d,r.i)||confined(d,j))throw Error('禁足期间不便往来。')
  const spot=d.people[j].at,phase=approach(d,r,peer,invite)
  if(phase==='met')d.people[j].acquainted=true
  d.trip={peer:j,invite,phase,spot,quote:'',result:''}
  if(invite)d.at=HOME
  d.met=true
  const reason=phase==='out'?'，她出门了。':phase==='no'?'，她婉拒了。':invite?'，她如约而来。':'，她请你进门。'
  record(d,(invite?'下帖相邀':'登门拜访')+peer.name+reason,1)
  step(h,d,false,phase==='met'?j:-1)
}
function exchange(h,d,r,n){
  const tr=d.trip,peer=h.rows[tr.peer]
  if(!calls[n]||tr.phase!=='met')throw Error('请先与她见面。')
  const out=socialize(d,r,peer,n,h.seed,h.me)
  const action=(titles(d.people[r.i],d.people[peer.i])||calls)[n]
  tr.result=peer.name+' · '+action+'　情谊 '+bruise(out.delta)+out.side
  tr.quote=out.quote
  tr.phase='done'
  record(d,tr.result+'。「'+tr.quote+'」',1)
}
// A fifth action can also trigger a second choice before nightfall.
function report(d,text){
  d.news=!d.ap&&d.news?(d.news+'\n'+text).slice(-600):text
}
// Repeated routine actions keep the real action budget and use the regular
// game engine. No decisions are auto-answered; the first interruption yields.
function batchBlock(d,me){
  return d.people[me].dead||d.chronicle?.closed>=0||!atDesk(d)||awaiting(d)||staffStage(d)||festivalStage(d)||
    d.royal||d.nursery||d.event||d.story||d.trip||d.affair||d.night||d.scheme||
    dangerActive(d,me)&&d.people[me].wardUntil<=d.turn
}
export function routineBatch(c,code){
  const slot=Math.floor(code/4),count=code%4
  if(!Number.isInteger(code)||slot<0||slot>4||count<2||count>3)throw Error('请选择两次或三次日常行动。')
  const h=household(c),i=h.me,day=c.life.turn
  if(batchBlock(c.life,i)||!c.life.ap)throw Error('先处理眼前的事情，再安排连续日常。')
  const before=fineOf(h.rows[i].p,c.life.people[i].gains)
  const energy=c.life.people[i].energy
  let completed=0
  for(let n=0;n<count;n++){
    const d=c.life,p=d.people[i]
    if(d.turn!==day||!d.ap||batchBlock(d,i)||p.energy<costs[slot]||
      slot===4&&p.energy>=100||slot<4&&fineOf(h.rows[i].p,p.gains)[slot+6]>=999)break
    act(c,'do',slot);completed++
  }
  if(!completed)throw Error(slot===4?'精力已经充沛。':'精力不足或才艺已满。')
  const p=c.life.people[i],after=fineOf(h.rows[i].p,p.gains),change=slot<4?'，'+attributes[slot+6]+' '+bruise(after[slot+6]-before[slot+6]):''
  const message='完成 '+completed+' / '+count+' 次日常行动'+change+'，精力 '+bruise(p.energy-energy)+'。'+(completed<count?'遇到新的事务或达到上限，已停止。':'')
  return {message,completed}
}
// Travel between scenes is free. Only an activity or a call advances the clock.
export function act(c,action,n){
  if(action==='routineBatch')return routineBatch(c,n)
  const h=household(c),{rows,me}=h,r=rows[me]
  const d=JSON.parse(JSON.stringify(c.life))
  const info={},staff=staffStage(d)
  if(d.chronicle?.closed>=0){
    if(action!=='unseal')throw Error('此卷已收笔，请先选择续写。')
    d.chronicle.closed=-1
    c.life=d
    return {message:'重新展卷，仍从这一天写起。'}
  }
  if(action==='heirSeason')return quietSeason(c)
  if(['skipSeason','writePage','sealYears'].includes(action)){
    if(!atDesk(d)||d.people[me].dead||awaiting(d)||staff||festivalStage(d))throw Error('请先回寝宫处理眼前的事。')
    if(action==='skipSeason')return quietSeason(c,true)
    if(action==='sealYears'){
      if(!canFinish(d,me)||![0,1,2].includes(n))throw Error('未到收笔之时。')
      d.chronicle.closed=n
      c.life=d
      return {}
    }
  }
  if(awaiting(d)&&!d.people[me].dead){
    accept(h,d,action,n)
  }else if(staff||!festivalStage(d)&&action.startsWith('retinue')){
    if(staff&&staff!=='desk')info.message=staffSceneAction(h,d,staff,action,n)
    else{
      if(!atDesk(d)||d.people[me].dead||!d.staff.chosen)throw Error('请先回寝宫。')
      const line=workAtHome(h,d,action,n)
      if(line){
        step(h,d,false)
        if(!d.ap){
          d.news=line
          d.staff.page=-1
          d.staff.answer=''
        }
      }
    }
  }else if(festivalStage(d)){
    info.message=attendFeast(h,d,action,n)
  }else if(action==='feastSign'||action==='feastPrep'){
    deskAction(h,d,action,n)
    step(h,d,false)
  }else if(action==='birthdayInvite'||action==='birthdayRespond'||action==='birthdaySet'){
    if(!atDesk(d)||d.people[me].dead)throw Error('请先回寝宫。')
    Object.assign(info,birthdayAct(h,d,action,n))
  }else if(action==='writePage'){
    info.message=decide(h,d,n)
    step(h,d,false)
    if(!d.ap)d.news=info.message
  }else if(action==='yearAnswer'&&atDesk(d)){
    info.message=writeBack(h,d,me,n)
  }else if(action==='courtMove'){
    if(!atDesk(d)&&!(d.at===COURT&&d.ap&&!d.night&&!d.story&&!d.trip&&!d.event&&!d.royal&&!d.nursery&&!d.affair&&!d.scheme))
      throw Error('请先回寝宫，或到宣政殿廊下。')
    info.message=petition(h,d,me,n?.i,n?.n)
    step(h,d,false)
    if(!d.ap)d.news=info.message
  }else if((action==='rankPlea'||action==='rankShare')&&atDesk(d)&&!d.people[me].dead){
    info.message=action==='rankShare'?turnFavor(h,d,r,n):petitionSeat(h,d,r,n)
    step(h,d,false)
    if(!d.ap)d.news=info.message
  }else if(action==='rankDuty'&&atDesk(d)&&!d.people[me].dead){
    info.message=task(h,d,r,n)
    step(h,d,false)
    if(!d.ap)d.news=info.message
  }else if(d.nursery||action==='heirOpen'&&!d.royal&&!d.scheme&&!d.affair&&!d.night&&!d.trip&&!d.event&&!d.story){
    if(nurseryAct(h,d,action,n,record))step(h,d,false)
  }else if(d.royal||action==='royalOpen'&&!d.scheme&&!d.affair&&!d.night&&!d.trip&&!d.event&&!d.story){
    if(royalAct(h,d,action,n,record))step(h,d,false)
    if(action==='royalClose')promptChild(h,d)
  }else if(d.affair||d.scheme||(!d.night&&!d.trip&&!d.event&&!d.story&&action.startsWith('scheme'))){
    const result=schemeAction(h,d,action,n,record)
    if(confined(d,me))d.at=d.people[me].at=HOME
    if(result.paid)step(h,d,false)
    info.message=result.message
  }else if(d.people[me].dead)throw Error('此生已经落幕。')
  else if(d.night){
    if(action==='rise'&&canRise(h,d))info.message=nextTurn(h,d)
    else continueNight(h,d,action,n,record)
  }else if(d.event){
    if(action!=='resolve')throw Error('眼前的事还没了结。')
    const {id,peer}=d.event,choice=encounters[id].options[n]
    if(!choice)throw Error('请重新选择。')
    if(encounters[id].when==='door')d.people[peer].at=HOME
    d.encounterLog=(d.encounterLog||[]).filter(([key,t])=>key!==id&&d.turn-t<36)
    d.encounterLog.push([id,d.turn])
    const delta=change(d,me,peer,ordinaryImpact(choice.delta))
    info.message=choice.after+'　与'+rows[peer].name+'情谊 '+bruise(delta)
    record(d,info.message,1);d.event=null;report(d,info.message)
  }else if(d.story){
    if(action!=='story')throw Error('先把眼前的事办完吧。')
    const place=places[d.at],choice=place.events[d.story.id].options[n]
    if(!choice)throw Error('请重新选择。')
    rememberStory(places,d.people[me],d.at,d.story.id,n,d.turn)
    const line=choice.line+applyEffect(h,d,r,choice.effect)
    report(d,line)
    record(d,place.name+' · '+choice.label+'　'+line)
    d.story=null
  }else if(d.trip){
    const tr=d.trip
    if(action==='dismiss'||action==='switchCall'){
      const switching=action==='switchCall'
      if(switching){
        if(!d.ap||tr.phase==='met'||d.people[tr.peer].dead||confined(d,me)||confined(d,tr.peer))throw Error('此时不便往来。')
        if(usedCall(d.people[me],tr.peer,!tr.invite))throw Error(callUsed(!tr.invite))
      }
      if(tr.phase==='met')record(d,'与'+rows[tr.peer].name+'略一寒暄，'+(tr.invite?'便起身送客。':'便告辞了。'),1)
      // Withdrawing before the messenger leaves must not move either party.
      if(tr.phase!=='gate'){
        d.at=HOME;d.people[me].at=HOME;d.news=''
        if(tr.invite&&(tr.phase==='met'||tr.phase==='done'))d.people[tr.peer].at=HOME
      }
      d.trip=switching?{peer:tr.peer,invite:!tr.invite,phase:'gate',spot:HOME,quote:'',result:''}:null
    }else if(action==='knock'&&tr.phase==='gate'&&d.ap>0){
      receive(h,d,r,tr.peer,tr.invite)
    }else if(action==='storyVisit')decideVisit(h,d,n,change,prestige,record)
    else if(action==='talk')exchange(h,d,r,n)
    else throw Error('此时不能这样做。')
  }else if(action==='go'){
    if(n!==HOME&&confined(d,me))throw Error('禁足期间不便出门。')
    if(!int(n,HILL,COURT))throw Error('去处不明。')
    d.at=n;d.news=''
    d.people[me].at=n<0?HOME:n
  }else if(action==='call'){
    const j=n.peer
    if(confined(d,me)||d.people[j]?.banUntil>d.turn)throw Error('禁足期间不便往来。')
    if(!rows[j]||d.people[j].dead||j===me)throw Error('此人不在宫中。')
    d.trip={peer:j,invite:!!n.invite,phase:'gate',spot:HOME,quote:'',result:''}
  }else if(action==='observe'){
    if(d.at!==COURT||d.ap!==points)throw Error('宣政殿已散朝，下一旬辰时再来吧。')
    d.court.heard=d.turn
    const today=audience(h,d)
    d.news=today.text+(today.hint?'　'+today.hint:'')
    record(d,'宣政殿 · '+d.news,2)
    step(h,d,false)
  }else if(action==='next'){
    d.news=''
    while(d.ap>0)step(h,d,false)
  }else{
    if(d.ap<=0)throw Error('本旬的行动已用完，请入夜。')
    if(action==='explore')excursion(h,d,r,n)
    else if(action==='do'&&d.at===HOME&&Number.isInteger(n)&&n>=0&&n<6){
      info.message=pastime(d,r,n)
      record(d,info.message)
      step(h,d)
      d.news=d.event||!d.ap?info.message:''
    }else throw Error('请到相应的地方再行动。')
  }
  if(!d.ap&&!d.nursery&&!d.royal&&!d.trip&&!d.story&&!d.event&&!d.night&&!d.affair&&!d.people[me].dead){
    // Resolve a reserved action only once. Use current ranks after the hearing.
    while(d.planner.length&&!d.affair&&!d.people[me].dead){
      duskPlot(household({...c,life:d}),d,record)
      d.planner=d.people[me].dead?[]:d.planner.filter(i=>!d.people[i].dead)
    }
    if(!d.affair&&!d.people[me].dead)beginNight(household({...c,life:d}),d,record)
    info.message=''
  }
  closePending(h,d)
  if(d.children.length)mendHousehold(h,d,record)
  if(d.night)pregnancyNews(h,d,record)
  syncFamily(d)
  if(action==='birthdaySet')c.birthday=n
  takeNotes(h,c.life,d)
  c.life=d
  return info
}

// Skip uneventful nights only. Every action is resolved on an isolated copy
// and the existing choice screens always have priority over further travel.
function holdSeason(d){
  if(dangerActive(d,d.staff.owner))return '本宫收到危险警讯，请先查看宫斗·自保，逐旬留意事态。'
  if(d.people.some(p=>!p.dead&&d.turn<p.serviceBook.petition+3&&p.serviceBook.ruling?.n===1&&p.serviceBook.ruling.j===d.staff.owner&&p.serviceBook.ruling.consent===0))
    return '有一件宫务托付等你回话，请先到宫务册查收。'
  const text=casePause(d)
  if(text)return text
  const b=d.people[d.staff.owner].serviceBook
  const elapsed=d.turn-b.notice
  if(b.notice>=0&&elapsed>=0&&elapsed<9){
    if(elapsed===6)return '今天是复议前最后能等到回报的日子，请先查看宫务。'
    return '还有 '+(9-elapsed)+' 旬复议。请先查看宫务，或逐旬入夜。'
  }
  return ''
}
function quietSeason(c,home=false){
  if(!home&&(c.life.nursery?.page!=='list'||!c.life.ap))throw Error('请先回到皇嗣名册。')
  const game={...c,life:{...c.life,nursery:null}}
  const hold=holdSeason(c.life)
  if(hold){c.life=game.life;return {message:hold}}
  const letterDue=d=>d.people[d.staff.owner].past?.letter?.choice===-1
  if(hasBirthday(c.life)||letterDue(c.life)){
    c.life=game.life
    return {message:hasBirthday(c.life)?'这一旬有生日邀请还没回复，请先查看生辰簿。':'寝宫里还有一封来信没回复。'}
  }
  if(c.life.children.some(k=>offerOpen(c.life,k)))return {message:'还有托养之请未答，答应或委婉拒绝后再静度。'}
  const start=game.life.turn
  while(game.life.turn-start<9){
    act(game,'next')
    const d=game.life
    if(holdSeason(d)||!['alone','away'].includes(d.night?.stage)||d.news.includes('暗市'))break
    act(game,'rise')
    const pause=holdSeason(game.life)||(game.life.chronicle&&game.life.turn===dueAt(game.life.chronicle)?'流年册有了新页，请回寝宫翻看。':'')
    if(pause){
      c.life=game.life
      return {message:'过了 '+(c.life.turn-start)+' 旬。'+pause}
    }
    if(hasBirthday(game.life)||letterDue(game.life)||festivalStage(game.life)||staffStage(game.life)||game.life.royal||game.life.nursery||game.life.writs.length||game.life.important[0]?.turn>=d.turn||game.life.children.some(k=>offerOpen(game.life,k)))break
  }
  c.life=game.life
  if(!home&&!c.life.people[c.life.staff.owner].dead&&!hasBirthday(c.life)&&!letterDue(c.life)&&!festivalStage(c.life)&&!staffStage(c.life)&&!c.life.night&&!c.life.affair&&!c.life.nursery&&!c.life.royal&&!c.life.writs.length&&c.life.ap)act(c,'heirOpen')
  return {message:'过了 '+(c.life.turn-start)+' 旬。'}
}

const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const vector=(a,n)=>Array.isArray(a)&&a.length===n
const short=x=>typeof x==='string'&&x.length<=600
function invalid(){throw Error('寝宫存档不完整，无法读取。')}
export function restoreGame(raw){
  const c=restoreCharacter(raw)
  if(c.selection?.step!==5){
    if(raw.life!=null)invalid()
    return c
  }
  if(!raw.life && raw.version<4){c.life=begin(c);return c}
  const h=household(c,raw.life),{rows,me}=h,n=rows.length,d=raw.life
  if(!d||![1,2,3,4,5,6,7,8,9,10,11,12].includes(d.v)||!int(d.turn,0,1000000)||!int(d.ap,0,points)||
    !vector(d.ids,n)||!d.ids.every((id,i)=>id===rows[i].index)||
    !vector(d.links,n)||!vector(d.people,n)||!Array.isArray(d.log)||d.log.length>400||
    typeof d.rumor!=='boolean'||typeof d.met!=='boolean')invalid()
  const links=d.links.map((line,i)=>{
    if(!vector(line,n)||line[i]!==0||!line.every((x,j)=>int(x,-100,100)&&d.links[j]?.[i]===x))invalid()
    return line.slice()
  })
  const old=d.v===1,legacy=d.v<3
  const people=d.people.map((p,i)=>{
    if(!p||!int(p.energy,0,100)||!int(p.silver,0,20000000)||!vector(p.gains,10)||
      !p.gains.every((g,k)=>int(g,(k===0||k===1&&d.v>=4)?-999:0,999))||!int(p.last,-1,7)||typeof p.doctor!=='boolean'||
      !Array.isArray(p.seen)||p.seen.length>points||!p.seen.every(x=>int(x,0,n-1)&&x!==i))invalid()
    if(!old&&(!int(p.at,HOME,VISITING)||!vector(p.practice,4)||!p.practice.every(x=>int(x,0,15))||!int(p.elder??0,-100,100)))invalid()
    const favor=legacy?initialFavor(rows[i]):restoreFavor(p,d.turn,d.v)
    const state={...favor,...restoreHeart(p,favor,d),past:restorePast(p.past,i,n,d.turn,d.children?.length??0),walksBook:restoreWalks(p.walksBook,places,d.turn),...restorePlots(p,d.turn,rows[i].level,d.v<4),energy:p.energy,silver:p.silver,gains:p.gains.slice(),...restoreMaternal(p,d.turn),last:p.last,doctor:p.doctor,seen:p.seen.slice(),
      callKinds:readCallKinds(d,h,i,p,invalid),...restoreTale(p,d.turn,invalid),
      at:old?HOME:i!==me&&p.at===COURT?VISITING:p.at,practice:old?[0,0,0,0]:p.practice.slice(),elder:old?0:p.elder||0}
    return {...state,...restoreRank(rows[i],p,d,state)}
  })
  const clean=l=>{
    if(!l||!int(l.turn,0,d.turn)||!short(l.text)||!int(l.kind,0,6))invalid()
    return {turn:l.turn,text:d.v<7?l.text.replace(/荣宠(?=\s*[+−－-]?\d)/g,'威望'):l.text,kind:l.kind,
      ...(l.kind===6&&l.heirs===true?{heirs:true}:{})}
  }
  const e=d.event
  if(e!=null&&(!int(e.peer,0,n-1)||e.peer===me||!int(e.id,0,encounters.length-1)||encounters[e.id].when==='gate'))invalid()
  const at=old?HOME:d.at,t=old?null:d.trip,story=old?null:d.story
  if(!int(at,HILL,COURT)||[t,story,e].filter(x=>x!=null).length>1)invalid()
  if(story!=null&&(!places[at]||!int(story.id,0,places[at].events.length-1)))invalid()
  if(t!=null&&(!int(t.peer,0,n-1)||t.peer===me||typeof t.invite!=='boolean'||!short(t.quote)||
    !short(t.result)||!int(t.spot,HOME,VISITING)||!['gate','out','no','met','done'].includes(t.phase)))invalid()
  if(!old&&(!short(d.news)||!Array.isArray(d.years)||d.years.length>100||
    !vector(d.base,4)||!d.base.every(g=>int(g,0,999))))invalid()
  c.life={v:12,family:h.family,admissions:h.admissions,important:[],writs:[],nursery:null,royal:null,beloved:-1,children:[],scheme:null,affair:null,planner:[],
    schemeMonth:restoreMonth(h,d,d.turn),turn:d.turn,ap:d.ap,ids:d.ids.slice(),rumor:d.rumor,met:d.met,people,links,log:d.log.map(clean),
    event:e?{peer:e.peer,id:e.id}:null,at,news:old?'':d.news,years:old?[]:d.years.map(clean),
    base:old?people[me].gains.slice(6):d.base.slice(),story:story?{id:story.id}:null,
    trip:t?{peer:t.peer,phase:t.phase,invite:t.invite,quote:t.quote,result:t.result,spot:t.spot===COURT?VISITING:t.spot}:null}
  if(d.v>=7){
    if(!Array.isArray(d.important)||d.important.length>100||d.important.some(x=>x?.kind!==6))invalid()
    c.life.important=d.important.map(clean)
  }
  const history=d.encounterLog??[]
  if(!Array.isArray(history)||history.length>encounters.length||
    history.some(a=>!vector(a,2)||!int(a[0],0,encounters.length-1)||encounters[a[0]].when==='gate'||!int(a[1],0,d.turn))||
    new Set(history.map(a=>a[0])).size!==history.length)invalid()
  c.life.encounterLog=history.map(a=>a.slice())
  if(d.echo&&int(d.echo.turn,d.turn-1,d.turn)&&short(d.echo.text))c.life.echo={turn:d.echo.turn,text:d.echo.text}
  restoreWrits(h,c.life,d)
  if(d.v>=4){
    restoreScheme(c.life,d,me)
    if((t||e)&&people[(t||e).peer].dead)invalid()
    if((t||at!==HOME)&&people[me].banUntil>d.turn&&!c.life.affair)invalid()
  }
  if(d.v<5){
    people.forEach((p,i)=>{
      p.acquainted=i!==me&&(Math.abs(links[me][i])>=10||e?.peer===i||
        t?.peer===i&&['met','done'].includes(t.phase))
    })
  }
  restoreRoyal(c.life,d,me,h)
  c.life.night=legacy?null:restoreNight(c.life,d.night,me)
  restoreWeddings(h,c.life,d)
  restoreBook(h,c.life,d)
  c.life.staff=d.v<8?buildStaff(h,c.life,buildService):restoreStaff(h,c.life,d.staff,restoreService)
  restoreCourt(h,c.life,d)
  restorePublicInjuries(h,c.life)
  weddingBranches(h,c.life)
  restoreSuccession(h,c.life,d)
  if(c.life.night&&[d.night.first,d.night.rival,d.night.target].some(i=>i>=0&&(people[i].dead||people[i].banUntil>d.turn)))invalid()
  if(!legacy&&!d.ap&&!t&&!story&&!e&&!d.night&&!c.life.affair&&!c.life.royal&&!c.life.nursery&&!people[me].dead)invalid()
  restoreFestival(h,c.life,d)
  restoreBirthdays(h,c.life,d)
  c.life.chronicle=readYears(h,c.life,d.chronicle)
  if(d.v<12&&raw.birthday==null||d.v===12&&d.pickBirthday===true)c.life.pickBirthday=true
  if(d.v<7)pregnancyNews(household(c),c.life,record)
  if(legacy&&!d.ap&&!t&&!story&&!e)beginNight(household(c),c.life,record)
  return c
}
