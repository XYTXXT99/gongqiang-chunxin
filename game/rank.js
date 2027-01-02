import {report} from './retinue.js?v=1700'
import {halls,ranks} from './selection.js?v=1700'
import {fineOf} from './traits.js?v=1700'
import {record,publicDeed,familyEcho} from './records.js?v=1700'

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
  const credit=!down&&to<QUEEN&&b.acting?Math.min(60,b.acting*6,successful(recent(d,p)).size*15):0
  b.notice=-1;b.acting=0;b.ruling=null;b.debate=-1;b.rescue=-1
  log(p,d.turn,down?'降位后重定':'晋封所用',p.honor-old)
  if(credit)prestige(d,i,credit,'协理积功')
  const title=down?(from===QUEEN?'收回凤印':'降位谕旨'):to===QUEEN?'册立中宫':'晋封圣旨'
  const address=ranks[from]+r.name
  const line=down?address+'，'+reason+'，着降为'+ranks[to]+'。':
    to===QUEEN?address+'，奉太后懿旨，今授金册金宝，册立为皇后，统摄六宫。':
    address+'，'+reason+'，着晋为'+ranks[to]+'。'
  const text=line+relocation+(credit?'协理积功，另记威望 '+credit+'。':'')+'自下月起，月例银'+payScale[to]+'两。'
  record(d,title+' · '+text,6)
  publicDeed(d,i,line+relocation)
  if(!rotation)familyEcho(d,i,down?-6:6,down?10:2,to===QUEEN?'册立中宫':down?'奉旨降位':'奉旨晋封')
  if(i!==h.me&&from!==QUEEN&&to!==QUEEN)
    report(d,address+(down?'奉旨降为':'奉旨晋为')+ranks[to]+'。'+relocation,'旨意')
  if(i===h.me||from===QUEEN||to===QUEEN)d.writs.push({kind:'edict',i,from,to,text,title})
}
export function lower(h,d,i,count,reason){
  const p=d.people[i]
  if(!p.office||p.dead)return ''
  let to=Math.max(0,p.office-count)
  while(filled(d,to))to--
  issue(h,d,i,to,reason)
  return ranks[to]
}
// A quarter's commission never changes when a panel is reopened. The score
// is private: only a consort's own duties and public appointments are shown.
const quarter=t=>Math.floor((t+6)/9)
function lot(h,t,key){
  let x=h.seed^Math.imul(t+5,0x9e3779b1)^Math.imul(key+13,0x85ebca6b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
function serviceBook(){
  return {jobs:[],notice:-1,acting:0,petition:-1,ruling:null,rescue:-1,debate:-1}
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
    if(p.office>=7&&p.office<QUEEN)lines.push('议后时，陛下尤重'+['六宫人望','办差少有失察','善养皇嗣或广结善缘','办妥当季要务','兼擅数职','门庭清誉或六宫人望'][h.emperorId]+'。')
    if(p.office>=7&&p.office<QUEEN){
      const doubt=sealDoubt(h,d,r)
      const trial=trialPolicy(h,d,p)
      if(trial>=0)lines.push(trialHint(trial,b,d))
      if(doubt)lines.push(doubt)
    }
    if(b.acting){
      lines.push('已协理 '+b.acting+' 季。')
      const term=successful(jobs.filter(a=>quarter(a[0])===quarter(d.turn)))
      if(p.office===5)lines.push(term.has(k)&&term.size>=2?'当季要务及另一差事均已办妥，校考可凭实绩争席。':
        '久候者按年资复议。办妥当季要务和另一类差事，也能凭实绩争席。')
    }
    if(b.notice>=d.turn-8&&b.notice>=0)lines.push(p.office===QUEEN?
      '凤印待复议。须在本季办妥两类差事，或妥善亲裁一案。':'两宫将复核你的差事，宜办好时务，多结善缘。')
    if(b.ruling)lines.push('差事还有 '+(b.petition+3-d.turn)+' 旬回禀。')
  }
  return lines.join('')
}
function merits(h,d,r,focus=commission(h,d)){
  const i=r.i,p=d.people[i],jobs=recent(d,p),done=successful(jobs)
  const good=jobs.filter(a=>a[2]>0).length,miss=jobs.length-good
  const duty=done.size*3+good+jobs.filter(a=>a[2]===2).length-miss*3+
    (done.has(focus)?4:0)
  const links=d.links[i].filter((v,j)=>!d.people[j].dead&&d.people[j].banUntil<=d.turn)
  const allies=links.filter(v=>v>=30).length,rivals=links.filter(v=>v<=-30).length
  const children=d.children.filter(k=>k.mother===i||k.guardian===i).length
  const elder=regard(r,p),clan=d.court?.clans[i]
  const support=clamp(allies*3-rivals*2,-6,10)
  const conduct=Math.min(5,p.offenses)*3+(p.banUntil>d.turn?12:0)
  const backing=clamp((clan?.merit??50)-(clan?.heat??50),-60,60)/15+family(r,d)*1.5
  const favor=clamp(p.affection,-100,700)/70+elder/11+(d.beloved===i?3:0)
  const care=Math.min(3,children)*2
  return {duty,allies,children,done,miss,backing,score:duty+support+care+favor+backing-conduct}
}
const reviewDay=t=>(t+6)%9===0
const nextReview=t=>9-(t+6)%9
function rotate(h,d,level,waiting){
  // A seat can be challenged only after the incumbent has had a term to
  // build a record. Grade the quarter just ended, not the one about to start.
  const grade=level+1
  if(grade===QUEEN||!seats[grade]||!waiting.length||!reviewDay(d.turn))return
  const chairs=h.rows.filter(r=>{
    const p=d.people[r.i]
    return !p.dead&&p.office===grade&&d.turn-p.rankTurn>=[27,36,45][grade-6]
  })
  const focus=commission(h,{turn:d.turn-1})
  const value=r=>merits(h,d,r,focus).score
  for(const r of waiting){
    const p=d.people[r.i]
    if(d.turn-p.ready<3)continue
    const first=!p.serviceBook.acting
    p.serviceBook.acting=Math.min(999,p.serviceBook.acting+1)
    p.silver=Math.min(20000000,p.silver+grade)
    if(r.i===h.me&&first){
      record(d,'位次虽满，两宫命你协理宫务。每季满望受委，另给银 '+grade+' 两，履历计入复议。',4)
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
    const credit=terms*(grade===6?4:3)+(term.has(focus)&&term.size>=2?8:0)
    return {r,own,total:own+credit,season:own+Math.min(12,terms*2)+(term.has(focus)&&term.size>=2?8:0)}
  }).sort((a,b)=>b.total-a.total)
  const reviewed=chairs.map(r=>({r,total:value(r),warn:d.people[r.i].serviceBook.notice===d.turn-9}))
    .sort((a,b)=>Number(b.warn)-Number(a.warn)||a.total-b.total)
  // Four seats with a long queue can be reviewed in parallel. Each name and
  // each chair appears at most once, and prior warnings always come first.
  const count=grade!==6?1:candidates.length>=13?3:candidates.length>=6?2:1
  if(count>=2){
    // Keep a place on the shortlist for recent achievement even when
    // twenty other households are waiting. The other places honour time.
    const head=candidates.splice(0,count-1)
    candidates.sort((a,b)=>b.season-a.season)
    candidates.unshift(...head)
  }
  for(let j=0;j<count&&candidates[j]&&reviewed[j];j++){
    const best=candidates[j],incumbent=reviewed[j]
    if(best.total>incumbent.total+(grade-5)*3)
      reconsider(h,d,level,focus,best,incumbent)
  }
}
function reconsider(h,d,level,focus,best,atRisk){
  const {r,warn}=atRisk,p=d.people[r.i],b=p.serviceBook
  if(!warn){
    b.notice=d.turn
    if(r.i===h.me){
      const line='两宫命内务府下季复审你的差事。'+best.r.name+'协理日久，已有为她进言的。'
      record(d,line,4);report(d,line,'旨意')
    }
    return
  }
  // Once warned, two different good duties including this quarter's assignment
  // are a defence against a purely senior challenger.
  const term=recent(d,p).filter(a=>a[0]>=b.notice)
  const proof=successful(term)
  if(proof.size>=2&&proof.has(focus)&&best.own<=atRisk.total+3&&(best.total<atRisk.total+65||proof.size===3)){
    if(r.i===h.me)record(d,'本季差事办得妥帖，两宫复核后仍命你居原位。',4)
    return
  }
  const why=term.length===0?'经复议，近季未领差事':term.some(a=>!a[2])?'经复议，近季办差失察':'经两季校考，协理者功绩居先'
  issue(h,d,r.i,level,why,true)
  issue(h,d,best.r.i,level+1,'久任协理，考绩出众')
}
function examineSeal(h,d){
  const r=h.rows.find(a=>!d.people[a.i].dead&&d.people[a.i].office===QUEEN)
  if(!r)return
  const p=d.people[r.i],b=p.serviceBook
  if(d.turn-p.rankTurn<36)return
  const witness=merits(h,d,r)
  const lapse=p.banUntil>d.turn?'身在禁足':witness.miss>=2?'接连失察':
    p.affection<100&&regard(r,p)<30?'失信于两宫':
    !witness.done.size&&d.turn-b.petition>18?'半年未见理事':''
  const rival=lapse&&h.rows.some(a=>{
    const q=d.people[a.i]
    return a.i!==r.i&&!q.dead&&q.office>=7&&q.banUntil<=d.turn&&q.affection>=180&&
      regard(a,q)>=30&&merits(h,d,a).score>witness.score+8
  })
  const warned=b.notice===d.turn-9
  const repaired=warned&&(b.rescue>=b.notice||successful(b.jobs.filter(a=>a[0]>=b.notice)).size>=2)
  if(!rival||repaired){
    if(warned&&r.i===h.me)record(d,'两宫复核旧案，命你继续执掌凤印。',4)
    b.notice=-1
  }else if(warned){
    lower(h,d,r.i,1,'接连两季复议，'+lapse+'，难再统摄六宫')
  }else{
    b.notice=d.turn
    const text='太后命内务府复查中宫事宜。因'+lapse+'，下季将议凤印去留。'
    if(r.i===h.me){
      const remedy=text+'本季办妥两类差事，或亲裁一案有功，可保凤印。'
      record(d,remedy,6);report(d,remedy,'旨意')
    }else record(d,text,4)
  }
}
function queenRequirement(r,p,t){
  if(t-(r.joined??0)<36)return '立后须本人入宫满一年'
  if(p.affection<180)return '立后须皇帝好感达到 180'
  if(regard(r,p)<30)return '立后须太后好感达到 30'
  return ''
}
export function constraint(h,d,i){
  const r=h.rows[i],p=d.people[i],n=p.office+1
  if(p.dead)return '旧事已止'
  if(p.honor<=below&&p.office)return '威望尽失，明晨议降'
  if(p.honor<0)return '威望跌至 −12 将议降位'
  if(n>QUEEN)return '执掌凤印，每季可亲裁一案'
  if(p.banUntil>d.turn)return '禁足期间暂缓晋封'
  if(p.serviceBook.ruling&&n===QUEEN)return '试理待回禀，暂缓议后'
  if(p.hold>d.turn&&p.hold-p.rankTurn>1)return '再过 '+(p.hold-d.turn)+' 旬复议'
  if(filled(d,n))return n===QUEEN?'中宫已有主，须候缺':ranks[n]+'已满，候缺中。'+nextReview(d.turn)+' 旬后校考'
  const unmet=n===QUEEN&&queenRequirement(r,p,d.turn)
  if(unmet)return unmet
  return p.honor>=need[p.office]?'已足，明晨议封':''
}
const questions=[
  {title:'凤印之前 · 一册旧账',text:'太后将一册旧账搁在你手边。「入冬的炭已经发尽，偏殿里却有人受了寒。若你掌印，这事怎么处置？」',
    choices:[['先拨自己宫里的炭，明早逐宫查验。',3,'天未亮，偏殿先燃起了炭火。'],['调出库簿，与各宫领用的凭条逐一核对。',1,'两处错填的宫名很快被圈了出来。'],['请各宫主位来，当面议定补发的章程。',2,'诸宫当场画押，应下了今后的分例。']]},
  {king:true,title:'凤印之前 · 空着的席位',text:'合宫宴前，两位妃嫔为一张席签争执。皇帝挥退旁人，把那张签子递来。「将来你坐在朕身边，这张签放在哪儿？」',
    choices:[['查旧例定席，亲自送她们入座。',0,'你扶着两人落座，乐声恰好响起。'],['另开一席，请久病初愈的几位同坐。',4,'临窗添了几只暖炉，席间渐渐有了笑声。'],['问清席签为何更换，再按礼次落座。',1,'原来有人抄错了姓氏，席签当场换了回来。']]},
  {title:'凤印之前 · 一纸家书',text:'太后看着一封拆过的家书。「若来日你父亲有事相求，这封信要送往何处？」',
    choices:[['把公事交回有司，家常话另写一封。',0,'你裁开了两页信纸。'],['先去见陛下，请他过目。',2,'内侍展开奏匣，接过了信。'],['让旁人查清来由，臣妾回避。',1,'你把印匣推离了手边。']]},
  {king:true,title:'凤印之前 · 书房的灯',text:'皇帝在廊下停了步。「有个孩子日日读书至夜半，还是背不出昨日的文章。若由你教他呢？」',
    choices:[['先叫他歇下，明早陪他一起念。',3,'书房的灯终于灭了。'],['要他把那篇文章讲给幼弟幼妹听。',1,'孩子磕磕绊绊地把意思说清了。'],['请先生另择一本，因材施教。',4,'书案上多了一卷新翻开的书。']]},
  {title:'凤印之前 · 旧案余波',text:'太后案头摊着几册旧案。「同一件事，看着人下了轻重不同的罚。你若接手，当怎样服众？」',
    choices:[['从自己宫里查起，先明示私心。',2,'你先呈了自己宫里的旧档。'],['请当事人各自作证，再断轻重。',1,'两份供词分放在案头。'],['订下例条，往后都照例行事。',0,'一纸新例被夹进了案卷。']]},
  {king:true,title:'凤印之前 · 宴罢',text:'「筵席散了，御膳房说这一回省了四十两。朕是该赏，还是该问？」皇帝示意你看那页账。',
    choices:[['查省在何处，再论功过。',1,'你挑出两笔不合时价的支出。'],['先问过下厨的，看可曾克扣人手。',3,'厨下几位掌勺的依次回了话。'],['把各项用度张榜，供诸宫核对。',4,'长廊下挂出一幅明细。']]},
  {title:'凤印之前 · 借来的绣样',text:'「有人说这绣样是她画的，献礼的人却拿得出底稿。」太后问，「这份赏赐又给谁？」',
    choices:[['请两人各自续画缺的一角。',4,'窗前铺开两张一样大小的纸。'],['暂缓赏赐，查清来处再说。',0,'赏匣又合上了。'],['问她们可愿将各自的功劳分开说。',3,'一人说起描线，一人说起配色。']]},
  {king:true,title:'凤印之前 · 雨夜巡宫',text:'「西院漏雨，东院两人争执，另有一封加急的家信。」皇帝把三道帖子送到你面前。「先往哪儿？」',
    choices:[['亲去西院安顿住处，余事分派。',3,'你取下灯笼，领人先往西院去了。'],['先止住东院的争执，拨空屋避雨。',2,'争执声停了下来，空屋也点了灯。'],['分三路去，限半个时辰来报。',4,'三人各领了一道令牌。']]}
]
export function coronation(h,d,r=h.rows[h.me]){
  const p=d.people[r.i],qtr=quarter(d.turn)
  const idx=p.offenses&&qtr%3===0?4:Math.floor(lot(h,qtr,r.index+71)*questions.length)
  const q=questions[idx],work=merits(h,d,r)
  const note=p.offenses?'案卷里压着旧日的过失。':work.miss?'最上头是前些时办砸的那件差事。':
    work.done.size>=3?'几处掌事都在你的差簿上署了名。':work.allies>=2?'有几位妃嫔递了联名的荐帖。':
    work.children?'案旁还放着孩子们的功课。':'礼官捧来了你的履历。'
  return {...q,text:note+q.text}
}
function answerValue(h,r,q,n){
  const style=q.choices[n][1],{king,mother}=h.world
  const court=q.king?king.style[style]*2+mother.style[style]:mother.style[style]*2+king.style[style]
  return court*1.6+(style===r.nature?2:0)
}
// One court, one current public concern. It changes with the times, never
// on reload. No family, fertility or play style permanently bars a candidate.
function sealDoubt(h,d,r){
  if(d.turn<72)return ''
  const p=d.people[r.i],b=p.serviceBook
  if(b.debate>=0&&d.turn-b.debate>=36)return ''
  const now=Math.floor((d.turn+6)/144),focus=Math.floor(lot(h,now,954)*5)
  const other=d.people.filter((q,j)=>j!==r.i&&!q.dead)
  const sworn=d.links[r.i].filter((v,j)=>j!==r.i&&!d.people[j].dead&&v>=60).length
  const witnesses=other.filter(q=>q.past.friend===r.i&&q.past.faith>=4).length
  const clan=d.court?.clans[r.i]
  const past=recent(d,p)
  const doubt=[
    sworn>=Math.min(other.length,2)?'':'六宫怕新后孤立，盼有两位挚友作保。',
    !clan||clan.merit>=clan.heat+15||witnesses>=2?'':'朝中议论外戚。家门须有清誉，或曾为两位妃嫔践约。',
    past.filter(a=>a[2]===2).length>=4?'':'内务府正清旧账，近半年须办出四次上等差事。',
    witnesses>=2||sworn&&witnesses?'':'太后在意旧诺。须曾为两人践约，或既有挚友又有人记得你践约。',
    d.children.some(k=>k.guardian===r.i&&k.bonds[r.i]>=50)||sworn>=2?'':'太后挂心皇嗣，盼见母子亲厚，或两位挚友作保。'
  ][focus]
  if(!doubt)return ''
  const left=b.debate<0?36:36-d.turn+b.debate
  return doubt+(b.debate<0?'初议后也可留任一年以释疑。':'再历 '+left+' 旬，旧议可息。')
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
  const wish=['先解宫人之急，愿见你自掏私银。','要看你能否托人办妥差事。','库中吃紧，须守住本月用度。'][n]
  return '两宫要皇贵妃试理宫务。'+wish+(b.debate<0?'也可自初议起留任一年半免试。':'留任满 '+(b.debate+54-d.turn)+' 旬亦可免试。')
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
  const support=Number(m.done.size>=2)+Number(m.allies>=2||m.done.size===4&&!m.miss)+Number(m.children>0)+
    Number(m.backing>=4)+Number(d.beloved===r.i)
  const answer=answerValue(h,r,q,n),time=Math.min(8,(d.turn-p.rankTurn)/9)
  const trust=m.score+answer+time+lot(h,d.turn,r.index+98)*12-6
  // A strong rival or a court shaken by scandal can insist on a fresh
  // record. Both the emperor's interests and the dowager's counsel matter.
  const dynasty=lot(h,0,155)
  const mandate=[m.allies>=2,m.miss===0&&m.done.size>=3,m.children>0||m.allies>=3,
    m.done.has(commission(h,d)),m.done.size>=3&&m.miss<=1,m.backing>=3||m.allies>=3][h.emperorId]
  const challenger=d.turn>=72&&rivals.some(a=>{
    const q=d.people[a.i]
    return q.office>=7&&q.affection>=180&&regard(a,q)>=30&&merits(h,d,a).score>=m.score-9
  })
  const threshold=42+clamp((pressure-35)*.65,0,20)+Math.round(dynasty*8)+(mandate?-3:6)+(challenger?7:0)
  if(r.i===h.me)record(d,q.title+'。你答道「'+choice[0]+'」'+choice[2],4)
  const trial=trialPolicy(h,d,p)
  const doubt=trial>=0?trialHint(trial,p.serviceBook,d):sealDoubt(h,d,r)
  const offended=answer<0&&pressure>m.score-12&&d.turn>=72
  if(support>=2&&trust>=threshold&&!doubt&&!offended){
    issue(h,d,r.i,QUEEN,'')
    if(r.i===h.me)d.writs.at(-1).text=choice[2]+'\n太后亲手将凤印放在你掌心。\n'+d.writs.at(-1).text
  }else{
    p.hold=d.turn+9
    if(p.serviceBook.debate<0)p.serviceBook.debate=d.turn
    if(r.i===h.me){
      const why=doubt?doubt:offended?'六宫正看着你，这番回话未能服众。':m.done.size<2?'只善一事，如何兼顾六宫？往后换两桩差事给我们看。':
        m.allies<2&&m.done.size<4?'若无人作保，可曾想过把四样差事都办得妥帖？':
        m.miss?'差簿上还有疏失，容我们再看一季。':answer<0?'这句话未尽合心，改日再答。':
        challenger||pressure>m.score?'六宫另有贤名在外之人，还要看尔等各自的本事。':'掌印之事，容我们再想想。'
      const text=choice[2]+(q.king?'皇帝摆了摆手。':'太后放下笔。')+'「'+why+'」\n威望保留，'+(doubt?'每季复核，疑虑消解后再召问。':'三个月后再议。')
      record(d,text,4)
      d.writs.push({kind:'delay',i:r.i,from:p.office,to:p.office,title:'暂缓册立',text})
    }
  }
}

function monthly(h,d,r){
  const p=d.people[r.i],i=r.i
  if(p.dead||p.banUntil>d.turn||p.honor<=below)return
  const months=month(d.turn-(r.joined||0))
  if(!months)return
  prestige(d,i,1+(months>=12?1:0),months>=12?'久居宫中':'入宫资历')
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
export function reviewRanks(h,d){
  for(const r of h.rows)settleOrder(h,d,r)
  for(const r of h.rows){
    const p=d.people[r.i]
    if(!p.dead&&p.honor<=below)lower(h,d,r.i,1,'屡有失仪，威望尽失')
    if(d.turn%3===0)monthly(h,d,r)
  }
  if(reviewDay(d.turn))examineSeal(h,d)
  const applicants=level=>h.rows.filter(r=>{
    const p=d.people[r.i]
    return !p.dead&&p.office===level&&p.honor>=need[level]&&p.banUntil<=d.turn&&
      p.hold<=d.turn&&p.rankTurn<d.turn
  })
  // Resolve a challenge for the senior seat before anyone receives the
  // summons. Both the instant NPC reply and the saved player reply see the
  // same incumbent, and a pending audience cannot be invalidated by a swap.
  if(reviewDay(d.turn)&&filled(d,QUEEN-1))rotate(h,d,QUEEN-2,applicants(QUEEN-2))
  // Resolve the highest posts first. A new appointment can free a seat for
  // the next group on this morning, never a second promotion for one person.
  for(let level=QUEEN-1;level>=0;level--){
    const eligible=applicants(level)
    const score=r=>{
      const p=d.people[r.i]
      return p.affection*.08+regard(r,p)*.4+family(r,d)*2+(d.turn-p.rankTurn)*.08
    }
    eligible.sort((a,b)=>d.people[a.i].ready-d.people[b.i].ready||score(b)-score(a)||a.entry.dice[0]-b.entry.dice[0])
    for(const r of eligible){
      if(filled(d,level+1))break
      if(level===QUEEN-1){
        const holder=d.people[r.i]
        if(holder.serviceBook.ruling||queenRequirement(r,holder,d.turn))continue
        // Review an outstanding request on schedule. Do not summon the
        // same woman each quarter for an answer that cannot yet succeed.
        if(holder.serviceBook.debate>=0&&(trialPolicy(h,d,holder)>=0||sealDoubt(h,d,r))){
          holder.hold=d.turn+9
          continue
        }
        if(r.i===h.me)d.writs.push({kind:'ask',i:r.i,from:level,to:QUEEN,title:'议立中宫',text:''})
        else{
          const q=coronation(h,d,r)
          const best=q.choices.map((o,n)=>({n,value:answerValue(h,r,q,n)})).sort((a,b)=>b.value-a.value)[0]
          consider(h,d,r,best.n)
        }
      }else issue(h,d,r.i,level+1,reason(d.people[r.i]))
    }
    if(level<QUEEN-2&&seats[level+1]&&filled(d,level+1))rotate(h,d,level,eligible.filter(r=>d.people[r.i].office===level))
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
  ['夜学','几名小宫女想在值夜时跟着女史认字。','另添灯油笔墨','请人轮值授课','课业要让位差事','几个孩子已能照单领物。','案头送来一页新抄的诗。','值夜簿齐整了，习字帖却锁回箱中。'],
  ['归宁书','家乡遭了水灾的宫人求一道出宫探亲的手令。','自掏路费遣人问安','请人代领差遣','守规矩，只许家信','家里回了一封报平安的信。','她赶在换值前回来了。','门籍分毫无误，只是连日有人红着眼。'],
  ['薄礼','宴后剩下的缎子不够每宫一匹。','添银补足各宫','请人搜罗零头拼色','照旧按位分领用','六宫都领了同色绸子。','各色小块竟拼出了一幅百花图。','得赏者来谢，几座偏殿却无人问津。'],
  ['药钱','当值太医为贫病宫人讨一笔药钱。','捐银另置药匣','请人核准药单','先守住本月用度','头一批药包已送去各院。','药单上两味重复的药材被勾了去。','账上留足了银子，求药的人却又来了。'],
  ['旧衣','宫中裁下的旧袍堆了半间屋子。','雇绣娘拆洗改制','请人按颜色分拣','送回内务府封存','新夹衣送到了洒扫宫人手上。','几箱布料重新派上了用场。','库里规整了，领衣的人却空手而归。'],
  ['传膳','年长的宫人提不动沉重的食盒。','添置几副食架','请人另排传膳班次','仍守旧班','食架试过，长廊里再没洒出过热汤。','几个新手分了她们的班。','饭菜送得依旧准时，有人却病倒了。'],
  ['旧乐谱','一场风吹散了乐坊传下的旧谱。','出银请人补录','请人召集旧乐师','改奏现成的曲子','一本新抄的曲谱收入了乐坊。','乐师合着拍子补全了尾声。','排演提早结束，只是那支老曲子到底没了下文。']
]
export function sealCase(h,d,r){
  const i=r.i,p=d.people[i],s=p.serviceBook,season=quarter(d.turn)
  const trial=trialPolicy(h,d,p)
  if(p.office!==QUEEN&&(p.office!==QUEEN-1||trial<0))return null
  if(s.ruling||s.petition>=0&&quarter(s.petition)===season)return null
  const id=Math.floor(lot(h,season,81)*matters.length),m=matters[id]
  const pool=h.rows.filter(a=>a.i!==i&&!d.people[a.i].dead&&d.people[a.i].banUntil<=d.turn)
  const j=pool[Math.floor(lot(h,season,82)*pool.length)]?.i??-1
  const choices=[[m[2],'私银 36 两 · 安抚宫人'],[m[3],j<0?'交内务府查办':'托付'+h.rows[j].name],[m[4],'节用 · 恐失人心']]
  return {id,j,trial,title:m[0],text:m[1],choices}
}
function order(h,d,r,n){
  const matter=sealCase(h,d,r),i=r.i,p=d.people[i]
  if(!matter||!int(n,0,2))throw Error('本季并无此案。')
  if(n===0&&p.silver<36)throw Error('私银不足 36 两。')
  if(n===0)p.silver-=36
  p.lastDuty=p.serviceBook.petition=d.turn
  p.energy-=8;p.at=-1
  p.serviceBook.ruling={id:matter.id,j:matter.j,n}
  const text=(matter.trial>=0?'试理宫务 · ':'中宫亲裁 · ')+matter.title+'。'+matter.choices[n][0]+(n===0?'，支银 36 两':'')+'。三旬后回禀。'
  if(i===h.me)record(d,text,4)
  return text
}
function settleOrder(h,d,r){
  const i=r.i,p=d.people[i],s=p.serviceBook
  if(!s.ruling||d.turn<s.petition+3)return
  const {id,j,n}=s.ruling,m=matters[id]
  s.ruling=null
  if(p.dead||p.office<QUEEN-1)return
  const trial=trialPolicy(h,d,p)
  const peer=n===1&&j>=0&&!d.people[j].dead&&d.people[j].banUntil<=d.turn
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
      if(!good){result='交下去的差事没办妥，只得打回重办。';value=-5}
      result='经手人'+h.rows[j].name+'回话。'+result
      if(j===h.me)result+='　威望 '+(amount>0?'+':'')+amount
    }else{result='内务府接手了差事，照例办结。';value=1}
  }else{
    p.elder=clamp(p.elder+(h.world.mother.name==='尚俭'?4:1),-r.initialRegard,100-r.initialRegard)
    for(const a of h.rows)if(a.i!==i&&!d.people[a.i].dead&&d.people[a.i].office<=5){
      d.links[i][a.i]=d.links[a.i][i]=clamp(d.links[i][a.i]-2,-100,100)
    }
  }
  const label=p.office===QUEEN?'中宫亲裁':'试理宫务'
  if(trial===2&&n===2)value=1
  const passed=trial<0?value>0:trial===n&&value>0
  if(passed)s.rescue=d.turn
  if(trial>=0)result+=passed?'两宫认可了这回处置，试理已毕。':'这番处置未合两宫本意，可下季再试。'
  const delta=prestige(d,i,value,label)
  const text=label+' · '+m[0]+'。'+result
  publicDeed(d,i,text)
  if(i===h.me||peer&&j===h.me||n===2&&d.people[h.me].office<=5){
    const news=text+(i===h.me&&delta?'　威望 '+(delta>0?'+':'')+delta:'')
    record(d,news,4);report(d,news,'旨意')
  }
}

export const tasks=[
  {name:'核对宫账',skill:8,pass:'你把重记的两笔朱砂钱圈了出来，库里的账终于对上了。',miss:'领用的日子抄错了一旬，账册被退回重誊。'},
  {name:'督制宫衣',skill:9,pass:'你拆开一处不平的接缝，让绣房照着改了。交衣时一件也没有退回。',miss:'衣缘错用了一道纹样，绣房忙到掌灯才赶及。'},
  {name:'排演宫宴',skill:6,pass:'你听出尾声急了一拍，叫乐师看着你的手势再走一遍，恰与上席的时辰相合。',miss:'席间乐声起得太早，执事女官只好将人拦在帘外。'},
  {name:'领习仪舞',skill:7,pass:'你把难记的步子拆成三段，初次入殿的舞者也走得分毫不差。',miss:'两队舞者在阶前错了方向，宴散后掌事来问缘故。'}
]
export function taskBlock(d,i){
  const p=d.people[i]
  return p.dead?'不能承办宫务。':p.banUntil>d.turn?'禁足中，不能承办宫务。':
    month(p.lastDuty)===month(d.turn)?'本月已办过宫务。':p.energy<8?'精力不足。':''
}
export function grant(h,d,r,reason){
  const p=d.people[r.i],reward=8+r.level*2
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
  const rate=(priority?.083:.035)+ambition+(alert?.102:0)+(p.office>=5?.012:0)+
    (drive>.81?.062:drive<.24?-.022:0)
  if(Math.random()>=clamp(rate,.012,.27))return false
  const matter=sealCase(h,d,r)
  if(matter){
    const friend=matter.j>=0&&d.links[r.i][matter.j]>=20
    const kind=friend&&Math.random()<.7?1:p.silver>=36&&Math.random()<(r.nature===3 ? .78 : .38)?0:
      h.world.mother.name==='尚俭'||Math.random()<.34?2:1
    const follows=matter.trial>=0&&(matter.trial!==0||p.silver>=36)&&
      lot(h,quarter(d.turn),r.index+65)<clamp(.46+v[4]/2300+drive*.13,.48,.96)
    task(h,d,r,4+(follows?matter.trial:kind))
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
  }
  let last=-1
  const jobs=b.jobs.map(a=>{
    if(!Array.isArray(a)||a.length!==3||!int(a[0],0,raw.turn)||month(a[0])<=last||!int(a[1],0,3)||!int(a[2],0,2))invalid()
    last=month(a[0])
    return a.slice()
  })
  return {notice,acting,petition,ruling,rescue,jobs,debate}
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
