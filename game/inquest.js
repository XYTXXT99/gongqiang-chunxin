// One household, one chance to make trouble each xun. The court's *other*
// quotas still apply. A completely unseen miss only ties up a slot for today.
import {prestige} from './rank.js?v=1800'
import {fineOf} from './traits.js?v=1800'
import {publicDeed,familyEcho} from './records.js?v=1800'
import {relation} from './kin.js?v=1800'
import {roll} from './character.js?v=1800'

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
  ['屏后旧辞','随侍女官还记得原话。她说那日另有一本起居簿。','两份记录放到一处，前后被删去的几句终于接上了。'],
  ['错送的信','信使留着一张交割单，却少了收件人的那一联。','旧箱退库，封底竟粘着丢失多时的那张副联。'],
  ['礼单副本','旧礼册装订处有两个针眼，像是被人换过一页。','库中留有一份底册，掌事比对出后来添改的笔迹。'],
  ['药房旧签','太医院留着那日的签条，还缺一页交接簿。','当值的人交出了交接簿，三处时辰终于能相互印证。']
]
export const blankInquest=()=>({
  clout:0,wins:0,last:-1,minor:0,major:0,refund:'',tried:-1,targets:[],ties:[],files:[]
})
export function canPlot(d,i,key){
  const m=d.schemeMonth,p=d.people[i],b=p?.inquest
  if(!p||p.dead||p.banUntil>d.turn||!(key==='major'||key==='minor')||m[key]>=m[key+'Cap'])return false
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
  const {clout,wins,last,minor,major,refund,tried,targets,ties,files}=b
  const list=(x,n)=>Array.isArray(x)&&x.length<=n
  const bad=()=>{throw Error('旧案卷宗不完整。')}
  if(!int(clout,0,100)||!int(wins,0,999)||!int(last,-1,turn)||!int(tried,-1,turn)||
    !int(minor,0,2)||!int(major,0,1)||!['','minor','major'].includes(refund)||
    refund&&(!b[refund]||turn!==last)||!list(targets,6)||!list(ties,8)||!list(files,4))bad()
  const clean=(rows,size,tie=false)=>{
    if(rows.some(r=>!list(r,size)||r.length!==size||!int(r[0],0,10000)||!int(r[1],0,turn)||
      tie&&(!int(r[2],-32,32)||!int(r[3],0,4)||!int(r[4],-1,turn+72))))bad()
    return rows.map(r=>r.slice())
  }
  return {clout,wins,last,minor,major,refund,tried,targets:clean(targets,2),ties:clean(ties,5,true),
    files:files.map(f=>{
      if(!f||!int(f.at,0,turn)||!int(f.actor,0,10000)||!int(f.target,0,10000)||f.actor===f.target||
        !int(f.kind,0,4)||!int(f.degree,1,5)||!int(f.attempts,0,2)||!int(f.trace,0,2)||
        !int(f.retry,0,turn+36)||!list(f.loss,11)||f.loss.length<5||(f.loss.length-5)%2||
        f.loss.some((v,k)=>!int(v,0,k>=5&&k%2===1?10000:100))||!int(f.ready,-1,f.at))bad()
      const {at,actor,target,kind,degree,attempts,trace,retry,ready,loss}=f
      return {at,actor,target,kind,degree,attempts,trace,retry,ready,loss:loss.slice()}
    })}
}
export function validateIndices(d){
  for(const [i,p] of d.people.entries()){
    const b=p.inquest
    if(!b)continue
    const exists=j=>int(j,0,d.people.length-1)
    if([...b.targets,...b.ties].some(([peer])=>!exists(peer)||peer===i)||
      b.files.some(f=>!exists(f.actor)||!exists(f.target)||f.actor===i||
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
  if(!power)return '同一桩嫌隙在半年内再被利用，旁人已不肯跟风。'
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
  const f={at:d.turn,actor:k.actor,target:j,kind:id,degree:k.severity,attempts:0,trace:k.evidence?1:0,
    retry:d.turn+1,ready:k.ready,loss:k.loss.slice()}
  b.files.unshift(f)
  if(b.files.length>4)b.files.pop()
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
  if(out.verdict==='clear'){
    return k.success?coldTrail(h,d,k,record):''
  }
  const price=penalty(d,a,k.severity)
  const mercy=out.petition===-1
  if(mercy)remember(d,a,j,12,1)
  remember(d,j,a,-(mercy?3:7+k.severity*2),0)
  if(out.witness!=null){
    const {i,ally}=out.witness
    remember(d,a,i,ally?10:-8,2)
    remember(d,j,i,ally?-6:9,2)
    if(!d.people[j].dead)link(d,j,i,ally?-3:4)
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
  return title+'　'+(Math.floor((f.at+6)/36)+1)+'年'+(Math.floor((f.at+6)/3)%12+1)+'月'
}
export function clue(f){
  return source[f.kind][1]+(f.trace>=2?' '+source[f.kind][2]:f.trace?' 已有人肯作证。':'')
}
export function inquiryBlock(d,i,f){
  const p=d.people[i]
  return !f?'卷宗已归档。':p.banUntil>d.turn?'禁足时不便查访。':
    p.inquest.tried===d.turn?'本旬已查访过。':f.retry>d.turn?'等 '+(f.retry-d.turn)+' 旬再访。':
    p.energy<8?'精力不足。':p.silver<8?'查访须银 8 两。':''
}
export const canSettle=f=>!!f&&f.trace>0&&f.degree<=2
export function inquire(h,d,i,n,record,privatePact=false){
  const p=d.people[i],b=p.inquest,f=b.files[n]
  const reason=inquiryBlock(d,i,f)
  if(reason)throw Error(reason)
  if(privatePact&&!canSettle(f))throw Error('此案不能私下调解。')
  const a=f.actor,j=f.target,q=d.people[a]
  const title=caseTitle(h,i,f)
  const wit=fineOf(h.rows[i].p,p.gains)[4]
  const threshold=clamp(24+(wit-500)/24+f.trace*15+f.attempts*7+
    (p.wardUntil>d.turn?7:0)+(f.degree>=3?6:0),12,93)
  p.energy-=8;p.silver-=8;b.tried=d.turn
  let text=''
  if(roll(100)<threshold){
    b.files.splice(n,1)
    // No name is disclosed to the investigator before the same evidence
    // check. The truth need not be a public prosecution in a minor affair.
    const secret=privatePact&&!q.dead
    const delta=clout(d,i,secret?6:9+f.degree)
    const correction=redress(h,d,f)
    if(secret){
      const reconcile=link(d,i,a,4)
      remember(d,a,i,18,4)
      remember(d,i,a,7,1)
      const line=title+'。'+who(h,i)+'找到了'+source[f.kind][0]+'。'+who(h,a)+
        '私下认了这桩过失，答应来日若有御前问话，愿出面作保。'+correction+
        ([a,i].includes(h.me)?'情谊 '+signed(reconcile)+'。':'')+
        (i===h.me?'筹码 '+signed(delta)+'。':'')
      if([a,i].includes(h.me))record(d,line,3)
      return line
    }
    const award=prestige(d,i,4,'查明旧案')
    const proof='旧案重审 · '+title+'。'+who(h,i)+'取来'+source[f.kind][0]+'。内廷查明，'+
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
      sentence=i===h.me?'与'+h.rows[a].name+'情谊 '+signed(old)+'。':a===h.me?'你的旧供词被驳回。威望 '+signed(loss)+'，筹码 '+signed(change)+'。':'御前记过，责令自省。'
    }else sentence='涉事人已故，内廷将案由如实记入册中。'
    publicDeed(d,a,'旧案重审，'+h.rows[a].name+'曾对'+h.rows[j].name+charges[f.kind]+'。')
    familyEcho(d,i,2,-4,'复查旧案有功')
    text=proof+correction+sentence+(i===h.me?'查案有功，筹码 +'+delta+'，威望 +'+award+'。':'')
    if([i,j,a].includes(h.me))record(d,text,6)
    else record(d,text,3)
  }else{
    f.attempts++
    if(f.attempts===3){
      b.files.splice(n,1)
      text=title+'。最后一名证人已离宫，这件事只能到此为止。'
    }else{
      f.retry=d.turn+(f.attempts===1?6:18)
      f.trace=Math.min(2,f.trace+1)
      text=title+'。'+(f.attempts===1?'值事的宫人愿留下证词，尚待旁证。':'各处供词只差最后一处印证。')+
        (f.retry-d.turn)+' 旬后再访。'
    }
    if(i===h.me)record(d,text,3)
  }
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
  const pact=canSettle(f)&&[0,1,3].includes(r.nature)&&(f.at+i)%3!==0
  inquire(h,d,i,n,record,pact)
  return true
}
export function caseMorning(h,d,record){
  for(const r of h.rows){
    const i=r.i,p=d.people[i],b=p.inquest
    if(!b)continue
    if(b.refund){
      if(month(d.turn)===month(b.last)&&d.schemeMonth[b.refund])d.schemeMonth[b.refund]--
      b.refund=''
    }
    if(p.dead)continue
    if(d.turn%18===0&&b.clout)b.clout=Math.max(0,b.clout-2)
    for(let n=b.files.length-1;n>=0;n--){
      const f=b.files[n],age=d.turn-f.at
      if(age>=108){
        b.files.splice(n,1)
        if(i===h.me)record(d,caseTitle(h,i,f)+'。三年已过，旧证散佚，卷宗封存。',3)
      }else if(age===36){
        f.trace=2;f.retry=d.turn
        if(i===h.me)record(d,caseTitle(h,i,f)+'。'+source[f.kind][2]+'可去「宫斗 · 旧案」复查。',6)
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
      const reason=['先前那场风波','当年的求情','在御前说过的话','家人蒙冤的旧事','当年在卷宗上按下的手印'][type]
      const deed=reconcile?'却把旧信烧了，说此事往后再不必提。':value>0?'托人把一封谢笺送到'+who(h,peer)+'宫里。':'把给'+who(h,peer)+'的请帖压到抽屉最深处。'
      if(reconcile)tie[2]=0
      if(i===h.me||peer===h.me){
        const text=i===h.me?(reconcile?'一笑释然。':value>0?'仍感念'+who(h,peer)+'那时的照拂。':'想起'+who(h,peer)+'，心里仍有疙瘩。'):deed
        record(d,who(h,i)+'又想起'+reason+'，'+text+'与'+h.rows[i===h.me?peer:i].name+'情谊 '+signed(net)+'。',3)
      }
    }
  }
}
