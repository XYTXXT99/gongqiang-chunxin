import {official,handDown,restoreOfficial} from './elders.js?v=3000'
import {buildClans,postTitle} from './clans.js?v=3000'
import {familyHead,relation,syncFamily} from './kin.js?v=3000'
import {COURT} from './lantern.js?v=3000'
import {prestige} from './rank.js?v=3000'
import {moveHeart} from './heart.js?v=3000'
import {fineOf} from './traits.js?v=3000'
import {record,publicDeed,familyEcho} from './records.js?v=3000'
import {report} from './retinue.js?v=3000'

const bound=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n))
const int=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi
const month=t=>Math.floor(t/3)
const signed=x=>x>0?'+'+x:String(x)
// The register keeps a separate biography for each daughter. The docket
// and each memorial, however, must only count a given father once.
const daughters=(d,i)=>d.people.flatMap((p,j)=>!p.dead&&familyHead(d,j)===i?[j]:[])
const types=['commend','rumor','impeach']
const moodNames=['举荐','风闻','弹劾']
const cases=[
  // Each matter has a record that can support either a commendation or a charge.
  ['调拨赈粮','使沿河三县免了饥荒','私扣赈粮','粮仓封条与各村领粮的花名册'],
  ['修护长堤','赶在汛期前修好了最后一段堤坝','虚报堤工用料','工匠签字确认的用料清单和堤石上的记号'],
  ['整顿驿路','让耽误了两个月的急件终于送到京城','私役驿卒','驿站的马匹登记册和沿途换马的时间'],
  ['护送粮队','在山口大雪前保住了冬粮','冒领军粮','押运文书和军营收下的粮袋'],
  ['夜巡边营','发现了烽火台传讯时的漏洞','擅离营地','巡夜腰牌和换班记录'],
  ['修整军械','修好了三营士兵的旧弓','挪用军械银','弓身烙印和匠人所领的工钱'],
  ['协办乡里赈济','安顿了许多流民','冒名领赈','地方管事的担保书和乡亲的证词'],
  ['为官仓转运粮米','省下一成运费','借赈济抬高粮价','沿途税票和市面粮价'],
  ['接应两国使团','化解了关口一场争执','夹带未报的货物','关口的验货单和使馆留存的货物清单']
]
export const caseTitle=q=>moodNames[types.indexOf(q.kind)]+' · '+cases[q.topic][0]
export const father=a=>a.birth===2?'养父':'父亲'
const contact=a=>a.successor?'族人':father(a)
const roll=(h,t,i,key)=>{
  let x=h.seed^Math.imul(i+43,0x9e3779b1)^Math.imul(t+17,0x27d4eb2d)^Math.imul(key,0x85ebca6b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
const raise=(a,merit,heat)=>{
  a.merit=bound(a.merit+merit)
  a.heat=bound(a.heat+heat)
}
// These are remarks overheard on the steps, not a reading of anyone's
// character. Freeze them before attempts to change the evidence.
function corridor(q){
  const witness=['守仓人','领工的石匠','当夜值班的驿卒','随队的押粮官','那晚巡夜的侍卫','军中弓匠','赈棚管事','船行掌柜','关口通译'][q.topic]
  if(q.proof<35)return '一名书吏低声道：“'+witness+'说的可和奏折里写的不一样。”'
  if(q.proof<65)return '两名小吏边走边争，说还得等'+witness+'补份供词，再签字确认。'
  return '你听见负责审案的官员吩咐：“'+witness+'的证词和原来的记录对得上，两份都收好。”'
}
function publish(h,d,q,text,mood,echo,reason='',delta=0){
  const {i}=q,c=d.court
  const row={turn:d.turn,i,text,peer:q.start===d.turn?q.peer:-1}
  c.news.unshift(row)
  c.news.length=Math.min(c.news.length,72)
  c.day={turn:d.turn,mood,text,echo,hint:reason?'':corridor(q)}
  if(!reason)return
  const own=i===familyHead(d,h.me),related=!own&&delta!==0
  const daughter=own?h.me:daughters(d,i)[0],lady=h.rows[daughter]
  if(!lady&&!related||own&&d.people[h.me].dead)return
  if(!own&&!['家门受赏','家门晋擢','家门罢黜','家门获罪','家门昭雪'].includes(reason))return
  const notice=own||related?(own?'家书 · ':'族中来信 · ')+text+(delta?'　威望 '+signed(delta):''):
    lady.rank+lady.name+'的'+contact(c.clans[daughter])+'有了消息。'+text
  record(d,notice,6)
  if(own||['家门晋擢','家门罢黜','家门获罪'].includes(reason))report(d,notice,'前朝')
}
function opening(h,d,first){
  const c=d.court,all=c.clans
  // Work continues outside the public case. Family connections attract both
  // notice and scrutiny; appointment alone is never decided by affection.
  let best=-Infinity,i=0
  all.forEach((a,j)=>{
    if(familyHead(d,j)!==j)return
    const family=daughters(d,j).map(k=>d.people[k]),connected=family.length>0
    const influence=Math.max(0,...family.map(p=>Math.floor((p.office+Math.max(0,p.affection)/180)/3)))
    // Old credit and suspicion gradually fade. Leave room for a new event
    // even after a family has spent several years away from the docket.
    if(!first)raise(a,Math.round((31-a.merit)/11+(a.ability+a.integrity-65)/21)+influence,
      Math.round((30-a.heat)/11+(a.ambition-a.integrity+25)/19)+influence+(family.some(p=>p.banUntil>d.turn)?3:0))
    const waiting=a.last<0?month(d.turn)+1:month(d.turn)-month(a.last)
    const weight=Math.max(a.merit,a.heat)+Math.min(32,waiting*3)+bound(waiting-12,0,62)+roll(h,d.turn,j,5)*16-
      (waiting<4&&a.last>=0?60:0)-(connected?0:12)
    if(weight>best){i=j;best=weight}
  })
  if(first)i=familyHead(d,h.me)
  const a=all[i]
  const officials=all.map((b,j)=>({j,weight:b.rank&&j!==i&&familyHead(d,j)===j?
    (10-b.rank)*3+b.ambition*.12+(j>=h.rows.length?13:0)+roll(h,d.turn,j,8)*35:-1}))
  const peer=officials.sort((a,b)=>b.weight-a.weight)[0]
  const speaker=peer.weight<0?-1:peer.j,b=all[speaker]
  const ally=b?b.integrity*.07+((b.job===a.job||b.town===a.town)?5:0)+(relation(d,i,speaker)?4:0):0
  const lead=a.merit-a.heat+ally-6+(roll(h,d.turn,i,11)-.5)*45
  const kind=lead>=3?'commend':a.rank&&a.heat>=46&&lead< -9?'impeach':'rumor'
  const topic=!a.rank?Math.max(2,a.job)+4:(a.job===1?3:0)+Math.floor(roll(h,d.turn,i,4)*3)
  const proof=bound(Math.round((kind==='commend'?a.ability:100-a.integrity)*.56+roll(h,d.turn,i,12)*44-(kind==='rumor'?20:0)))
  const q=c.docket={start:d.turn,i,peer:speaker,kind,topic,proof,help:0}
  a.last=d.turn
  const [task,good,bad]=cases[topic]
  const who=b?official(b):'御史台'
  const name=(a.rank||a.job>=2?postTitle(a)+' ':'已去职的')+official(a)
  const text=kind==='commend'?who+'上疏举荐'+name+'，称其'+task+'时，'+good+'。':
    kind==='rumor'?'京中传言，'+name+'在'+task+'时'+bad+'。'+who+'请查原委，尚无定论。':
    who+'上疏弹劾'+name+'，指其'+task+'时'+bad+'。陛下命有司核查。'
  if(i===familyHead(d,h.me))report(d,'家中来信，'+contact(a)+official(a)+'因'+task+'一事'+
    (kind==='commend'?'得了举荐':kind==='rumor'?'卷入风闻':'遭人弹劾')+'。下旬会有结果，您可以在寝宫查看「前朝」。','前朝')
  publish(h,d,q,text,kind==='commend'?1:0,kind==='commend'?'陛下收起举荐的奏折，让人找来过去的考核记录。':'陛下将奏疏压在案头，等官员查清后回报。')
}
function check(h,d,q){
  const a=d.court.clans[q.i],good=q.kind==='commend'
  const detail=q.proof>=65?(good?'几处记录都对得上，已经有几个人签名作证。':'有几笔数目对不上，已经叫当时经手的人来问话。'):
    q.proof<35?(good?'这份功劳似乎还有别人的一份，现在还不能全算在一人头上。':'两份记录一对照，原来的指控就有了疑点。'):'还有一个地方没查清楚，得等回信。'
  publish(h,d,q,'为了调查'+official(a)+'的事，负责调查的官员找来了'+cases[q.topic][3]+'。'+detail,
    good?0:q.proof>=65?-1:0,['御案上又添了几册卷宗，陛下正在逐页翻看。','陛下叫人点了两支新烛，案头还铺着'+official(a)+'的卷宗。','散朝后，皇帝又叫来两位老臣，仔细问起'+cases[q.topic][0]+'的始末。'][month(d.turn)%3])
}
function rule(h,d,q){
  const {i,kind,proof,help}=q,c=d.court,a=c.clans[i],family=daughters(d,i)
  const before=a.rank,origin=postTitle(a),up=kind==='commend'
  const favour=family.length?bound(Math.max(...family.map(j=>{
    const p=d.people[j]
    return Math.floor(p.affection/180)+Math.floor(p.office/3)-p.offenses
  })),-4,6):0
  const strict=[-2,4,-3,0,1,5][h.emperorId]
  const grade=.35*a.merit+.29*a.ability+.14*a.integrity+.22*proof+help+favour
  const blame=.52*proof+.30*a.heat+.18*(100-a.integrity)+strict-help-favour
  let decision,delta,why
  if(up){
    if(grade>=(before?55:66)&&proof>=24){
      a.rank=before?Math.max(1,before-1):9
      decision=!before?(a.job<2?'准予起复，授':'破格录用，授')+postTitle(a):before===1?'已是一品大员，赐金银绸缎作为嘉奖':'晋为'+postTitle(a)
      delta=before===1?4:7;why=before===1?'家门受赏':'家门晋擢'
      raise(a,-42,10)
    }else{
      decision='功劳还得再查清楚，这次先记下名字，等日后考核';delta=0;why='留名候考'
      raise(a,-9,1)
    }
  }else if(blame>=(kind==='impeach'?53:63)&&proof>=32){
    const dismissed=before&&(before===9||blame>=88)
    a.rank=dismissed||!before?0:before+1
    decision='经查确有失当，'+(!before?'责令赔补损失':dismissed?'革职归里':'降为'+postTitle(a))
    delta=dismissed?-12:before?-8:-5;why=dismissed?'家门罢黜':'家门获罪'
    raise(a,-20,-44)
  }else if(blame<43||proof<32){
    decision='原先的指控不实，皇帝下旨还他清白';delta=3;why='家门昭雪'
    raise(a,5,-38)
  }else{
    decision='没找到确凿证据，暂时不再追查';delta=0;why='疑案暂结'
    raise(a,0,-18)
  }
  const actor=c.clans[q.peer]
  if(actor&&delta)raise(actor,up||delta<0?3:-2,up||delta<0?0:4)
  let change=0
  d.people.forEach((p,j)=>{
    if(!delta||p.dead)return
    const home=familyHead(d,j)===i
    if(!home&&(Math.abs(delta)<5||relation(d,j,i)!=='clan'))return
    const effect=prestige(d,j,home?delta:Math.round(delta/5),home?why:delta>0?'同族晋擢':'同族获罪')
    if(j===h.me)change=effect
  })
  const text=(before||a.job>=2?origin+' ':'已去职的')+official(a)+'所涉'+cases[q.topic][0]+'一事，'+decision+'。'
  publish(h,d,q,text,Math.sign(delta),delta<0?'陛下批过处分，独自在御书房坐了许久。':
    delta>0?'案子有了着落，陛下吃饭时也松了眉头。':'折子发还，陛下没有再提这件事。',why,change)
  c.docket=null
}
export function ministryMorning(h,d,first=false){
  const c=d.court
  if(!c||c.day?.turn===d.turn)return
  const stage=d.turn%3
  if(first||stage===0){
    for(const m of c.moves)if(m.last<d.turn-3)m.risk=Math.max(0,m.risk-1)
    if(!first)c.clans.forEach((a,i)=>{
      if(i===familyHead(d,i))handDown(h,d,i)
    })
    opening(h,d,first)
  }else if(c.docket){
    if(stage===1)check(h,d,c.docket)
    else rule(h,d,c.docket)
  }
  syncFamily(d)
  d.family?.forEach(({father},i)=>{
    const head=d.court.clans[father]
    if(father!==i&&head.successor){
      const {ability,integrity,ambition,successor}=head
      Object.assign(d.court.clans[i],{ability,integrity,ambition,successor})
    }
  })
}
export function beginCourt(h,d,legacy=false){
  const clans=buildClans(h).map(a=>({...a,merit:Math.round(22+a.ability*.32+a.integrity*.09),
    heat:Math.round(6+(100-a.integrity)*.31+a.ambition*.23+(a.rank?10-a.rank:0)),last:-1,echo:''}))
  d.court={clans,news:[],deeds:h.rows.map(()=>[]),moves:h.rows.map(()=>({last:-1,risk:0})),docket:null,day:null,heard:-1}
  // A resumed night keeps the audience and mood it was dealt.
  if(!legacy||d.turn%3===0&&d.ap===5&&!d.night&&d.at===-1)ministryMorning(h,d,true)
}

const actions=[
  ['家书叮嘱',4,0,'只劝家里备齐文书、行事谨慎，不经御前。'],
  ['托请复核',6,6,'请人找出原来的记录，交给有关官员重新调查。如果原来的判定属实，可能帮不上忙。'],
  ['婉言举荐',8,0,'请陛下留意其功绩。根基浅薄，恐被疑为徇私。'],
  ['递出风声',8,0,'引人追查这家旧账。若被追问来处，自家也会受牵连。']
]
const live=(d,i)=>d.court.docket?.i===i
const listened=(h,d,actor)=>actor===h.me&&d.court.heard===d.turn
export function moveOptions(h,d,actor,i){
  i=familyHead(d,i)
  const home=i===familyHead(d,actor)
  const p=d.people[actor],m=d.court.moves[actor]
  const stop=p.dead||p.banUntil>d.turn?'禁足期间，不宜通消息。':
    month(m.last)===month(d.turn)?'本月已经干预过一次，下个月才能再试。':
    !d.ap?'本旬行动已尽。':''
  return actions.map(([name,energy,silver,hint],n)=>{
    const show=[home,live(d,i),true,!home][n]
    const block=stop||(p.energy<energy?'精力不足':p.silver<silver?'银两不足':'')
    return {n,name,energy,silver,hint,show,block}
  })
}
export function petition(h,d,actor,i,n){
  const c=d.court,m=c.moves[actor],p=d.people[actor]
  if(!int(i,0,c.clans.length-1)||!int(n,0,3))throw Error('未找到该家名帖。')
  i=familyHead(d,i)
  const a=c.clans[i]
  const option=moveOptions(h,d,actor,i)[n]
  if(!option.show||option.block)throw Error(option.block||'此事眼下办不成。')
  p.energy-=option.energy
  p.silver-=option.silver
  p.at=actor===h.me?d.at:-1
  m.last=d.turn
  const ear=listened(h,d,actor),q=live(d,i)?c.docket:null
  const wit=fineOf(h.rows[actor].p,p.gains)[4]
  const danger=[0,17,32,50][n]+[0,6,-4,-1,4,9][h.emperorId]+m.risk*7+
    (n===2&&a.merit<42?12:0)+(familyHead(d,actor)===i&&n===2?8:0)-wit/54-p.affection/80-(ear?9:0)
  const caught=n>0&&roll(h,d.turn,actor,51+n)*100<bound(danger,4,85)
  const head=option.name+' · '+official(a)+'　'
  let result
  if(caught){
    const loss=n===3?8:4
    const delta=prestige(d,actor,-loss,'干预朝事')
    const favor=moveHeart(h,d,actor,-loss*2,'court')
    p.impression=Math.max(-25,p.impression-2)
    familyEcho(d,actor,-3,8,'家门近来多受盘问。')
    result=['陛下收了笑意：“这话，怎么传到你耳朵里了？”','陛下搁下笔：“后宫不适合干政。”',
      '陛下摇头：“朕知你的心思，往后别再提了。”','陛下合上书：“今天谈的，竟是朝事。”',
      '陛下追问了几句，便命内侍送客。','陛下沉了脸：“外朝自有法度。”'][h.emperorId]+
      (delta?' 威望 '+signed(delta):'')+(favor?' 圣心 '+signed(favor):'')
  }else{
    const help=[6,12,9,-11][n]+(ear&&n?(n===3?-3:3):0)
    if(q&&n===1){
      // A genuine second look strengthens corroborated facts on either side.
      const evidence=q.kind==='commend'?a.ability:100-a.integrity
      q.proof=bound(Math.round(q.proof*.65+evidence*.35))
      const supports=q.kind==='commend'?evidence>=50:evidence<=50
      q.help=bound(q.help+(supports?help:2),-30,30)
    }else if(q)q.help=bound(q.help+help,-30,30)
    if(n===0)raise(a,4,-6)
    if(n===2)raise(a,q?3:12,3)
    if(n===3)raise(a,0,q?4:15)
    result=['家里回信，近日会把往来的文书再核一遍。','原来的记录已经交给负责调查的官员，正在核对。','陛下记下了名字，吩咐留意往日功过。','话从茶房传了出去，已有官员问起旧账。'][n]+(q?'下旬见分晓。':'')
  }
  if(n)m.risk=Math.min(4,m.risk+(n===3?2:1))
  if(actor===h.me)record(d,head+result,4)
  return head+result
}
export function npcPetition(h,d,r){
  const {i}=r,c=d.court,q=c.docket
  if(!q||month(c.moves[i].last)===month(d.turn)||d.people[i].energy<15)return false
  const home=q.i===familyHead(d,i),tie=relation(d,i,q.i)
  const links=daughters(d,q.i).map(j=>d.links[i][j])
  const link=links.length?Math.max(...links):0
  const support=tie&&link>=-5
  if(!home&&!support&&Math.abs(link)<30)return false
  const clever=fineOf(r.p,d.people[i].gains)[4]
  const key=70+d.ap*3
  const temper=[.7,1.18,.94,.55,1.26][r.nature]
  const chance=home ? .042 : support ? (tie==='clan' ? .032 : .026) : link<0 ? (.008+clever/70000)*temper : r.nature===3 ? .024 : .013
  if(roll(h,d.turn,i,key)>chance)return false
  const discreet=roll(h,d.turn,i,key+1)<[.79,.55,.62,.82,.44][r.nature]
  const n=home?(discreet?0:q.kind==='commend'?2:1):!support&&link<0?3:1
  if(moveOptions(h,d,i,q.i)[n].block)return false
  petition(h,d,i,q.i,n)
  return true
}

export function restoreCourt(h,d,raw){
  if(raw.v<10){
    beginCourt(h,d,true)
    for(const k of d.children)publicDeed(d,k.mother,'诞下一位'+(k.boy?'皇子':'公主')+'。','life',k.born)
    d.people.forEach((p,i)=>{
      if(p.confirmed>=0&&p.confirmed<=d.turn&&p.recoverUntil<=d.turn&&i!==h.me)
        publicDeed(d,i,'太医诊得喜脉。','life',p.confirmed)
    })
    if(d.at===COURT&&d.news)d.court.heard=d.turn
    return
  }
  const c=raw.court,count=h.rows.length,base=buildClans(h)
  const bad=()=>{throw Error('前朝名册不完整，无法读取。')}
  const list=(v,n)=>Array.isArray(v)&&v.length===n
  const short=s=>typeof s==='string'&&s.length<=600
  const past=x=>int(x,-1,d.turn)
  const dated=x=>x&&int(x.turn,0,d.turn)&&short(x.text)
  const valid=i=>int(i,0,base.length-1)
  if(!c||!list(c.clans,base.length)||!list(c.moves,count)||!list(c.deeds,count)||!past(c.heard)||
    !Array.isArray(c.news)||c.news.length>72)bad()
  const clans=base.map((orig,i)=>{
    const a=c.clans[i]
    if(!a||a.name!==orig.name||a.office!==orig.office||!int(a.rank,0,9)||!past(a.last)||
      !int(a.merit,0,100)||!int(a.heat,0,100)||!short(a.echo))bad()
    const state={...orig,rank:a.rank,merit:a.merit,heat:a.heat,last:a.last,echo:a.echo}
    if(familyHead(d,i)===i)restoreOfficial(h,d,i,state,a.successor)
    return state
  })
  const moves=c.moves.map(m=>{
    if(!m||!past(m.last)||!int(m.risk,0,4))bad()
    return {last:m.last,risk:m.risk}
  })
  const deeds=c.deeds.map(lines=>{
    if(!Array.isArray(lines)||lines.length>24)bad()
    return lines.map(x=>{
      if(!dated(x)||!['life','festival'].includes(x.kind))bad()
      return {turn:x.turn,text:x.text,kind:x.kind}
    })
  })
  const news=c.news.map(x=>{
    if(!dated(x)||!valid(x.i)||!int(x.peer,-1,base.length-1))bad()
    return {turn:x.turn,i:x.i,text:x.text,peer:x.peer}
  })
  const q=c.docket,s=c.day
  if(q!==null&&(!q||!int(q.start,0,d.turn)||q.start%3||!valid(q.i)||!int(q.peer,-1,base.length-1)||q.peer===q.i||
    familyHead(d,q.i)!==q.i||q.peer>=0&&familyHead(d,q.peer)!==q.peer||
    !types.includes(q.kind)||!int(q.topic,0,cases.length-1)||!int(q.proof,0,100)||!int(q.help,-30,30)))bad()
  if(s!==null&&(!dated(s)||!int(s.mood,-1,1)||!short(s.echo)||!short(s.hint)))bad()
  const docket=q&&{start:q.start,i:q.i,peer:q.peer,kind:q.kind,topic:q.topic,proof:q.proof,help:q.help}
  const day=s&&{turn:s.turn,mood:s.mood,text:s.text,echo:s.echo,hint:s.hint}
  d.court={clans,news,deeds,moves,docket,day,heard:c.heard}
  syncFamily(d)
  d.family?.forEach(({father},i)=>{
    const head=d.court.clans[father]
    if(father!==i&&head.successor){
      const {ability,integrity,ambition,successor}=head
      Object.assign(d.court.clans[i],{ability,integrity,ambition,successor})
    }
  })
}
