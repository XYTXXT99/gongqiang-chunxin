import {faceCounts,faceIds} from './face-catalog.js?v=3000'
import {linkEntrants} from './kin.js?v=3000'
import {roll, makeCandidate, drawCourt, validate, validName} from './character.js?v=3000'
import {encounters,natures} from './exchanges.js?v=3000'
import {effectsOf,fineOf} from './traits.js?v=3000'
import {kings,mothers,questions,grandCount} from './audience.js?v=3000'

// The only random draws happen when the court is created, before any decision.
// Replay uses the same court, the same turns of luck and the same order of presentation.
const reigns='景和 昭宁 承熙 显庆 延祐 瑞安 永熹 庆元 元嘉 启平'.split(' ')
// The first twelve IDs are immutable: old selections store an index.
// New monarchs draw from a large curated Chinese surname / given-name pool.
const legacyPrinces='萧珩 沈琰 姜承颐 裴琅 赵景昀 李衡 周行简 谢桓 楚廷之 宋昶 顾怀瑾 许晏之'.split(' ')
const royalSurnames=[...'萧沈姜裴赵李周谢楚宋顾许梁陆韩徐温秦季贺傅程纪苏唐崔韦邵黎燕任杜江宁夏晏薛叶袁林','司马','上官','慕容','欧阳','宇文','公孙']
const royalSingle=[...'珩琰璟澈昀衡桓瑜昶琛晏玦曜珏翊骁煦谦旸昱璋辰景修言琮信峻宸衍昭瑾谨知允承宁临灏玄祁昕绍砚徵熙']
const royalFirst=[...'承景昭元明怀云行知长恒嘉永弘清允泽临庭廷修子安慕君文令翊宜延正怀思予之亦成维尚时远']
const royalSecond=[...'珩颐昀之简瑾晏宁玦远昭安礼修砚泽言渊和朗衡瑜信宸琰辰明川谦然逸朗融景章衍怀琛嘉仪熙']
const givenNames=[...new Set([...royalSingle,...royalFirst.flatMap(a=>royalSecond.filter(b=>a!==b).map(b=>a+b))])]
const princes=[...new Set([...legacyPrinces,...royalSurnames.flatMap(s=>givenNames.map(g=>s+g))])]
export const royalNameCount=princes.length
export const royalNameAt=i=>princes[i]

const elders='陆 裴 姜 温 崔 许 杜 沈 韦 卢 柳 卫 阮 徐 秦 谢'.split(' ')
export const ranks=['答应','常在','贵人','美人','婕妤','嫔','妃','贵妃','皇贵妃','皇后']
export const halls='绮春宫 含章宫 昭华宫 棠华宫 栖云宫 望舒宫 琼芳宫 明瑟宫 兰台宫 延和宫 清晖宫 采薇宫 玉照宫 承恩宫 芷阳宫 景初宫 宜安宫 霁华宫'.split(' ')
const wings=['正殿','东偏殿','西偏殿','后殿']
export const bows=[
  {label:'敛袖，依次向两宫行礼',skill:2,style:0},
  {label:'抬眼含笑，落落大方地请安',skill:3,style:4},
  {label:'等身别的秀女站稳，一同行礼',skill:4,style:3}
]
export const performances=[
  {label:'抚琴',skill:6,style:0},
  {label:'起舞',skill:7,style:4},
  {label:'题诗',skill:8,style:1},
  {label:'呈绣',skill:9,style:3}
]
const choose=xs=>xs[roll(xs.length)]
const clamp=(x,lo=0,hi=10)=>Math.min(hi,Math.max(lo,x))
const seq=n=>Array.from({length:n},(_,i)=>i)
function shuffled(n){
  const a=seq(n)
  for(let i=n-1;i>0;i--){const j=roll(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
}
function npcPick(list,p,style){
  const stats=fineOf(p).map(v=>v/100)
  const values=list.map(q=>stats[q.skill]*.75+(q.style===style?1.4:0)+Math.random()*2.5)
  return values.indexOf(Math.max(...values))
}
export function drawCandidates(c,again=false){
  if(again){
    c.court=drawCourt(c.name)
    c.royalBirthday=roll(36)
  }
  const q=roll(questions.length)
  const spots=shuffled(100)
  // Keep the original 100 random draws in the gameplay stream; artwork expansion
  // must not change a candidate's family, interview outcome or imperial temperament.
  const artSeed=shuffled(100)
  let seed=artSeed.reduce((acc,n)=>Math.imul(acc^n,16777619)>>>0,2166136261)
  const faces=seq(faceCounts.consorts)
  for(let i=faces.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const j=Math.floor(seed/4294967296*(i+1));[faces[i],faces[j]]=[faces[j],faces[i]]
  }
  const seen=new Set([c.name.trim()])
  const entrants=seq(14+roll(6)).map(i=>{
    const profile=makeCandidate(c,spots[i])
    // Store the final name even if the player just renamed herself to match a candidate.
    if(seen.has(profile.name)){
      let j=i+1
      while(seen.has(profile.name)&&j<spots.length)profile.name=c.court[spots[j++]].name
    }
    seen.add(profile.name)
    const nature=roll(natures.length)
    const moves=[bows,performances,questions[q].options].map(list=>npcPick(list,profile,nature))
    return {slot:spots[i],face:faces[i]+1,name:profile.name,nature,moves}
  })
  entrants.splice(roll(entrants.length+1),0,{slot:-1,face:0,nature:-1,moves:[]})
  const royalWho=()=>{
    let id=roll(princes.length)
    while(seen.has(princes[id]))id=(id+1)%princes.length
    return id
  }
  // No pre-existing consorts. The household opens on the first proclamation.
  const gate=Math.random()<.75?{event:choose(encounters.map((e,i)=>e.when==='gate'?i:-1).filter(i=>i>=0)),choice:-1}:null
  const s={reform:true,precise:true,gate,step:0,q,year:roll(reigns.length),mood:Math.random(),rooms:shuffled(halls.length),
    king:{id:roll(kings.length),face:roll(faceCounts.emperors)+1,age:18+roll(9),who:royalWho(),health:3+roll(6)},
    mother:{id:roll(mothers.length),face:roll(faceCounts.dowagers)+1,who:roll(elders.length)},
    entrants:entrants.map(p=>({...p,dice:seq(8).map(()=>Math.random())}))}
  return s
}
export function startSelection(c,again=false){
  const pool=drawCandidates(c,again)
  const seats=grandCount(kings[pool.king.id],Math.floor(pool.mood*100))
  // This is the final audience. Draw a short list first so a quiet court
  // doesn't require playing the same prologue against nineteen people.
  // No skill, name, trait or score is inspected when drawing the list.
  const count=seats+1+Number(pool.entrants.length>=19)
  const entrants=pool.entrants.filter(e=>e.slot!==-1).slice(0,count-1)
  const pos=Math.floor(idOf(pool)*count/pool.entrants.length)
  entrants.splice(pos,0,mine(pool))
  const s={...pool,version:2,seats,entrants}
  linkEntrants(c,s)
  return s
}
export function courtOf(s){
  return {era:reigns[s.year],king:kings[s.king.id],mother:mothers[s.mother.id],question:questions[s.q],
    kingName:princes[s.king.who],motherName:elders[s.mother.who]+'氏',age:s.king.age,
    emperor:{name:princes[s.king.who],age:s.king.age,stats:[s.king.health],face:s.king.face,personality:kings[s.king.id].name}}
}
const idOf=s=>s.entrants.findIndex(e=>e.slot===-1)
export const mine=s=>s.entrants[idOf(s)]
export function advance(c,move){
  const s=c.selection, index=idOf(s)
  if(s.step>=5 || s.step===3&&s.gate?.choice===-1) return s
  if(s.step===4 && !results(c).self.rank)return s
  if(s.step<3 && (!Number.isInteger(move)||move<0||move>=[3,4,3][s.step]))return s
  const entrants=s.entrants.map((e,i)=>i!==index||s.step>=3?e:{...e,moves:e.moves.concat(move)})
  return {...s,step:s.step+1,entrants}
}

// A chance encounter is saved before the player answers it. Its effects are
// social only and never change admission, exam rolls, rank or housing.
export function gateChoice(c,n){
  const s=c.selection
  if(s.step!==3||s.gate?.choice!==-1||!encounters[s.gate.event].options[n])return s
  return {...s,gate:{...s.gate,choice:n}}
}
export function scores(p,session){
  return session.precise?fineOf(p).map(v=>v/100):effectsOf(p).stats
}
function standing(p){
  if(p.job===2) return 2.2
  if(p.job===3) return 4.1
  if(p.job===4) return 5.4
  return 8.6-(p.rank-1)*.76-[0,.55,.35][p.birth]
}
export function artMark(p,entry,session=p.selection){
  const e=effectsOf(p)
  const a=scores(p,session)
  const slot=performances[entry.moves[1]].skill
  const stage=(entry.dice[1]-.5)*1.7
  return clamp(.9*a[slot]+.1*a[2]+e.performance+stage)
}
const weighted=(f,w)=>f.reduce((total,v,i)=>total+v*w[i],0)/w.reduce((a,b)=>a+b,0)
const bond=n=>n<.08?-1.38:n>.92?1.44:(n-.5)*1.18

// Called for every entrant, with no bonus for input, order, name or portrait.
export function assess(p,entry,session){
  const {king,mother,question}=courtOf(session)
  const [walk,act,answer]=entry.moves
  const pose=bows[walk], dance=performances[act], reply=question.options[answer]
  const e=effectsOf(p), a=scores(p,session), d=entry.dice
  const luck=(a[5]-5)*.085 + (d[0]-.5)*1.28
  const face=clamp(a[1]*.78+a[3]*.22)
  const art=artMark(p,entry,session)
  const house=standing(p)
  const etiquette=clamp(.52*a[2]+.36*a[pose.skill]+.12*a[0]+e.etiquette+(d[2]-.5)*1.35)
  const response=clamp(.53*a[reply.skill]+.27*a[4]+.20*a[3]+e.response+(d[3]-.5)*1.4)
  const features=[face,art,house,etiquette,response]
  const impression=person=>weighted(features,person.taste)+luck+
    .25*person.style[pose.style]+.14*person.style[dance.style]+.40*person.style[reply.style]
  const royal=impression(king)+bond(d[4])+(e.initialAttention-20)*.042+
    (king.name==='花心'&&face>=5.8?.8:0)-(king.name==='冷漠'?.62:0)
  const senior=impression(mother)+bond(d[5])+e.dowagerFavor*.11
  const preference=royal*.65+senior*.35
  const merit=preference*.63+house*.19+etiquette*.09+art*.05+response*.04
  const honor=clamp(Math.round(17+(royal-5.2)*11),0,85)
  const regard=clamp(Math.round(18+(senior-5.2)*10),0,80)
  return {royal,senior,preference,merit,honor,regard,art,etiquette,response}
}

function apartments(sorted,order){
  const used=[]
  for(const r of sorted){
    const d=r.entry.dice, senior=r.level>=3, exclusive=r.level===4 || senior && d[7]<.24
    // A small chance of a separate residence even at a modest rank.
    const alone=exclusive || d[6]<.045
    const head=senior || r.level===2&&d[6]<.44
    let home
    if(!alone && !head){
      home=used.filter(h=>!h.alone && h.spaces.length)
        .sort((a,b)=>b.spaces.length-a.spaces.length)[0]
    }
    if(!home){
      home={palace:order[used.length],alone,spaces:[1,2,3]}
      used.push(home)
    }
    const main=alone||head
    // An unoccupied principal hall stays vacant. It is not awarded by default.
    const wing=main?0:home.spaces.splice(Math.floor(d[7]*home.spaces.length),1)[0]
    r.palace=home.palace
    r.wing=wing
    r.alone=alone
    r.place=halls[r.palace]+' · '+(alone?'独居':wings[wing])
    r.scene=alone?11:main?9:wing===3?1:17
  }
}
export const entryLevel=merit=>[4.82,5.37,6.03,6.96].filter(v=>merit>=v).length
export function results(c){
  const s=c.selection, {king}=courtOf(s)
  if(s.step<3) throw Error('尚未应答。')
  const list=s.entrants.map((entry,i)=>{
    const p=entry.slot===-1?c:{...c.court[entry.slot],name:entry.name}
    const style=entry.slot===-1?questions[s.q].options[entry.moves[2]].style:entry.nature
    return {entry,index:i,name:p.name,age:p.age,nature:natures[style],...assess(p,entry,s)}
  })
  const byPreference=[...list].sort((a,b)=>b.preference-a.preference||b.entry.dice[6]-a.entry.dice[6])
  const accepted=s.version===2?byPreference.slice(0,s.seats):legacyList(s,king,byPreference)
  accepted.sort((a,b)=>b.merit-a.merit)
  for(const r of accepted){
    r.level=entryLevel(r.merit)
    r.rank=ranks[r.level]
  }
  apartments(accepted,s.rooms)
  const self=list[idOf(s)]
  return {self,accepted,list}
}
// The original 0.22 roster is reconstructed from these exact thresholds.
// Keep them for all old interviews, including those still before the decree.
function legacyList(s,king,byPreference){
  const reserved=s.reform&&king.many===-1
  const cutoff=(s.precise?5.51:5.07)-(reserved?.15:king.many*.91)+(s.mood-.5)*.88
  const limit=reserved?3+Math.floor(s.mood*4):king.many===-1 ? 1+Math.floor(s.mood*5) : king.many===1 ? 18 : 13+Math.floor((king.many+.5)*4)
  return byPreference.filter((r,i)=>i===0||i<limit && r.preference>=cutoff)
}
export function labelOf(c){
  const s=c.selection
  if(!s)return c.stage==='done'?'待选':'创建中'
  if(s.step<=3)return ['行礼','献艺','应答','候旨'][s.step]
  const {accepted,self}=results(c)
  const p=c.life?.people[accepted.indexOf(self)]
  return p?.dead?'旧影':p?ranks[p.office??(self.level-(p.demotions??0))]:self.rank||'归家'
}

// Only store stable inputs, never accept derived ranks or UI strings from a backup.
const inRange=(n,size)=>Number.isInteger(n)&&n>=0&&n<size
const between=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
const unit=n=>Number.isFinite(n)&&n>=0&&n<1
const unique=list=>new Set(list).size===list.length
function invalid(){throw new Error('殿选记录不完整，无法读取这份存档。')}
export function restoreCharacter(raw){
  const c=validate(raw)
  const s=raw.selection
  if(s==null)return c
  const k=s.king, m=s.mother
  if(c.stage!=='done'||![1,2].includes(s.version)||!inRange(s.step,6)||!inRange(s.q,questions.length)||
    !inRange(s.year,reigns.length)||!unit(s.mood)||!Array.isArray(s.rooms)||s.rooms.length!==halls.length||
    !unique(s.rooms)||s.rooms.some(n=>!inRange(n,halls.length))||
    !k||!m||!inRange(k.id,kings.length)||!inRange(m.id,mothers.length)||
    !inRange(k.who,princes.length)||!inRange(m.who,elders.length)||
    !between(k.age,18,26)||!between(k.health,3,8)||(!between(k.face,1,faceCounts.emperors)||!between(m.face,1,faceCounts.dowagers))||
    !Array.isArray(s.entrants))invalid()
  if(s.version===1){
    if(!between(s.entrants.length,15,20))invalid()
  }else if(!between(s.seats,1,10)||!between(s.entrants.length-s.seats,1,2))invalid()
  const entrants=s.entrants.map(r=>{
    const own=r?.slot===-1
    if(!r||!Array.isArray(r.dice)||r.dice.length!==8||r.dice.some(n=>!unit(n))||
       !Array.isArray(r.moves)||r.moves.length!==(own?Math.min(3,s.step):3)||
       r.moves.some((x,i)=>!inRange(x,[3,4,3][i])))invalid()
    if(!own&&(!inRange(r.slot,100)||!between(r.face,1,faceCounts.consorts)||!inRange(r.nature,natures.length)||
       !validName(r.name)))invalid()
    if(r.relative!=null&&(own||!inRange(r.relative,s.entrants.length)||s.entrants[r.relative]?.relative!=null||typeof r.sister!=='boolean'))invalid()
    return {...(r.relative==null?{}:{relative:r.relative,sister:r.sister}),slot:r.slot,name:own?undefined:r.name,face:own?0:r.face,nature:own?-1:r.nature,moves:r.moves,dice:r.dice}
  })
  if(!entrants.some(r=>r.slot===-1)||!unique(entrants.map(r=>r.slot))||!unique(entrants.map(r=>r.face))||
    !unique(entrants.map(r=>(r.slot===-1?c.name:r.name).trim())))invalid()
  const related=new Set()
  for(const e of entrants){
    if(e.relative==null)continue
    const relative=entrants[e.relative],a=relative.slot<0?c:c.court[relative.slot],b=c.court[e.slot]
    if(related.has(e.relative)||a.town!==b.town||e.sister&&(a.job!==b.job||a.rank!==b.rank||a.birth===2||b.birth===2))invalid()
    related.add(e.relative)
  }
  const g=s.gate
  if(g!=null && (!inRange(g.event,encounters.length)||encounters[g.event].when!=='gate'||
    !between(g.choice,-1,encounters[g.event].options.length-1)||s.step<3&&g.choice!==-1||s.step>3&&g.choice===-1))invalid()
  c.selection={version:s.version,...(s.version===2?{seats:s.seats}:{}),...(s.reform===true?{reform:true}:{}),precise:s.precise===true,gate:g?{event:g.event,choice:g.choice}:null,step:s.step,q:s.q,year:s.year,mood:s.mood,rooms:s.rooms,
    king:{id:k.id,age:k.age,who:k.who,face:k.face,health:k.health},mother:{id:m.id,who:m.who,face:m.face},entrants}
  if(s.step===5&&!results(c).self.rank)invalid()
  return c
}
