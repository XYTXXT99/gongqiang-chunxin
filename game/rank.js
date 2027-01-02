import {petitions,rememberOrder,followOrders,mandate,orderHints} from './seal.js?v=3100'
import {recentOffenses} from './judgment.js?v=3100'
import {lot,paths,causes,grounds,grace,auspice,blankVoice,restoreVoice,recommendations,sendPetition,petitionMorning} from './mandates.js?v=3100'
import {ageAt} from './kin.js?v=3100'
import {birthdayOf} from './birthday.js?v=3100'
import {report} from './retinue.js?v=3100'
import {halls,ranks} from './selection.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {record,publicDeed,familyEcho} from './records.js?v=3100'

// Costs are local to the present office. Keep the audience's 0–100 scale
// independent of the increasingly long progress bars at higher ranks.
export const need=[36,52,72,96,126,162,208,265,335,420]
export const payScale=[12,16,22,30,40,54,72,96,128,168]
export const seats=[0,0,0,0,0,0,4,2,1,1]
export const QUEEN=9
const below=-12
// Keep index 18 for 凤仪宫 in every existing save. Open additional courts
// for later cohorts as the original residences fill up.
const annexes='昭宁宫 映雪宫 合欢宫 蕴玉宫 凝香宫 华阳宫 栖霞宫 琼华宫 昭德宫 玉兰宫 景和宫 怀芳宫 天香宫 碧桃宫 云锦宫 丹桂宫 嘉懿宫 霁月宫 蘅芜宫 迎春宫 暖香宫 清和宫 承露宫 舒华宫'.split(' ')
export const palaceNames=[...halls,'凤仪宫',...annexes]
export const residences=order=>order.concat(annexes.map((_,i)=>halls.length+1+i))
const wings=['正殿','东偏殿','西偏殿','后殿']
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a))
const invalid=()=>{throw Error('位分册或宫室记录不完整，无法读取。')}
function family(r,d){
  const a=d?.court?.clans[r.i]??r.p
  return a.rank?(a.rank<=3?2:a.rank<=6?1:0):a.job===4?1:0
}
const regard=(r,p)=>clamp(r.initialRegard+p.elder,0,100)
const month=t=>Math.floor(t/3)
export const standing=p=>clamp(Math.round((p.office||0)*6+Math.max(0,p.honor)*.72),0,100)
export const holders=(d,n)=>d.people.filter(p=>!p.dead&&p.office===n).length
const filled=(d,n)=>!!seats[n]&&holders(d,n)>=seats[n]
export const titleOf=(palace,wing,alone)=> palaceNames[palace]+' · '+(alone?'独居':wings[wing])
export function residence(p,r){
  const [palace,wing,alone]=p?.quarters||[r.palace,r.wing,r.alone]
  return {palace,wing,alone,place:titleOf(palace,wing,alone),scene:alone?11:wing===0?9:wing===3?1:17}
}
export function startRank(r,p,old=false){
  const office=r.level-(p.demotions||0)
  const honor=clamp(p.honor+(old?0:family(r)*2),0,need[office])
  return {office,honor,quarters:[r.palace,r.wing,r.alone],rankTurn:0,hold:0,lastDuty:-1,
    ready:honor===need[office]?0:-1,ledger:[],serviceBook:serviceBook()}
}
function log(p,t,why,delta){
  p.ledger.unshift({turn:t,why,delta})
  p.ledger.length=Math.min(12,p.ledger.length)
}
export function prestige(d,i,amount,why){
  const p=d.people[i]
  if(p.dead||!amount)return 0
  const old=p.honor,cap=need[p.office]??100
  p.honor=clamp(old+amount,p.office?below:0,cap)
  if(p.honor<cap)p.ready=-1
  else if(p.ready<0)p.ready=d.turn
  if(p.honor!==old&&p.ledger)log(p,d.turn,why,p.honor-old)
  return p.honor-old
}

function move(h,d,i,to,down){
  const p=d.people[i],old=p.quarters,other=d.people.filter((x,j)=>j!==i&&!x.dead)
  const residents=room=>other.filter(x=>x.quarters[0]===room)
  const empty=residences(h.order).find(id=>residents(id).length===0)
  const current=residents(old[0])
  let next=old
  if(to===QUEEN)next=[halls.length,0,false]
  else if(down){
    if(to<=2){
      const room=old[0]===halls.length?empty:old[0]
      const wing=[1,2,3].find(n=>!residents(room).some(x=>x.quarters[1]===n))
      next=wing?[room,wing,false]:[empty,1,false]
    }else if(old[0]===halls.length)next=[empty,0,to>=5]
    else if(old[2]&&to<5)next=[old[0],0,false]
  }else if(to>=5&&!old[2])next=[current.length?empty:old[0],0,true]
  else if(to>=2&&old[1]!==0){
    if(!current.some(x=>x.quarters[1]===0))next=[old[0],0,false]
    else if(to>=3)next=[empty,0,false]
  }
  if(next[0]==null){
    if(old[0]!==halls.length)return ''
    // All halls occupied. A former empress still needs an ordinary room.
    const room=residences(h.order).find(id=>residents(id).length<4&&!residents(id).some(x=>x.quarters[2]))
    next=[room,[0,1,2,3].find(n=>!residents(room).some(x=>x.quarters[1]===n)),false]
  }
  p.quarters=next
  if(titleOf(...old)===titleOf(...next))return ''
  const name=q=>titleOf(...q).replace(' · 独居','').replace(' · ','')
  if(old[0]===next[0]&&old[1]===next[1])
    return next[2]?'赐独居'+name(next)+'。':'仍居'+name(next)+'，偏殿另行分派。'
  return '由'+name(old)+'迁至'+name(next)+(next[2]?'，独居一宫':'')+'。'
}
function issue(h,d,i,to,reason,rotation=false){
  const r=h.rows[i],p=d.people[i],from=p.office,down=from>to
  const old=p.honor,relocation=move(h,d,i,to,down)
  p.office=to;p.rankTurn=d.turn;p.ready=-1;p.hold=d.turn+(down?6:1)
  // A demotion invalidates the previous full bar. The lower rank gets a
  // recovery cushion, also after a sustained negative balance.
  p.honor=down?Math.round(need[to]*(rotation ? .65 : .28)):0
  const b=p.serviceBook
  // A successful period in charge counts toward the next post. Repeated
  // work in one subject cannot build a full record on its own.
  const v=b.voice
  v.peak=Math.max(v.peak,from,to)
  if(b.ruling&&i===h.me)record(d,'位次变动，「'+matters[b.ruling.id][0]+'」移交内务府续办，不再计入个人功过。',4)
  if(down&&from>=6){
    if(v.branch>=3&&v.result===-1&&i===h.me)record(d,'新的旨意下来了，之前的申请被退回，事情还没办完。',4)
    Object.assign(v,{loss:d.turn,from,decided:-1,branch:-1,target:-1,result:-1})
  }
  if(from===QUEEN||to===QUEEN){
    if(to===QUEEN){v.crowns++;v.appointment=causes.indexOf(reason)}
    else v.fallen++
    v.trust=0
  }
  if(to===QUEEN)v.pending=false
  const credit=!down&&to<QUEEN&&b.acting?Math.min(60,b.acting*6,successful(recent(d,p)).size*15):0
  b.notice=-1;b.acting=0;b.ruling=null;b.debate=-1;b.rescue=-1
  log(p,d.turn,down?'降位后重定':'晋封所用',p.honor-old)
  if(credit)prestige(d,i,credit,'协理积功')
  const title=down?(from===QUEEN?'收回凤印':'降位谕旨'):to===QUEEN?'册立中宫':'晋封圣旨'
  const address=ranks[from]+r.name
  const line=down?address+'，'+reason+'，着降为'+ranks[to]+'。':
    to===QUEEN?address+'，'+(reason?reason+'，':'')+'奉太后懿旨，今授金册金宝，册立为皇后，统摄六宫。':
    address+'，'+reason+'，着晋为'+ranks[to]+'。'
  const text=line+relocation+(credit?'协理积功，另记威望 '+credit+'。':'')+(down&&from>=6?'旧部已等在廊下，半年内可在宫务册安置。':'')+'自下月起，月例银'+payScale[to]+'两。'
  record(d,title+' · '+text,6)
  publicDeed(d,i,line+relocation)
  if(!rotation)familyEcho(d,i,down?-6:6,down?10:2,to===QUEEN?'册立中宫':down?'奉旨降位':'奉旨晋封')
  if(i!==h.me&&from!==QUEEN&&to!==QUEEN)
    report(d,address+(down?'奉旨降为':'奉旨晋为')+ranks[to]+'。'+relocation,'旨意')
  if(i===h.me||from===QUEEN||to===QUEEN)d.writs.push({kind:'edict',i,from,to,text,title})
}
export function lower(h,d,i,count,reason){
  const p=d.people[i]
  if(!p.office||p.dead||p.serviceBook.voice.retired>=0)return ''
  let to=Math.max(0,p.office-count)
  while(filled(d,to))to--
  issue(h,d,i,to,reason)
  return ranks[to]
}
// A quarter's commission never changes when a panel is reopened. The score
// is private: only a consort's own duties and public appointments are shown.
const quarter=t=>Math.floor((t+6)/9)
function serviceBook(){
  return {voice:blankVoice(),jobs:[],notice:-1,acting:0,petition:-1,ruling:null,rescue:-1,debate:-1}
}
const recent=(d,p)=>p.serviceBook.jobs.filter(a=>month(d.turn)-month(a[0])<=6)
const successful=jobs=>new Set(jobs.filter(a=>a[2]>0).map(a=>a[1]))
const calls=['账目清楚','裁衣及时','宴仪周全','礼乐得宜']
export function commission(h,d){
  return Math.floor(lot(h,quarter(d.turn),17)*4)
}
export function serviceHint(h,d,r){
  const p=d.people[r.i],b=p.serviceBook,k=commission(h,d),jobs=recent(d,p)
  const repeat=jobs.at(-1)
  const lines=['本季看重'+calls[k]+'，宜'+tasks[k].name+'。']
  if(repeat&&month(repeat[0])===month(d.turn)-1)lines.push('连月'+tasks[repeat[1]].name+'，功薄。')
  if(p.office>=5){
    lines.push('半年办妥 '+successful(jobs).size+' 类差事。')
    if(p.office>=7&&p.office<QUEEN){
      const doubt=sealDoubt(h,d,r)
      const trial=trialPolicy(h,d,p)
      if(trial>=0)lines.push(trialHint(trial,b,d))
      if(doubt)lines.push(doubt)
    }
    if(b.acting){
      lines.push('已协理 '+b.acting+' 季。')
      const term=successful(jobs.filter(a=>quarter(a[0])===quarter(d.turn)))
      if(p.office>=5&&p.office<=7)lines.push(term.has(k)&&term.size>=2?'当季要务及另一差事均已办好，校考可凭实绩争席。':
        (p.office===5&&b.voice.peak<6?'首次候妃，久候另议资历。':'')+'办好本季要务和另一差事，协理满四季更有利。')
    }
    if(b.notice>=d.turn-8&&b.notice>=0)lines.push(p.office===QUEEN?
      '复查前要完成本季重点宫务和另一件事，或亲自妥善处理一件案件。':'将复核你的履历，可办好两类差事，或凭专长与荐言争取留任。')
    if(b.ruling)lines.push('「'+matters[b.ruling.id][0]+'」还有 '+(b.petition+3-d.turn)+' 旬回禀。'+(b.notice>=0&&b.notice+9<b.petition+3?'赶不上本次复议。':''))
  }
  if(p.office===QUEEN){
    const v=b.voice
    lines.push('掌印以来已亲裁 '+v.decree+' 案。'+(v.trust<=-3?'积怨渐深，须留意复议。':v.trust>=3?'众人遇事愿来求你。':''))
    if(v.debts.length)lines.push('旧案还有 '+v.debts.length+' 件待看后效。')
  }
  return lines.join('')
}
function merits(h,d,r,focus=commission(h,d)){
  const i=r.i,p=d.people[i],jobs=recent(d,p),done=successful(jobs)
  const good=jobs.filter(a=>a[2]>0).length,miss=jobs.length-good
  const duty=done.size*3+good+jobs.filter(a=>a[2]===2).length-miss*3+
    (done.has(focus)?4:0)
  const g=grounds(h,d,r,duty),v=p.serviceBook.voice
  const conduct=Math.min(recentOffenses(d,p),5)*2.2+(p.banUntil>d.turn?14:0)
  const experience=v.branch===4&&v.result===1&&d.turn-v.decided<36&&p.office<v.from?7:0
  const score=g.best+Math.min(4,g.next*.15)+experience+Math.min(4,Math.max(0,p.affection)/210)+
    Math.min(3,g.regard/26)+family(r,d)-Math.min(5,g.rivals*1.25)-conduct+v.trust+
    (lot(h,Math.floor((d.turn+6)/36),r.index+7801)-.5)*8
  return {...g,duty,children:g.kin.length,done,miss,score}
}
export function standingCase(h,d,r=h.rows[h.me]){
  const g=merits(h,d,r),p=d.people[r.i],v=p.serviceBook.voice
  const line=g.best<10?'还没有人替你递话。':(g.k===7?'特别恩旨仍有效，但平时的表现也会被考虑。':'近日以「'+paths[g.k]+'」最有分量。')
  const notice=v.pending?'荐帖已发，余 '+(v.sent+2-d.turn)+' 旬。':g.active>=0?'「'+paths[g.active]+'」的荐言还管用 '+(v.grace+21-d.turn)+' 旬。':''
  const history=v.streak>=2&&d.turn-v.grace<36?'「'+paths[v.backed]+'」接连获荐 '+v.streak+' 次。':''
  return {line,notice:notice+history,climate:g.m.text,offers:recommendations(h,d,r,g),gate:p.office===8?queenRequirement(h,d,r):''}
}
export function petitionSeat(h,d,r,k){
  if(!int(k,0,6)||d.people[r.i].dead||d.people[r.i].serviceBook.voice.retired>=0)throw Error('此时不能递荐帖。')
  return sendPetition(h,d,r,standingCase(h,d,r).offers[k])
}
// Long service gives the woman herself a choice over a year's credit.
// The same offer is available to NPCs. It is never mandatory for promotion.
export function favors(h,d,r){
  const i=r.i,p=d.people[i],b=p.serviceBook,v=b.voice
  if(v.retired>=0||d.turn-(r.joined??0)<432||p.dead||p.banUntil>d.turn||p.office<5||p.office>7||
     b.acting<4||p.honor<need[p.office]||!filled(d,p.office+1)||v.pending||
     v.turned>=0&&d.turn-v.turned<36||p.energy<8)return []
  const kin=d.children.filter(k=>k.mother===i||k.guardian===i)
    .filter(k=>k.bonds[i]<100||k.favor<1000).sort((a,b)=>a.bonds[i]-b.bonds[i])[0]
  const friend=h.rows.filter(a=>a.i!==i&&!d.people[a.i].dead&&d.people[a.i].banUntil<=d.turn&&
    d.links[i][a.i]>=20&&d.people[a.i].honor<need[d.people[a.i].office])
    .sort((a,b)=>d.people[a.i].honor-d.people[b.i].honor)[0]
  const self=d.court?.clans[d.family?.[i]?.father??i]
  return [
    kin&&{n:0,aim:'child',kin,title:'为'+kin.name+'求御前指教',desc:'亲近 +'+Math.min(12,100-kin.bonds[i])+'，父皇好感 +'+Math.min(32,1000-kin.favor)},
    self&&(self.merit<100||self.heat>0)&&{n:1,aim:'family',title:'替家门求一次核功',desc:'家门功绩 +'+Math.min(8,100-self.merit)+'，非议 −'+Math.min(15,self.heat)},
    friend&&{n:2,aim:'friend',friend,title:'为'+friend.name+'请赏',desc:'对方威望 +'+Math.min(36,need[d.people[friend.i].office]-d.people[friend.i].honor)+'，交情 +'+Math.min(8,100-d.links[i][friend.i])}
  ].filter(Boolean)
}
// A demotion leaves one job unfinished. A full senior consort may
// also act on the occupied throne instead of waiting for a vacancy.
export function courtOptions(h,d,r){
  const i=r.i,p=d.people[i],v=p.serviceBook.voice
  if(p.dead||v.retired>=0||p.energy<8||p.banUntil>d.turn)return []
  if(v.loss>=0&&v.decided<v.loss&&d.turn-v.loss<18){
    return [
      {n:3,title:'把旧部荐给掌事',desc:'看旧部能否立足 · 若成可得太后嘉许'},
      {n:4,title:'和旧部重核任内差簿',desc:'成则一年内复任有据，若见疏漏则失威望'},
      {n:5,title:'备足盘缠，送她归里',desc:'支银 18 两 · 了却牵挂，平息家门议论',blocked:p.silver<18}
    ]
  }
  const q=d.people.findIndex(x=>!x.dead&&x.office===9)
  if(p.office!==8||p.honor<need[8]||q<0||p.hold>d.turn||d.turn-p.rankTurn<9||
     (v.challenged>=0&&d.turn-v.challenged<36)||v.branch>=3&&v.result===-1)return []
  const name=h.rows[q].name,seat=d.people[q]
  const pending=seat.serviceBook.notice>=0&&d.turn-seat.serviceBook.notice<9
  return [
    !pending&&d.turn-seat.rankTurn>=36&&{n:6,title:'请核中宫履职，愿代掌宫务',target:q,
      desc:'与'+name+'交情 −12 · 下次季度考核比照两人功过，落选损威望'},
    {n:7,title:'为'+name+'分理积案',target:q,
      desc:'放下本季争议 · 成则交情与太后好感上升，中宫公信增加'}
  ].filter(Boolean)
}
function chooseOffice(h,d,r,n){
  const o=courtOptions(h,d,r).find(x=>x.n===n&&!x.blocked)
  if(!o)throw Error('眼下不能这样安排。')
  const i=r.i,p=d.people[i],v=p.serviceBook.voice
  Object.assign(v,{branch:n,decided:d.turn,target:o.target??-1,result:-1})
  p.energy-=8
  if(n===5)p.silver-=18
  if(n>=6)v.challenged=d.turn
  if(n===6){
    const j=o.target
    d.links[i][j]=d.links[j][i]=Math.max(-100,d.links[i][j]-12)
    if(j===h.me)record(d,r.name+'具疏请核中宫履职，愿代掌宫务。交情 −12。',6)
  }
  const line=o.title+'。'+(n===5?'支银 18 两。':n===6?'与中宫交情 −12。':'')+
    (n===6?'下次季度考核呈报，若获准还会另行复查。':'三旬后有回信。')
  if(i===h.me)record(d,line,4)
  return line
}
function officeMorning(h,d,r){
  const i=r.i,p=d.people[i],v=p.serviceBook.voice,n=v.branch,j=v.target
  if(p.dead||n<3||v.result>=0||(n===6?!reviewDay(d.turn):d.turn-v.decided<3))return
  const other=d.people[j],roll=lot(h,v.decided,3700+r.index+n)
  const able=p.banUntil<=d.turn
  let line,ok=false
  if(n===3){
    ok=able&&roll<.54+regard(r,p)/300
    line=ok?'女史留下旧部教新人誊簿，太后看出了你识人用人的本事。':'旧下属没能留下，向你行礼道别，去了尚衣局。'
    if(ok)p.elder=Math.min(100-r.initialRegard,p.elder+5)
  }else if(n===4){
    const m=merits(h,d,r)
    ok=able&&roll<clamp(.44+m.done.size*.09-m.miss*.10+(m.active>=0?.15:0),.12,.9)
    const delta=prestige(d,i,ok?22:-9,'重核旧差')
    line=(ok?'值班记录找到了漏记的功劳。年内复任时，这页账可作证据。':'簿上还少一页签押，内务府驳回了复议。')+(delta?'威望 '+(delta>0?'+':'')+delta+'。':'')
  }else if(n===5){
    ok=true
    familyEcho(d,i,3,-8,'安置旧部')
    line='她已回到故里。家书里夹着她母亲绣的一片新叶，家门议论渐歇。'
  }else if(!other||other.dead||other.office!==9||p.office!==8||!able){
    line='两宫批回原疏。现在人事已改，前议作罢。'
  }else if(n===6){
    const own=merits(h,d,r),against=merits(h,d,h.rows[j])
    const exposed=other.serviceBook.voice.trust<1||against.miss>=2
    ok=!queenRequirement(h,d,r)&&own.score+roll*14>against.score+(exposed?0:11)
    if(!ok)prestige(d,i,-16,'代掌疏驳回')
    line=ok?'代掌疏留中，两宫答允复核凤印。':'代掌疏被驳回，众人议论你求进太急，威望 −16。'
  }else{
    ok=roll<clamp(.55+d.links[i][j]*.003+merits(h,d,r).done.size*.055,.14,.95)
    if(ok){
      p.elder=Math.min(100-r.initialRegard,p.elder+4)
      d.links[i][j]=d.links[j][i]=Math.min(100,d.links[i][j]+9)
      other.serviceBook.voice.trust=Math.min(10,other.serviceBook.voice.trust+2)
      if(j===h.me)record(d,r.name+'替你核清了一笔旧账。积案渐少，底下人也服气。',4)
    }
    line=ok?'积案清了大半。皇后派人还了笔砚，太后也夸你识大体。':'旧册上有两道不同的批示，只好退回重查。'
  }
  v.result=Number(ok)
  if(i===h.me){record(d,line,4);report(d,line,'旨意')}
  if(ok)publicDeed(d,i,['替旧部求得教习差事。','重核任职期间值班记录，追回旧功。','护送旧部还乡。','请核中宫履职，获准复议。','为皇后分理积案。'][n-3])
}
// If the empress names the player, asking is not acceptance. A pending
// 0.18 commission with no stored reply also goes back to the ministry.
export function officeRequest(h,d){
  const me=d.people[h.me]
  if(me.dead)return null
  const r=h.rows.find(a=>{
    const p=d.people[a.i],b=p.serviceBook,o=b.ruling
    return !p.dead&&o?.n===1&&o.j===h.me&&o.consent===0&&d.turn<b.petition+3
  })
  if(!r)return null
  const b=d.people[r.i].serviceBook
  return {issuer:r.name,title:matters[b.ruling.id][0],ruling:b.ruling,due:b.petition+3,
    why:me.banUntil>d.turn?'禁足中':me.energy<8?'精力不足':''}
}
function answerOffice(h,d,n){
  const req=officeRequest(h,d)
  if(!req)throw Error('眼下没有待答的宫务。')
  if(n===8&&req.why)throw Error(req.why)
  req.ruling.consent=n===8?1:-1
  if(n===8)d.people[h.me].energy-=8
  const text='「'+req.title+'」'+(n===8?'你接过了'+req.issuer+'递来的簿子。办好或没有查清，等回报时见分晓。':
    '你婉拒了'+req.issuer+'的托付，交由内务府接手。')
  record(d,text,4)
  return text
}
export function turnFavor(h,d,r,n){
  if(r.i===h.me&&(n===8||n===9))return answerOffice(h,d,n)
  if(n>=3)return chooseOffice(h,d,r,n)
  const o=favors(h,d,r).find(x=>x.n===n)
  if(!o)throw Error('眼下不能转恩。')
  const i=r.i,p=d.people[i],b=p.serviceBook
  b.voice.turned=d.turn;b.voice.benefit=n
  b.acting-=4;p.energy-=8
  prestige(d,i,-96,'转恩请赏')
  let story,peer=-1
  if(n===0){
    const k=o.kin
    k.bonds[i]=Math.min(100,k.bonds[i]+12)
    k.favor=Math.min(1000,k.favor+32)
    story=k.name+'从御前回来，揣了一张写满批注的纸，执意要先给你看。'
  }else if(n===1){
    familyEcho(d,i,8,-15,'让封核功')
    story='朝中重核了旧年的功劳。家书里头，父老第一次没有催你求个更高的位分。'
  }else{
    peer=o.friend.i
    const gain=prestige(d,peer,36,'故人转恩')
    d.links[i][peer]=d.links[peer][i]=Math.min(100,d.links[i][peer]+8)
    story=o.friend.name+'捧着赏单来谢。「我没想过，你会把这一年的辛苦让给我。」'
    if(peer===h.me)record(d,r.name+'将一年的协理功劳让给了你。威望 +'+gain+'，交情 +8。',4)
  }
  publicDeed(d,i,'让出一年协理之功，'+o.title+'。')
  const line=story+'　威望 −96，协理 −4 季。'
  if(i===h.me)record(d,line,4)
  return line
}
const pastAim=(d,r)=>d.people[r.i].past?.aim?.kind||''
export function npcRecommend(h,d,r,aim=pastAim(d,r)){
  const p=d.people[r.i],v=p.serviceBook.voice
  if(v.retired>=0||p.office===QUEEN||p.dead||p.banUntil>d.turn||p.energy<8)return false
  const drive=initiative(h,r)
  if((p.office===8||v.loss>=0&&v.decided<v.loss)&&lot(h,d.turn,r.index+7333)<(aim==='office'?.20:.12)){
    const options=courtOptions(h,d,r).filter(x=>!x.blocked)
    const preferred=p.office===8&&options[0]?.n>=6?(drive>.55||r.nature===4?6:7):
      p.past?.aim?.kind==='office'?4:r.nature===3?5:3
    if(options.some(x=>x.n===preferred)){
      chooseOffice(h,d,r,preferred)
      return true
    }
  }
  if(d.turn-(r.joined??0)>=432&&p.past?.aim&&p.serviceBook.acting>=4&&
    p.serviceBook.notice<d.turn-9&&lot(h,d.turn,r.index+5201)<.16-drive*.09){
    const o=favors(h,d,r).find(x=>x.aim===p.past.aim.kind)
    if(o&&(o.n!==2||p.past.aim.peer===o.friend.i||d.links[r.i][o.friend.i]>=45)){
      turnFavor(h,d,r,o.n)
      return true
    }
  }
  // These other requests are not a petition. A prior petition cannot
  // prevent an NPC from using the same publicly available office options.
  if(v.pending||p.energy<9||v.sent>=0&&quarter(d.turn)===quarter(v.sent))return false
  const nearSeat=p.honor>=need[p.office]*.7
  const rate=((drive>.72?.19:drive>.3?.08:.035)+(aim==='office'?.08:0)+(nearSeat?.06:0))*(aim==='guard'?.55:1)
  if(lot(h,d.turn,r.index+2345)>Math.min(.36,rate))return false
  const g=merits(h,d,r)
  const choices=recommendations(h,d,r,g).filter(a=>!a.why)
  const favored={child:0,favor:2,office:4,friend:5,family:6}[aim]
  const value=a=>a.chance*30+g.rates[a.k]+(a.k===favored?9:0)
    -(a.repeat?4:0)+(p.silver<20&&a.price? -6:0)+lot(h,d.turn,911+r.index*7+a.k)*12
  choices.sort((a,b)=>value(b)-value(a))
  if(!choices.length)return false
  sendPetition(h,d,r,choices[0])
  return true
}
const reviewDay=t=>(t+6)%9===0
const nextReview=t=>9-(t+6)%9
// A public description of eligible residents, not a promise or a look into
// hidden scores. Read time and service from the same records as the review.
function tenure(h,d,grade,i){
  const p=d.people[i],r=h.rows[i]
  // Chambers settle at different speeds. Public term dates do not change
  // with the latest rivals, nor when the player opens the book again.
  const extra=Math.floor(lot(h,p.rankTurn,r.index+6050)*4)
  return [27,36,45][grade-6]+9*extra
}
function mayAdvance(d,p,level){
  return !p.dead&&!(p.serviceBook.voice.retired>=0)&&p.office===level&&p.honor>=need[level]&&p.banUntil<=d.turn&&
    p.hold<=d.turn&&p.rankTurn<d.turn
}
// Public gates are computed from the exact eligibility conditions. They are
// guidance, not hidden merit scores or a promise of the next appointment.
export function promotionChecklist(h,d,i=h.me){
  const p=d.people[i],r=h.rows[i],level=p.office
  if(p.dead||p.serviceBook.voice.retired>=0||level>=QUEEN)return []
  const grade=level+1,cap=need[level],n=seats[grade],used=holders(d,grade)
  const list=[
    {label:'威望',ok:p.honor>=cap,detail:p.honor>=cap?'已经足够':'还差 '+(cap-p.honor)+' 点'},
    {label:'位分名额',ok:!filled(d,grade),detail:n?used+' / '+n+'，'+(used>=n?'须候缺或等复议':'仍有空缺'):'此位分无人数上限'},
    {label:'任期与复议',ok:p.rankTurn<d.turn&&p.hold<=d.turn,detail:p.rankTurn>=d.turn?'本旬刚受封':p.hold>d.turn?'再等 '+(p.hold-d.turn)+' 旬':'目前可参与评议'},
    {label:'宫中处分',ok:p.banUntil<=d.turn,detail:p.banUntil>d.turn?'禁足余 '+(p.banUntil-d.turn)+' 旬':'没有阻挡晋封的禁足'}
  ]
  if(grade===QUEEN){
    const why=queenRequirement(h,d,r)
    list.push({label:'议立资格',ok:!why&&!p.serviceBook.ruling,detail:p.serviceBook.ruling?'试理宫务待回禀':why||'满足议立基本条件，仍须接受问话和竞争'})
  }
  return list
}
export function waitingList(h,d){
  const p=d.people[h.me],level=p.office,grade=level+1
  if(!p.dead&&level===8&&p.honor>=need[8]&&filled(d,9)){
    const j=d.people.findIndex(a=>!a.dead&&a.office===9),a=d.people[j]
    const wait=a.serviceBook.notice===d.turn+nextReview(d.turn)-9?'凤印待复核。':
      d.turn-a.rankTurn<36?'掌印未满一年。':'可在册中请核履职，或为中宫分忧。'
    const left=p.serviceBook.voice.challenged
    return h.rows[j].name+'掌印 '+(d.turn-a.rankTurn)+' 旬。'+wait+
      (left>=0&&d.turn-left<36?'前议未满一年，'+(left+36-d.turn)+' 旬后再请。':'')
  }
  if(p.dead||level<5||level>7||p.honor<need[level]||!filled(d,grade))return ''
  const peers=h.rows.filter(r=>r.i!==h.me&&mayAdvance(d,d.people[r.i],level))
    .sort((a,b)=>d.people[b.i].serviceBook.acting-d.people[a.i].serviceBook.acting)
  const delay=Math.max(0,Math.min(...d.people.map((a,i)=>a.dead||a.office!==grade?Infinity:a.serviceBook.notice>=0?0:tenure(h,d,grade,i)+a.rankTurn-d.turn)))
  const when=nextReview(d.turn)
  const earliest=when+Math.max(0,Math.ceil((delay-when)/9))*9
  const leader=[...peers,h.rows[h.me]].sort((a,b)=>d.people[b.i].serviceBook.acting-d.people[a.i].serviceBook.acting)[0]
  const wait='协理 '+p.serviceBook.acting+' 季。'+(peers.length?'另有 '+peers.length+' 人待议，'+(leader.i===h.me?'你':leader.name)+'资历居前（'+d.people[leader.i].serviceBook.acting+' 季）。':'暂无同阶候选。')
  if(earliest>when)return wait+'在任者任期尚短，最早 '+earliest+' 旬后初议，再隔九旬复核。'
  if(p.ready>=0&&d.turn-p.ready+when<3&&!p.serviceBook.acting)return wait+'本次校考时威望已满不足三旬，下次方可协理。'
  const pending=d.people.some(a=>!a.dead&&a.office===grade&&a.serviceBook.notice>=0&&a.serviceBook.notice===d.turn+when-9)
  return wait+(pending?'上座有人等待回复核，本季表现可能左右去留。':'上座若接连两季落后，才会让位。')
}
function rotate(h,d,level,waiting){
  // A seat can be challenged only after the incumbent has had a term to
  // build a record. Grade the quarter just ended, not the one about to start.
  const grade=level+1
  if(grade===QUEEN||!seats[grade]||!waiting.length||!reviewDay(d.turn))return
  const chairs=h.rows.filter(r=>{
    const p=d.people[r.i]
    return !p.dead&&p.office===grade&&(p.serviceBook.notice===d.turn-9||d.turn-p.rankTurn>=tenure(h,d,grade,r.i))
  })
  const focus=commission(h,{turn:d.turn-1})
  const value=r=>merits(h,d,r,focus).score
  for(const r of waiting){
    const p=d.people[r.i]
    if(d.turn-p.ready<3)continue
    const first=!p.serviceBook.acting
    p.serviceBook.acting=Math.min(999,p.serviceBook.acting+1)
    const beforeSilver=p.silver
    p.silver=Math.min(20000000,p.silver+grade)
    if(r.i===h.me&&p.silver>beforeSilver)record(d,'协理补贴 · 银两 +'+(p.silver-beforeSilver)+' 两。',4)
    if(r.i===h.me&&first){
      record(d,'位次虽满，两宫命你协理宫务。每季威望已满受委，另给银 '+grade+' 两，履历计入复议。',4)
      report(d,'内务府送来协理名帖，嘱你在位分册里留意本季差事。','旨意')
    }
  }
  if(!chairs.length)return
  // Waiting credit survives a transient loss of prestige, but not a change
  // of office. Every candidate still has to refill the bar and be free to act.
  const candidates=waiting.filter(r=>d.people[r.i].serviceBook.acting).map(r=>{
    const p=d.people[r.i],own=value(r),terms=p.serviceBook.acting
    // Keep accruing seniority in a crowded court. A hard cap here leaves
    // equally senior women sorted by their birth family's prominence forever.
    const term=successful(recent(d,p).filter(a=>a[0]>=d.turn-9))
    const credit=Math.min(terms,12)*(grade===6?1.65:1.35)+Math.sqrt(Math.max(0,terms-12))*2.6+
      (term.has(focus)&&term.size>=2?(terms>=4?10:5):0)
    // An overlooked first appointment to one of the four ordinary
    // chairs gets a seniority hearing. It never carries to the seal.
    const first=grade===6&&Math.max(p.serviceBook.voice.peak,r.initialLevel)<6
    const fresh=first?Math.min(44,terms*1.6):0
    return {r,own,total:own+credit+fresh,season:own+Math.min(10,terms*2)+(term.has(focus)&&term.size>=2?5:0)}
  }).sort((a,b)=>b.total-a.total)
  const reviewed=chairs.map(r=>({r,total:value(r),warn:d.people[r.i].serviceBook.notice===d.turn-9}))
    .sort((a,b)=>Number(b.warn)-Number(a.warn)||a.total-b.total)
  // Four seats with a long queue can be reviewed in parallel. Each name and
  // each chair appears at most once, and prior warnings always come first.
  const count=grade!==6?1:candidates.length>=7?2:1
  if(count>=2){
    // Keep a place on the shortlist for recent achievement even when
    // twenty other households are waiting. The other places honour time.
    const head=candidates.splice(0,count-1)
    candidates.sort((a,b)=>b.season-a.season)
    candidates.unshift(...head)
  }
  for(let j=0;j<count&&candidates[j]&&reviewed[j];j++){
    const best=candidates[j],incumbent=reviewed[j]
    const chair=d.people[incumbent.r.i]
    const settled=Math.min(9,Math.max(0,90-d.turn+chair.rankTurn)/6)
    if(best.total>incumbent.total+(grade-5)*3+settled)
      reconsider(h,d,level,focus,best,incumbent)
  }
}
function reconsider(h,d,level,focus,best,atRisk){
  const {r,warn}=atRisk,p=d.people[r.i],b=p.serviceBook
  if(!warn){
    b.notice=d.turn
    if(r.i===h.me){
      const line='两宫命内务府下季复查你的差事。'+best.r.name+'协理日久，已有为她进言的。'
      record(d,line,4);report(d,line,'旨意')
    }
    return
  }
  // Once warned, two different good duties including this quarter's assignment
  // are a defence against a purely senior challenger.
  const term=recent(d,p).filter(a=>a[0]>=b.notice)
  const proof=successful(term)
  const g=merits(h,d,r,focus)
  const proven=proof.size>=2&&proof.has(focus)
  const solid=proven||g.best>=37||g.active>=0
  const advantage=Math.min(12,Math.max(0,(d.turn-p.rankTurn-54)/6))
  if(solid&&best.own<=atRisk.total+(proven?11:4)-advantage&&best.total<atRisk.total+(proven?53:36)-advantage){
    if(r.i===h.me)record(d,'本季荐言与功过已经核明，两宫仍命你居原位。',4)
    return
  }
  const why=term.length===0?'经复议，另有更得两宫属意者':term.some(a=>!a[2])?'经复议，近季办差失察':'经两季校考，协理者功绩居先'
  issue(h,d,r.i,level,why,true)
  issue(h,d,best.r.i,level+1,nomination(h,d,best.r))
}
// At a great age an NPC may petition to retire without misconduct.
// This does not take a scarce rank from anyone, clear her family ties, or
// terminate the campaign. A pending ruling gets its proper hearing first.
function relinquish(h,d,r){
  const i=r.i,p=d.people[i],b=p.serviceBook
  if(i===h.me||b.ruling||b.notice===d.turn-9||p.banUntil>d.turn||d.night)return false
  const age=ageAt(r.p.age,birthdayOf(h,d,i),d.turn,r.joined??0)
  const end=61+Math.floor(lot(h,0,r.index+611)*11)
  if(age<end||d.turn-p.rankTurn<36*(age>=77?2:8))return false
  const home=move(h,d,i,5,true),old=p.honor
  Object.assign(p,{rankTurn:d.turn,office:5,hold:d.turn,ready:-1,honor:Math.min(need[5]-1,Math.max(0,p.honor))})
  Object.assign(b,{notice:-1,acting:0,debate:-1,rescue:-1})
  Object.assign(b.voice,{retired:d.turn,peak:9,pending:false})
  log(p,d.turn,'归印荣养',p.honor-old)
  const text='皇后'+r.name+'年届'+age+'，亲自递上凤印，愿在内苑静养。两宫准其荣养，另开新议。'+home
  record(d,text,6)
  publicDeed(d,i,'亲呈凤印，自请荣养。'+home)
  d.writs.push({kind:'edict',i,from:9,to:5,title:'归印荣养',text})
  return true
}
function examineSeal(h,d){
  const r=h.rows.find(a=>!d.people[a.i].dead&&d.people[a.i].office===QUEEN)
  if(!r)return
  const p=d.people[r.i],b=p.serviceBook
  if(d.turn-p.rankTurn<36||relinquish(h,d,r))return
  const witness=merits(h,d,r)
  // A reigning empress can face a rival at a great review. A hearing
  // always lasts two seasons. No unannounced removal based on a draw.
  const audit=d.turn>=144&&Math.floor((d.turn+6)/9)%12===0
  const warned=b.notice===d.turn-9
  const challenge=h.rows.find(a=>{
    const q=d.people[a.i],v=q.serviceBook.voice
    return !q.dead&&q.office===8&&v.branch===6&&v.result===1&&v.target===r.i&&
      v.decided+nextReview(v.decided)===(warned?b.notice:d.turn)
  })
  const long=d.turn-p.rankTurn>=288
  const lapse=p.banUntil>d.turn?'身在禁足':b.voice.trust<=-4?'旧案积怨未清':witness.miss>=2?'接连失察':
    p.affection<100&&regard(r,p)<30?'失信于两宫':
    !witness.done.size&&d.turn-b.petition>18?'半年未见理事':
    challenge?'皇贵妃请核历年功过':audit&&(long||b.voice.trust<=0)?'大计之年，众议未服':
    warned?'上季所议仍未释疑':''
  const rival=!!challenge||lapse&&h.rows.some(a=>{
    const q=d.people[a.i]
    return a.i!==r.i&&!q.dead&&q.office>=7&&q.banUntil<=d.turn&&!queenRequirement(h,d,a)&&
      merits(h,d,a).score>witness.score+(b.voice.trust<=-4?0:long?1:7)
  })
  const proof=successful(b.jobs.filter(a=>a[0]>=b.notice))
  const repaired=warned&&p.banUntil<=d.turn&&(b.rescue>=b.notice||
    proof.size>=2&&(proof.has(commission(h,{turn:d.turn-1}))||b.voice.trust>=2))
  if(!rival||repaired){
    if(warned&&r.i===h.me)record(d,'两宫复核旧案，命你继续执掌凤印。',4)
    b.notice=-1
  }else if(warned){
    lower(h,d,r.i,1,'接连两季复议，'+lapse+'，难再统摄六宫')
  }else{
    b.notice=d.turn
    const text='太后命内务府复查中宫事宜。因'+lapse+'，下季将议凤印去留。'
    if(r.i===h.me){
      const remedy=text+'九旬后复查。办好本季要务与另一类差事，或最晚在复查前三旬亲裁得当，可为自己分说。'
      record(d,remedy,6);report(d,remedy,'旨意')
    }else record(d,text,4)
  }
}
// A single outstanding constituency can sponsor a woman neither palace
// would have nominated on its own. Birth and adoption use the same bonds.
function queenRequirement(h,d,r){
  const p=d.people[r.i],v=p.serviceBook.voice
  if(d.turn-(r.joined??0)<36)return '立后须本人入宫满一年'
  if(p.affection>=180&&regard(r,p)>=30)return ''
  const g=merits(h,d,r)
  if(auspice(v,d.turn)||g.best>=25&&p.affection>=0&&g.regard>=5)return ''
  if(p.affection<0||g.regard<5)return '皇帝或太后不信任你，需要先改善关系或等待特别恩旨'
  return '帝心 180、太后好感 30 可请议，有一途突出也可破格'
}
export function constraint(h,d,i){
  const r=h.rows[i],p=d.people[i],n=p.office+1
  if(p.dead)return '旧事已止'
  if(p.serviceBook.voice.retired>=0)return '已归印荣养'
  if(p.honor<=below&&p.office)return '威望尽失，明晨议降'
  if(p.honor<0)return '威望跌至 −12 将议降位'
  if(n>QUEEN)return '执掌凤印，每季可亲裁一案'
  if(p.banUntil>d.turn)return '禁足期间暂缓晋封'
  if(p.serviceBook.ruling&&n===QUEEN)return '试理待回禀，暂缓议后'
  if(p.hold>d.turn&&p.hold-p.rankTurn>1)return '再过 '+(p.hold-d.turn)+' 旬复议'
  if(filled(d,n))return n===QUEEN?'中宫已有主，须候缺':ranks[n]+'已满，候缺中。'+nextReview(d.turn)+' 旬后校考'
  const unmet=n===QUEEN&&queenRequirement(h,d,r)
  if(unmet)return unmet
  return p.honor>=need[p.office]?'已足，明晨议封':''
}
const questions=[
  {title:'凤印之前 · 一册旧账',text:'太后将一册旧账搁在你手边。「入冬的炭已经发尽，偏殿里却有人受了寒。若你掌印，这事怎么处置？」',
    choices:[['先拨自己宫里的炭，明早逐宫查验。',3,'天未亮，偏殿先燃起了炭火。'],['调出库簿，与各宫领取的凭条逐一核对。',1,'两处错填的宫名很快被圈了出来。'],['请各宫主位来，当面议定补发的章程。',2,'各宫当场签字，答应下来了今后的分例。']]},
  {king:true,title:'凤印之前 · 空着的席位',text:'合宫宴前，两位妃嫔为一张座位签争执。皇帝挥退别人，把那张签子递来。「将来你坐在朕身边，这张签放在哪儿？」',
    choices:[['查旧规矩定席，亲自送她们入座。',0,'你扶着两人落座，乐声恰好响起。'],['另开一席，请久病初愈的几位同坐。',4,'临窗添了几只暖炉，宴席上渐渐有了笑声。'],['问清座位签为何更换，再按礼次落座。',1,'原来有人抄错了姓氏，座位签当场换了回来。']]},
  {title:'凤印之前 · 一纸家书',text:'太后看着一封拆过的家书。「若来日你父亲有事相求，这封信要送往哪里？」',
    choices:[['公事交给负责的官员，家常话另写一封信吧。',0,'你裁开了两页信纸。'],['先去见陛下，请他过目。',2,'内侍展开奏匣，接过了信。'],['请其他人查清原因，臣妾先回避。',1,'你把印匣推离了手边。']]},
  {king:true,title:'凤印之前 · 书房的灯',text:'皇帝在廊下停了步。「有个孩子日日读书至夜半，还是背不出昨日的文章。若由你教他呢？」',
    choices:[['先叫他休息，明早陪他一起念。',3,'书房的灯终于灭了。'],['要他把那篇文章讲给幼弟幼妹听。',1,'孩子磕磕绊绊地把意思说清了。'],['请先生另选择一项本，因材施教。',4,'书案上多了一卷新翻开的书。']]},
  {title:'凤印之前 · 旧案余波',text:'太后案头摊着几册旧案。「同一件事，看着人下了轻重不同的罚。你若接手，当怎样服众？」',
    choices:[['从自己宫里查起，先明示私心。',2,'你先呈了自己宫里的旧档。'],['请当事人各自作证，再断轻重。',1,'两份供词分放在案头。'],['订下例条，往后都按惯例行事。',0,'一纸新例被夹进了案卷。']]},
  {king:true,title:'凤印之前 · 宴罢',text:'「筵席散了，御膳房说这一回省了四十两。朕是该赏，还是该问？」皇帝示意你看那页账。',
    choices:[['查省在何处，再论功过。',1,'你挑出两笔不合时价的支出。'],['先问过下厨的，看有没有克扣人手。',3,'厨下几位掌勺的按顺序回了话。'],['把各项开销张榜，供各宫核对。',4,'长廊下挂出一幅明细。']]},
  {title:'凤印之前 · 借来的绣样',text:'「有人说这绣样是她画的，献礼的人却拿得出底稿。」太后问，「这份赏赐又给谁？」',
    choices:[['请两人各自续画缺的一角。',4,'窗前铺开两张一样大小的纸。'],['暂时搁置赏赐，查清来处再说。',0,'赏匣又合上了。'],['问她们可愿将各自的功劳分开说。',3,'一人说起描线，一人说起配色。']]},
  {king:true,title:'凤印之前 · 雨夜巡宫',text:'「西院漏雨，东院两人争执，另有一封加急的家信。」皇帝把三道帖子送到你面前。「先往哪儿？」',
    choices:[['亲去西院安顿住处，余事分派。',3,'你取下灯笼，领人先往西院去了。'],['先止住东院的争执，拨空屋避雨。',2,'争执声停了下来，空屋也点了灯。'],['分三路去，限半个时辰来报。',4,'三人各领了一道令牌。']]}
]
const hearings=[
  {title:'子凭母贵',text:'太后翻开皇嗣名册。「若明天掌了凤印，自己的孩子与别人的孩子犯同样的错呢？」',choices:[['先问孩子原委，再同罚。',1,'两份口供递了上来。'],['由师傅按旧规矩断，我回避。',0,'师傅接过了名册。'],['我先向两位孩子赔失教之过。',3,'小手握住了你的袖子。']]},
  {king:true,title:'帘后之言',text:'「你常往母后宫里去。若朕与她意见相左，你听谁的？」',choices:[['请陛下让我把原因问清。',1,'他示意你坐下详谈。'],['请让我在两宫之间走一趟。',2,'门外备下了肩舆。'],['家事听慈训，国事听圣裁。',0,'皇帝将折子放在了一边。']]},
  {title:'独宠之疑',text:'太后叫你看御前起居册。「若册上只有一个人的名字，能听见几座宫里的话？」',choices:[['重排请安次序，亲自去听。',0,'纸上添了一行小字。'],['愿请久未露面的姐妹一同来。',3,'廊外多摆了几张凳子。'],['陛下自有判断，我只求问心无愧。',4,'太后抬眼看了你许久。']]},
  {king:true,title:'谁握着证词',text:'皇帝压着一封未署名的状纸。「若握证的人也不清白，这证词还算不算？」',choices:[['分案查办，证与人各归其位。',1,'两只空卷宗摆到了案头。'],['许她自首，换一份真证。',2,'一张免罪的文书留了半行空白。'],['不记私功，依律追究。',0,'掌事收走了那张状纸。']]},
  {title:'空下来的掌事位',text:'「你手上的差事从未断过。如果是病了，谁能接这本账？」',choices:[['让几位女史各领一册。',2,'女史们围了上来。'],['写下核账之法，谁都能来接。',1,'一本新册摊开了。'],['挑一个最小的徒弟，慢慢教。',3,'年轻女史在阶下跪谢。']]},
  {king:true,title:'旧友的私情',text:'「今天替你说话的人，若明天都来讨赏呢？」',choices:[['明列功次，不许私请。',0,'赏簿盖上了印。'],['自备薄礼，谢她们相知。',3,'你留下了一张私账。'],['她们求的未必是赏，先听听。',4,'传话人领命而去。']]},
  {title:'门楣',text:'太后问：「亲族荐你为后，想从你这里得到什么？」',choices:[['家人平安，至于富贵不敢求。',3,'太后推来一盏热茶。'],['请把外家的账也递上来。',1,'帘外响起了翻页声。'],['从今天起家书只许谈家常。',0,'家书重新封起。']]},
  {king:true,title:'天降的名签',text:'「抽中了你的名字，连朕也意外。若宫里有人不服呢？」',choices:[['将名签交付宗室复核。',0,'名签送往宗正寺。'],['给我一季，先做一件让人服气的事。',4,'案前的沙漏被翻了过来。'],['请不服的人也来提一件难事。',2,'空白的奏纸发到了各宫。']]}
].map(q=>({...q,title:'凤印之前 · '+q.title}))
export function coronation(h,d,r=h.rows[h.me]){
  const p=d.people[r.i],qtr=quarter(d.turn)
  const idx=recentOffenses(d,p)&&qtr%3===0?4:Math.floor(lot(h,qtr,r.index+71)*questions.length)
  const work=merits(h,d,r)
  const q=d.turn>=72&&lot(h,qtr,408+r.index)<.58?hearings[work.k]:questions[idx]
  const note=recentOffenses(d,p)?'案卷里压着旧日的过失。':work.miss?'最上头是前些时办砸的那件差事。':
    work.done.size>=3?'几处掌事都在你的值班记录上署了名。':work.allies>=2?'有几位妃嫔递了联名的荐帖。':
    work.children?'案旁还放着皇嗣起居册。':'礼官捧来了你的履历。'
  const who=q.king?h.world.king:h.world.mother
  const styles=['守礼有度','问清原委','有话直说','先安人心','自有主意']
  const clue=styles[who.style.indexOf(Math.max(...who.style))]
  return {...q,text:note+(q.king?'陛下':'太后')+'素来欣赏'+clue+'的人。'+q.text}
}
function answerValue(h,r,q,n){
  const style=q.choices[n][1],{king,mother}=h.world
  const court=q.king?king.style[style]*2+mother.style[style]:mother.style[style]*2+king.style[style]
  return court*2.05+(style===r.nature?2:0)
}
// The speaker knows her own nature and the disposition of the person
// asking. Reading the room is imperfect, even with a great deal of wit.
export function audienceReply(h,d,r,q=coronation(h,d,r)){
  const wit=fineOf(r.p,d.people[r.i].gains)[4]/1000
  const who=q.king?h.world.king:h.world.mother
  const likely=q.choices.map(([,style],n)=>who.style[style]*(.5+wit)+
    (r.nature===style?2.2-wit:0)+(lot(h,d.turn,1660+3*r.index+n)-.5)*(6-3*wit))
  return likely.indexOf(Math.max(...likely))
}
// One court, one current public concern. It changes with the times, never
// on reload. No family, fertility or play style permanently bars a candidate.
function sealDoubt(h,d,r){
  if(d.turn<72)return ''
  const p=d.people[r.i],b=p.serviceBook
  if(b.debate>=0&&d.turn-b.debate>=36)return ''
  const g=merits(h,d,r)
  if(g.k===7||g.best>=36||g.active===g.k||b.rescue>=p.rankTurn)return ''
  const doubt=[
    g.close>0||g.born>=3?'':'宗室想知道孩子是否愿意亲近你。',
    b.voice.visits>=5?'':'太后还在等你亲来问安。',
    p.resonance>=8||d.beloved===r.i?'':'宫中只见恩赏，还未见得长久。',
    g.clout>=34&&recentOffenses(d,p)<2?'':'旧案未平，后宫恐你牵涉其中。',
    g.done.size>=3&&!g.miss?'':'近半年的值班记录还缺几件拿得出手的功劳。',
    g.witnesses||g.sworn?'':'人人愿来参加宴席，谁肯在难处替你说话？',
    g.backing>=45?'':'朝中有议，需家门拿出清白的履历。'
  ][g.k]
  if(!doubt)return ''
  const left=b.debate<0?36:36-d.turn+b.debate
  return doubt+'也可另求有力荐言。'+(b.debate<0?'初议后也可留任一年以释疑。':'再历 '+left+' 旬，旧议可息。')
}
// A court may ask the senior consort to demonstrate a specific governing
// priority. The policy is fixed for the reign. Both actors see the request,
// and an extended term in office is an alternative to passing a trial.
function trialPolicy(h,d,p){
  const b=p.serviceBook
  if(d.turn<72||p.office<7||p.office>=QUEEN||b.rescue>=p.rankTurn||
    b.debate>=0&&d.turn-b.debate>=54||filled(d,QUEEN))return -1
  const preference=lot(h,0,3611)
  if(preference>=.62)return -1
  return (Math.floor(preference*5)+h.emperorId+h.world.mother.style.indexOf(2)+3)%3
}
function trialHint(n,b,d){
  const wish=['先解决宫人的困难，希望你愿意拿出自己的银子帮忙。','要看你能不能安排人把这件差事办好。','库房银两紧张，需要控制本月开支。'][n]
  return '两宫要皇贵妃试着管理宫务。'+wish+(b.debate<0?'也可自初议起留任一年半免试。':'留任满 '+(b.debate+54-d.turn)+' 旬亦可免试。')
}
function consider(h,d,r,n){
  const p=d.people[r.i],q=coronation(h,d,r),choice=q.choices[n]
  if(!choice)throw Error('请先回话。')
  const m=merits(h,d,r)
  // High favour has diminishing returns. The court weighs the performances
  // of other senior consorts as well as the reply. Preserve the draw on reload.
  const rivals=h.rows.filter(a=>a.i!==r.i&&!d.people[a.i].dead&&d.people[a.i].office>=6&&
    d.people[a.i].banUntil<=d.turn)
  const pressure=Math.max(0,...rivals.map(a=>merits(h,d,a).score))
  const early=d.turn<72
  const support=early?(m.done.size>=2&&m.allies>=2||m.best>=28&&(m.children>0||d.beloved===r.i||m.done.size>=3||m.active>=0)):
    m.best>=23||m.best>=18&&m.next>=16
  const answer=answerValue(h,r,q,n),time=Math.min(6,(d.turn-p.rankTurn)/12)
  const trust=m.score+answer+time+lot(h,d.turn,r.index+98)*16-8
  const challenger=!early&&rivals.some(a=>d.people[a.i].office>=7&&merits(h,d,a).score>=m.score-5)
  const threshold=early?30:32+clamp((pressure-28)*.58,0,19)+lot(h,0,155)*8+
    (challenger?4:0)+(m.k===m.m.watch?4:0)
  if(r.i===h.me)record(d,q.title+'。你答道「'+choice[0]+'」'+choice[2],4)
  const trial=trialPolicy(h,d,p)
  const doubt=trial>=0?trialHint(trial,p.serviceBook,d):sealDoubt(h,d,r)
  const offended=answer<0&&pressure>m.score-12&&d.turn>=72
  if(support&&trust>=threshold&&!doubt&&!offended){
    issue(h,d,r.i,QUEEN,causes[m.k])
    p.serviceBook.voice.reply=choice[1]
    if(r.i===h.me)d.writs.at(-1).text=choice[2]+'\n太后亲手将凤印放在你掌心。\n'+d.writs.at(-1).text
  }else{
    p.hold=d.turn+9
    if(p.serviceBook.debate<0)p.serviceBook.debate=d.turn
    if(r.i===h.me){
      const why=doubt||(!support?'还没有足够有力的证据。膝下、两宫、差事、旧案，哪一处也可立身。':
        offended?'这番回话，怕难服众。':challenger||pressure>m.score?'另有人在争这方印，你若有新的证据，不如呈来。':
        '今天所议，还有异声。请再候一季。')
      const text=choice[2]+(q.king?'皇帝摆了摆手。':'太后放下笔。')+'「'+why+'」\n威望保留，'+(doubt?'每季复核，疑虑消解后再召问。':'三个月后再议。')
      record(d,text,4)
      d.writs.push({kind:'delay',i:r.i,from:p.office,to:p.office,title:'暂缓册立',text})
    }
  }
}

// A court reports a real deed more loudly than an old reputation. These
// values use the same saved records for every resident and add no new schema.
export function seasonalCredit(d,p,g){
  const recent=t=>Number.isInteger(t)&&t>=0&&t<=d.turn&&d.turn-t<=9
  const v=p.serviceBook.voice
  const livingProof=[
    g.tended>0,
    recent(v.tea),
    recent(p.lastVisit)||recent(p.lastGarden)||recent(p.lastMail),
    recent(p.inquest?.last)||recent(p.inquest?.tried),
    p.serviceBook.jobs.some(a=>a[2]>0&&recent(a[0])),
    recent(v.sent)&&v.kind===5||p.past?.papers?.some(a=>recent(a[0])&&a[5]>0&&a[5]<4),
    g.backing>=28&&recent(v.sent)&&v.kind===6,
    false
  ]
  // Select precisely one case instead of accumulating every route at once.
  // An older top reputation does not suppress this season's actual achievement.
  const amounts=g.rates.map((value,k)=>{
    if(value<15)return 0
    const strength=clamp(Math.floor(value/3),0,14)
    if(k===7)return Math.min(5,strength)
    if(g.active===k||livingProof[k])return strength
    return Math.max(1,Math.floor(strength*(p.office>=5?.38:.7)))
  })
  const amount=Math.max(...amounts)
  return {amount,route:amounts[g.k]===amount?g.k:amounts.indexOf(amount)}
}
export function omenCredit(p,turn){
  if(!auspice(p.serviceBook.voice,turn))return 0
  const elapsed=turn-p.serviceBook.voice.omens
  // The public decree opens doors, not a continuous free rank ladder.
  return Math.max(3,Math.round((12+p.office)* (1-elapsed/108)))
}
function monthly(h,d,r){
  const p=d.people[r.i],i=r.i
  if(p.dead||p.serviceBook.voice.retired>=0||p.banUntil>d.turn||p.honor<=below)return
  const months=month(d.turn-(r.joined||0))
  if(!months)return
  const v=p.serviceBook.voice
  if(v.tea>=0&&d.turn-v.tea>9)v.visits=Math.max(0,v.visits-1)
  if(p.office!==QUEEN){
    if(auspice(v,d.turn))prestige(d,i,omenCredit(p,d.turn),'恩诏余荫')
    if(grace(v,d.turn)>=0)prestige(d,i,3,'内廷荐言')
    if(months%3===0){
      const g=merits(h,d,r)
      if(g.tended){
        const gain=prestige(d,i,6+Math.min(6,g.tended*3),'宗室考察教养')
        if(i===h.me&&gain&&months%12===0){
          const child=g.kin.find(k=>k.bonds[i]>=50&&k.visits[i]>=0&&d.turn-k.visits[i]<=18)
          const msg=d.turn-child.born<36?'听见你走近，便伸手朝你要抱。':d.turn-child.born<216?'在宴席上认出你，挪了挪凳子要挨着你坐。':'当着皇族亲属的面提起你陪伴的日子。'
          record(d,(child.name||'孩子')+msg+'皇族亲属记下了这份情分。威望 +'+gain,5)
        }
      }
      if(g.best>=15){
        const credit=seasonalCredit(d,p,g)
        prestige(d,i,credit.amount,causes[credit.route])
      }
    }
  }
  prestige(d,i,1+(months>=12&&p.office<5?1:0),months>=12?'久居宫中':'入宫资历')
  if(months%3===0)prestige(d,i,family(r,d),'家门声望')
  const elder=regard(r,p)
  if(elder>=45||elder>=30&&months%2===0)prestige(d,i,1,'太后嘉许')
  if(p.affection<0)prestige(d,i,-3,'御前失宠')
  else if(p.affection>=300&&months%2===0)prestige(d,i,1,'圣眷优渥')
}
function reason(p){
  const last=p.ledger.find(e=>e.delta>0)?.why
  if(last==='皇嗣降生'||last==='诊得喜脉')return '绵延皇脉，阖宫同庆'
  if(last?.endsWith('献礼')||last?.endsWith('赴宴'))return '节宴承欢，才仪俱佳'
  if(last==='太后嘉许'||last==='侍奉太后')return '侍奉长辈，孝敬有加'
  if(last==='承办宫务'||last==='宫务有功')return '襄理宫务，处事得宜'
  if(last==='御前赏赐'||last==='灯下相伴'||last==='御前伴驾')return '侍奉有仪，甚合朕心'
  return '入宫以来，勤谨有加'
}
function nomination(h,d,r){
  const g=merits(h,d,r)
  return g.best>=16?causes[g.k]:reason(d.people[r.i])
}
// Occasional amnesties use one draw per court, independent of the player.
// They never displace a living queen or erase an offence.
function unexpected(h,d){
  if(d.turn<36||d.turn%36!==12||lot(h,d.turn,875)>.32)return
  const list=h.rows.filter(r=>{
    const p=d.people[r.i]
    return !p.dead&&p.serviceBook.voice.retired<0&&p.office<9&&p.banUntil<=d.turn&&recentOffenses(d,p)<=1&&!auspice(p.serviceBook.voice,d.turn)
  })
  const r=list[Math.floor(lot(h,d.turn,876)*list.length)]
  if(!r)return
  const p=d.people[r.i]
  p.serviceBook.voice.omens=d.turn
  prestige(d,r.i,90,'特旨赐恩')
  const line=['太庙祈福抽得你的名签','一张旧年赏单遗漏了你的名字，今天补赐','太后重翻秀女旧册，只在你名下点了朱砂'][Math.floor(lot(h,d.turn,877)*3)]
  const text=(r.i===h.me?line+'，得特旨赐恩':'宫中逢喜，'+r.name+'得特旨赐恩')+'。以后两年三个月，议位另有优待。'
  record(d,text,6);publicDeed(d,r.i,'逢恩典，名列赐封册。')
}
export function reviewRanks(h,d){
  unexpected(h,d)
  for(const r of h.rows){
    const line=petitionMorning(h,d,r,prestige)
    if(line)report(d,line,'旨意')
  }
  for(const r of h.rows){
    followOrders(h,d,r,prestige,matters)
    settleOrder(h,d,r)
    officeMorning(h,d,r)
  }
  for(const r of h.rows){
    const p=d.people[r.i]
    if(!p.dead&&p.honor<=below)lower(h,d,r.i,1,'屡有失仪，威望尽失')
    if(d.turn%3===0)monthly(h,d,r)
  }
  if(reviewDay(d.turn))examineSeal(h,d)
  const applicants=level=>h.rows.filter(r=>mayAdvance(d,d.people[r.i],level))
  // Resolve a challenge for the senior seat before anyone receives the
  // summons. Both the instant NPC reply and the saved player reply see the
  // same incumbent, and a pending audience cannot be invalidated by a swap.
  if(reviewDay(d.turn)&&filled(d,QUEEN-1))rotate(h,d,QUEEN-2,applicants(QUEEN-2))
  // Resolve the highest posts first. A new appointment can free a seat for
  // the next group on this morning, never a second promotion for one person.
  for(let level=QUEEN-1;level>=0;level--){
    if(filled(d,level+1)&&(!reviewDay(d.turn)||level>=QUEEN-2))continue
    const eligible=applicants(level)
    const score=r=>{
      const p=d.people[r.i]
      return level>=5?merits(h,d,r).score+Math.min(24,(d.turn-p.ready)*.36):
        p.affection*.08+regard(r,p)*.4+family(r,d)*2+(d.turn-p.rankTurn)*.08
    }
    if(eligible.length>1&&(!filled(d,level+1)||reviewDay(d.turn))){
      const scores=new Map(eligible.map(r=>[r,score(r)]))
      eligible.sort((a,b)=>(level<5||d.turn<72?d.people[a.i].ready-d.people[b.i].ready:0)||
        scores.get(b)-scores.get(a)||a.entry.dice[0]-b.entry.dice[0])
    }
    for(const r of eligible){
      if(filled(d,level+1))break
      if(level===QUEEN-1){
        const holder=d.people[r.i]
        if(holder.serviceBook.ruling||queenRequirement(h,d,r))continue
        // Review an outstanding request on schedule. Do not summon the
        // same woman each quarter for an answer that cannot yet succeed.
        if(holder.serviceBook.debate>=0&&(trialPolicy(h,d,holder)>=0||sealDoubt(h,d,r))){
          holder.hold=d.turn+9
          continue
        }
        if(r.i===h.me)d.writs.push({kind:'ask',i:r.i,from:level,to:QUEEN,title:'议立中宫',text:''})
        else{
          const q=coronation(h,d,r)
          consider(h,d,r,audienceReply(h,d,r,q))
        }
      }else issue(h,d,r.i,level+1,nomination(h,d,r))
    }
    if(level<QUEEN-2&&seats[level+1]&&filled(d,level+1))rotate(h,d,level,eligible.filter(r=>d.people[r.i].office===level))
  }
  // A prior warning expires even when its challenger leaves the race.
  if(reviewDay(d.turn))for(const p of d.people){
    if(p.serviceBook.notice>=0&&d.turn-p.serviceBook.notice>=9)p.serviceBook.notice=-1
  }
}
export function atDesk(d){
  return d.at===-1&&d.ap>0&&!d.night&&!d.royal&&!d.nursery&&!d.event&&!d.story&&!d.trip&&!d.affair&&!d.scheme
}
export const awaiting=d=>!!d.writs?.length&&atDesk(d)
export function accept(h,d,action,n){
  const event=d.writs[0]
  if(!event||!awaiting(d))throw Error('眼下并无谕旨。')
  if(event.kind==='ask'){
    if(action!=='queenReply'||!int(n,0,2))throw Error('请先回禀两宫。')
    d.writs.shift()
    consider(h,d,h.rows[h.me],n)
  }else{
    if(action!=='rankAccept')throw Error('请先听旨。')
    d.writs.shift()
  }
}

// One optional decision in a quarter, at the cost of that month's regular
// commission. A second scene after three xun uses the actual person designated.
const matters=[
  ['库房漏雨','几箱绢帛淋了雨，管事想从众人月钱里扣。','买下湿绢作衬里','托人查验仓门','照库册追偿','湿绢晒干后做成了两百个护膝。','查出了屋瓦上的旧裂。','守库的认了短缺，却有两人求调。'],
  ['夜学','几名小宫女想在值夜时跟着女史认字。','另添灯油笔墨','请人轮值授课','课业要让位差事','几个孩子已能照单领物。','案头送来一页新抄的诗。','值夜簿齐整了，练字帖却锁回箱中。'],
  ['归宁书','家乡遭了水灾的宫人求一道出宫探亲的手令。','自掏路费遣人问安','请人代领差遣','守规矩，只许家信','家里回了一封报平安的信。','她赶在换值前回来了。','门籍分毫无误，只是连日有人红着眼。'],
  ['薄礼','宴后剩下的缎子不够每宫一匹。','添银补足各宫','请人搜罗零头拼色','照旧按位分领用','六宫都领了同色绸子。','各色小块竟拼出了一幅百花图。','得赏者来谢，几座偏殿却无人问津。'],
  ['药钱','当值太医为贫病宫人讨一笔药钱。','捐银另置药匣','请人核准药单','先守住本月用度','头一批药包已送去各院。','药单上两味重复的药材被勾了去。','账上留足了银子，求药的人却又来了。'],
  ['旧衣','宫中裁下的旧袍堆了半间屋子。','雇绣娘拆洗改制','请人按颜色分拣','送回内务府封存','新夹衣送到了洒扫宫人手上。','几箱布料重新派上了用场。','库里规整了，领衣的人却空手而归。'],
  ['传膳','年长的宫人提不动沉重的食盒。','添置几副食架','请人另排传膳班次','仍守旧班','食架试过，长廊里再没洒出过热汤。','几个新手分了她们的班。','饭菜送得依旧准时，有人却病倒了。'],
  ['旧乐谱','一场风吹散了乐坊传下的旧谱。','出银请人补录','请人召集旧乐师','改奏现成的曲子','一本新抄的曲谱收入了乐坊。','乐师合着拍子补全了尾声。','排演提早结束，只是那支老曲子到底没了下文。']
,
  ...petitions
]
export function sealCase(h,d,r){
  const i=r.i,p=d.people[i],s=p.serviceBook,season=quarter(d.turn)
  const trial=trialPolicy(h,d,p)
  if(p.dead||p.office!==QUEEN&&(p.office!==QUEEN-1||trial<0))return null
  if(s.ruling||s.petition>=0&&quarter(s.petition)===season)return null
  // One shuffled cycle before a file can return. Saved pending cases
  // reference their original index regardless of subsequent new additions.
  const batch=Math.floor(season/matters.length)
  const order=matters.map((_,n)=>[n,lot(h,batch,n+950)]).sort((a,b)=>a[1]-b[1])
  const id=order[season%matters.length][0],m=matters[id]
  const pool=h.rows.filter(a=>a.i!==i&&!d.people[a.i].dead&&d.people[a.i].serviceBook.voice.retired<0&&d.people[a.i].banUntil<=d.turn)
  const j=pool[Math.floor(lot(h,season,82)*pool.length)]?.i??-1
  const {cost,reason,priority,hints}=orderHints(h,d,p,id,trial,h.rows[j])
  const choices=hints.map((hint,n)=>[m[n+2],hint])
  return {id,j,trial,title:m[0],text:m[1],choices,reason,cost,priority}
}
function order(h,d,r,n){
  const matter=sealCase(h,d,r),i=r.i,p=d.people[i]
  if(!matter||!int(n,0,2))throw Error('本季并无此案。')
  if(n===0&&p.silver<matter.cost)throw Error('私银不足 '+matter.cost+' 两。')
  if(n===0){
    p.silver-=matter.cost
    p.serviceBook.voice.coin=d.turn
  }
  p.lastDuty=p.serviceBook.petition=d.turn
  p.energy-=8;p.at=-1
  p.serviceBook.ruling={id:matter.id,j:matter.j,n,priority:matter.priority}
  if(n===1&&matter.j===h.me){
    p.serviceBook.ruling.consent=0
    const invite=r.name+'托你协办「'+matter.title+'」。三旬内可在宫务册答复，未答会交回内务府。'
    record(d,invite,4);report(d,invite,'旨意')
  }
  const text=(matter.trial>=0?'试理宫务 · ':'中宫亲裁 · ')+matter.title+'。'+matter.choices[n][0]+(n===0?'，支银 '+matter.cost+' 两':'')+'。三旬后回禀。'+(p.serviceBook.notice>=0&&p.serviceBook.notice+9<d.turn+3?'已赶不上本次复审。':'')
  if(i===h.me)record(d,text,4)
  return text
}
function settleOrder(h,d,r){
  const i=r.i,p=d.people[i],s=p.serviceBook
  if(!s.ruling||d.turn<s.petition+3)return
  const {id,j,n,priority,consent}=s.ruling,m=matters[id]
  s.ruling=null
  if(p.dead||p.office<QUEEN-1)return
  const trial=trialPolicy(h,d,p)
  const peer=n===1&&j>=0&&(j!==h.me||consent===1)&&!d.people[j].dead&&d.people[j].serviceBook.voice.retired<0&&d.people[j].banUntil<=d.turn
  let result=m[5+n],value=[4,6,-3][n]
  if(n===0){
    const maid=d.staff?.homes[i].crew[0]
    if(maid)maid.loyalty=Math.min(100,maid.loyalty+3)
  }else if(n===1){
    if(peer){
      const link=d.links[i][j],work=merits(h,d,h.rows[j])
      const good=lot(h,s.petition,j+23)*100<clamp(59+work.duty+link*.35,8,97)
      d.links[i][j]=d.links[j][i]=clamp(link+(good?6:-5),-100,100)
      const amount=prestige(d,j,good?6:-3,good?'协办宫务':'协办失察')
      if(!good){result='交下去的差事没办好，只得打回重办。';value=-5}
      result='经手人'+h.rows[j].name+'回话。'+result
      if(j===h.me)result+='　威望 '+(amount>0?'+':'')+amount
    }else{result='内务府接手了差事，按惯例办结。';value=1}
  }else{
    p.elder=clamp(p.elder+(h.world.mother.name==='尚俭'?4:1),-r.initialRegard,100-r.initialRegard)
    for(const a of h.rows)if(a.i!==i&&!d.people[a.i].dead&&d.people[a.i].office<=5){
      d.links[i][a.i]=d.links[a.i][i]=clamp(d.links[i][a.i]-2,-100,100)
    }
  }
  const label=p.office===QUEEN?'中宫亲裁':'试理宫务'
  // A pending 0.18 case has no priority. Honour the rules under which the
  // old player paid, without retroactively applying the new court's concerns.
  const legacy=priority===undefined
  if(trial===2&&n===2)value=1
  let passed=trial<0?value>0:trial===n&&value>0
  if(p.office===QUEEN){
    if(!legacy){
      if(n===2&&priority===2)value=h.world.mother.name==='尚俭'?6:3
      if(n===0&&priority===1)value=-2
      if(n===0&&priority===2)value=-4
      if(n===1&&priority!==1&&value>0)value=2
      passed=n===priority&&value>0
      if(!passed&&n===1&&peer&&value>0&&d.links[i][j]>=40&&
        lot(h,s.petition,j+73)<.4)passed=true
      result+=passed?'两宫认可了这番处置。':
        ['急处未解，两宫仍要看实效。','两宫还在等可以复核的证据。','两宫要看的是守住旧规矩与开支。'][priority]
    }
    rememberOrder(h,d,r,id,n,n===1&&!peer?-1:j,value)
  }
  if(passed)s.rescue=d.turn
  if(trial>=0)result+=passed?'两宫认可了这回处置，试着管理已毕。':'这番处置未合两宫本意，可下季再试。'
  const delta=prestige(d,i,value,label)
  const text=label+' · '+m[0]+'。'+result
  publicDeed(d,i,text)
  if(i===h.me||n===1&&j===h.me||n===2&&d.people[h.me].office<=5){
    const news=text+(i===h.me&&delta?'　威望 '+(delta>0?'+':'')+delta:'')
    record(d,news,4);report(d,news,'旨意')
  }
}

export const tasks=[
  {name:'核对宫账',skill:8,pass:'你把重记的两笔朱砂钱圈了出来，库里的账终于对上了。',miss:'领取的日子抄错了一旬，账册被退回重誊。'},
  {name:'督制宫衣',skill:9,pass:'你拆开一处不平的接缝，让绣房照着改了。交衣时一件也没有退回。',miss:'衣缘错用了一道纹样，绣房忙到掌灯才赶及。'},
  {name:'排演宫宴',skill:6,pass:'你听出尾声急了一拍，叫乐师看着你的手势再走一遍，恰与上座的时辰相合。',miss:'宴席上乐声起得太早，执事女官只好将人拦在帘子外面。'},
  {name:'领习仪舞',skill:7,pass:'你把难记的步子拆成三段，初次入殿的舞者也走得分毫不差。',miss:'两队舞者在阶前错了方向，宴散后掌事来问缘故。'}
]
export function taskBlock(d,i){
  const p=d.people[i]
  return p.dead||p.serviceBook.voice.retired>=0?'不能承办宫务。':p.banUntil>d.turn?'禁足中，不能承办宫务。':
    month(p.lastDuty)===month(d.turn)?'本月已办过宫务。':p.energy<8?'精力不足。':''
}
export function grant(h,d,r,reason){
  const p=d.people[r.i],reward=8+p.office*2
  p.silver=Math.min(20000000,p.silver+reward)
  const up=prestige(d,r.i,3,'御前赏赐')
  const line=reason+'，御赐纹银 '+reward+' 两。'+(up?'威望 +'+up+'。':'')
  if(r.i===h.me)record(d,line,4)
  return line
}
export function task(h,d,r,n){
  const why=taskBlock(d,r.i)
  if(why||!int(n,0,6))throw Error(why||'请另择一项宫务。')
  if(n>=4)return order(h,d,r,n-4)
  const t=tasks[n],p=d.people[r.i],v=fineOf(r.p,p.gains)
  p.lastDuty=d.turn;p.energy-=8;p.at=-1
  const ability=.75*v[t.skill]+.15*v[4]+.1*v[2]
  const merit=ability+(Math.random()-.5)*620
  const result=merit>=690?2:merit>=240?1:0
  const jobs=p.serviceBook.jobs,last=jobs.at(-1)
  const repeat=last&&last[1]===n&&month(last[0])===month(d.turn)-1
  const urgent=commission(h,d)===n
  const amount=!result?-4:(repeat?result:[0,4,7][result])+(urgent?2:0)
  // Retain the six latest assignments, including mistakes.
  jobs.push([d.turn,n,result])
  if(jobs.length>6)jobs.shift()
  const delta=prestige(d,r.i,amount,['宫务失察','承办宫务','宫务有功'][result])
  const reward=result===2&&!repeat?grant(h,d,r,'内务府呈报了这件差事'):''
  const line=t.name+' · '+(result?t.pass:t.miss)+(result&&repeat?'连领旧差，酬功从薄。':'')+(delta?'　威望 '+(delta>0?'+':'')+delta:'')
  if(r.i===h.me)record(d,line,0)
  return line+(reward?'\n'+reward:'')
}
// A household's ambitions are private. A determined rival invests real
// actions in weak skills, changes commissions and rehearses for feasts.
export function initiative(h,r){
  return lot(h,0,r.index+340)+(lot(h,0,3431)-.5)*.23
}
export function npcTask(h,d,r,priority=false){
  const p=d.people[r.i]
  if(taskBlock(d,r.i))return false
  const alert=p.serviceBook.notice>=0&&d.turn-p.serviceBook.notice<9
  const v=fineOf(r.p,p.gains)
  const ambition=(v[4]-500)/18000+[0,.009,.003,-.007,.014][r.nature]
  const drive=initiative(h,r)
  const rate=(priority?.115:.037)+ambition+(alert?.126:0)+(p.office>=5?.018:0)+
    (drive>.81?.082:drive<.24?-.022:0)
  if(Math.random()>=clamp(rate,.012,.33))return false
  const matter=sealCase(h,d,r)
  if(matter){
    const friend=matter.j>=0&&d.links[r.i][matter.j]>=20
    const kind=friend&&Math.random()<.7?1:p.silver>=matter.cost&&Math.random()<(r.nature===3 ? .78 : .38)?0:
      h.world.mother.name==='尚俭'||Math.random()<.34?2:1
    const follows=matter.trial>=0&&(matter.trial!==0||p.silver>=36)&&
      lot(h,quarter(d.turn),r.index+65)<clamp(.46+v[4]/2300+drive*.13,.48,.96)
    const reads=matter.trial<0&&(matter.priority!==0||p.silver>=matter.cost)&&
      lot(h,quarter(d.turn),r.index+5328)<clamp(.2+v[4]/2500+drive*.14,.15,.75)
    task(h,d,r,4+(follows?matter.trial:reads?matter.priority:kind))
    return true
  }
  const last=p.serviceBook.jobs.at(-1),now=commission(h,d)
  const studied=successful(recent(d,p).slice(-5))
  const scores=tasks.map((t,n)=>v[t.skill]+Math.random()*250+
    (n===now?(alert||drive>.81?430:180):0)+(drive>.81&&!studied.has(n)?410:0)-
    (last&&last[1]===n&&month(last[0])===month(d.turn)-1?drive>.81?490:240:0))
  task(h,d,r,scores.indexOf(Math.max(...scores)))
  return true
}

function restoreServiceBook(b,raw,i){
  if(b===undefined)return serviceBook()
  if(!b||!Array.isArray(b.jobs)||b.jobs.length>6||!int(b.notice,-1,raw.turn)||
    !int(b.acting,0,999)||!int(b.petition,-1,raw.turn))invalid()
  const {notice,acting,petition,rescue=-1,debate=-1}=b
  if(!int(debate,-1,raw.turn))invalid()
  if(!int(rescue,-1,raw.turn))invalid()
  let ruling=null
  if(b.ruling!==null){
    if(!b.ruling||petition<0||raw.turn-petition>=3)invalid()
    const {id,j,n}=b.ruling
    if(!int(id,0,matters.length-1)||!int(n,0,2)||!int(j,-1,raw.people.length-1)||j===i)invalid()
    ruling={id,j,n}
    if(b.ruling.consent!==undefined){
      if(n!==1||j<0||!int(b.ruling.consent,-1,1))invalid()
      ruling.consent=b.ruling.consent
    }
    if(b.ruling.priority!==undefined){
      if(!int(b.ruling.priority,0,2))invalid()
      ruling.priority=b.ruling.priority
    }
  }
  let last=-1
  const jobs=b.jobs.map(a=>{
    if(!Array.isArray(a)||a.length!==3||!int(a[0],0,raw.turn)||month(a[0])<=last||!int(a[1],0,3)||!int(a[2],0,2))invalid()
    last=month(a[0])
    return a.slice()
  })
  const voice=restoreVoice(b.voice,raw.turn,raw.people.length,i)
  if(voice.debts.some(x=>x[2]>=raw.people.length||x[2]===i||x[3]>=matters.length))invalid()
  return {notice,acting,petition,ruling,rescue,jobs,debate,voice}
}
export function restoreRank(r,p,raw,state){
  if(raw.v<7)return startRank(r,state,true)
  const {office,honor,quarters,rankTurn,hold,lastDuty,ready,ledger}=p,t=raw.turn
  if(!int(office,0,QUEEN)||!int(honor,office?below:0,need[office])||
     !int(rankTurn,0,t)||!int(hold,0,t+9)||!int(lastDuty,-1,t)||!int(ready,-1,t)||
     (ready>=0)!==(honor===need[office])||!Array.isArray(quarters)||quarters.length!==3||
     !int(quarters[0],0,palaceNames.length-1)||!int(quarters[1],0,3)||typeof quarters[2]!=='boolean'||
     quarters[2]&&quarters[1]!==0||(quarters[0]===halls.length)!==(office===QUEEN)||
     office===QUEEN&&quarters[1]!==0||!Array.isArray(ledger)||ledger.length>12)invalid()
  return {serviceBook:restoreServiceBook(p.serviceBook,raw,r.i),office,honor,quarters:quarters.slice(),rankTurn,hold,lastDuty,ready,
    ledger:ledger.map(e=>{
      if(!e||!int(e.turn,0,t)||typeof e.why!=='string'||e.why.length>36||!int(e.delta,-440,440))invalid()
      return {turn:e.turn,why:e.why,delta:e.delta}
    })}
}
export function restoreWrits(h,d,raw){
  if(raw.v<7)return
  for(const [n,cap] of seats.entries())if(cap&&holders(d,n)>cap)invalid()
  const rooms=new Map()
  for(const p of d.people){
    if(p.serviceBook.voice.retired>=0&&(p.office!==5||p===d.people[h.me]))invalid()
    const order=p.serviceBook.ruling
    if(order?.consent!==undefined&&order.j!==h.me)invalid()
    if(p.dead)continue
    const [id,wing,alone]=p.quarters
    const used=rooms.get(id)||0,mask=alone?15:1<<wing
    if(used&mask)invalid()
    rooms.set(id,used|mask)
  }
  if(!Array.isArray(raw.writs)||raw.writs.length>Math.max(8,d.people.length+1))invalid()
  d.writs=raw.writs.map(e=>{
    if(!e||!['ask','edict','delay'].includes(e.kind)||!int(e.i,0,h.rows.length-1)||
      !int(e.from,0,QUEEN)||!int(e.to,0,QUEEN)||typeof e.text!=='string'||e.text.length>600||
      typeof e.title!=='string'||e.title.length>30)invalid()
    if(e.kind==='ask'&&(e.i!==h.me||e.from!==8||e.to!==9||d.people[h.me].office!==8||
      d.people[h.me].honor!==need[8]||holders(d,9)||d.ap!==5||d.at!==-1))invalid()
    return {kind:e.kind,i:e.i,from:e.from,to:e.to,text:e.text,title:e.title}
  })
  if(d.writs.filter(e=>e.kind==='ask').length>1)invalid()
}
