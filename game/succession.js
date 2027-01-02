import {title,namedChild} from './lineage.js?v=1700'
import {record,publicDeed,familyEcho} from './records.js?v=1700'
import {prestige} from './rank.js?v=1700'
import {report,cold} from './retinue.js?v=1700'
import {candidates} from './weddings.js?v=1700'
import {familyHead,relation} from './kin.js?v=1700'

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
  advice:h.rows.map(()=>-1),merit:{},ties:{},voices:[],news:[]
})
function drive(k){
  const value=lot(k,0,8)*100+[-5,7,16,-12,2][k.nature]+(k.stats[5]-500)/80
  return value<23?0:value<68?1:2
}
export const wish=k=>[
  '「母妃，我想把手里的差事做好。东宫的事，就让兄弟们去争吧。」',
  '「父皇若是肯用我，我自当尽心。只是别为我去求谁。」',
  '「母妃，我想试一试。若有难办的差事，儿臣愿先担下来。」'
][drive(k)]
function bond(d,i,j){
  const a=d.children[i],b=d.children[j]
  const cousins=({sister:10,clan:6,marriage:4})[relation(d,a.mother,b.mother)]||0
  return d.succession.ties[pair(i,j)]??bound(
    (a.guardian>=0&&a.guardian===b.guardian?24:0)+(a.mother===b.mother?18:cousins)+
    (a.interest===b.interest?12:0)+Math.round(d.links[a.mother][b.mother]/4)+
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
  ['缓和手足','邀兄弟把话说开，弥合嫌隙，或能相互照应。']
]
export function adviceBlock(d,i,actor,n){
  const s=d.succession,p=d.people[actor],k=d.children[i]
  if(!Number.isInteger(n)||!strategies[n]||!adult(k)||!kin(k,actor)||!alive(d,actor))return '不能代旁人做主。'
  if(s.crown>=0)return '东宫已定。'
  if(p.banUntil>d.turn||cold(d,actor))return '眼下不便传话。'
  if(season(s.advice[actor])===season(d.turn))return '本季已经托过话。'
  if(!d.ap||p.energy<6)return '需行动 1、精力 6。'
  if(n===2&&brother(d,i)===undefined)return '还没有其他成年皇子。'
  return ''
}
function advise(h,d,i,actor,n){
  const block=adviceBlock(d,i,actor,n)
  if(block)throw Error(block)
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
      '呈上去的河工图少标了一道旧堤。父皇叫他回去重画。')+favor(k,ok?14:-6)
  }else if(!drive(k)){
    k.bonds[actor]=Math.max(0,k.bonds[actor]-3)
    text='信原封退了回来，另附一行小字。「您知道孩儿的心意，何必为我求人？」'
  }else if(roll<bound(.2+a.heat/180-a.merit/420-p.affection/4000+(h.emperorId===1?.1:0),.08,.78)){
    const delta=prestige(d,actor,-5,'私议储位')
    familyEcho(d,actor,-3,9,'御史正查访私下议储之事。')
    gain(s,i,-4)
    text='御史台问起了近日往来的书信。陛下只道「朕还没问，倒替朕挑好了人。」'+favor(k,-12)+(delta?'　威望 '+delta:'')
  }else{
    gain(s,i,4+(a.rank?Math.ceil((10-a.rank)/3):0))
    familyEcho(d,actor,1,5,'家中替皇子递过话，近日往来引人留意。')
    text='家中寻到一位故交，愿在议储时替'+namedChild(d,k)+'举证先前的功劳。'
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
  if(!d.children.length||s.crown>=0||season(s.advice[r.i])===season(d.turn))return false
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
  s.crown=i;s.appointed=d.turn
  const quotes=['朕看着他长大，如今可以把这方印交给他了。','几番考校，足以任事。',
    '愿他记得，百姓的一餐饭，比东宫的匾额更重。','文章可见其心，行事尤见其人。',
    '遇事肯向前，临难有担当。','今日定储，往后更当谨言慎行。']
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
export function successionMorning(h,d){
  const s=d.succession
  if(s.crown>=0||(d.turn+6)%9||s.last===d.turn)return
  // An NPC can have finished this morning's rite while a player is still
  // choosing the same appointment. Defer the review for both households.
  if(d.children.some(k=>k.boy&&d.turn-k.born===648))return
  const sons=ids(d)
  if(!sons.length)return
  s.last=d.turn
  const field=sons.filter(i=>drive(d.children[i]))
  if(!field.length){
    if(!s.news.length)publish(d,'礼部奏请议储，诸皇子尚未应请。陛下命暂缓。')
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
  const official=s.voices.find(v=>v.i===i)
  const speaker=official&&d.court.clans[official.clan].name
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
  const near=d.children.some(x=>x.boy&&!x.destiny&&d.turn-x.born>=16*36)
  const enough=field.length>1?s.rounds>=4:s.rounds>=8&&(!near||s.rounds>=12)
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
    (s.crown===-1?s.appointed!==-1:s.appointed!==s.last||s.crown!==s.leader||s.rounds<4)||
    !Array.isArray(s.advice)||s.advice.length!==h.rows.length||s.advice.some(t=>!int(t,-1,d.turn))||
    !dict(s.merit)||!dict(s.ties)||!Array.isArray(s.voices)||s.voices.length>5||!Array.isArray(s.news)||s.news.length>12)bad()
  const out={last:s.last,rounds:s.rounds,streak:s.streak,leader:s.leader,crown:s.crown,appointed:s.appointed,
    advice:s.advice.slice(),merit:{},ties:{},voices:[],news:[]}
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
