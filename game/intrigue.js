import {blankInquest,canPlot,usePlot,resetInquest,validateIndices,memory,repeatedTarget,
  afterJudgment,baseline,collectLoss,gainGround,inquire,coldTrail,reply,setPledge,publishProof,sealFile} from './inquest.js?v=3100'
import {answerEcho} from './casebook.js?v=3100'
import {prestige,standing} from './rank.js?v=3100'
import {moveHeart} from './heart.js?v=3100'
import {roll} from './character.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {condition} from './lantern.js?v=3100'
import {defenses,judge,recentOffenses} from './judgment.js?v=3100'
import {householdStaff,report,cold} from './retinue.js?v=3100'
import {serviceList} from './service.js?v=3100'
import {publicDeed,familyEcho,publicInjury} from './records.js?v=3103'
import {relation} from './kin.js?v=3100'
import {beginMaternal} from './maternal.js?v=3103'

// IDs and inventory slots are persistent. Only append new entries.
export const plots=[
  {id:'rumor',label:'散播流言',desc:'坏她名声，疏远几位妃嫔，折损御前印象。',base:67,risk:23,weight:1},
  {id:'slander',label:'当面进谗',desc:'向一人说她的坏话，损她威望、太后好感或情谊。',base:60,risk:30,weight:2},
  {id:'divide',label:'挑拨离间',desc:'借一句传错的话，重创两人的情谊。',base:55,risk:31,weight:2},
  {id:'frame',label:'栽赃失仪',desc:'谎报她在礼册上僭越位分，令她罚银、失宠。',base:45,risk:43,weight:3},
  {id:'poison',label:'下毒',desc:'需要先购买药物。每次出手消耗一份，失败也可能被发现。',base:52,risk:42,weight:3}
]
export const drugs=[
  {label:'入梦令',desc:'昏沉乏力，精力 −38',price:8,weight:2,adjust:13},
  {label:'碎玉颜',desc:'毁容，容貌永久 −160',price:22,weight:3,adjust:0},
  {label:'落花辞',desc:'滑胎，失去身孕，休养三旬',price:32,weight:4,adjust:-6},
  {label:'长夜尽',desc:'致命，身故后不再入局',price:56,weight:5,adjust:-16}
]
export const scenes=[
  {label:'宫中私会',desc:'少有人旁听，同宫有利。',risk:-7,bonus:[-10,4,9,-6,3],trace:'屏风后面有人应声，说认得来人。'},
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
  stock:drugs.map(()=>0),maid:-1,dead:false,demotions:0,offenses:0,wardUntil:0,banUntil:0,recoverUntil:0,
  plotAt:-1,alertAt:-1,caseAt:-1,inquest:blankInquest()
})
// The court has one monthly budget. Planning, shopping and answering the
// charge are free of it. An unseen miss frees the shared slot tomorrow.
const scale=(kind,drug)=>kind==='frame'||kind==='poison'&&drug!==0?'major':'minor'
const exhausted=(m,key)=>m[key]>=m[key+'Cap']
const fresh=(turn,at,span)=>at>=0&&turn-at<span
// Every fatal scheme (player and NPC) needs an announced preparation, then a
// later action against the very same household. The warning reveals no culprit.
export const dangerActive=(d,i)=>(d.people[i]?.perilUntil??0)>d.turn
export function lethalRiskCeiling(d,i){
  const ward=d.people[i].wardUntil>d.turn,home=d.staff?.homes?.[i]
  const check=(home?.watch??0)>d.turn||(home?.check??0)>d.turn
  return ward?(check?7:15):check?25:42
}

export const lethalPrepared=(d,i,j)=>{const q=d.people[i]?.lethalPlan;return !!q&&q.target===j&&d.turn>q.at&&d.turn<=q.at+3}
const lethalSameTurn=(d,i,j)=>d.people[i].lethalPlan?.target===j&&d.people[i].lethalPlan.at===d.turn
export function clearExpiredPeril(d){
  for(const p of d.people){
    if(p.lethalPlan&&d.turn>p.lethalPlan.at+3)delete p.lethalPlan
    if(p.perilUntil!==undefined&&p.perilUntil<=d.turn)delete p.perilUntil
  }
}
function prepareLethal(h,d,i,j,record){
  const p=d.people[i],v=d.people[j]
  p.energy-=6;p.plotAt=d.turn;p.lethalPlan={target:j,at:d.turn}
  v.perilUntil=Math.max(v.perilUntil??0,d.turn+4)
  const text='宫人发现本宫近日有不寻常的动静。接下来三旬可能有大事，尚不知道出自谁手。请先布防，不要贸然接下可疑邀约。'
  if(j===h.me){
    report(d,text,'案情')
    record(d,text,3)
    d.news=[d.news,text].filter(Boolean).join('\n').slice(-600)
  }
  if(i===h.me){
    const message='此事已经开始筹备。'+h.rows[j].name+'的宫里收到警讯；下一旬起三旬内才可出手。此次用1行动、6精力，尚未消耗药物。'
    record(d,message,3);return message
  }
  return ''
}

export function errand(h,d,i,drug){
  if(cold(d,i))return '冷宫门禁森严，不能代买。'
  if(d.people[i].maid===d.turn)return '本旬已差过宫女。'
  const lead=householdStaff(h,d,i)[0]
  if(!lead)return '尚未选定贴身宫女。'
  if(lead.last===d.turn)return lead.name+'这一旬已经办过差事。'
  if(lead.loyalty<30)return lead.name+'推说有事，没肯接下差事。'
  if(lead.loyalty<45&&drug>=2)return lead.name+'不肯代买落花辞和长夜尽。'
  return ''
}
export function quote(h,d,i,drug,byMaid){
  if(!active(d,i)||!int(drug,0,drugs.length-1))return {price:0,reason:'没有这份药。'}
  const p=d.people[i],e=h.rows[i].e
  const price=Math.round(drugs[drug].price*e.purchaseRate)+(byMaid?Math.max(1,4-Math.floor(e.attendantLoyalty/2)):0)
  const reason=(byMaid?errand(h,d,i,drug):cold(d,i)?'冷宫中不得外出。':confined(d,i)?'禁足时不能亲购。':'')||
    (p.stock[drug]>=9?'此药已存满九份。':p.silver<price?'银两不足。':'')
  return {price,reason}
}
function purchase(h,d,i,drug,maid){
  const {price,reason}=quote(h,d,i,drug,maid)
  if(reason)throw Error(reason)
  const p=d.people[i]
  p.silver-=price
  p.stock[drug]++
  const lead=maid&&householdStaff(h,d,i)[0]
  if(lead)lead.last=p.maid=d.turn
  const scene=lead?lead.name+(lead.loyalty>=75?'掩好门，才将小匣递给你。':'抱回一只小匣。'):'你从暗市带回一只小匣。'
  return scene+drugs[drug].label+' +1，银两 −'+price+'。'
}
export const guardReason=(d,i)=>d.people[i].wardUntil>d.turn?'本宫已有防备。':''
function guard(h,d,i){
  const reason=guardReason(d,i)
  if(reason)throw Error(reason)
  d.people[i].wardUntil=d.turn+3
  const lead=householdStaff(h,d,i)[0]
  return (lead?lead.name+'重新排了值夜的班次。':'你换了值守的人。')+'三旬内对手更难得手，也更容易露出马脚。'
}

// NPCs use a full ordinary action to respond to the same warning. They never
// get secret knowledge of the attacker or free protection.
export function npcRespondToPeril(h,d,i){
  if(!dangerActive(d,i)||guardReason(d,i)||d.people[i].dead)return false
  guard(h,d,i)
  return true
}

// Read only the named household. An estimate uses the attacker's own staff
// and never asks about the other palace's people, patrol or prescriptions.
function attendants(h,d,i,kind){
  const staff=householdStaff(h,d,i),[lead,senior,junior,porter]=staff
  const physical=kind==='poison'||kind==='frame'
  const effort=(maid,stat)=>maid?(maid.loyalty-50)*(1+maid.stats[stat]/100)/16:0
  // A speciality need not belong to the personal maid. An assistant can
  // contribute at reduced strength; duplicate talents never stack.
  const talent=id=>{
    const n=staff.findIndex(m=>m.skill===id&&m.loyalty>=45)
    return n<0?0:n===0?8:5
  }
  const ward=kind==='poison'?talent(1):kind==='frame'?talent(4):talent(3)
  const aid=kind==='poison'?0:talent(physical?4:2)
  const discreet=talent(5)
  const plan=effort(lead,physical?3:1)+aid
  const cover=effort(lead,2)+discreet
  const care=effort(physical?senior:junior,physical?0:1)+effort(lead,0)*.4+ward
  const spot=effort(porter,2)+ward*.6
  const tip=[lead?.loyalty<30?lead.name+'心不在焉':lead?.loyalty>=75?lead.name+'尽心相助':'',
    aid?(physical?'识笔相助':'巧舌相助'):'',discreet?'守口如瓶':''].filter(Boolean).join('、')
  return {plan,cover,care,spot,tip}
}
function protection(h,d,j,kind){
  const lane=d.staff?.homes?.[j],guarded=d.people[j].wardUntil>d.turn
  const {care,spot}=attendants(h,d,j,kind)
  const physical=kind==='poison'||kind==='frame'
  const watch=physical&&lane?.watch>d.turn,whisper=!physical&&lane?.whisper>d.turn
  const check=kind==='poison'&&lane?.check>d.turn
  // Being struck puts the household on notice, even if no culprit was named.
  const alert=fresh(d.turn,d.people[j].alertAt,3)
  return {
    block:Math.min(52,care+(alert?9:0)+(guarded?27:0)+(watch?14:0)+(whisper?15:0)+(check?19:0)),
    expose:Math.min(39,spot+(alert?6:0)+(guarded?21:0)+(watch?10:0)+(whisper?8:0)+(check?9:0)),
    contact:check?2:watch?0:whisper?1:-1
  }
}
function witnessTrace(h,d,kind,fallback){
  const j=h.me,{contact}=protection(h,d,j,kind)
  if(contact>=0){
    const officer=serviceList(h,d,j)[contact]
    return officer.role+officer.name+['交出了巡夜时的出入簿。','问出了这句闲话的来路。','复验药膳时发现了异样。'][contact]
  }
  const physical=kind==='poison'||kind==='frame'
  const skill=physical?(kind==='poison'?1:4):3
  const maid=householdStaff(h,d,j).find(m=>m.skill===skill&&m.loyalty>=45)
  if(!maid)return fallback
  return maid.name+(kind==='poison'?'闻出香气不对，留下了送膳时的签条。':
    kind==='frame'?'拿来旧礼册，指出两处字迹不同。':'认出了当日传话的人。')
}
// Only the actual roll sees the other palace's guard, private feelings and skills.
// The planning screen can estimate the risk from public information alone.
export function preview(h,d,s,i=h.me,estimate=false){
  const {target:j,listener:l,kind,scene,drug}=s
  const empty=reason=>({reason,chance:0,exposure:0,hint:''})
  if(!active(d,i)||!active(d,j)||j===i)return empty('暂无可以谋划的对手。')
  const idx=plots.findIndex(x=>x.id===kind),spec=plots[idx],venue=scenes[scene],med=drugs[drug]
  if(!spec||!int(scene,0,scenes.length-1)||!int(drug,0,drugs.length-1))return empty('请重新选定谋划。')
  const listener=kind==='slander'||kind==='divide'
  if(listener&&!(kind==='slander'&&(l===-2||l===-1))&&(!active(d,l)||l===i||l===j))
    return empty('后宫至少还需要一位在世的妃嫔。')
  const a=d.people[i],b=d.people[j],r=h.rows[i],v=h.rows[j]
  const poison=kind==='poison'
  const key=scale(kind,drug)
  const repeated=fresh(d.turn,a.plotAt,3),prior=recentOffenses(d,a)
  const reason=confined(d,i)?'禁足期间不能设局。':a.energy<6?'精力不足，先歇息片刻。':
    exhausted(d.schemeMonth,key)?(key==='major'?'大案接连，宫门严查至月末。':'闲话传得太盛，下月再寻时机。'):
    confined(d,j)||cold(d,j)?'她正被禁足，无法在这里与人会面。':
    listener&&l>=0&&(confined(d,l)||cold(d,l))?'听话的人正被禁足，不能赴约。':
    !canPlot(d,i,key)?(a.inquest?.last===d.turn?'本旬已生过事，等下一旬再动手。':'本月已多次出手，暂且收手。'):
    poison&&!a.stock[drug]?'药盒子里没有此药，请先采买。':
    poison&&drug===3&&a.lethalPlan&&a.lethalPlan.target!==j&&d.turn<=a.lethalPlan.at+3?'已有另一件致命谋划，须等原筹备期满。':
    poison&&drug===3&&lethalSameTurn(d,i,j)?'刚作准备，至少等下一旬，不能当旬出手。':
    poison&&drug===2&&!condition(d,b).pregnant?'对方没有身孕。':
    poison&&drug===1&&!fineOf(v.p,b.gains)[1]?'她容貌已重伤，无法再用此药。':''
  const wit=mind(h,d,i)-(estimate?500:mind(h,d,j))
  const aid=attendants(h,d,i,kind)
  const shield=estimate?{block:0,expose:0}:protection(h,d,j,kind)
  const familiar=scene===0&&r.palace===v.palace
  const rank=r.level-v.level
  let trust=0
  if(listener&&!estimate){
    if(l===-2)trust=(standing(a)+a.impression-standing(b)-b.impression)*.21+
      (a.affection-b.affection)*.024+[4,-7,1,0,-3,-5][h.emperorId]
    else if(l===-1)trust=(r.regard-v.regard)*.37
    else trust=(d.links[l][i]-d.links[l][j])*.24
  }
  const resilience=poison&&!estimate?(fineOf(v.p,b.gains)[0]-500)/35:0
  let chance=pct(spec.base+venue.bonus[idx]+wit/19+rank*2+clamp(trust,-30,30)+
    (familiar?6:0)+(poison?med.adjust-resilience:0)+aid.plan-shield.block+(!estimate&&b.energy<20?4:0))
  const lethal=poison&&drug===3
  const prep=lethal&&!lethalPrepared(d,i,j)
  // Public estimate never leaks hidden protection. A concrete warning grants
  // the same capped risk to both sides; no amount of wit can bypass it.
  if(lethal)chance=Math.min(chance,estimate?42:lethalRiskCeiling(d,j))
  const exposure=pct(spec.risk+venue.risk-wit/27-rank*1.5+Math.min(16,prior*4)+(repeated?14:0)+
    (poison?(med.weight-3)*6:0)+shield.expose-aid.cover)
  const hint=[repeatedTarget(d,i,j)?'半年内再次针对她，很难增加筹码':'',familiar?'同宫便利':'',prior?'有旧案在身':'',repeated?'连番出手，易露痕迹':'',aid.tip].filter(Boolean)
  return {chance,exposure,reason,hint:hint.join(' · '),prep}
}

const whispers=[
  '「她赏下来的碎银，回头竟叫人讨了回去。」',
  '「分给各宫的绢花，听说她先挑走了最好的几枝。」',
  '「她说那匹御赐的缎子，连裁双鞋都嫌暗呢。」',
  '「伞上明明有别宫的记号，她反倒让人收进自己的库里了。」',
  '「她领了两份药钱，病着的小宫女一文也没见到。」',
  '「说是替大家抄经，擦去封皮上的粉，竟是别人的名。」',
  '「灯油减了两成，偏她的廊下彻夜通明。」'
]
function story(h,d,s){
  const twist=(s.target*7+d.turn*5+s.scene+h.seed)%3
  const who=h.rows[s.target].name,l=s.listener
  const line=lines=>'「'+lines[s.scene]+'」'
  switch(s.kind){
    case 'rumor':return ['屏风后有人提起','桥边洗绢的宫人提起','茶过两巡，宴席上有人提起'][s.scene]+who+'。'+pick(whispers)
    case 'slander':return l===-2?'在皇帝面前提起'+who+'。'+line([
      '她笑说，陛下的诗，也只有当面才有人夸。','昨天陛下在水榭题的诗，她看完，竟拿扇子遮着嘴笑。','她同人打赌，说陛下这首诗必是翰林代笔。']):
      l===-1?'向太后提起'+who+'。'+line([
        '她说请安来得勤，还不如睡个安稳觉。','她说如果能告假不去请安，这一池的荷花倒能看个尽兴。','娘娘才放下茶杯，她就问明天的请安可免了没有。']):
      '向'+h.rows[l].name+'递了句话。'+line([
        who+'说你那身衣裳，倒像她去年赏人的。',who+'见了你送的香囊，说还不如丢进水里。',who+'说，席上添你一双筷子，倒白费一盏好茶。'])
    case 'divide':return h.rows[l].name+'收到了口信。'+line([
      who+'说，你们的交情只值半匣珠子。','你们那天在桥头说的私房话，'+who+'转头就讲给人听了。',who+'特意嘱咐掌事，千万别把你们排在一桌。'])
    case 'frame':
      if(twist===1)return '掌事捧来一页有墨痕的礼单，指认'+who+'擅自把比她位高的人调到了末席。'
      if(twist===2)return '两本礼册上给'+who+'的席位相差两排，有人指证是她让人改的。'
      return '礼册送了上去，有人指认'+who+['私下把自己的名字挪到了上首。','擅改游苑仪仗，越了自己的位分。','把上座的名签换成了自己的。'][s.scene]
    case 'poison':
      if(twist===1)return who+'面前的茶杯翻倒了。宫人慌忙撤了桌上的点心，跑去请太医。'
      if(twist===2)return '一声脆响，'+who+'手中的瓷勺摔得粉碎。值事的立刻叫人去太医院。'
      return ['隔壁宫门忽然开了。','游船匆匆靠了岸。','席上忽然停了乐。'][s.scene]+who+'身边的宫女提起裙角，跑去传太医。'
  }
}
// Only tell the story from the player's side of the screen. Effects on a
// third party change the simulation even if no one speaks of them.
function consequence(h,d,s,i){
  const j=s.target,l=s.listener,v=h.rows[j],b=d.people[j],name=v.name
  const loss=n=>-Math.round(n*v.e.rumorLossRate)
  const mine=j===h.me
  if(s.kind==='rumor'){
    const listeners=liveOthers(d,j).filter(k=>k!==i&&!confined(d,k))
    const heard=[]
    // A third party's private opinion still counts, even if it is never
    // reported to the player. Information filtering cannot change damage.
    for(let count=0;count<3&&listeners.length;count++){
      const k=listeners.splice(roll(listeners.length),1)[0]
      const delta=bond(d,j,k,loss(5))
      if(mine||k===h.me)heard.push(h.rows[mine?k:j].name+' '+delta)
    }
    alter(b,'impression',loss(4),-25,25)
    prestige(d,j,loss(3),'流言所累')
    return (mine?'你走进廊下，刚才还在说笑的人都住了口。':name+'近日出门，总有人在身后指指点点。')+
      (heard.length?'你的情谊变动，'+heard.join('、')+'。':'')
  }
  if(s.kind==='slander'&&l===-2){
    const honor=signed(prestige(d,j,loss(8),'御前受谗'))
    const affection=signed(moveHeart(h,d,j,loss(18),'intrigue'))
    alter(b,'impression',loss(3),-25,25)
    return mine?'内侍匆匆送回你抄的诗，连封套都没有拆。威望 '+honor+'，皇帝好感 '+affection+'。':
      '内侍把'+name+'送去的写诗的纸原样退了回来。'
  }
  if(s.kind==='slander'&&l===-1){
    const base=v.initialRegard
    const delta=alter(b,'elder',loss(10),-base,100-base)
    prestige(d,j,loss(5),'失欢于太后')
    return mine?'太后让你明天不必来请安。太后好感 '+delta+'。':'太后单免了'+name+'明日的请安。'
  }
  if(s.kind==='divide'||s.kind==='slander'){
    const delta=bond(d,j,l,loss(s.kind==='divide'?21:12))
    if(mine)return h.rows[l].name+'托人退回了你的请帖。情谊 '+delta+'。'
    if(l===h.me)return '有人递了句闲话，你再见'+name+'时，心里也添了些心结。情谊 '+delta+'。'
    return h.rows[l].name+'近来见了'+name+'，总要绕道走。'
  }
  if(s.kind==='frame'){
    const cost=alter(b,'silver',-10,0,20000000),honor=signed(prestige(d,j,-7,'礼册失仪'))
    const love=signed(moveHeart(h,d,j,-10,'intrigue'))
    return mine?'你被责失仪。银两 '+cost+'，威望 '+honor+'，皇帝好感 '+love+'。':name+'被责失仪，罚了例银。'
  }
  if(s.drug===0){
    const delta=alter(b,'energy',-38)
    publicInjury(h,d,j,0)
    return mine?'你一整日恹恹的。精力 '+delta+'。':name+'称病，连晚膳也没动。'
  }
  if(s.drug===1){
    const before=fineOf(v.p,b.gains)[1]
    b.gains[1]=Math.max(-999,b.gains[1]-160)
    publicInjury(h,d,j,1)
    return mine?'你对镜看了许久，默默将镜子合上。容貌 '+signed(fineOf(v.p,b.gains)[1]-before)+'。':
      name+'的脸落了疤，现在出来总戴着面纱。'
  }
  if(s.drug===2){
    const loss=beginMaternal(h,d,v,'loss')
    b.confirmed=-1
    b.recoverUntil=d.turn+3
    publicInjury(h,d,j,2)
    return (mine?'你':name)+'没能保住这一胎，需要休养三旬。'+(mine&&loss?'体质 −'+loss+'，接下来六旬可调养。':'')
  }
  b.dead=true;b.confirmed=-1;b.recoverUntil=0;b.at=-1
  publicDeed(d,j,v.rank+name+'离世。')
  if(mine)d.at=-1
  return mine?'这场风波未能救回你的性命，你的一生到此结束。':name+'的宫灯一盏盏灭了。她已离世。'
}
// The sentence names the culprit, but the visible consequences may concern
// two entirely different people. Link them only when the charge is public.
function publicCharge(h,{actor,target,listener,kind}){
  const who=h.rows[actor].name,against=h.rows[target].name
  const heardBy=listener===-2?'皇帝':listener===-1?'太后':listener===h.me?'你':h.rows[listener]?.name
  switch(kind){
    case 'rumor':return who+'散布了诋毁'+against+'的流言'
    case 'slander':return who+'在'+heardBy+'面前中伤'+against
    case 'divide':return who+'假传口信，挑拨'+heardBy+'与'+against+'的交情'
    case 'frame':return who+'诬告'+against+'逾制失仪'
    case 'poison':return who+'向'+against+'下毒'
  }
}
// Publish once, after the player has answered if the case reached court.
// A visible injury alone does not establish the cause or name a suspect.
function poisonNews(h,d,k,out){
  if(k.kind!=='poison'||d.people[h.me].dead)return
  const who=k.target===h.me?'您':h.rows[k.target].name
  const symptoms=['近日恹恹的，连晚饭也没动。','脸上落了疤。','没能保住这一胎。','已经离世了。']
  const effect=k.success?who+(symptoms[k.severity-2]||'身子不适。'):'未能得逞。'
  if(out?.verdict==='punish'){
    const culprit=k.actor===h.me?'您':h.rows[k.actor].name
    report(d,'内廷已查明，'+culprit+'向'+who+'下毒。'+effect+'御前已降旨责罚。','案情')
  }else if(k.success){
    report(d,effect+'内廷尚未公布缘由。','案情')
  }
}
function settle(h,d,k,record,choice){
  const out=judge(h,d,k,choice)
  if(out.verdict==='punish'){
    publicDeed(d,k.actor,out.notice)
    if(k.kind==='poison')publicDeed(d,k.target,'内廷查明，'+publicCharge(h,k)+'。御前已降旨责罚。')
    familyEcho(d,k.actor,-6,12,'奉旨受罚')
  }
  const closure=afterJudgment(h,d,k,out,record)
  poisonNews(h,d,k,out)
  // Neither participant is the player. Only a public sentence makes the
  // perpetrator known. A private pardon and a lack of proof look alike.
  if(k.actor!==h.me&&k.target!==h.me){
    if(out.verdict==='punish'){
      const effect=k.success?'。'+k.text:'，未能得逞。'
      const finding='内廷查明，'+publicCharge(h,k)
      record(d,finding+effect+'为此，'+out.result+closure,3)
      if(k.kind==='frame')report(d,finding+'。'+out.result,'案情')
    }else if(k.success)record(d,'听说，'+k.text+'这桩事后来没了下文。',3)
    return null
  }
  const text=k.text+'\n'+out.text+(closure?'\n'+closure:'')
  const title=({clear:'疑案暂搁',pardon:'御前宽免',punish:'降旨责罚'})[out.verdict]
  record(d,(title+' · '+text).slice(0,600),3)
  return {...k,title,text,stage:'result'}
}
function execute(h,d,i,s,record){
  const {chance,exposure,reason,prep}=preview(h,d,s,i)
  if(reason)throw Error(reason)
  if(prep)throw Error('必须先作准备，再等下一旬。')
  const {target:j,kind,drug}=s,actor=d.people[i]
  const self=i===h.me,victim=j===h.me
  const key=scale(kind,drug)
  usePlot(d,i,key)
  actor.plotAt=d.turn
  actor.energy-=6
  if(kind==='poison'){actor.stock[drug]--;if(drug===3)delete actor.lethalPlan}
  const success=roll(100)<chance,seen=roll(100)<exposure
  if(success||seen)d.people[j].alertAt=d.turn
  else actor.inquest.refund=key
  const severity=kind==='poison'?drugs[drug].weight:method(kind).weight
  const label=kind==='poison'?drugs[drug].label:method(kind).label
  const location=scenes[s.scene]
  const before=success&&baseline(d,j)
  const outcome=success?consequence(h,d,s,i):
    kind==='poison'?'太医摇了摇头，所幸没有损伤。':'流言传到半路，就有人查明了来龙去脉。没有人相信这话。'
  if(!seen&&!self&&!success)return null
  const text=self||victim&&seen?location.label+' · '+label+'\n'+story(h,d,s)+'\n'+outcome:outcome
  const evidence=seen?clamp(roll(38)+18+severity*6+location.risk+(success?6:0),1,100):0
  const k={actor:i,target:j,prior:d.links[i][j],kind,success,severity,evidence,text,stage:'result',title:success?'风波已起':'未能得手'}
  if(kind==='slander'||kind==='divide')k.listener=s.listener
  if(success)Object.assign(k,collectLoss(d,j,before))
  if(seen){
    const delta=bond(d,i,j,-7-severity*4)
    if(!self&&!victim)return settle(h,d,{...k,listener:s.listener},record)
    const trace=victim?witnessTrace(h,d,kind,location.trace):location.trace
    k.text+='\n'+trace+' 矛头指向'+h.rows[i].name+'。双方情谊 '+delta+'。'
    if(!self)k.text+='\n'+h.rows[i].name+'「'+tempers[h.rows[i].nature].reply+'」'
    if(self||!d.people[j].dead){
      k.stage=self?'defend':'plead'
      k.title=self?'御前问话':'御前陈情'
      return k
    }
    return settle(h,d,k,record)
  }
  poisonNews(h,d,k)
  if(success){
    const leverage=gainGround(d,i,j,severity)
    const hint=coldTrail(h,d,k,record)
    if(self)k.text+='\n'+leverage
    if(hint)k.text+='\n'+hint
  }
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
    if(!['schemeOpen','schemeShop','schemeProtect'].includes(action))wrong()
    d.scheme={page:action==='schemeShop'?1:action==='schemeProtect'||confined(d,me)?2:0,target:rivals.includes(n)?n:rivals[0]??-1,
      kind:'rumor',listener:-2,scene:0,drug:0}
    return {}
  }
  const purchaseAction=action==='schemeBuy'||action==='schemeMaid'
  if(action==='schemeClose'){d.scheme=null;return {}}
  if(action==='schemeTab'&&int(n,0,3)){s.page=n;return {}}
  if(s.page===3){
    const free={schemeReply:reply,schemePledge:setPledge,schemePublish:publishProof,schemeReturn:answerEcho}
    if(Object.hasOwn(free,action))return {message:free[action](h,d,n,record)}
  }
  if(s.page===3&&(action==='schemeInquire'||action==='schemeLetGo')){
    // 0..3 and 4..7 remain the old public/private command slots. New
    // controls for additional dossiers use their persistent serial instead.
    const files=d.people[me].inquest.files
    const byId=action==='schemeInquire'&&Number.isSafeInteger(n)&&n>=10
    const privatePact=action==='schemeInquire'&&(byId?n%2===1:int(n,4,7))
    if(byId)n=files.findIndex(f=>f.id===Math.floor((n-10)/2))
    else if(action==='schemeLetGo'&&Number.isSafeInteger(n)&&n<0)n=files.findIndex(f=>f.id===-n)
    else if(privatePact)n-=4
    if(!int(n,0,files.length-1))wrong()
    if(action==='schemeLetGo'){
      return {message:sealFile(h,d,files[n],record)}
    }
    const message=inquire(h,d,me,n,record,privatePact)
    d.scheme=null
    if(d.ap===1)d.news=message
    return {message,paid:true}
  }
  if(s.page===1&&purchaseAction){
    const maid=action==='schemeMaid'
    const message=purchase(h,d,me,n,maid)
    record(d,message,3)
    s.drug=n;s.kind='poison'
    if(!maid&&d.ap===1){d.scheme=null;d.news=message}
    return {message,paid:!maid}
  }
  if(s.page===2&&action==='schemeGuard'){
    const message=guard(h,d,me)
    record(d,message,3)
    d.scheme=null
    if(d.ap===1)d.news=message
    return {message,paid:true}
  }
  if(s.page!==0)wrong()
  if(action==='schemeCommit'){
    const odds=preview(h,d,s,me)
    if(odds.reason)throw Error(odds.reason)
    if(odds.prep){
      const message=prepareLethal(h,d,me,s.target,record)
      d.scheme=null
      if(d.ap===1)d.news=message
      return {paid:true,message}
    }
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
  {urge:3,caution:29,limit:28,moves:[3,3,5,3,2],meds:[6,3,2,1],reply:'有些旧事，妾原以为不必再提。'},
  {urge:8,caution:10,limit:12,moves:[4,4,9,7,5],meds:[3,6,4,3],reply:'这话倒齐整，像是几个人事先商量过的。'},
  {urge:5,caution:13,limit:37,moves:[2,14,1,3,1],meds:[9,2,1,1],reply:'既提了妾的名字，有什么话就当面问吧。'},
  {urge:2,caution:55,limit:47,moves:[3,6,2,1,1],meds:[12,2,1,1],reply:'从前妾总想，再让她一回也没关系。'},
  {urge:9,caution:7,limit:9,moves:[6,7,4,6,6],meds:[2,8,5,4],reply:'她受了委屈，倒是人人都瞧见到。'}
]
export function disposition(r){
  const t=tempers[r.nature],ambition=Math.floor((r.entry.dice[5]+r.entry.dice[6])%1*5)-2
  const urge=Math.max(1,t.urge+ambition)
  const restraint=(1-r.e.rumorLossRate)*26+r.e.etiquette*2-r.e.response*2
  // Different long-term loyalties within the same temperament. These are
  // priorities only; they grant no private bonuses to the shared roll.
  const focus=Math.floor(r.entry.dice[3]*3)
  const foresight=r.entry.dice[2]
  return {...t,urge,focus,foresight,caution:clamp(t.caution-ambition*2+restraint,2,70),limit:t.limit-ambition*2}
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

// Monthly ceilings are drawn once from the court and calendar. Reopening
// a save or changing the order of other random events cannot reroll them.
export function initialMonth(h,turn){
  let x=(h.seed^Math.imul(1+Math.floor(turn/3),0x9e3779b1))>>>0
  x=Math.imul(x^(x>>>16),0x85ebca6b)>>>0
  return {minor:0,major:0,minorCap:3+(x&1),majorCap:1+((x>>>5)&1)}
}
export function restoreMonth(h,raw,turn){
  const limits=initialMonth(h,turn)
  if(raw.v<=4)return limits
  const m=raw.schemeMonth
  if(!m||m.minorCap!==limits.minorCap||m.majorCap!==limits.majorCap||
    !int(m.minor,0,limits.minorCap)||!int(m.major,0,limits.majorCap))
    throw Error('本月宫中风波记录不完整。')
  return {...limits,minor:m.minor,major:m.major}
}
const full=m=>m.minor>=m.minorCap&&m.major>=m.majorCap

// Weigh this particular opponent. An old slight, a recent visit, a growing
// gap in standing and a good opportunity can add up. Close friends are safe.
function prospects(h,d,r,t,minds){
  const i=r.i,a=d.people[i],wit=minds[i]
  const nerve=(wit-500)/70+r.e.response*3+(r.e.rumorLossRate-1)*16
  // Some watch the next seat, others guard their circle, others follow
  // the emperor's favour. Only close companions' quarrels are relevant.
  const allies=t.focus===1?liveOthers(d,i).filter(k=>d.links[i][k]>=42||
    d.links[i][k]>=15&&relation(d,i,k)):[]
  const result=[]
  for(const j of liveOthers(d,i)){
    const b=d.people[j],grudge=-d.links[i][j]
    if(grudge<=-20||confined(d,j))continue
    const seat=a.office>=4&&(b.office===a.office+1||b.office===a.office&&b.ready>=0)
    const defend=allies.some(k=>d.links[k][j]<=-25)
    const favorite=b.lastVisit>=0&&b.lastVisit>=d.turn-2&&a.lastVisit<b.lastVisit
    const motive=(seat?(t.focus===0?14:4):0)+(defend?16:0)+(favorite&&t.focus===2?13:0)
    const envy=clamp((standing(b)-standing(a))*.42+(b.affection-a.affection)*.028,-8,20)+
      (favorite?6:0)+(condition(d,b).pregnant?4:0)
    const danger=clamp((minds[j]-wit)/55,-9,9)+(fresh(d.turn,b.alertAt,3)?10:0)+
      2*(h.rows[j].level-r.level)+Math.min(12,recentOffenses(d,a)*3)
    const restraint=({sister:19,clan:12,marriage:9})[relation(d,i,j)]||0
    const score=grudge+motive-memory(d,i,j)*.72-(repeatedTarget(d,i,j)?17:0)+envy*(r.nature===4?1.45:.85)+t.urge+nerve-danger*(.6+t.caution/40)-
      restraint*clamp(1-grudge/45,0,1)
    if(score<0||grudge<=0&&[0,3].includes(r.nature)&&score<24)continue
    result.push({j,score})
  }
  return result
}

// Reserve up to two separate residents' last actions. Neither receives an
// extra turn, and a pending reply always takes precedence over the next case.
export function duskActor(h,d,busy){
  if(d.people[h.me].dead||full(d.schemeMonth))return []
  const candidates=[],minds=h.rows.map(r=>mind(h,d,r.i))
  for(const r of h.rows){
    const i=r.i,p=d.people[i]
    if(i===h.me||busy.has(i)||p.dead||dangerActive(d,i)&&!guardReason(d,i)||p.serviceBook?.voice?.retired>=0||p.energy<6||confined(d,i)||
      !canPlot(d,i,'minor')&&!canPlot(d,i,'major'))continue
    const t=disposition(r)
    const options=prospects(h,d,r,t,minds)
    if(!options.length)continue
    const pending=p.lethalPlan&&lethalPrepared(d,i,p.lethalPlan.target)&&options.some(o=>o.j===p.lethalPlan.target)
    const pressure=Math.max(...options.map(o=>o.score))
    const chance=clamp(4+t.urge*1.45+pressure*.28+(p.stock.some(Boolean)?24:0)-
      t.caution*.16-(p.energy<20?7:0)-(fresh(d.turn,p.plotAt,3)?10:0),2,76)
    if(roll(100)<chance||pending)candidates.push({i,priority:1+(pending?3:0)+Math.floor(minds[i]/280+t.foresight*2+Math.min(2,pressure/45))})
  }
  if(candidates.length<2)return candidates.map(o=>o.i)
  const first=candidates.splice(weighted(candidates.map(o=>o.priority)),1)[0].i
  return roll(100)<24?[first,pick(candidates).i]:[first]
}
export function duskPlot(h,d,record){
  const i=d.planner.shift(),m=d.schemeMonth
  if(!active(d,i)||d.people[h.me].dead||confined(d,i)||full(m))return
  const a=d.people[i],r=h.rows[i],t=disposition(r)
  if(a.energy<6||a.serviceBook?.voice?.retired>=0)return
  const options=prospects(h,d,r,t,h.rows.map(row=>mind(h,d,row.i)))
  if(!options.length)return
  const armed=a.lethalPlan&&lethalPrepared(d,i,a.lethalPlan.target)&&options.some(o=>o.j===a.lethalPlan.target)&&a.stock[3]&&-d.links[i][a.lethalPlan.target]>=60
  const {j}=armed?options.find(o=>o.j===a.lethalPlan.target):options[weighted(options.map(o=>Math.round(2+o.score**1.5)))]
  const b=d.people[j],grudge=-d.links[i][j]
  if(roll(100)<Math.max(2,t.caution-Math.floor(grudge/3))){
    if(!guardReason(d,i))guard(h,d,i)
    return
  }
  const weights=medicineWeights(r,grudge,condition(d,b).pregnant)
    .map((w,k)=>k===1&&!fineOf(h.rows[j].p,b.gains)[1]?0:
      a.stock[k]||!quote(h,d,i,k,false).reason?w:0)
  const loaded=weights.map((w,k)=>a.stock[k]?w:0)
  const listener=liveOthers(d,i).filter(k=>k!==j&&!confined(d,k))
  const moves=t.moves.slice()
  if(!listener.length)moves[2]=0
  if(!weights.some(Boolean))moves[4]=0
  else if(grudge>=45)moves[4]*=2
  const kind=armed||loaded.some(Boolean)?'poison':plots[weighted(moves)].id
  const drug=armed?3:kind==='poison'?weighted(loaded.some(Boolean)?loaded:weights):0
  if(!canPlot(d,i,scale(kind,drug)))return
  if(kind==='poison'&&!a.stock[drug]){
    const maid=roll(2)===0&&!quote(h,d,i,drug,true).reason
    if(!quote(h,d,i,drug,maid).reason){
      purchase(h,d,i,drug,maid)
      if((j===h.me||drug===3)&&!d.news.includes('暗市')){
        const lead=householdStaff(h,d,h.me)[0]
        const warning=(lead?.name||'宫女')+'低声道：「近日暗市出了一只药匣。明早要不要添人值守？」'
        record(d,warning,3)
        d.news=[d.news,warning].filter(Boolean).join('\n').slice(-600)
      }
      if(!maid)return
    }
    // Even a maid's errand leaves a full opportunity to set a guard.
    if(!guardReason(d,i))guard(h,d,i)
    return
  }
  const s={kind,target:j,drug,listener:kind==='divide'?pick(listener):pick([-2,-1,...listener]),scene:roll(scenes.length)}
  const craft=mind(h,d,i)*.8+t.foresight*180
  if(craft>roll(1000)){
    // A practiced courtier favours a listener she can reach, and picks a
    // venue that suits the plan. The real defences remain unknown to her.
    if(craft>=620&&(kind==='slander'||kind==='divide')){
      const ears=kind==='slander'?[-2,-1,...listener]:listener
      const influence=l=>l===-2?a.affection/12+a.impression:l===-1?r.regard:
        d.links[i][l]+(h.rows[l].level>=5?8:0)+(relation(d,i,l)?8:0)
      s.listener=ears.reduce((best,l)=>influence(l)>influence(best)?l:best)
    }
    const merit=scene=>{
      const o=preview(h,d,{...s,scene},i,true)
      return o.chance-o.exposure*(.32+t.caution/36)
    }
    s.scene=scenes.map((_,k)=>k).sort((a,b)=>merit(b)-merit(a))[0]
  }
  const odds=preview(h,d,s,i,true)
  if(odds.reason)return
  if(odds.prep){prepareLethal(h,d,i,j,record);return}
  if(odds.exposure>odds.chance+20&&roll(100)<t.caution+18){
    if(!guardReason(d,i))guard(h,d,i)
    return
  }
  d.affair=execute(h,d,i,s,record)
  if(d.people[h.me].dead)d.planner=[]
}

export function restorePlots(p,turn,level,legacy){
  if(legacy)return initialPlots()
  const {stock,dead,demotions,offenses,wardUntil,banUntil,recoverUntil,maid}=p
  const {plotAt=-1,alertAt=-1,caseAt=-1}=p
  if(!Array.isArray(stock)||stock.length!==drugs.length||!stock.every(n=>int(n,0,9))||
    typeof dead!=='boolean'||!int(demotions,0,level)||!int(offenses,0,999)||!int(maid,-1,turn)||
    ![plotAt,alertAt,caseAt].every(x=>int(x,-1,turn))||
    !int(wardUntil,0,turn+3)||!int(banUntil,0,turn+6)||!int(recoverUntil,0,turn+3)||
    ((dead||recoverUntil>turn)&&p.confirmed!==-1))throw Error('宫中名册不完整。')
  const result={stock:stock.slice(),dead,demotions,offenses,wardUntil,banUntil,recoverUntil,maid,plotAt,alertAt,caseAt,inquest:resetInquest(p.inquest,turn)}
  if(p.perilUntil!==undefined){
    if(!int(p.perilUntil,turn+1,turn+4))throw Error('宫门警讯有误。')
    result.perilUntil=p.perilUntil
  }
  if(p.lethalPlan!==undefined){
    const q=p.lethalPlan
    if(!q||!int(q.target,0,1000)||!int(q.at,Math.max(0,turn-3),turn))throw Error('谋划准备记录有误。')
    result.lethalPlan={target:q.target,at:q.at}
  }
  return result
}
export function restoreScheme(d,raw,me){
  const invalid=()=>{throw Error('宫斗记录不完整，无法读取。')}
  validateIndices(d,me,raw)
  if(d.people.some((p,i)=>p.lethalPlan&&(p.lethalPlan.target===i||!d.people[p.lethalPlan.target])))invalid()
  const s=raw.scheme,k=raw.affair
  const planner=raw.v===4?(raw.planner===-1?[]:[raw.planner]):raw.planner
  const busy=d.event||d.story||d.trip||raw.night
  if((s||k)&&busy||s&&k||d.people[me].dead&&(s||busy))invalid()
  if(!Array.isArray(planner)||planner.length>2||new Set(planner).size!==planner.length||
    planner.length&&(d.ap||raw.night||d.people[me].dead||planner.some(i=>!active(d,i)||i===me)))invalid()
  d.planner=planner.slice()
  if(s){
    const {target,kind,listener,scene,drug,page}=s
    if(!d.ap||!int(page,0,3)||!method(kind)||!int(scene,0,scenes.length-1)||!int(drug,0,drugs.length-1)||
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
    if(k.listener!==undefined){
      if(kind!=='divide'&&kind!=='slander'||!int(k.listener,kind==='divide'?0:-2,d.people.length-1)||
         k.listener===target||actor>=0&&k.listener===actor)invalid()
      d.affair.listener=k.listener
    }
    if(k.loss!==undefined){
      const loss=k.loss
      if(!success||!Array.isArray(loss)||loss.length<5||loss.length>11||(loss.length-5)%2||
        loss.some((v,j)=>j>=5&&j%2===1?(!int(v,0,d.people.length-1)||v===target):!int(v,0,100))||
        !int(k.ready,-1,d.turn))invalid()
      d.affair.loss=loss.slice()
      d.affair.ready=k.ready
    }
  }
}
