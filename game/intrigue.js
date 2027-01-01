import {roll} from './character.js?v=700'
import {fineOf} from './traits.js?v=700'
import {condition} from './lantern.js?v=700'
import {defenses,judge} from './judgment.js?v=700'

// IDs and inventory slots are persistent. Only append new entries.
export const plots=[
  {id:'rumor',label:'散播流言',desc:'坏她名声，疏远几位妃嫔，折损御前印象。',base:67,risk:23,weight:1},
  {id:'slander',label:'当面进谗',desc:'向一人说她的坏话，损她荣宠、太后好感或情谊。',base:60,risk:30,weight:2},
  {id:'divide',label:'挑拨离间',desc:'借一句传错的话，重创两人的情谊。',base:55,risk:31,weight:2},
  {id:'frame',label:'栽赃失仪',desc:'谎报她在礼册上僭越位分，令她罚银、失宠。',base:45,risk:43,weight:3},
  {id:'poison',label:'下毒',desc:'须先采买。出手即消耗一份，失手也可能被查出。',base:52,risk:42,weight:3}
]
export const drugs=[
  {label:'入梦令',desc:'昏沉乏力，精力 −38',price:8,weight:2,adjust:13},
  {label:'碎玉颜',desc:'毁容，容貌永久 −160',price:22,weight:3,adjust:0},
  {label:'落花辞',desc:'滑胎，失去身孕，休养三旬',price:32,weight:4,adjust:-6},
  {label:'长夜尽',desc:'致命，身故后不再入局',price:56,weight:5,adjust:-16}
]
export const scenes=[
  {label:'宫中私会',desc:'少有人旁听，同宫有利。',risk:-7,bonus:[-10,4,9,-6,3],trace:'屏后有人应声，说认得来人。'},
  {label:'照水苑',desc:'人来人往，闲话传得快。',risk:4,bonus:[12,0,4,-4,-3],trace:'桥边的宫人记得那一面。'},
  {label:'殿前茶宴',desc:'两宫在座，礼数更受瞩目。',risk:13,bonus:[6,9,-4,13,-10],trace:'掌事翻出茶宴的座次，指认了当事人。'}
]
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const pct=v=>clamp(Math.round(v),4,94)
const pick=xs=>xs[roll(xs.length)]
const active=(d,i)=>Number.isInteger(i)&&d.people[i]&&!d.people[i].dead
export const confined=(d,i)=>d.people[i].banUntil>d.turn
const liveOthers=(d,i)=>d.people.map((_,j)=>j).filter(j=>j!==i&&active(d,j))
const method=k=>plots.find(p=>p.id===k)
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const mind=(h,d,i)=>fineOf(h.rows[i].p,d.people[i].gains)[4]
const signed=n=>n>0?'+'+n:String(n)
function alter(p,key,delta,min=0,max=100){
  const was=p[key]
  p[key]=clamp(was+delta,min,max)
  return signed(p[key]-was)
}
function bond(d,i,j,delta){
  const n=alter(d.links[i],j,delta,-100)
  d.links[j][i]=d.links[i][j]
  return n
}
export const initialPlots=()=>({
  stock:drugs.map(()=>0),maid:-1,dead:false,demotions:0,offenses:0,wardUntil:0,banUntil:0,recoverUntil:0
})
export function quote(h,d,i,drug,byMaid){
  if(!active(d,i)||!int(drug,0,drugs.length-1))return {price:0,reason:'没有这份药。'}
  const p=d.people[i],e=h.rows[i].e
  const price=Math.round(drugs[drug].price*e.purchaseRate)+(byMaid?Math.max(1,4-Math.floor(e.attendantLoyalty/2)):0)
  const reason=byMaid&&p.maid===d.turn?'本旬已差过宫女。':
    !byMaid&&confined(d,i)?'禁足时只能托宫女去。':
    p.stock[drug]>=9?'此药已存满九份。':p.silver<price?'银两不足。':''
  return {price,reason}
}
function purchase(h,d,i,drug,maid){
  const {price,reason}=quote(h,d,i,drug,maid)
  if(reason)throw Error(reason)
  const p=d.people[i]
  p.silver-=price
  p.stock[drug]++
  if(maid)p.maid=d.turn
  return (maid?'宫女抱回一只小匣。':'你从暗市带回一只小匣。')+drugs[drug].label+' +1，银两 −'+price+'。'
}
export const guardReason=(d,i)=>d.people[i].wardUntil>d.turn?'本宫已有防备。':''
function guard(d,i){
  const reason=guardReason(d,i)
  if(reason)throw Error(reason)
  d.people[i].wardUntil=d.turn+3
  return '你换了值守的人。三旬内对手更难得手，也更容易露出马脚。'
}

// One set of checks, quoted chances and effects for both the player and the court.
export function preview(h,d,s,i=h.me){
  const {target:j,listener:l,kind,scene,drug}=s
  const empty=reason=>({reason,chance:0,exposure:0,hint:''})
  if(!active(d,i)||!active(d,j)||j===i)return empty('暂无可以谋划的对手。')
  const idx=plots.findIndex(x=>x.id===kind),spec=plots[idx],venue=scenes[scene],med=drugs[drug]
  if(!spec||!int(scene,0,scenes.length-1)||!int(drug,0,drugs.length-1))return empty('请重新选定谋划。')
  const listener=kind==='slander'||kind==='divide'
  if(listener&&!(kind==='slander'&&(l===-2||l===-1))&&(!active(d,l)||l===i||l===j))
    return empty('须再有一位在世的妃嫔。')
  const a=d.people[i],b=d.people[j],r=h.rows[i],v=h.rows[j]
  const poison=kind==='poison'
  const reason=confined(d,i)?'禁足期间不能设局。':a.energy<6?'精力不足，先歇息片刻。':
    poison&&!a.stock[drug]?'药匣中没有此药，请先采买。':
    poison&&drug===2&&!condition(d,b).pregnant?'对方没有身孕。':
    poison&&drug===1&&!fineOf(v.p,b.gains)[1]?'她的容貌已降至最低。':''
  const wit=mind(h,d,i)-mind(h,d,j)
  const sheltered=b.wardUntil>d.turn
  const familiar=scene===0&&r.palace===v.palace
  const rank=r.level-v.level
  let trust=0
  if(listener){
    if(l===-2)trust=(a.honor+a.impression-b.honor-b.impression)*.29+[4,-7,1,0,-3,-5][h.emperorId]
    else if(l===-1)trust=(r.regard-v.regard)*.37
    else trust=(d.links[l][i]-d.links[l][j])*.24
  }
  const resilience=poison?(fineOf(v.p,b.gains)[0]-500)/35:0
  const chance=pct(spec.base+venue.bonus[idx]+wit/19+rank*2+clamp(trust,-30,30)+
    (familiar?6:0)+(poison?med.adjust-resilience:0)-(sheltered?27:0)+(b.energy<20?4:0))
  const exposure=pct(spec.risk+venue.risk-wit/27-rank*1.5+Math.min(15,a.offenses*4)+
    (poison?(med.weight-3)*6:0)+(sheltered?21:0))
  const hint=[wit>70?'你心计占优':wit<-70?'她心计更高':'心计相近',
    familiar?'同宫便利':'',sheltered?'她已加强防备':'',poison&&resilience>4?'她体质强健':'',
    listener&&Math.abs(trust)>3?(trust>0?'听者偏向你':'听者更信她'):'',a.offenses?'有旧案在身':''].filter(Boolean)
  return {chance,exposure,reason,hint:hint.join(' · ')}
}

const whispers=[
  '「她赏下来的碎银，回头竟叫人讨了回去。」',
  '「分给各宫的绢花，听说她先挑走了最好的几枝。」',
  '「她说那匹御赐的缎子，连裁双鞋都嫌暗呢。」'
]
function story(h,s){
  const who=h.rows[s.target].name,l=s.listener
  const line=lines=>'「'+lines[s.scene]+'」'
  switch(s.kind){
    case 'rumor':return ['屏风后有人提起','桥边洗绢的宫人提起','茶过两巡，席间有人提起'][s.scene]+who+'。'+pick(whispers)
    case 'slander':return l===-2?'在皇帝面前提起'+who+'。'+line([
      '她笑说，陛下的诗，也只有当面才有人夸。','昨儿陛下在水榭题的诗，她看完，竟拿扇子遮着嘴笑。','她同人打赌，说陛下这首诗必是翰林代笔。']):
      l===-1?'向太后提起'+who+'。'+line([
        '她说请安来得勤，还不如睡个安稳觉。','她说若能告假不去请安，这一池的荷花倒能看个尽兴。','娘娘才放下茶盏，她就问明日的请安可免了没有。']):
      '向'+h.rows[l].name+'递了句话。'+line([
        who+'说你那身衣裳，倒像她去年赏人的。',who+'见了你送的香囊，说还不如丢进水里。',who+'说，席上添你一双筷子，倒白费一盏好茶。'])
    case 'divide':return h.rows[l].name+'收到了口信。'+line([
      who+'说，你们的交情只值半匣珠子。','你们那日在桥头说的私房话，'+who+'转头就讲给人听了。',who+'特意嘱咐掌事，千万别把你们排在一桌。'])
    case 'frame':return '礼册送了上去，有人指认'+who+['私下把自己的名字挪到了上首。','擅改游苑仪仗，越了自己的位分。','把上席的名签换成了自己的。'][s.scene]
    case 'poison':return ['隔壁宫门忽然开了。','游船匆匆靠了岸。','席上忽然停了乐。'][s.scene]+who+'身边的宫女提起裙角，跑去传太医。'
  }
}
function consequence(h,d,s,i){
  const j=s.target,l=s.listener,v=h.rows[j],b=d.people[j],name=v.name
  const loss=n=>-Math.round(n*v.e.rumorLossRate)
  if(s.kind==='rumor'){
    const listeners=liveOthers(d,j).filter(k=>k!==i)
    const heard=[]
    while(listeners.length&&heard.length<3){
      const k=listeners.splice(roll(listeners.length),1)[0]
      heard.push(h.rows[k].name+' '+bond(d,j,k,loss(5)))
    }
    return name+'的御前印象 '+alter(b,'impression',loss(4),-25,25)+'。'+(heard.length?'情谊变动，'+heard.join('、')+'。':'')
  }
  if(s.kind==='slander'&&l===-2){
    return '御案上那卷诗被收了起来。'+name+'荣宠 '+alter(b,'honor',loss(8))+'，御前印象 '+alter(b,'impression',loss(3),-25,25)+'。'
  }
  if(s.kind==='slander'&&l===-1){
    const base=v.initialRegard
    return '太后让她明日不必来请安。'+name+'的太后好感 '+alter(b,'elder',loss(10),-base,100-base)+'。'
  }
  if(s.kind==='divide'||s.kind==='slander'){
    return h.rows[l].name+'把写好的请帖压回匣底。与'+name+'情谊 '+bond(d,j,l,loss(s.kind==='divide'?21:12))+'。'
  }
  if(s.kind==='frame')
    return name+'被责失仪。银两 '+alter(b,'silver',-10,0,20000000)+'，荣宠 '+alter(b,'honor',-7)+'。'
  if(s.drug===0)return name+'一整日恹恹的。精力 '+alter(b,'energy',-38)+'。'
  if(s.drug===1){
    const before=fineOf(v.p,b.gains)[1]
    b.gains[1]=Math.max(-999,b.gains[1]-160)
    return name+'对镜良久，收起了妆奁。容貌 '+signed(fineOf(v.p,b.gains)[1]-before)+'。'
  }
  if(s.drug===2){
    b.confirmed=-1
    b.recoverUntil=d.turn+3
    return name+'没能保住这一胎，须静养三旬。'
  }
  b.dead=true;b.confirmed=-1;b.recoverUntil=0;b.at=-1
  if(j===h.me)d.at=-1
  return name+'的宫灯一盏盏灭了。她已离世。'
}
function settle(h,d,k,record,choice){
  const out=judge(h,d,k,choice)
  const text=k.text+'\n'+out.text
  const title=({clear:'疑案暂搁',pardon:'御前宽免',punish:'降旨责罚'})[out.verdict]
  record(d,(title+' · '+text).slice(0,600),3)
  return {...k,title,text,stage:'result'}
}
function execute(h,d,i,s,record){
  const {chance,exposure,reason}=preview(h,d,s,i)
  if(reason)throw Error(reason)
  const {target:j,kind,drug}=s,actor=d.people[i]
  const self=i===h.me,victim=j===h.me
  actor.energy-=6
  if(kind==='poison')actor.stock[drug]--
  const success=roll(100)<chance,seen=roll(100)<exposure
  const severity=kind==='poison'?drugs[drug].weight:method(kind).weight
  const label=kind==='poison'?drugs[drug].label:method(kind).label
  const location=scenes[s.scene]
  const outcome=success?consequence(h,d,s,i):
    kind==='poison'?'太医摇了摇头，所幸并无损伤。':'那句话传到半路，便有人把前因后果对上了。无人信它。'
  const text=location.label+' · '+label+'\n'+story(h,s)+'\n'+outcome
  const evidence=seen?clamp(roll(38)+18+severity*6+location.risk+(success?6:0),1,100):0
  const k={actor:i,target:j,prior:d.links[i][j],kind,success,severity,evidence,text,stage:'result',title:success?'风波已起':'未能得手'}
  if(seen){
    const delta=bond(d,i,j,-7-severity*4)
    k.text+='\n'+location.trace+' 矛头指向'+h.rows[i].name+'。双方情谊 '+delta+'。'
    if(!self)k.text+='\n'+h.rows[i].name+'「'+tempers[h.rows[i].nature].reply+'」'
    if(self||victim&&!d.people[j].dead){
      k.stage=self?'defend':'plead'
      k.title=self?'御前问话':'御前陈情'
      return k
    }
    const result=settle(h,d,k,record)
    return victim?result:null
  }
  // A secret plot never names the perpetrator to anyone but its author.
  if(self||victim){
    k.text+=self?'\n暂时没人追到你这里。':'\n来路无从查起。'
    if(!self)k.actor=-1
    record(d,k.text,3)
    return k
  }
  if(success)record(d,'听说，'+outcome,3)
  return null
}

// Planning and browsing are free. The caller advances the household clock
// exactly once for each paid action, even if an accusation is still pending.
export function schemeAction(h,d,action,n,record){
  const {me}=h,s=d.scheme,k=d.affair
  const wrong=()=>{throw Error('请先办完眼前的事。')}
  if(k){
    if(k.stage==='result'&&action==='schemeFinish')d.affair=null
    else if(k.stage==='defend'&&action==='schemeDefend'&&int(n,0,defenses.length-1))
      d.affair=settle(h,d,k,record,n)
    else if(k.stage==='plead'&&action==='schemePlead'&&int(n,-1,1))
      d.affair=settle(h,d,{...k,petition:n},record)
    else wrong()
    return {}
  }
  if(!d.ap||d.people[me].dead)wrong()
  const rivals=liveOthers(d,me)
  if(!s){
    if(!['schemeOpen','schemeShop'].includes(action))wrong()
    d.scheme={page:action==='schemeShop'?1:confined(d,me)?2:0,target:rivals.includes(n)?n:rivals[0]??-1,
      kind:'rumor',listener:-2,scene:0,drug:0}
    return {}
  }
  const purchaseAction=action==='schemeBuy'||action==='schemeMaid'
  if(action==='schemeClose'){d.scheme=null;return {}}
  if(action==='schemeTab'&&int(n,0,2)){s.page=n;return {}}
  if(s.page===1&&purchaseAction){
    const maid=action==='schemeMaid'
    const message=purchase(h,d,me,n,maid)
    record(d,message,3)
    s.drug=n;s.kind='poison'
    if(!maid&&d.ap===1){d.scheme=null;d.news=message}
    return {message,paid:!maid}
  }
  if(s.page===2&&action==='schemeGuard'){
    const message=guard(d,me)
    record(d,message,3)
    d.scheme=null
    if(d.ap===1)d.news=message
    return {message,paid:true}
  }
  if(s.page!==0)wrong()
  if(action==='schemeCommit'){
    d.affair=execute(h,d,me,s,record)
    d.scheme=null
    return {paid:true}
  }
  if(action==='schemeKind'&&int(n,0,plots.length-1))s.kind=plots[n].id
  else if(action==='schemeTarget'&&rivals.includes(n))s.target=n
  else if(action==='schemeScene'&&int(n,0,scenes.length-1))s.scene=n
  else if(action==='schemeDrug'&&int(n,0,drugs.length-1))s.drug=n
  else if(action==='schemeListener'&&((s.kind==='slander'&&(n===-2||n===-1))||
    (rivals.includes(n)&&n!==s.target)))s.listener=n
  else wrong()
  if(s.listener===s.target||s.kind==='divide'&&s.listener<0)
    s.listener=s.kind==='divide'?rivals.find(i=>i!==s.target)??-2:-2
  return {}
}

// Same five personalities as exchanges.js. Individual ambition is fixed by
// her original draw, so opening a save never changes who likes a fight.
// The five weights follow plots, the last four follow the medicine slots.
const tempers=[
  {urge:3,caution:29,limit:28,moves:[3,3,5,2,2],meds:[6,3,2,1],clue:'行事谨慎，结怨后才肯暗中挑拨。',reply:'有些旧事，妾原以为不必再提。'},
  {urge:8,caution:10,limit:12,moves:[4,4,9,6,5],meds:[3,6,4,3],clue:'惯会借人之口挑拨，吃了亏也敢碰药匣。',reply:'这话倒齐整，像是几个人事先商量过的。'},
  {urge:5,caution:13,limit:37,moves:[2,14,1,2,1],meds:[9,2,1,1],clue:'有话爱当面讲，非到深怨很少用药。',reply:'既提了妾的名字，有什么话就当面问吧。'},
  {urge:2,caution:55,limit:47,moves:[3,6,2,1,1],meds:[12,2,1,1],clue:'常先护住自己，忍到极处才会反击。',reply:'从前妾总想，再让她一回也无妨。'},
  {urge:9,caution:7,limit:9,moves:[6,7,4,5,6],meds:[2,8,5,4],clue:'最在意恩宠，失意时也敢拿容貌做文章。',reply:'她受了委屈，倒是人人都瞧得见。'}
]
export function disposition(r){
  const t=tempers[r.nature],ambition=Math.floor((r.entry.dice[5]+r.entry.dice[6])%1*5)-2
  const urge=Math.max(1,t.urge+ambition)
  const tendency=urge>=8?'好争':urge>=5?'好胜':urge>=3?'慎争':'避争'
  return {...t,urge,tendency,caution:t.caution-ambition*2,limit:t.limit-ambition*2}
}
function weighted(weights){
  let ticket=roll(weights.reduce((a,b)=>a+b,0))
  return weights.findIndex(w=>(ticket-=w)<0)
}
// Even if she has the silver, an enemy's pregnancy or looks alone cannot
// prompt a fatal attack. Only a bitter feud unlocks the most serious plots.
export function medicineWeights(r,grudge,pregnant){
  const t=disposition(r)
  return t.meds.map((w,m)=>grudge<[t.limit,t.limit+6,t.limit+14,Math.max(60,t.limit+25)][m]||
    m===2&&!pregnant?0:w)
}

// Reserve one resident's last action, never an extra turn. An unfinished
// conversation is settled first. No random plot interrupts a player's reply.
export function duskActor(h,d,busy){
  if(d.turn<1||d.people[h.me].dead)return -1
  const candidates=[]
  for(const r of h.rows){
    const i=r.i,p=d.people[i]
    if(i===h.me||busy.has(i)||p.dead||p.energy<6)continue
    const grudge=Math.max(0,...liveOthers(d,i).map(j=>-d.links[i][j]))
    const {urge}=disposition(r)
    const chance=urge+Math.min(25,grudge*(.23+urge*.045))+(p.stock.some(Boolean)?25:0)
    if(roll(100)<chance)candidates.push(i)
  }
  return candidates.length?pick(candidates):-1
}
export function duskPlot(h,d,record){
  const i=d.planner
  d.planner=-1
  if(!active(d,i)||d.people[h.me].dead)return
  const a=d.people[i],r=h.rows[i],rivals=liveOthers(d,i)
  if(!rivals.length)return
  const t=disposition(r)
  const best=rivals.map(j=>({
    j,score:roll(18)-d.links[i][j]+(d.people[j].honor-a.honor)*(r.nature===4?.68:.28)+
      (d.people[j].lastVisit===d.turn-1?7:0)
  })).sort((x,y)=>y.score-x.score)[0]
  const j=best.j,b=d.people[j],grudge=-d.links[i][j]
  const provoked=grudge>0||![0,3].includes(r.nature)
  if(confined(d,i)||!provoked||best.score<5||grudge< -15||roll(100)<Math.max(2,t.caution-Math.floor(grudge/3))){
    if(!guardReason(d,i))guard(d,i)
    return
  }
  const weights=medicineWeights(r,grudge,condition(d,b).pregnant)
    .map((w,k)=>k===1&&!fineOf(h.rows[j].p,b.gains)[1]?0:
      a.stock[k]||!quote(h,d,i,k,false).reason?w:0)
  const loaded=weights.map((w,k)=>a.stock[k]?w:0)
  const listener=rivals.filter(k=>k!==j)
  const moves=t.moves.slice()
  if(!listener.length)moves[2]=0
  if(!weights.some(Boolean))moves[4]=0
  else if(grudge>=45)moves[4]*=3
  const kind=loaded.some(Boolean)?'poison':plots[weighted(moves)].id
  const drug=kind==='poison'?weighted(loaded.some(Boolean)?loaded:weights):0
  if(kind==='poison'&&!a.stock[drug]){
    const maid=roll(2)===0&&!quote(h,d,i,drug,true).reason
    if(!quote(h,d,i,drug,maid).reason){
      purchase(h,d,i,drug,maid)
      if(j===h.me||drug===3){
        const warning='宫女低声道：「近日暗市出了一只药匣。明早要不要添人值守？」'
        record(d,warning,3)
        d.news=[d.news,warning].filter(Boolean).join('\n').slice(-600)
      }
      if(!maid)return
    }
    // A purchase precedes the attack. A dangerous plot gives the court
    // a full opportunity to set a guard, even if a maid ran the errand.
    if(!guardReason(d,i))guard(d,i)
    return
  }
  const s={kind,target:j,drug,listener:kind==='divide'?pick(listener):pick([-2,-1,...listener]),scene:roll(scenes.length)}
  if(mind(h,d,i)>roll(1000)){
    const merit=scene=>{
      const o=preview(h,d,{...s,scene},i)
      return o.chance-o.exposure*(.32+t.caution/36)
    }
    s.scene=scenes.map((_,k)=>k).sort((a,b)=>merit(b)-merit(a))[0]
  }
  if(preview(h,d,s,i).reason)return
  d.affair=execute(h,d,i,s,record)
}

export function restorePlots(p,turn,level,legacy){
  if(legacy)return initialPlots()
  const {stock,dead,demotions,offenses,wardUntil,banUntil,recoverUntil,maid}=p
  if(!Array.isArray(stock)||stock.length!==drugs.length||!stock.every(n=>int(n,0,9))||
    typeof dead!=='boolean'||!int(demotions,0,level)||!int(offenses,0,999)||!int(maid,-1,turn)||
    !int(wardUntil,0,turn+3)||!int(banUntil,0,turn+5)||!int(recoverUntil,0,turn+3)||
    ((dead||recoverUntil>turn)&&p.confirmed!==-1))throw Error('宫中名册不完整。')
  return {stock:stock.slice(),dead,demotions,offenses,wardUntil,banUntil,recoverUntil,maid}
}
export function restoreScheme(d,raw,me){
  const invalid=()=>{throw Error('宫斗记录不完整，无法读取。')}
  const s=raw.scheme,k=raw.affair,planner=raw.planner
  const busy=d.event||d.story||d.trip||raw.night
  if((s||k)&&busy||s&&k||d.people[me].dead&&(s||busy))invalid()
  if(planner!==-1&&(d.ap||raw.night||!active(d,planner)||planner===me))invalid()
  d.planner=planner
  if(s){
    const {target,kind,listener,scene,drug,page}=s
    if(!d.ap||!int(page,0,2)||!method(kind)||!int(scene,0,scenes.length-1)||!int(drug,0,drugs.length-1)||
      (target===-1?liveOthers(d,me).length:!active(d,target)||target===me)||
      !(listener===-2||listener===-1||active(d,listener)&&listener!==me&&listener!==target))invalid()
    d.scheme={page,target,kind,listener,scene,drug}
  }
  if(k){
    const {title,text,stage,actor,target,prior,kind,success,severity,evidence,petition}=k
    if(!['defend','plead','result'].includes(stage)||typeof text!=='string'||text.length>900||
      typeof title!=='string'||title.length>32||!method(kind)||!int(severity,1,5)||!int(evidence,0,100)||
      !int(prior,-100,100)||typeof success!=='boolean'||!int(target,0,d.people.length-1)||
      actor===target||actor!==me&&target!==me||(!active(d,actor)&&!(actor===-1&&stage==='result'&&!evidence))||
      (stage==='defend'&&actor!==me)||(stage==='plead'&&(target!==me||d.people[me].dead))||
      (stage!=='result'&&!evidence)||(petition!==undefined&&(!int(petition,-1,1)||stage!=='result')))invalid()
    d.affair={title,text,stage,actor,target,prior,kind,success,severity,evidence}
    if(petition!==undefined)d.affair.petition=petition
  }
}
