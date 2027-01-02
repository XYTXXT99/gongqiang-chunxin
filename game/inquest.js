// One household, one chance to make trouble each xun. The court's *other*
// quotas still apply. A completely unseen miss only ties up a slot for today.
import {caseKey,caseDate,docket,validSerial,readChronicle,keyOwner,annotate,scheduleEcho,openEchoes,echoMorning} from './casebook.js?v=3100'
import {report} from './retinue.js?v=3100'
import {prestige} from './rank.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {publicDeed,familyEcho} from './records.js?v=3100'
import {relation} from './kin.js?v=3100'
import {roll} from './character.js?v=3100'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const month=t=>Math.floor(t/3)
const who=(h,i)=>i===h.me?'你':h.rows[i].name
const signed=n=>n>0?'+'+n:String(n)
const kinds=['rumor','slander','divide','frame','poison']
const titles=['无名闲话','私语流传','一封口信','错位的礼册','药膳疑云']
const charges=['散播流言','进谗','挑拨离间','栽赃失仪','下毒']
const source=[
  ['半枚残印','传话的人记起，最早的那句话写在一张有残印的纸上。','旧纸与送赏的封条拼在一起，恰能补全那方印。'],
  ['屏后旧辞','随侍女官还记得原话。她说那天另有一本起居簿。','两份记录放到一处，前后被删去的几句终于接上了。'],
  ['错送的信','信使留着一张交割单，却少了收件人的那一联。','旧箱退库，封底竟粘着丢失多时的那张副联。'],
  ['礼单副本','旧礼册装订处有两个针眼，像是被人换过一页。','库中留有一份原始记录，掌事比对出后来添改的笔迹。'],
  ['药房旧签','太医院留着那天的签条，还缺一页交接簿。','当值的人交出了交接簿，三处时辰终于能相互印证。']
]
export const blankInquest=()=>({
  clout:0,wins:0,last:-1,minor:0,major:0,refund:'',tried:-1,targets:[],ties:[],files:[],serial:0,pledges:[],book:[]
})
export function canPlot(d,i,key){
  const m=d.schemeMonth,p=d.people[i],b=p?.inquest
  if(!p||p.dead||p.serviceBook?.voice?.retired>=0||p.banUntil>d.turn||!(key==='major'||key==='minor')||m[key]>=m[key+'Cap'])return false
  return !b||month(b.last)!==month(d.turn)||b.last!==d.turn&&b[key]<(key==='major'?1:2)
}
export function usePlot(d,i,key){
  if(!canPlot(d,i,key))throw Error('风声正紧，不能再生事。')
  const p=d.people[i],b=p.inquest??=blankInquest()
  if(month(b.last)!==month(d.turn))b.major=b.minor=0
  b[key]++;b.last=d.turn;b.refund=''
  d.schemeMonth[key]++
}
export function resetInquest(b,turn){
  if(b==null)return blankInquest()
  const {clout,wins,last,minor,major,refund,tried,targets,ties,files,pledges=[],book=[]}=b
  const list=(x,n)=>Array.isArray(x)&&x.length<=n
  const bad=()=>{throw Error('旧案卷宗不完整。')}
  if(!int(clout,0,100)||!int(wins,0,999)||!int(last,-1,turn)||!int(tried,-1,turn)||
    !int(minor,0,2)||!int(major,0,1)||!['','minor','major'].includes(refund)||
    refund&&(!b[refund]||turn!==last)||!list(targets,6)||!list(ties,8)||!list(files,256)||!list(pledges,512))bad()
  const clean=(rows,size,tie=false)=>{
    if(rows.some(r=>!list(r,size)||r.length!==size||!int(r[0],0,10000)||!int(r[1],0,turn)||
      tie&&(!int(r[2],-32,32)||!int(r[3],0,6)||!int(r[4],-1,turn+72))))bad()
    return rows.map(r=>r.slice())
  }
  // Legacy files were newest-first and unnumbered. Restore their order
  // without incrementing the live counter again on later loads.
  const serial=b.serial===undefined?files.length:b.serial,ids=new Set()
  if(!int(serial,0,10000000))bad()
  const sworn=new Set()
  return {clout,wins,last,minor,major,refund,tried,serial,
    book:readChronicle(book,turn,bad),
    pledges:pledges.map(row=>{
      if(!row||!validSerial(row.id)||!int(row.owner,0,10000)||!int(row.at,0,turn)||
        !int(row.sworn,row.at,turn)||!int(row.kind,0,4)||typeof row.ready!=='boolean')bad()
      const {id,owner,at,sworn:since,kind,ready}=row
      const key=caseKey(owner,row)
      if(sworn.has(key))bad()
      sworn.add(key)
      return {id,owner,at,sworn:since,kind,ready}
    }),
    targets:clean(targets,2),ties:clean(ties,5,true),
    files:files.map((f,n)=>{
      if(!f||!int(f.at,0,turn)||!int(f.actor,0,10000)||!int(f.target,0,10000)||f.actor===f.target||
        !int(f.kind,0,4)||!int(f.degree,1,5)||!int(f.attempts,0,2)||!int(f.trace,0,2)||
        !int(f.retry,0,turn+36)||!list(f.loss,11)||f.loss.length<5||(f.loss.length-5)%2||
        f.loss.some((v,k)=>!int(v,0,k>=5&&k%2===1?10000:100))||!int(f.ready,-1,f.at))bad()
      const {at,actor,target,kind,degree,attempts,trace,retry,ready,loss}=f
      const id=b.serial===undefined?files.length-n:f.id
      if(!int(id,1,serial)||ids.has(id))bad()
      ids.add(id)
      const file={id,at,actor,target,kind,degree,attempts,trace,retry,ready,loss:loss.slice()}
      if(f.listener!==undefined){
        if(!int(f.listener,-2,10000)||f.listener===actor||f.listener===target||
          kind!==1&&kind!==2||kind===2&&f.listener<0)bad()
        file.listener=f.listener
      }
      if(f.wait!==undefined){
        if(!['reply','proof'].includes(f.wait)||!int(f.until,at+6,turn+6)||!canSettle(f))bad()
        file.wait=f.wait;file.until=f.until
      }
      return file
    })}
}
export function validateIndices(d,me,raw){
  for(const [i,p] of d.people.entries()){
    const b=p.inquest
    if(!b)continue
    const exists=j=>int(j,0,d.people.length-1)
    // 0.18 wrote the prospective beneficiary's gratitude at reconciliation.
    // Only disarm the provably matched callback. Never sign on a player's behalf.
    if(raw?.people?.[i]?.inquest?.serial===undefined)for(const tie of b.ties){
      if(tie[3]===1&&d.people[tie[0]]?.inquest?.ties.some(t=>t[0]===i&&t[1]===tie[1]&&t[3]===4)){
        tie[3]=4;tie[4]=-1
      }
    }
    if([...b.targets,...b.ties].some(([peer])=>!exists(peer)||peer===i)||
      b.book.some(x=>i!==me||!exists(keyOwner(x.key))||x.arc&&(!exists(x.arc.peer)||x.arc.peer===i))||
      b.pledges.some(t=>!exists(t.owner)||t.owner===i||t.id>d.people[t.owner].inquest.serial)||
      b.files.some(f=>!exists(f.actor)||!exists(f.target)||f.actor===i||
        f.listener>=0&&!exists(f.listener)||f.wait==='reply'&&f.actor!==me||
        f.wait==='proof'&&i!==me||
        f.loss.some((v,k)=>k>=5&&k%2===1&&(!exists(v)||v===f.target))))throw Error('旧案中的人名无从查考。')
  }
}

function link(d,i,j,n){
  const old=d.links[i][j]
  d.links[i][j]=d.links[j][i]=clamp(old+n,-100,100)
  return d.links[i][j]-old
}
// Personal gratitude and grudges outlive the immediate friendship swing.
// Memory of someone else's guilt is added only after evidence or testimony.
export function remember(d,i,j,n,type=0){
  const b=d.people[i]?.inquest
  if(!b||j<0||i===j)return
  const old=b.ties.find(a=>a[0]===j)
  const score=clamp((old?.[2]??0)+n,-32,32)
  b.ties=b.ties.filter(a=>a[0]!==j)
  if(score)b.ties.unshift([j,d.turn,score,type,d.turn+36+((d.turn+i*7+j*19)%33)])
  b.ties.length=Math.min(8,b.ties.length)
}
export function memory(d,i,j){
  const t=d.people[i].inquest?.ties.find(x=>x[0]===j)
  if(!t)return 0
  return Math.sign(t[2])*Math.max(0,Math.abs(t[2])-Math.floor((d.turn-t[1])/36)*2)
}
function clout(d,i,n){
  const b=d.people[i].inquest
  if(!b)return 0
  const old=b.clout
  b.clout=clamp(old+n,0,100)
  if(n>0)b.wins=Math.min(999,b.wins+1)
  return b.clout-old
}
export function repeatedTarget(d,i,j){
  return d.people[i].inquest?.targets.some(([v,t])=>v===j&&d.turn-t<18)
}
export function gainGround(d,i,j,grade){
  const p=d.people[i],b=p.inquest,q=d.people[j]
  if(!b)return ''
  const repeat=repeatedTarget(d,i,j)
  const formidable=q.office>=p.office||q.affection>p.affection+70
  const power=repeat?0:Math.round((formidable?1:.55)*(8+grade*2))
  b.targets=[[j,d.turn],...b.targets.filter(v=>v[0]!==j)].slice(0,6)
  if(!power)return '同一件矛盾在半年内再被利用，别人已不肯跟风。'
  const change=clout(d,i,power)
  const up=prestige(d,i,Math.ceil(power*.48),'暗中布局')
  return '有人悄悄改投你门下。'+(change?'筹码 +'+change+'。':'')+(up?'威望 +'+up+'。':'')
}
function penalty(d,i,grade){
  return clout(d,i,-(3+grade*2))
}
// Only actual debits are reversible, including clipped values near zero.
// Physical consequences are deliberately irreversible.
const values=p=>[p.silver,p.honor,p.affection,p.impression,p.elder]
export function baseline(d,j){return {v:values(d.people[j]),ready:d.people[j].ready,bonds:d.links[j].slice()}}
export function collectLoss(d,j,before){
  const after=values(d.people[j]),loss=before.v.map((v,k)=>Math.max(0,v-after[k]))
  d.links[j].forEach((v,i)=>{if(v<before.bonds[i])loss.push(i,before.bonds[i]-v)})
  return {loss,ready:before.ready}
}
function redress(h,d,v,full=true){
  const j=v.target,p=d.people[j],loss=v.loss
  if(!loss||p.dead)return ''
  if(v.kind===4)return '案由得明，药害却无从挽回。'
  // Late redress cannot retroactively evict a new office-holder or force a reunion.
  const changes=[]
  function repay(index,k,label,cap,unit=''){
    const n=Math.max(0,Math.min(cap-p[k],loss[index]))
    if(n){p[k]+=n;changes.push(label+' +'+n+unit)}
  }
  repay(0,'silver','银两',20000000)
  const honor=prestige(d,j,loss[1],'冤案昭雪')
  if(honor){
    if(v.ready>=0&&p.ready===d.turn&&p.rankTurn<=v.ready)p.ready=v.ready
    changes.push('威望 +'+honor)
  }
  repay(2,'affection','皇帝好感',1000)
  repay(3,'impression','皇帝印象',25)
  repay(4,'elder','太后好感',100-h.rows[j].initialRegard)
  for(let k=5;k<loss.length;k+=2){
    const peer=loss[k]
    if(d.people[peer].dead)continue
    const n=link(d,j,peer,loss[k+1])
    if(n)changes.push('与'+h.rows[peer].name+'情谊 +'+n)
  }
  const what=['流言已澄清','所受谗言已澄清','口信的误会已经解开','礼册已更正，失仪的处分撤销'][v.kind]
  return who(h,j)+'的冤情已明，'+what+'。'+(full&&j===h.me&&changes.length?changes.join('，')+'。':'')
}
function keepFile(h,d,k){
  if(!k.loss)return ''
  const j=k.target
  let owner=j
  // A fatal injury can still leave a trail for a relative, a guardian or a friend.
  if(d.people[j].dead){
    const witnesses=h.rows.filter(r=>r.i!==k.actor&&!d.people[r.i].dead).map(r=>{
      const i=r.i
      const score=d.links[i][j]+(relation(d,i,j)?35:0)+
        (d.children.some(c=>c.mother===j&&c.guardian===i||c.guardian===j&&c.mother===i)?38:0)
      return {i,score}
    }).filter(x=>x.score>=18).sort((a,b)=>b.score-a.score)
    if(!witnesses.length)return ''
    owner=witnesses[0].i
  }
  const b=d.people[owner].inquest
  const id=kinds.indexOf(k.kind)
  const f={id:++b.serial,at:d.turn,actor:k.actor,target:j,kind:id,degree:k.severity,attempts:0,trace:k.evidence?1:0,
    retry:d.turn+1,ready:k.ready,loss:k.loss.slice()}
  if((id===1||id===2)&&k.listener!==undefined)f.listener=k.listener
  // The whole court may open at most six files per month. A three-year
  // window has no four-case eviction, even if every attack targets one woman.
  b.files.unshift(f)
  if(owner===h.me)noteCase(h,d,owner,f,'收下残证。'+clue(f))
  if(owner===h.me&&owner!==j)return h.rows[j].name+'旧日与你交好。她的遗物里留着一张药签，可去「宫斗 · 旧案」追查。'
  return j===h.me&&!d.people[j].dead?'已收下残证，下一旬起可到「宫斗 · 旧案」追查。':''
}
export function coldTrail(h,d,k,record){
  const tip=keepFile(h,d,k)
  if(k.target!==h.me&&tip){record(d,tip,3);return ''}
  return tip
}
export function afterJudgment(h,d,k,out,record){
  const a=k.actor,j=k.target,kind=kinds.indexOf(k.kind)
  if(out.oath?.kept)out.witness.other=d.people[j].dead?0:link(d,j,out.oath.a,-3)
  closePledge(h,d,k,out,record)
  if(out.verdict==='clear'){
    return k.success?coldTrail(h,d,k,record):''
  }
  const price=penalty(d,a,k.severity)
  const mercy=out.petition===-1
  if(mercy)remember(d,a,j,12,1)
  remember(d,j,a,-(mercy?3:7+k.severity*2),0)
  if(out.witness!=null){
    const {i,ally}=out.witness
    if(!out.oath?.kept)remember(d,a,i,ally?10:-8,2)
    remember(d,j,i,ally?-6:9,2)
    if(!d.people[j].dead&&!out.oath?.kept)link(d,j,i,ally?-3:4)
  }
  if(out.verdict==='punish'){
    for(const r of h.rows){
      const i=r.i
      if(i===a||i===j||d.people[i].dead||!relation(d,i,j))continue
      remember(d,i,a,-(3+k.severity),3)
    }
    if(!d.people[j].dead&&k.success)publicDeed(d,j,'内廷复核，'+h.rows[j].name+'所受'+charges[kind]+'一事已查明。')
  }
  const correction=k.success?redress(h,d,{...k,kind}):''
  return correction+(price<0&&a===h.me?'筹码 '+price+'。':'')
}

export function caseTitle(h,i,f){
  const title=(i===f.target?'':h.rows[f.target].name+' · ')+titles[f.kind]
  // Older saves did not keep the audience. Infer only an actual debit.
  const person=f.listener??(f.loss[4]?-1:f.loss[2]||f.loss[3]?-2:f.loss[5])
  const where=f.kind!==1&&f.kind!==2?'':person===-2?' · 御前':person===-1?' · 太后跟前':
    person>=0?' · '+who(h,person)+'处':''
  return title+where+'　'+caseDate(f.at)+' · '+docket(i,f)
}
function noteCase(h,d,i,f,line){
  return annotate(d,h.me,caseKey(i,f),caseTitle(h,i,f),line)
}
function onRecord(h,d,i,f,record,line,important=false,prefix='旧案 · '){
  const message=prefix+caseTitle(h,i,f)+'。'+line
  if([i,f.target,f.actor].includes(h.me)){
    noteCase(h,d,i,f,line)
    record(d,message,important?6:3)
  }
  return message
}
export function clue(f){
  return source[f.kind][1]+(f.trace>=2?' '+source[f.kind][2]:f.trace?' 已有人肯作证。':'')
}
export function inquiryBlock(d,i,f){
  const p=d.people[i]
  return !f?'卷宗已归档。':f.wait?'证据已齐，请先处理调解结果。':
    d.turn>=f.at+108?'三年期满，卷宗已封。':p.banUntil>d.turn?'禁足时不便查访。':
    p.inquest.tried===d.turn?'本旬已查访过。':f.retry>=f.at+108?'再访前就会封卷。':
    f.retry>d.turn?'等 '+(f.retry-d.turn)+' 旬再访。':
    p.energy<8?'精力不足。':p.silver<8?'查访须银 8 两。':''
}
// Compute the number of attempts that still fit before the exclusive deadline.
// At one year fresh evidence can shorten, but never extend, a cooldown.
const afterMiss=(f,t,n)=>{
  const next=t+(n===1?6:18)
  return t<f.at+36?Math.min(next,f.at+36):next
}
export function remaining(d,i,f){
  const p=d.people[i]
  let t=Math.max(d.turn, p.banUntil, p.inquest.tried+1, f.retry),a=f.attempts
  for(;a<3&&t<f.at+108;a++)t=afterMiss(f,t,a+1)
  return a-f.attempts
}
export const canSettle=f=>!!f&&f.trace>0&&f.degree<=2
function drop(b,f){
  const n=b.files.indexOf(f)
  if(n<0)throw Error('这宗旧案已经结清。')
  b.files.splice(n,1)
}
export function sealFile(h,d,f,record){
  drop(d.people[h.me].inquest,f)
  return onRecord(h,d,h.me,f,record,'你把证词封入旧匣，不再追究。')
}
function reconcile(h,d,i,f,record){
  const a=f.actor
  if(d.people[a].dead||d.people[i].dead)throw Error('当事人已经不在，无法立约。')
  drop(d.people[i].inquest,f)
  const correction=redress(h,d,f),delta=clout(d,i,6),change=link(d,i,a,4)
  // Only the wrongdoer has actually received mercy. The injured party
  // gets an enforceable, single-use promise, not a fictitious past favour.
  remember(d,a,i,18,4)
  const oath={id:f.id,owner:i,at:f.at,sworn:d.turn,kind:f.kind,ready:false}
  d.people[a].inquest.pledges.push(oath)
  const line=who(h,i)+'取来'+source[f.kind][0]+'。'+who(h,a)+
    '私下承认了这件过错，答应三年内为'+who(h,i)+'作保一次。尚未履约。'+correction+
    ([a,i].includes(h.me)?'情谊 '+signed(change)+'。':'')+
    (i===h.me?'筹码 '+signed(delta)+'。':'')+
    (a===h.me?'到旧案页亲笔备好担保书，才会在她请人作保时递出。':'')
  const result=onRecord(h,d,i,f,record,line,true,'旧案和解 · ')
  if(i===h.me)scheduleEcho(d,i,d.people[i].inquest.book[0],a,0)
  return result
}
function publish(h,d,i,f,record,intro=''){
  const p=d.people[i],a=f.actor,j=f.target,q=d.people[a]
  drop(p.inquest,f)
  const correction=redress(h,d,f),delta=clout(d,i,9+f.degree)
  const award=prestige(d,i,4,'查明旧案')
  const proof=intro+who(h,i)+'取来'+source[f.kind][0]+'。内廷查明，'+
    who(h,a)+'曾对'+who(h,j)+charges[f.kind]+'。'
  let sentence=''
  if(!q.dead){
    const change=penalty(d,a,f.degree)
    const loss=prestige(d,a,-(8+3*f.degree),'旧案翻查')
    q.offenses=Math.min(999,Math.max(0,q.offenses-Math.floor((d.turn-(q.caseAt>=0?q.caseAt:d.turn))/18))+1)
    q.caseAt=d.turn
    familyEcho(d,a,-4,8,'旧事经查属实')
    const old=link(d,i,a,-(8+f.degree*2))
    remember(d,i,a,-(8+f.degree*2),0)
    remember(d,a,i,-6,0)
    if(j!==i&&!d.people[j].dead)remember(d,j,i,14,1)
    sentence=i===h.me?'与'+h.rows[a].name+'情谊 '+signed(old)+'。':a===h.me?
      '御前记过。威望 '+signed(loss)+'，筹码 '+signed(change)+'，与'+h.rows[i].name+'情谊 '+signed(old)+'。':'御前记过，责令自省。'
  }else sentence='涉事人已故，后宫将案由如实记入册中。'
  publicDeed(d,a,'旧案重审，'+h.rows[a].name+'曾对'+h.rows[j].name+charges[f.kind]+'。')
  familyEcho(d,i,2,-4,'复查旧案有功')
  const line=proof+correction+sentence+(i===h.me?'查案有功，筹码 +'+delta+'，威望 +'+award+'。':'')
  const result=onRecord(h,d,i,f,record,line,true,'旧案重审 · ')
  if(i===h.me)scheduleEcho(d,i,p.inquest.book[0],a,1)
  if(![i,j,a].includes(h.me))record(d,result,3)
  return result
}
export function publishProof(h,d,id,record){
  const i=h.me,f=d.people[i].inquest.files.find(f=>f.id===id&&f.wait==='proof')
  if(!f||f.until<=d.turn)throw Error('没有待呈的旧证。')
  return publish(h,d,i,f,record,'你决定将旧证交给后宫。')
}
export function offers(d,i){
  const list=[]
  d.people.forEach((p,j)=>{
    if(p.dead||j===i)return
    for(const f of p.inquest?.files||[])if(f.actor===i&&f.wait==='reply'&&d.turn<f.until)list.push({i:j,f})
  })
  return list
}
export function reply(h,d,n,record){
  const pending=offers(d,h.me).find(({i,f})=>caseKey(i,f)===Math.floor(n/2))
  if(!pending||!Number.isSafeInteger(n))throw Error('旧案中的提议已失效。')
  const {i,f}=pending
  return n%2?publish(h,d,i,f,record,'你不愿立约，'+who(h,i)+'决定呈报。'):reconcile(h,d,i,f,record)
}
export function inquire(h,d,i,n,record,privatePact=false){
  const p=d.people[i],b=p.inquest,f=b.files[n]
  const reason=inquiryBlock(d,i,f)
  if(reason)throw Error(reason)
  if(privatePact&&!canSettle(f))throw Error('此案不能私下调解。')
  const a=f.actor,q=d.people[a]
  const wit=fineOf(h.rows[i].p,p.gains)[4]
  const threshold=clamp(24+(wit-500)/24+f.trace*15+f.attempts*7+
    (p.wardUntil>d.turn?7:0)+(f.degree>=3?6:0),12,93)
  p.energy-=8;p.silver-=8;b.tried=d.turn
  if(roll(100)<threshold){
    if(!privatePact)return publish(h,d,i,f,record)
    // Suspicion has a cause. A rival with an old grudge may prefer a
    // hearing to vouching for the investigator. Reopening cannot reroll it.
    const grudge=memory(d,a,i)
    const refuses=i===h.me&&grudge<0&&d.links[a][i]+grudge<[-55,-40,-26,-62,-33][h.rows[a].nature]
    if(q.dead||refuses){
      f.wait='proof';f.until=d.turn+6
      const reason=q.dead?'已经离世，无法调解。':'退回调解书。「咱们还积着旧怨，你就不怕我作保时反咬你一口？」'
      return onRecord(h,d,i,f,record,'查到'+source[f.kind][0]+'，当事人'+h.rows[a].name+reason+
        '证据还没公开。六旬内可在「宫斗 · 旧案」提交证据或结束调查，不用再花银子。到期后自动封存。',true)
    }
    if(a===h.me){
      // NPCs can propose terms while the player is busy, never speak for her.
      f.wait='reply';f.until=d.turn+6
      const line=who(h,i)+'拿着'+source[f.kind][0]+'来问你，肯不肯认过，三年内为她作保一次？'+
        '你还没回复。请在六旬内到「宫斗 · 旧案」答复。拒绝或逾期，她会把证据交上去。'
      if(d.staff?.page<0)report(d,line,'案情')
      return onRecord(h,d,i,f,record,line,true,'旧案待答 · ')
    }
    return reconcile(h,d,i,f,record)
  }
  f.attempts++
  let text
  if(f.attempts===3){
    drop(b,f)
    text='最后一名证人已离宫，这件事只能到此为止。'
  }else{
    f.retry=afterMiss(f,d.turn,f.attempts)
    f.trace=Math.min(2,f.trace+1)
    text=(f.attempts===1?'当值的宫人愿意作证，但还需要其他证据。':'几份证词只差最后一个细节需要核实。')+
      (f.retry<f.at+108?(f.retry-d.turn)+' 旬后再访。':'已无时间再访，余 '+(f.at+108-d.turn)+' 旬封卷。')
  }
  if(i===h.me)return onRecord(h,d,i,f,record,text)
  return text
}
export function npcInquiry(h,d,r,record){
  const i=r.i,b=d.people[i].inquest
  if(!b?.files.length||b.tried===d.turn)return false
  // Decide whether this particular slight is worth pursuing. A fresh draw
  // every action would make even a forgiving person press every case.
  const n=b.files.findIndex(f=>{
    if(inquiryBlock(d,i,f))return false
    const watch=(f.at*73+h.rows[i].index*41+f.kind*17+(h.seed%101))%101
    const means=d.people[i].silver<26?-15:0
    const will=[3,11,19,-4,12][r.nature]+f.degree*8+f.trace*9+
      (f.target!==i?20:0)+means-f.attempts*10
    return watch<will
  })
  if(n<0)return false
  const f=b.files[n]
  if(roll(100)>[3,6,15,2,6][r.nature]+f.degree+f.trace*2)return false
  const pact=!d.people[f.actor].dead&&canSettle(f)&&[0,1,3].includes(r.nature)&&(f.at+i)%3!==0
  inquire(h,d,i,n,record,pact)
  return true
}

// A signed promise belongs to its debtor. The player can send a written
// plea in advance, revoke it while unused, or explicitly break the promise.
// There is no automatic signature and no need to interrupt an unrelated scene.
export function guarantees(d,i){
  const list=[]
  for(const [a,p] of d.people.entries()){
    if(p.dead)continue
    for(const oath of p.inquest?.pledges||[]){
      if(d.people[oath.owner].dead||d.turn-oath.sworn>=108)continue
      if(a===i||oath.owner===i)list.push({a,oath})
    }
  }
  return list
}
function logOath(h,d,a,t,record,line,important=false){
  const i=t.owner,title=docket(i,t)+' · '+titles[t.kind]
  if(a===h.me||i===h.me){
    annotate(d,h.me,caseKey(i,t),title,line)
    record(d,'旧案作保 · '+title+'。'+line,important?6:3)
  }
  return line
}
function removeOath(d,a,t){
  const list=d.people[a].inquest.pledges
  const n=list.indexOf(t)
  if(n<0)throw Error('此约已经了结。')
  list.splice(n,1)
}
function breach(h,d,a,t,record){
  removeOath(d,a,t)
  const delta=link(d,a,t.owner,-8)
  remember(d,t.owner,a,-12,6)
  return logOath(h,d,a,t,record,who(h,a)+'没有守住为'+who(h,t.owner)+'作保的约定。情谊 '+signed(delta)+'。',true)
}
export function setPledge(h,d,n,record){
  const a=h.me,key=Math.floor(n/3)
  const t=d.people[a].inquest.pledges.find(x=>caseKey(x.owner,x)===key)
  if(!t||!Number.isSafeInteger(n)||d.people[t.owner].dead||d.turn>=t.sworn+108)throw Error('这张保状已经失效。')
  if(n%3===2)return breach(h,d,a,t,record)
  if((n%3===0)===t.ready)throw Error('请核对保状。')
  t.ready=n%3===0
  return logOath(h,d,a,t,record,t.ready?'你为'+who(h,t.owner)+'准备好了担保书。还没交上去，使用前可以收回。':
    '你收回了给'+who(h,t.owner)+'的保状，原约仍在。')
}
// Called only when the accused actually asks for support. If a promised
// witness refuses, another willing speaker may still step in.
export function callOath(h,d,k){
  const i=k.actor
  const entry=guarantees(d,i).filter(({a,oath})=>oath.owner===i&&a!==k.target&&
    d.people[a].banUntil<=d.turn&&(a!==h.me||oath.ready))
    .sort((x,y)=>Number(y.oath.ready)-Number(x.oath.ready)||x.oath.sworn-y.oath.sworn)[0]
  if(!entry)return null
  const {a}=entry
  const loyalty=d.links[a][i]-d.links[a][k.target]*.4+[12,2,4,17,-5][h.rows[a].nature]
  const pressure=Math.max(0,k.evidence-55)*.4+k.severity*5
  return {...entry,kept:a===h.me||roll(100)<clamp(86+loyalty-pressure,9,97)}
}
function closePledge(h,d,k,out,record){
  if(!out.oath)return
  const {a,oath:t,kept}=out.oath
  if(!kept){breach(h,d,a,t,record);return}
  removeOath(d,a,t)
  remember(d,t.owner,a,14,5)
  const line=(a===h.me?'你亲笔写下的担保书已递到御前，替'+who(h,t.owner)+'求了情。':
    who(h,a)+'依约出面为'+who(h,t.owner)+'求情。')+'这笔人情已还清。'+
    (a===h.me?'与她情谊 '+signed(out.witness.delta)+'，与'+who(h,k.target)+'情谊 '+signed(out.witness.other)+'。':'')
  logOath(h,d,a,t,record,line,true)
}

export function caseSignal(d,i=d.staff?.owner){
  const b=d.people[i]?.inquest
  if(!b||d.people[i].dead)return ''
  if(offers(d,i).length||b.files.some(f=>f.wait==='proof'))return '待答'
  if(b.files.some(f=>f.at+108-d.turn<=3))return '将封'
  if(openEchoes(d,i).length)return '回信'
  return ''
}
export function casePause(d,i=d.staff?.owner){
  const b=d.people[i]?.inquest
  if(!b||d.people[i].dead)return ''
  if(offers(d,i).length)return '有人拿着旧证等你答话。请到「宫斗 · 旧案」决定是否和解。'
  if(b.files.some(f=>f.wait==='proof'))return '查明的旧证还未处置。请到「宫斗 · 旧案」决定是否公开。'
  if(b.files.some(f=>f.at+108-d.turn<=1&&remaining(d,i,f)>0))return '有旧案即将封卷。请到「宫斗 · 旧案」追查或选择不再追究。'
  if(openEchoes(d,i).length)return '旧案又有了回音。请到「宫斗 · 旧案」阅信。'
  return ''
}
export function caseMorning(h,d,record){
  for(const r of h.rows){
    const i=r.i,p=d.people[i],b=p.inquest
    if(!b)continue
    if(b.refund){
      if(month(d.turn)===month(b.last)&&d.schemeMonth[b.refund])d.schemeMonth[b.refund]--
      b.refund=''
    }
    for(const t of b.pledges.slice()){
      const died=p.dead||d.people[t.owner].dead
      if(!died&&d.turn-t.sworn<108)continue
      removeOath(d,i,t)
      const line=died?'当事人已故，作保之约到此为止。':'三年期满，担保书没有递出，约定就此作罢。'
      logOath(h,d,i,t,record,line)
    }
    if(p.dead){
      for(const f of b.files.filter(f=>f.wait==='reply')){
        drop(b,f)
        onRecord(h,d,i,f,record,who(h,i)+'已故，来信到此为止。',true)
      }
      continue
    }
    if(d.turn%18===0&&b.clout)b.clout=Math.max(0,b.clout-2)
    for(let n=b.files.length-1;n>=0;n--){
      const f=b.files[n],age=d.turn-f.at
      if(f.wait){
        if(d.turn>=f.until){
          if(f.wait==='reply')publish(h,d,i,f,record,who(h,i)+'六旬未得答复，自行呈了证。')
          else{
            drop(b,f)
            onRecord(h,d,i,f,record,'六旬已过，旧证封存，未呈后宫。')
          }
        }
      }else if(age>=108){
        b.files.splice(n,1)
        if(i===h.me)onRecord(h,d,i,f,record,'三年已过，旧证散佚，卷宗封存。')
      }else if(age===36){
        f.trace=2;f.retry=d.turn
        if(i===h.me)onRecord(h,d,i,f,record,source[f.kind][2]+'可去「宫斗 · 旧案」复查。',true)
      }else if(age===107&&i===h.me){
        onRecord(h,d,i,f,record,'下旬封卷。'+(remaining(d,i,f)?'本旬尚可查访一次。':'已无再访机会。'),true)
      }
    }
    for(const tie of b.ties){
      const [peer,at,value,type,due]=tie
      if(due<0||due>d.turn)continue
      tie[4]=-1
      if(d.people[peer].dead||Math.abs(value)<6)continue
      const was=d.links[i][peer]
      const reconcile=value<0&&was>=35
      const net=link(d,i,peer,reconcile?4:value>0?5:-5)
      const reason=['先前那场风波','当年的求情','在御前说过的话','家人蒙冤的旧事','那年私下的和解','依约作保的那一天','失约的那一天'][type]
      const deed=reconcile?'却把旧信烧了，说这件事往后再不必提。':value>0?'托人把一封谢笺送到'+who(h,peer)+'宫里。':'把给'+who(h,peer)+'的请帖压到抽屉最深处。'
      if(reconcile)tie[2]=0
      if(i===h.me||peer===h.me){
        const text=i===h.me?(reconcile?'一笑释然。':value>0?'仍感念'+who(h,peer)+'那时的照拂。':'想起'+who(h,peer)+'，心里仍有疙瘩。'):deed
        record(d,who(h,i)+'又想起'+reason+'，'+text+'与'+h.rows[i===h.me?peer:i].name+'情谊 '+signed(net)+'。',3)
      }
    }
  }
  if(!d.people[h.me].dead)echoMorning(h,d,record)
}
