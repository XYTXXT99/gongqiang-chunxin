import {report} from './retinue.js?v=1600'
import {halls,ranks} from './selection.js?v=1600'
import {fineOf} from './traits.js?v=1600'
import {record,publicDeed,familyEcho} from './records.js?v=1600'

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
    ready:honor===need[office]?0:-1,ledger:[]}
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
  const empty=h.order.find(id=>residents(id).length===0)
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
function issue(h,d,i,to,reason){
  const r=h.rows[i],p=d.people[i],from=p.office,down=from>to
  const old=p.honor,relocation=move(h,d,i,to,down)
  p.office=to;p.rankTurn=d.turn;p.ready=-1;p.hold=d.turn+(down?6:1)
  // A demotion invalidates the previous full bar. The lower rank gets a
  // recovery cushion, also after a sustained negative balance.
  p.honor=down?Math.round(need[to]*.28):0
  log(p,d.turn,down?'降位后重定':'晋封所用',p.honor-old)
  const title=down?(from===QUEEN?'收回凤印':'降位谕旨'):to===QUEEN?'册立中宫':'晋封圣旨'
  const address=ranks[from]+r.name
  const line=down?address+'，'+reason+'，着降为'+ranks[to]+'。':
    to===QUEEN?address+'，奉太后懿旨，今授金册金宝，册立为皇后，统摄六宫。':
    address+'，'+reason+'，着晋为'+ranks[to]+'。'
  const text=line+relocation+'自下月起，月例银'+payScale[to]+'两。'
  record(d,title+' · '+text,6)
  publicDeed(d,i,line+relocation)
  familyEcho(d,i,down?-6:6,down?10:2,to===QUEEN?'册立中宫':down?'奉旨降位':'奉旨晋封')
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
function queenRequirement(r,p,t){
  if(t<36)return '立后须入宫满一年'
  if(p.affection<180)return '立后须皇帝好感达到 180'
  if(regard(r,p)<30)return '立后须太后好感达到 30'
  return ''
}
export function constraint(h,d,i){
  const r=h.rows[i],p=d.people[i],n=p.office+1
  if(p.dead)return '旧事已止'
  if(p.honor<=below&&p.office)return '威望尽失，明晨议降'
  if(p.honor<0)return '威望跌至 −12 将议降位'
  if(n>QUEEN)return '执掌凤印'
  if(p.banUntil>d.turn)return '禁足期间暂缓晋封'
  if(p.hold>d.turn&&p.hold-p.rankTurn>1)return '再过 '+(p.hold-d.turn)+' 旬复议'
  if(filled(d,n))return ranks[n]+'已满，须候缺'
  const unmet=n===QUEEN&&queenRequirement(r,p,d.turn)
  if(unmet)return unmet
  return p.honor>=need[p.office]?'已足，明晨议封':''
}

const questions=[
  {title:'凤印之前 · 一册旧账',text:'太后将一册旧账搁在你手边。「入冬的炭已经发尽，偏殿里却有人受了寒。若你掌印，这事怎么处置？」',
    choices:[['先拨自己宫里的炭，明早逐宫查验。',3,'天未亮，偏殿先燃起了炭火。'],['调出库簿，与各宫领用的凭条逐一核对。',1,'两处错填的宫名很快被圈了出来。'],['请各宫主位来，当面议定补发的章程。',2,'诸宫当场画押，应下了今后的分例。']]},
  {king:true,title:'凤印之前 · 空着的席位',text:'合宫宴前，两位妃嫔为一张席签争执。皇帝挥退旁人，把那张签子递来。「将来你坐在朕身边，这张签放在哪儿？」',
    choices:[['查旧例定席，亲自送她们入座。',0,'你扶着两人落座，乐声恰好响起。'],['另开一席，请久病初愈的几位同坐。',4,'临窗添了几只暖炉，席间渐渐有了笑声。'],['问清席签为何更换，再按礼次落座。',1,'原来有人抄错了姓氏，席签当场换了回来。']]}
]
export const coronation=(h,d)=>questions[(Math.floor(d.turn/3)+(h.seed&1))%2]
function consider(h,d,r,n){
  const p=d.people[r.i],q=coronation(h,d),choice=q.choices[n]
  if(!choice)throw Error('请先回话。')
  const style=choice[1],children=d.children.filter(k=>k.mother===r.i||k.guardian===r.i).length
  const trust=p.affection/32+regard(r,p)/4+Math.min(3,children)*2+
    h.world.king.style[style]*2+(style===r.nature?2:0)+Math.min(6,Math.floor((d.turn-p.rankTurn)/9))
  if(r.i===h.me)record(d,q.title+'。你答道「'+choice[0]+'」'+choice[2],4)
  if(trust>=16){
    issue(h,d,r.i,QUEEN,'')
    if(r.i===h.me)d.writs.at(-1).text=choice[2]+'\n太后亲手将凤印放在你掌心。\n'+d.writs.at(-1).text
  }else{
    p.hold=d.turn+9
    if(r.i===h.me){
      const text=choice[2]+(q.king?'皇帝收回席签。':'太后合上册子。')+'「掌印之事，容我们再想想。」\n威望保留，三个月后再议。'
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
  for(const r of h.rows){
    const p=d.people[r.i]
    if(!p.dead&&p.honor<=below)lower(h,d,r.i,1,'屡有失仪，威望尽失')
    if(d.turn%3===0)monthly(h,d,r)
  }
  // Resolve the highest posts first. A new appointment can free a seat for
  // the next group on this morning, never a second promotion for one person.
  for(let level=QUEEN-1;level>=0;level--){
    const eligible=h.rows.filter(r=>{
      const p=d.people[r.i]
      return !p.dead&&p.office===level&&p.honor>=need[level]&&p.banUntil<=d.turn&&
        p.hold<=d.turn&&p.rankTurn<d.turn
    })
    const score=r=>{
      const p=d.people[r.i]
      return p.affection*.08+regard(r,p)*.4+family(r,d)*2+(d.turn-p.rankTurn)*.08
    }
    eligible.sort((a,b)=>d.people[a.i].ready-d.people[b.i].ready||score(b)-score(a)||a.entry.dice[0]-b.entry.dice[0])
    for(const r of eligible){
      if(filled(d,level+1))break
      if(level===QUEEN-1){
        if(queenRequirement(r,d.people[r.i],d.turn))continue
        if(r.i===h.me)d.writs.push({kind:'ask',i:r.i,from:level,to:QUEEN,title:'议立中宫',text:''})
        else{
          const options=coronation(h,d).choices
          const value=o=>h.world.king.style[o[1]]+(o[1]===r.nature?3:0)
          const best=options.map((o,n)=>({n,value:value(o)})).sort((a,b)=>b.value-a.value)[0]
          consider(h,d,r,best.n)
        }
      }else issue(h,d,r.i,level+1,reason(d.people[r.i]))
    }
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
  if(why||!int(n,0,tasks.length-1))throw Error(why||'请另择一项宫务。')
  const t=tasks[n],p=d.people[r.i],v=fineOf(r.p,p.gains)
  p.lastDuty=d.turn;p.energy-=8;p.at=-1
  const ability=.75*v[t.skill]+.15*v[4]+.1*v[2]
  const merit=ability+(Math.random()-.5)*620
  const result=merit>=690?2:merit>=240?1:0
  const delta=prestige(d,r.i,[-4,4,7][result],['宫务失察','承办宫务','宫务有功'][result])
  const reward=result===2?grant(h,d,r,'内务府呈报了这件差事'):''
  const line=t.name+' · '+(result?t.pass:t.miss)+(delta?'　威望 '+(delta>0?'+':'')+delta:'')
  if(r.i===h.me)record(d,line,0)
  return line+(reward?'\n'+reward:'')
}
export function npcTask(h,d,r){
  if(taskBlock(d,r.i)||Math.random()>=.065)return false
  const v=fineOf(r.p,d.people[r.i].gains)
  const scores=tasks.map(t=>v[t.skill]+Math.random()*250)
  task(h,d,r,scores.indexOf(Math.max(...scores)))
  return true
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
  return {office,honor,quarters:quarters.slice(),rankTurn,hold,lastDuty,ready,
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
