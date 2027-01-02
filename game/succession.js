import {memory} from './inquest.js?v=2700'
import {official} from './elders.js?v=2700'
import {title,namedChild} from './lineage.js?v=2700'
import {record,publicDeed,familyEcho} from './records.js?v=2700'
import {prestige} from './rank.js?v=2700'
import {report,cold} from './retinue.js?v=2700'
import {candidates} from './weddings.js?v=2700'
import {familyHead,relation} from './kin.js?v=2700'

const bound=(x,a,b)=>Math.max(a,Math.min(b,x))
const season=t=>t<0?-1:Math.floor((t+6)/9)
const adult=k=>!!k?.boy&&!!k.destiny
const kin=(k,i)=>k.mother===i||k.guardian===i
const pair=(i,j)=>i<j?i+':'+j:j+':'+i
const ids=d=>d.children.map((k,i)=>adult(k)?i:-1).filter(i=>i>=0)
const alive=(d,i)=>i>=0&&!d.people[i].dead
function favor(k,n){
  const old=k.favor
  k.favor=bound(old+n,-100,1000)
  const change=k.favor-old
  return change?'\n父皇好感 '+(change>0?'+':'−')+Math.abs(change):''
}
// The original birth seed fixes inclinations. Reading the register cannot
// reroll an ambition, a memorial or the next audience.
function lot(k,t,salt){
  let x=k.seed^Math.imul(t+31,0x27d4eb2d)^Math.imul(salt+9,0x85ebca6b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export const newSuccession=h=>({
  last:-1,rounds:0,leader:-1,streak:0,crown:-1,appointed:-1,
  council:null,advice:h.rows.map(()=>-1),merit:{},ties:{},voices:[],news:[]
})
function drive(k){
  const value=lot(k,0,8)*100+[-5,7,16,-12,2][k.nature]+(k.stats[5]-500)/80
  return value<23?0:value<68?1:2
}
export const wish=k=>[
  '「母妃，我想把手里的差事做好。东宫的事，就让兄弟们去争吧。」',
  '「父皇如果是肯用我，我自当尽心。只是别为我去求谁。」',
  '「母妃，我想试一试。若有难办的差事，儿臣愿先担下来。」'
][drive(k)]
// Children can hear about an old case already known in their own family.
// Unsolved files are deliberately inaccessible here.
function inheritedTrust(d,a,b){
  if(a.mother===b.mother)return 0
  return bound(memory(d,a.mother,b.mother)+memory(d,b.mother,a.mother),-24,24)
}
function bond(d,i,j){
  const a=d.children[i],b=d.children[j]
  const cousins=({sister:10,clan:6,marriage:4})[relation(d,a.mother,b.mother)]||0
  return d.succession.ties[pair(i,j)]??bound(
    (a.guardian>=0&&a.guardian===b.guardian?24:0)+(a.mother===b.mother?18:cousins)+
    (a.interest===b.interest?12:0)+Math.round(d.links[a.mother][b.mother]/4)+inheritedTrust(d,a,b)+
    Math.floor(lot(i<j?a:b,Math.max(i,j),47)*45)-24,-80,80)
}
function brother(d,i){
  const others=ids(d).filter(j=>j!==i)
  return others.sort((a,b)=>Math.abs(bond(d,i,b))-Math.abs(bond(d,i,a)))[0]
}
// Only show a family conversation, never a rival's internal intention.
export function familyWord(d,i){
  const j=brother(d,i)
  if(j===undefined)return ''
  const other=namedChild(d,d.children[j]),b=bond(d,i,j)
  const history=inheritedTrust(d,d.children[i],d.children[j])
  if(history<=-8)return b>=0?'「母妃们当年的矛盾，不该由我们再争一回。今天我同'+other+'一道进了宫。」':
    '「散朝时碰见'+other+'，又有人提起两家那件旧案。我们隔着几步，谁也没过去。」'
  if(history>=8&&b>0)return '「从前两家彼此照应。我遇到难题，便先去找了'+other+'。」'
  return b>=22?'「上回那桩难事，多亏了'+other+'替我解围。」':
    b<=-12?'「今日下朝，'+other+'见了我，连招呼都没打。」':
    '「我与'+other+'偶尔同路，也说不上几句话。」'
}
function gain(s,i,n){s.merit[i]=bound((s.merit[i]||0)+n,-14,20)}
function publish(d,text,important=false){
  const s=d.succession
  s.news.unshift({turn:d.turn,text})
  s.news.length=Math.min(s.news.length,12)
  record(d,text,important?6:5,true)
  if(important)report(d,text,'旨意')
}

export const strategies=[
  ['请领差事','凭真本事挣一份实绩，办砸也会失分。'],
  ['托请外家','借家门声望递话，若被疑为结党，母子都要受累。'],
  ['缓和手足','邀兄弟把话说开，弥合矛盾，或能相互照应。']
]
export function adviceBlock(d,i,actor,n){
  const s=d.succession,p=d.people[actor],k=d.children[i]
  if(!Number.isInteger(n)||n<0||n>5||!adult(k)||!kin(k,actor)||!alive(d,actor))return '不能代旁人做主。'
  if(s.crown>=0){
    if(n<3||!s.council)return '东宫已定。'
    if(s.council.orders[i])return '已定下做法，待考校时听回音。'
    if(n===4&&i===s.crown)return '太子主理这件事，不适合自查。'
    if(n===5&&brother(d,i)===undefined)return '还没有其他成年皇子。'
  }else if(n>=3)return '东宫未定。'
  if(p.banUntil>d.turn||cold(d,actor))return '眼下不便传话。'
  if(season(s.advice[actor])===season(d.turn))return '本季已经托过话。'
  if(!d.ap||p.energy<6)return '需行动 1、精力 6。'
  if(n===2&&brother(d,i)===undefined)return '还没有其他成年皇子。'
  return ''
}
function advise(h,d,i,actor,n){
  const block=adviceBlock(d,i,actor,n)
  if(block)throw Error(block)
  if(n>=3)return joinWork(h,d,i,actor,n)
  const s=d.succession,p=d.people[actor],k=d.children[i],a=d.court.clans[familyHead(d,actor)]
  p.energy-=6;p.at=-1
  s.advice[actor]=d.turn
  const roll=lot(k,season(d.turn),21+actor)
  let text
  if(n===2){
    const j=brother(d,i),b=bound(bond(d,i,j)+22,-80,80)
    s.ties[pair(i,j)]=b
    k.mood=bound(k.mood+5,0,100)
    text='你送去一盒家乡点心。'+(b<0?'两人分坐长案两头，好歹肯同席了。':
      k.name+'与'+namedChild(d,d.children[j])+'说起小时候的事，走时两人合撑一把伞。')
  }else if(n===0){
    const ok=roll<.31+(k.stats[5]+Math.max(k.stats[2],k.stats[3]))/3400+k.bonds[actor]/900
    gain(s,i,ok?4:-2)
    text=(ok?'他连夜核完了赈粮的账目，找出了两笔重报。父皇特意留他在殿里用了饭。':
      '递上去的河工图少标了一道旧堤。父皇叫他回去重画。')+favor(k,ok?14:-6)
  }else if(!drive(k)){
    k.bonds[actor]=Math.max(0,k.bonds[actor]-3)
    text='信原封退了回来，另附一行小字。「您知道孩儿的心意，何必为我求人？」'
  }else if(roll<bound(.2+a.heat/180-a.merit/420-p.affection/4000+(h.emperorId===1?.1:0),.08,.78)){
    const delta=prestige(d,actor,-5,'私议储位')
    familyEcho(d,actor,-3,9,'御史正在调查私下推举太子一事。')
    gain(s,i,-4)
    text='御史台问起了近日往来的书信。陛下只说「朕还没问，倒替朕挑好了人。」'+favor(k,-12)+(delta?'　威望 '+delta:'')
  }else{
    gain(s,i,4+(a.rank?Math.ceil((10-a.rank)/3):0))
    familyEcho(d,actor,1,5,'家里替皇子递过话，近日往来引人留意。')
    text='家里寻到一位老朋友，愿在商议太子人选时替'+namedChild(d,k)+'举证先前的功劳。'
  }
  const line=namedChild(d,k)+' · '+strategies[n][0]+'\n'+text
  if(actor===h.me)record(d,line,5)
  return line
}
export const counsel=(h,d,i,n)=>advise(h,d,i,h.me,n)
// If she has no son seeking the seat, a relative can put the prince's
// accomplishments before the family. This spends her ordinary advice turn.
function recommend(h,d,r,sons){
  const p=d.people[r.i]
  if(!d.ap||p.energy<6||p.dead||p.banUntil>d.turn||cold(d,r.i))return false
  let best=null
  for(const i of sons){
    const k=d.children[i]
    if(!drive(k))continue
    for(const j of new Set([k.mother,k.guardian])){
      if(j<0||d.links[r.i][j]<-10)continue
      const tie=relation(d,r.i,j)
      if(!tie)continue
      const score=({sister:24,clan:15,marriage:11})[tie]+d.links[r.i][j]/4+lot(k,season(d.turn),r.i)*20
      if(!best||score>best.score)best={i,k,score}
    }
  }
  if(!best||lot(best.k,d.turn,100+r.i)>bound(best.score/580,.02,.11))return false
  p.energy-=6;p.at=-1
  d.succession.advice[r.i]=d.turn
  gain(d.succession,best.i,2)
  if(kin(best.k,h.me))record(d,r.name+'遣人捎话。「'+namedChild(d,best.k)+'办差的功劳，家里几位长辈都已知晓了。」',5)
  return true
}
export function npcCounsel(h,d,r){
  const s=d.succession
  if(!d.children.length||season(s.advice[r.i])===season(d.turn))return false
  if(s.crown>=0){
    if(!s.council||d.turn%3||d.people[r.i].energy<10)return false
    const pool=d.children.flatMap((k,i)=>adult(k)&&kin(k,r.i)&&!s.council.orders[i]?[i]:[])
    if(!pool.length)return false
    const i=pool.includes(s.crown)?s.crown:pool[Math.floor(lot(d.children[pool[0]],d.turn,552)*pool.length)],k=d.children[i]
    if(lot(k,d.turn,833+r.i)>.034)return false
    const family=inheritedTrust(d,k,d.children[s.crown])
    const odds=bound([.35,.64,.52,.18,.62][r.nature]-family/65,.05,.95)
    const n=i===s.crown?3:drive(k)&&lot(k,s.council.start,445)<odds?4:
      bond(d,i,s.crown)<10?5:3
    if(adviceBlock(d,i,r.i,n))return false
    advise(h,d,i,r.i,n)
    return true
  }
  const sons=ids(d),family=sons.filter(i=>kin(d.children[i],r.i))
  if(!family.some(i=>drive(d.children[i]))&&recommend(h,d,r,sons))return true
  if(!family.length)return false
  // Share the ordinary NPC action budget and the player's seasonal limit.
  const weight=i=>drive(d.children[i])*22+d.children[i].bonds[r.i]*.25+lot(d.children[i],season(d.turn),r.i)*34
  const i=family.sort((a,b)=>weight(b)-weight(a))[0],k=d.children[i]
  if(lot(k,d.turn,80+r.i)>[.09,.17,.16,.07,.2][r.nature])return false
  const n=!drive(k)||r.nature===3&&brother(d,i)!==undefined?2:
    lot(k,season(d.turn),37+r.i)<[.21,.52,.36,.1,.61][r.nature]?1:0
  if(adviceBlock(d,i,r.i,n))return false
  advise(h,d,i,r.i,n)
  return true
}

// Ministers speak for the branch they know, the work they value, or an
// in-law. Disgraced officials cannot sign. Only the public memorials survive.
function endorsements(h,d,field){
  const voices=[]
  if(!field.length)return voices
  const matches=field.map(i=>{
    const w=d.weddings[i]
    return w?(w.branch>=0?d.people.length+w.branch:candidates(h,d,d.children[i])[w.choice].clan):-1
  })
  d.court.clans.forEach((a,clan)=>{
    if(!a.rank||a.heat>=80||familyHead(d,clan)!==clan)return
    const picks=field.map((i,n)=>{
      const k=d.children[i],home=d.court.clans[familyHead(d,k.mother)]
      const study=a.job===1?k.stats[3]:(k.stats[2]+k.stats[5])/2
      const support=j=>{
        if(j<0)return 0
        if(clan===familyHead(d,j))return 20
        return ({clan:13,marriage:8})[relation(d,clan,j)]||0
      }
      const kinship=Math.max(support(k.mother),support(k.guardian),matches[n]===clan?16:0)
      const score=(study-500)/18+(d.succession.merit[i]||0)*.7+
        kinship*(1.2-a.integrity/200)+k.favor*a.ambition/4000+(home.merit-home.heat)/9+
        lot(k,0,130+clan)*18+lot(k,d.turn,160+clan)*15
      return {i,score}
    })
    const best=picks.sort((a,b)=>b.score-a.score)[0]
    const weight=best.score+(10-a.rank)*2+(a.merit-a.heat)/5
    if(weight>=25)voices.push({clan,i:best.i,weight})
  })
  return voices.sort((a,b)=>b.weight-a.weight).slice(0,5).map(({clan,i})=>({clan,i}))
}

// The five routes are the actual appointments made at the coming-of-age rite.
function qualifications(h,k){
  const [body,,books,bow,grace,mind]=k.stats
  const craft=/仓|赈/.test(k.destiny)?body:/史|校书/.test(k.destiny)?books:
    /骑|赴营/.test(k.destiny)?bow:/乐/.test(k.destiny)?grace:mind
  const taste=[grace,mind,body,books,bow,mind][h.emperorId]
  return (craft*2+books+mind*2+bow+grace+taste*2)/9
}
function standing(h,d,i,aid){
  const k=d.children[i],s=d.succession,p=d.people[k.mother],a=d.court.clans[familyHead(d,k.mother)]
  const court=s.voices.filter(x=>x.i===i).reduce((sum,x)=>sum+4-d.court.clans[x.clan].rank/5,0)
  const mother=p.dead?0:cold(d,k.mother)?-3:p.office*1.15+bound(p.affection/200,-1,4)
  const home=(a.rank?10-a.rank:0)*.65+(a.merit-a.heat)/15
  return qualifications(h,k)*.033+k.favor*.034+mother+home+court+(s.merit[i]||0)+
    (aid[i]||0)+drive(k)*2+h.world.king.style[k.nature]*1.6+lot(k,d.turn,5)*5
}
function encounter(d,sons,field,aid){
  if(sons.length<2)return ''
  const s=d.succession,i=sons[s.rounds%sons.length],k=d.children[i]
  const rest=sons.filter(n=>n!==i)
  const j=rest[Math.floor(lot(k,d.turn,39)*rest.length)],other=d.children[j]
  const b=bond(d,i,j)
  const quarrel=drive(k)&&drive(other)&&lot(k,d.turn,44)<.38+(drive(k)+drive(other))*.08-b/100
  s.ties[pair(i,j)]=bound(b+(quarrel?-11:8),-80,80)
  if(quarrel){
    gain(s,i,-2);gain(s,j,-2)
    return namedChild(d,k)+'与'+namedChild(d,other)+'为赈粮的去向争执不下，两份折子都被退了回来。'
  }
  const helps=field.includes(j)&&(!drive(k)||b>=14)
  if(helps){
    aid[j]=(aid[j]||0)+6
    return namedChild(d,k)+'当殿为'+namedChild(d,other)+'作证，道是他先察觉了账目有误。'
  }
  return namedChild(d,k)+'与'+namedChild(d,other)+'合呈一份治河图，散朝后一道出了宫门。'
}
function appoint(h,d,i){
  const s=d.succession,k=d.children[i]
  s.crown=i;s.appointed=d.turn;s.council=charter(d,i)
  const quotes=['朕看着他长大，现在可以把这方印交给他了。','几番考校，足以任事。',
    '愿他记得，百姓的一餐饭，比东宫的匾额更重。','文章可见其心，行事尤见其人。',
    '遇事肯向前，临难有担当。','今天定储，往后更当谨言慎行。']
  const line='诏立'+title(d,k)+k.name+'为皇太子，入主东宫。陛下道「'+quotes[h.emperorId]+'」'
  for(const j of new Set([k.mother,k.guardian])){
    if(j<0)continue
    const delta=prestige(d,j,j===k.mother?18:10,'册立东宫')
    if(j===h.me&&delta)record(d,'东宫册立，威望 +'+delta+'。',5)
    publicDeed(d,j,(j===k.mother?'所出':'抚养的') +title(d,k)+k.name+'受册为太子。')
  }
  familyEcho(d,k.mother,10,6,'皇子入主东宫，外家受贺，御史也盯得更紧。')
  publish(d,line,true)
}
// A seal is secure only while entrusted work goes well. A complete year of
// visible business separates the opening, remonstrance and next decision.
const mandates=[
  ['春汛移民',0,'旧堤已经开裂，沿岸人家不肯舍下春田。','两岸提前迁完，水退时还留得下稻种。','人倒是救了出来，两村田契却尽数泡烂。'],
  ['州学取士',2,'有三县新生的名帖，竟都出自同一位先生。','重考放榜，第一名是个卖炭人家的孩子。','抄卷人连错字也照搬，主考官却说无人托请。'],
  ['边市议马',3,'边城想用茶换马，呈来的价目一天一变。','把斤两和等第刻上石牌，双方都肯照价成交。','换来的马一过山口就病了大半。'],
  ['流民入籍',5,'几百户迁来的人，只有一半拿得出旧路引。','先给临时户帖，待到收秋逐户核清。','州府照册逐人，门外一夜留下几十个孩子。'],
  ['修史存疑',2,'太史写到一场旧败仗，几位老臣求他落笔轻些。','军报、遗书分卷收存，将士后人亲来致谢。','书稿刚付刻，老兵们便抬着名册跪在宫门口。'],
  ['江船免役',0,'纤夫盼免春徭，漕官又怕误了京粮。','轮值的牌子挂到渡头，京仓按时入了粮。','各县各免一日，江上反倒连堵了十几天。'],
  ['边郡换防',3,'边将请调回故乡，守城的人却只认这面旧旗。','新旧两军同守一冬，交印那天城门照常开市。','新军找不到夜哨暗号，险些误伤了自家人。'],
  ['平粜开仓',5,'米价忽涨，常平仓的粮袋摸上去却发了潮。','先晒新粮再分街开粜，病坊也吃上了白粥。','商人抢先领走好粮，城西只剩半仓霉米。'],
  ['修订乐律',4,'南北两部乐工各守一套宫调，争了两个月。','大礼那天，一部起调，一部接上，竟严丝合缝。','礼官强令同调，两部乐工都请病假不来了。'],
  ['旧狱再审',5,'一封狱中绝笔牵出旧案，签字的官员现在已高升。','两份供状重见天日，流放多年的一家人终于团圆。','卷宗忽然丢了三页，御史要求逐人盘问。']
]
function charter(d,i,t=d.turn){
  const anchor=d.children[i]
  return {start:t,topic:Math.floor(lot(anchor,t,282)*mandates.length),warning:-1,orders:{}}
}
export function crownWork(d){
  const s=d.succession,c=s.council
  if(!c||s.crown<0)return null
  const [title,skill,brief]=mandates[c.topic]
  const name=c.warning>=0?namedChild(d,d.children[c.warning]):''
  return {title,brief,skill,due:c.start+36,warning:name}
}
export const service=[
  ['合力办差','以所长分担差事。办好可增实绩，有助于保住现任太子。'],
  ['独呈查册','另查疏漏，凭真据争取举荐。查偏了易伤手足之情，外家也可能受疑。'],
  ['调停分歧','请兄弟相助。可缓解旧怨，远离争储，仍能留下政绩。']
]
function joinWork(h,d,i,actor,n){
  const s=d.succession,k=d.children[i],p=d.people[actor],c=s.council
  p.energy-=6;p.at=-1
  s.advice[actor]=d.turn
  c.orders[i]=n
  const others=i===s.crown?brother(d,i):s.crown
  let words
  if(n===5){
    const a=pair(i,others),old=bond(d,i,others)
    s.ties[a]=bound(old+16,-80,80)
    k.mood=bound(k.mood+6,0,100)
    words=old<0?'旧信拿了出来，两个人总算把那年的事说清。':'散席前，他和'+namedChild(d,d.children[others])+'已经约好分头走一趟。'
  }else if(n===4){
    words='他另借了一册存底。「真有错的话，孩儿会亲自指出来。但若有人借此为难别人，孩儿也不会跟着欺负人。」'
  }else{
    words='「母妃放心，桩桩都记在这里。」他把要紧的几处圈给你看。'
  }
  const line=namedChild(d,k)+' · '+crownWork(d).title+' · '+service[n-3][0]+'\n'+words+'再过 '+(c.start+36-d.turn)+' 旬听回音。'
  if(actor===h.me)record(d,line,5)
  return line
}
function reviewReign(h,d,sons){
  const s=d.succession,c=s.council,chief=s.crown,now=d.children[chief]
  if(d.turn<c.start+36)return
  s.last=d.turn
  const [title,skill,,good,bad]=mandates[c.topic]
  const aid={}
  let support=0,checks=0
  for(const i of sons){
    const k=d.children[i],order=c.orders[i]
    const capacity=(k.stats[skill]*2+k.stats[5]+k.stats[2])/4
    const chance=bound(.14+capacity/1750+k.mood/730,.2,.9)
    const delivered=lot(k,d.turn,116)<chance
    // Routine merit fades so a competent younger sibling can enter the field.
    const old=s.merit[i]||0
    gain(s,i,-Math.trunc(old/3)+(delivered?2:-1))
    const past=inheritedTrust(d,k,now)
    if(i!==chief&&order!==5){
      if(past<=-8&&bond(d,i,chief)<0&&drive(k))aid[i]=2
      if(past>=8&&bond(d,i,chief)>0)support+=.2
    }
    if(order===3){
      gain(s,i,delivered?4:-2)
      support+=delivered?1:-.3
    }else if(order===4){
      if(delivered){
        checks++
        gain(s,i,5)
        aid[i]=(aid[i]||0)+6
      }else{
        const b=bond(d,i,chief)
        s.ties[pair(i,chief)]=bound(b-12,-80,80)
        gain(s,i,-4)
        familyEcho(d,k.mother,-1,5,'皇子查册有误，言官追问外家。')
      }
    }else if(order===5){
      gain(s,i,2)
      support+=.5
    }
    if(order&&kin(k,h.me)){
      const result=order===3?(delivered?'交下去的差事按期办好。':'未能赶在限期内交差。'):
        order===4?(delivered?'核出的缺漏得到御史证据。':'误读旧档，御史竟追问到了外家。'):'兄弟各让一步，旧怨稍解。'
      const text=title+' · '+result
      record(d,namedChild(d,k)+' · '+text,5)
      k.notes.unshift({turn:d.turn,kept:false,text})
      let daily=0
      k.notes=k.notes.filter(e=>e.kept||++daily<=16)
    }
  }
  const chance=bound(.17+now.stats[skill]/1800+now.mood/1000+
    (s.merit[chief]||0)/130+bound(support*.054,0,.12)-Math.min(.14,checks*.055),.18,.88)
  const success=lot(now,d.turn,229)<chance
  gain(s,chief,success?3:-6)
  favor(now,success?9:-18)
  const field=sons.filter(i=>drive(d.children[i])||i===chief)
  s.voices=endorsements(h,d,field)
  const score=i=>standing(h,d,i,aid)+d.children[i].stats[skill]/120
  const rivals=field.filter(i=>i!==chief).map(i=>({i,score:score(i)})).sort((a,b)=>b.score-a.score)
  const first=rivals[0],lead=first?first.score-score(chief):-Infinity
  const risk=d.turn-s.appointed>=72&&(success?lead>26:lead>2||lead>-10&&checks>0)
  const prefix='东宫 · '+title+'。'+(success?good:bad)
  if(risk&&c.warning===first.i&&!success&&d.turn-s.appointed>=108){
    const newChief=first.i
    const line='再议东宫。'+namedChild(d,now)+'交还金册，退居旧邸。'+namedChild(d,d.children[newChief])+'接掌监国事务。'
    for(const j of new Set([now.mother,now.guardian])){
      if(!alive(d,j))continue
      prestige(d,j,-7,'东宫易主')
      publicDeed(d,j,line)
    }
    familyEcho(d,now.mother,-5,6,'东宫易主，旧日宾客纷纷辞去。')
    publish(d,prefix+line)
    s.leader=newChief;s.streak=1
    appoint(h,d,newChief)
    return
  }
  const wasWarned=c.warning>=0
  // Avoid repeating an assignment until all subjects in this cycle were heard.
  const step=[1,3,7,9][Math.floor(lot(now,s.appointed,515)*4)]
  s.council={start:d.turn,topic:(c.topic+step)%mandates.length,orders:{},warning:risk?first.i:-1}
  const line=risk?'有臣子推举'+namedChild(d,d.children[first.i])+'。两宫令东宫再理一事，明年复议。':
    wasWarned?'复议已罢，太子留任。':first&&lead>0?'陛下亦命'+namedChild(d,d.children[first.i])+'入殿述职。':''
  publish(d,prefix+line,risk&&(!wasWarned||c.warning!==first.i))
}

export function successionMorning(h,d){
  const s=d.succession
  if((d.turn+6)%9||s.last===d.turn)return
  if(s.crown>=0){
    s.council??=charter(d,s.crown,Math.max(s.appointed,d.turn-9))
    if(d.turn>=s.council.start+36)reviewReign(h,d,ids(d))
    return
  }
  // An NPC can have finished this morning's rite while a player is still
  // choosing the same appointment. Defer the review for both households.
  if(d.children.some(k=>k.boy&&d.turn-k.born===648))return
  const sons=ids(d)
  if(!sons.length)return
  s.last=d.turn
  const field=sons.filter(i=>drive(d.children[i]))
  if(!field.length){
    if(!s.news.length)publish(d,'礼部请求商议太子人选，皇子们还没表态。皇帝让此事暂时搁置。')
    return
  }
  s.rounds++
  const aid={}
  for(const i of field){
    const k=d.children[i],chance=qualifications(h,k)/1600+drive(k)*.09+k.mood/700
    const ok=lot(k,d.turn,60)<chance
    gain(s,i,ok?2:-1)
    favor(k,ok?5:-3)
  }
  const meeting=encounter(d,sons,field,aid)
  s.voices=endorsements(h,d,field)
  const ranking=field.map(i=>({i,score:standing(h,d,i,aid)})).sort((a,b)=>b.score-a.score)
  const i=ranking[0].i,k=d.children[i]
  s.streak=s.leader===i?s.streak+1:1
  s.leader=i
  const voice=s.voices.find(v=>v.i===i)
  const speaker=voice&&official(d.court.clans[voice.clan])
  const remark=(speaker?[
    speaker+'在折子里提到，'+namedChild(d,k)+'遇事肯听属官把话说完。',
    speaker+'请陛下查阅'+namedChild(d,k)+'任上的旧案，亲自考校。',
    speaker+'举荐'+namedChild(d,k)+'，还附上了他亲笔写的条陈。'
  ]:[
    '陛下命取来'+namedChild(d,k)+'的旧卷，留中细看。',
    '散朝后，陛下单独留下'+namedChild(d,k)+'，问了一刻钟的民生。',
    '太傅请诸皇子各陈得失。轮到'+namedChild(d,k)+'时，陛下搁下了笔。'
  ])[Math.floor(s.rounds/2)%3]
  const line=s.rounds===1?'礼部初议储位。'+remark:
    s.rounds%2===0&&meeting?meeting:remark
  publish(d,line)
  // One prince alone has a longer probation. A younger brother nearing
  // adulthood gets time for his own rite before a solitary appointment.
  const younger=d.children.filter(x=>x.boy&&!x.destiny)
  const near=younger.filter(x=>d.turn-x.born>=14*36)
  const minimum=field.length>1?4:8
  const enough=s.rounds>=minimum&&(!younger.length||s.rounds>=Math.min(18,
    Math.max(minimum,8+Math.min(5,younger.length)*2,near.length?16:0)))
  if(enough&&(s.streak>=2||s.rounds>=8))appoint(h,d,i)
}

export function restoreSuccession(h,d,raw){
  if(raw.v<11){d.succession=newSuccession(h);return}
  const bad=()=>{throw Error('东宫议册不完整，无法读取。')}
  const s=raw.succession
  const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  const prince=(i,t=d.turn)=>int(i,0,d.children.length-1)&&adult(d.children[i])&&d.children[i].born+648<=t
  const valid=x=>x===-1||prince(x,s.last)
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x)
  if(!dict(s)||!int(s.last,-1,d.turn)||s.last>=0&&(s.last+6)%9||
    !int(s.rounds,0,Math.floor(d.turn/9)+1)||!int(s.streak,0,s.rounds)||!valid(s.leader)||!valid(s.crown)||
    (s.leader===-1)!==(s.rounds===0)||(s.streak===0)!==(s.rounds===0)||
    (s.crown===-1?s.appointed!==-1:!int(s.appointed,0,s.last)||(s.appointed+6)%9||!prince(s.crown,s.appointed)||s.crown!==s.leader||s.rounds<4)||
    !Array.isArray(s.advice)||s.advice.length!==h.rows.length||s.advice.some(t=>!int(t,-1,d.turn))||
    !dict(s.merit)||!dict(s.ties)||!Array.isArray(s.voices)||s.voices.length>5||!Array.isArray(s.news)||s.news.length>12)bad()
  const out={last:s.last,rounds:s.rounds,streak:s.streak,leader:s.leader,crown:s.crown,appointed:s.appointed,
    council:null,advice:s.advice.slice(),merit:{},ties:{},voices:[],news:[]}
  if(s.council!=null){
    const {start,topic,warning,orders}=s.council
    if(s.crown<0||!int(start,s.appointed,s.last)||(start+6)%9||!int(topic,0,mandates.length-1)||
      !valid(warning)||warning===s.crown||!dict(orders))bad()
    out.council={start,topic,warning,orders:{}}
    for(const [key,n] of Object.entries(orders)){
      if(String(+key)!==key||!prince(+key)||!int(n,3,5)||n===4&&+key===s.crown)bad()
      out.council.orders[key]=n
    }
  }else if(s.crown>=0){
    // Existing campaigns start from today's audience, without invented past verdicts.
    const start=Math.max(s.last,d.turn-(d.turn+6)%9)
    out.last=start
    out.council=charter(d,s.crown,start)
  }
  for(const [key,n] of Object.entries(s.merit)){
    if(String(+key)!==key||!prince(+key)||!int(n,-14,20))bad()
    out.merit[key]=n
  }
  for(const [key,n] of Object.entries(s.ties)){
    const [i,j]=key.split(':').map(Number)
    if(!prince(i)||!prince(j)||i>=j||pair(i,j)!==key||!int(n,-80,80))bad()
    out.ties[key]=n
  }
  for(const v of s.voices){
    if(!v||!int(v.clan,0,d.court.clans.length-1)||familyHead(d,v.clan)!==v.clan||
      !prince(v.i,s.last)||out.voices.some(x=>x.clan===v.clan))bad()
    out.voices.push({clan:v.clan,i:v.i})
  }
  for(const x of s.news){
    if(!x||!int(x.turn,0,s.last)||typeof x.text!=='string'||x.text.length>600)bad()
    out.news.push({turn:x.turn,text:x.text})
  }
  d.succession=out
}
