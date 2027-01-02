// No vocation is locked at creation. Evidence belongs to a resident, the
// political climate to this reign, and the hearing to a specific date.
import {recentOffenses} from './judgment.js?v=2900'
import {familyHead} from './kin.js?v=2900'
import {faithOf} from './promises.js?v=2900'
import {record,publicDeed,familyEcho} from './records.js?v=2900'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const season=t=>Math.floor((t+6)/9)
export function lot(h,t,key){
  let x=h.seed^Math.imul(t+5,0x9e3779b1)^Math.imul(key+13,0x85ebca6b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export const paths=['膝下','慈谕','御眷','权谋','实绩','人望','门第','机缘']
export const causes=['抚育皇嗣，宗室推举','长宁宫亲自举荐','奉御笔特荐','旧局已破，后宫权柄易手','内务府呈上卓异考绩','诸宫联名递荐','门庭清正，朝中有望','逢恩典，名列赐封册']
const pressures=['皇族看重孩子和你的关系，而不只是孩子的数量。','太后看重常来相伴的人。','皇帝想把身边的位置留给真正了解自己的人。','后宫积累了不少问题，有人开始调查旧案和把柄。','宫中库房正在查账，多完成几种宫务会更有利。','后宫关系紧张，有人愿意替你担保才更容易获得信任。','朝廷看重家族名声，也有人在留意妃嫔的亲族。']
export function climate(h,d){
  const era=Math.floor((d.turn+6)/90),a=Math.floor(lot(h,era,1101)*7)
  let b=[3,4,2,5,0,1][h.emperorId]
  if(b===a)b=(a+2+Math.floor(lot(h,era,1102)*4))%7
  const watch=[0,1,2,3,4,5,6].filter(x=>x!==a&&x!==b)[Math.floor(lot(h,era,1103)*5)]
  return {a,b,watch,text:pressures[a]+' '+paths[b]+'也得势，'+paths[watch]+'方面正受到更严格的审查。'}
}
// Existing 0.18 records stay valid. All new decisions use the identity of
// the named party, never the current occupant of a seat, and survive reloads.
const additions=()=>({retired:-1,loss:-1,from:-1,decided:-1,branch:-1,target:-1,result:-1,
  backed:-1,streak:0,challenged:-1,coin:-1,appointment:-1,reply:-1})
export const blankVoice=()=>({...additions(),sent:-1,kind:-1,pending:false,grace:-1,route:-1,omens:-1,tea:-1,visits:0,reserves:0,trust:0,turned:-1,benefit:-1,decree:0,debts:[],crowns:0,fallen:0,peak:0})
export function restoreVoice(raw,turn,size=100000,i=-1){
  const v=blankVoice()
  if(raw===undefined)return v
  const fail=()=>{throw Error('内廷荐帖记录不完整。')}
  if(!raw||typeof raw!=='object'||typeof raw.pending!=='boolean')fail()
  for(const [k,lo,hi] of [['sent',-1,turn],['kind',-1,6],['grace',-1,turn],['route',-1,6],['omens',-1,turn],['tea',-1,turn],['visits',0,12],['reserves',0,5],['trust',-10,10],['decree',0,9999],['crowns',0,9999],['fallen',0,9999],['peak',0,9]]){
    if(!Number.isInteger(raw[k])||raw[k]<lo||raw[k]>hi)fail()
    v[k]=raw[k]
  }
  for(const [key,defaultValue] of Object.entries(additions())){
    if(raw[key]===undefined)continue
    const max={from:9,branch:7,target:size-1,result:1,backed:6,streak:3,appointment:7,reply:4}[key]??turn
    if(!Number.isInteger(raw[key])||raw[key]<defaultValue||raw[key]>max)fail()
    v[key]=raw[key]
  }
  if((v.loss>=0)!==(v.from>=0)||v.from>=0&&v.from<6||
     (v.decided>=0)!==(v.branch>=0)||v.branch>=0&&v.branch<3||
     v.target>=0&&v.target===i||v.branch<0&&(v.result>=0||v.target>=0)||
     v.branch>=3&&v.branch<=5&&(v.loss<0||v.decided<v.loss)||
     v.branch>=6&&v.target<0||v.streak&&v.backed<0)fail()
  const {turned=-1,benefit=-1}=raw
  if(!Number.isInteger(turned)||turned < -1||turned>turn||!Number.isInteger(benefit)||benefit < -1||benefit>2||(turned===-1)!==(benefit===-1))fail()
  v.turned=turned;v.benefit=benefit
  if((v.sent===-1)!==(v.kind===-1)||(v.grace===-1)!==(v.route===-1)||raw.pending&&(v.sent<0||turn-v.sent>=2))fail()
  if(!Array.isArray(raw.debts)||raw.debts.length>3)fail()
  v.pending=raw.pending
  v.debts=raw.debts.map(x=>{
    if(!Array.isArray(x)||x.length!==4||!x.every(Number.isInteger)||x[0]<0||x[0]>turn||x[1]<0||x[1]>2||x[2]<-1||x[3]<0||x[3]>63)fail()
    return x.slice()
  })
  return v
}
const voice=p=>p.serviceBook.voice
export const grace=(v,t)=>v.grace>=0&&t-v.grace<21?v.route:-1
export const auspice=(v,t)=>v.omens>=0&&t-v.omens<81
export function attendMother(h,d,r){
  const p=d.people[r.i],v=voice(p)
  if(v.tea>=0&&Math.floor(d.turn/3)===Math.floor(v.tea/3))return ''
  v.tea=d.turn
  v.visits=clamp(v.visits+1,0,12)
  const regard=p.elder+r.initialRegard
  if(regard>=100||lot(h,Math.floor(d.turn/3),830+r.index)>(regard<55?.86:.45))return ''
  const gain=Math.min(100-regard,regard<45?3:2)
  p.elder+=gain
  return '　太后留你说了几句家常，太后好感 +'+gain
}
// Compare the best substantiated case, never add all seven bars. Weak
// evidence cannot gain strength solely because the court likes its subject.
export function grounds(h,d,r,duty){
  const i=r.i,p=d.people[i],v=voice(p),m=climate(h,d),regard=clamp(p.elder+r.initialRegard,0,100)
  const kin=d.children.filter(k=>k.mother===i||k.guardian===i),born=kin.filter(k=>k.mother===i).length
  const close=kin.filter(k=>k.bonds[i]>=50).length
  const tended=kin.filter(k=>k.bonds[i]>=50&&k.visits[i]>=0&&d.turn-k.visits[i]<=18).length
  let allies=0,sworn=0,witnesses=0,rivals=0
  for(let j=0;j<d.people.length;j++){
    const q=d.people[j]
    if(j===i||q.dead||q.banUntil>d.turn)continue
    const a=d.links[i][j]
    if(a>=30)allies++
    if(a>=60)sworn++
    if(a<=-30)rivals++
    if(faithOf(q.past,i)>=4)witnesses++
  }
  const clan=d.court?.clans[familyHead(d,i)],backing=(clan?.merit??30)-(clan?.heat??30)
  const clout=p.inquest?.clout||0
  const networkSize=d.people.filter((q,j)=>j!==i&&!q.dead&&q.banUntil<=d.turn).length
  const smallCourt=1+Math.max(0,4-networkSize)*.12
  const base=[
    Math.min(43,Math.min(29,born*8)+Math.min(21,close*8)+Math.min(15,tended*8)+Math.min(12,(kin.length-born)*6)),
    Math.min(41,Math.max(0,regard-25)*.34+v.visits*1.32),
    Math.min(42,Math.max(0,p.affection-100)/26+Math.min(9,p.resonance*.68)+(d.beloved===i?7:0)),
    Math.min(41,clout*.84+Math.min(9,(p.inquest?.wins||0)*1.5)),
    clamp(duty*1.34,0,41),
    Math.min(41,(Math.min(18,allies*4.5)+Math.min(16,sworn*8)+Math.min(15,witnesses*6))*smallCourt),
    Math.min(41,Math.max(0,backing)*.43+(clan?.rank>0&&clan.rank<=3?5:0)),
    auspice(v,d.turn)?43:0
  ]
  const active=grace(v,d.turn)
  // Endorsements reinforce work the woman actually does. Neither an old
  // recommendation nor swapping to a fashionable path creates evidence.
  const depth=v.grace>=0&&d.turn-v.grace<36?Math.max(0,v.streak-1):0
  const rates=base.map((n,k)=>n*(k===m.a?1.24:k===m.b?1.12:k===m.watch?.76:1)+
    (k===active?Math.min(9,4+n*.16):0)+(k===v.backed&&n>=17?depth*3:0))
  const best=Math.max(...rates),k=rates.indexOf(best)
  const next=Math.max(...rates.map((x,j)=>j===k?0:x))
  return {k,best,next,base,rates,m,active,allies,sworn,rivals,witnesses,kin,born,close,tended,regard,clout,backing,networkSize}
}
const requests=[
  ['提交孩子的成长记录册','皇族亲属翻到那页起居注，宴席上替你提起你抚养孩子的功劳。','宗正寺把册子退了回来。「孩子的起居，不适合在宴席上讨论。」','有亲生或托养的孩子'],
  ['请领长宁宫的托付','你把以前的东西原样修好。太后特意嘱咐掌事，商议晋升时别忘了你的名字。','太后已把这件事交给别人，让你不用再等。','去长宁宫相伴或得太后赏识'],
  ['给皇帝写信说明心意','那一页留在了书案上。御前传出话来，下次商议晋升时要考虑你的名字。','折回的笺上只添了一个「缓」字。','皇帝好感达到 180'],
  ['提交旧案线索','掌事依线索撤下了一份担保书，把管事的钥匙托付给了你。','交出的供词被人找出前后对不上，反倒惹来一场盘问。','成功设局或追查，积下筹码'],
  ['提交宫务成绩','女官把你办好的差事逐件核过，在册子末尾盖了印。','恰逢抽验，你手下一件小事被挑出了疏漏。','近半年办成不同差事'],
  ['请好友联名举荐','一张荐帖辗转几宫，送到太后手里时已有好几个署名。','荐帖送回来时，原本留给故人的那一行还是空的。','有两位朋友或多份旧恩；后宫人数较少时，一位亲密好友也可以'],
  ['请凭家族名声举荐','朝廷查过往年的赈灾账目，宫中也听见了赞许。','御史认为外戚求进太急，添了一笔疑议。','亲族有政绩，名声也比较好']
]
export function recommendations(h,d,r,g){
  const p=d.people[r.i],v=voice(p)
  const closed=v.pending?'两旬内有回音':v.sent>=0&&season(v.sent)===season(d.turn)?'本季已呈荐帖':p.banUntil>d.turn?'禁足中':p.office===9?'已掌凤印':p.energy<9?'需精力 9':''
  const allowed=[g.kin.length>0,g.regard>=38||v.visits>=3,p.affection>=180,g.clout>=12,g.base[4]>=11,g.allies>=2||g.witnesses>=2||g.networkSize<=2&&g.sworn>=1,g.backing>=28]
  return requests.map(([title,,,hint],k)=>{
    const repeat=v.kind===k&&v.sent>=0&&d.turn-v.sent<27
    const price=[8,6,0,0,0,4,12][k]
    const mature=g.base[k]>=25
    const chance=clamp(.23+g.base[k]*.013+(k===g.m.a?.16:k===g.m.b?.08:k===g.m.watch?-.16:0)
      -(repeat?(mature?.08:.19):0)-Math.min(.16,recentOffenses(d,p)*.04),.09,.89)
    return {title,hint,repeat,k,allowed:allowed[k],price,chance,why:closed||(!allowed[k]?hint:p.silver<price?'银两不足':'')}
  })
}
export function sendPetition(h,d,r,offer){
  if(!offer||offer.why)throw Error(offer?.why||'请选择一封荐帖。')
  const p=d.people[r.i],v=voice(p)
  p.silver-=offer.price;p.energy-=9
  v.kind=offer.k;v.sent=d.turn;v.pending=true
  // Pin the decision at the time of submission. No re-rolling on reload.
  v.reserves=Math.min(5,Math.floor(offer.chance*6))
  if(offer.k===3)p.inquest.clout-=8
  const line=offer.title+'。两旬后听回音。'+(offer.price?'支银 '+offer.price+' 两。':'')
  if(r.i===h.me)record(d,line,4)
  return line
}
export function petitionMorning(h,d,r,prestige){
  const p=d.people[r.i],v=voice(p),i=r.i
  if(v.pending&&d.turn>=v.sent+2){
    v.pending=false
    if(!p.dead&&p.office<9){
      const k=v.kind,ok=p.banUntil<=d.turn&&lot(h,v.sent,r.index+4001+k)<(.09+v.reserves/6)
      const amount=prestige(d,i,ok?17:-4,ok?causes[k]:'荐帖退还')
      if(ok){
        v.streak=v.backed===k&&d.turn-v.grace<=36?Math.min(3,v.streak+1):1
        v.grace=d.turn;v.route=v.backed=k
      }
      if(k===6)familyEcho(d,i,ok?2:-2,ok?4:10,'家门递荐')
      if(k===3&&!ok)p.impression=Math.max(-25,p.impression-3)
      if(k===1)p.elder=clamp(p.elder+(ok?3:-2),-r.initialRegard,100-r.initialRegard)
      if(k===0&&ok)for(const c of d.children)if(c.mother===i||c.guardian===i)c.bonds[i]=Math.min(100,c.bonds[i]+3)
      const line=requests[k][ok?1:2]+(ok?'七个月内，商议晋升时有人替你说话。'+(v.streak>1?'一年内再获同途荐言，实绩足时更得看重。':''):'')+(amount?'　威望 '+(amount>0?'+':'')+amount:'')
      if(i===h.me){record(d,line,6);return line}
      if(ok)publicDeed(d,i,causes[k]+'，荐帖已收。')
    }
  }
}
