import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'

const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {householdStaff}=await mod('retinue')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))

let seed=6578
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function court(minimum=2){
  for(let i=0;i<100;i++){
    const c=fresh()
    allocate(c)
    c.stage='done'
    c.selection=startSelection(c)
    c.selection.king.id=0
    c.selection.gate=null
    for(let j=0;j<5;j++)c.selection=advance(c,1)
    if(c.selection.step!==5||household(c).rows.length<minimum)continue
    c.life=begin(c)
    housed(c)
    return c
  }
  throw Error('未能生成多人后宫')
}
const old=court(), {me}=household(old), target=me===0?1:0
old.life.v=3
delete old.life.scheme
delete old.life.affair
for(const p of old.life.people){
  for(const key of ['stock','maid','wardUntil','recoverUntil','dead','banUntil','demotions','offenses'])delete p[key]
}
const base=reload(old)
housed(base)
assert.deepEqual(base.life.links,old.life.links)
assert.deepEqual(base.life.people[me].stock,[0,0,0,0])
base.life.people[me].silver=500
householdStaff(household(base),base.life,me)[0].loyalty=60
const rejected=(c,action,n)=>{
  const before=structuredClone(c.life)
  assert.throws(()=>act(c,action,n))
  assert.deepEqual(c.life,before)
}

let defended=false
for(const drug of [1,2,3]){
  const c=reload(base), maid=drug!==1
  act(c,'schemeOpen',target)
  act(c,'schemeKind',4)
  act(c,'schemeDrug',drug)
  rejected(c,'schemeCommit')
  act(c,'schemeTab',1)
  act(c,maid?'schemeMaid':'schemeBuy',drug)
  assert.equal(c.life.ap,maid?5:4)
  assert(c.life.people[me].silver<500)
  assert.equal(c.life.people[me].stock[drug],1)
  if(maid)rejected(c,'schemeMaid',drug)
  act(c,'schemeTab',0)
  if(drug===2){
    rejected(c,'schemeCommit')
    c.life.people[target].confirmed=c.life.turn
  }
  let hit=false
  for(let trial=0;trial<60&&(!hit||!defended);trial++){
    const run=reload(c)
    act(run,'schemeCommit')
    assert.equal(run.life.people[me].stock[drug],0)
    assert.equal(run.life.ap,c.life.ap-1)
    const saved=reload(run)
    assert.deepEqual(saved.life.affair,run.life.affair)
    if(saved.life.affair.stage==='defend'){
      rejected(saved,'schemeFinish')
      act(saved,'schemeDefend',0)
      defended=true
    }
    assert.equal(saved.life.affair.stage,'result')
    act(saved,'schemeFinish')
    const victim=reload(saved).life.people[target]
    hit ||= drug===1 ? victim.gains[1]<0 : drug===2 ?
      victim.confirmed===-1&&victim.recoverUntil>saved.life.turn : victim.dead
  }
  assert(hit,'药品未生效 '+drug)
}
assert(defended,'未覆盖暴露后的辩解')
console.log('PASS v3 migration, stock and costs, pregnancy guard, injury, loss, death and saved defense')

// Keep the same person, changing only her temperament.
const {disposition,medicineWeights,preview,quote}=await mod('intrigue')
const h=household(base)
const as=nature=>({...h.rows[target],nature})
assert(disposition(as(3)).urge<disposition(as(4)).urge)
assert(disposition(as(1)).moves[2]>disposition(as(2)).moves[2])
assert(disposition(as(2)).moves[1]>disposition(as(1)).moves[1])
assert(!medicineWeights(as(3),20,true).some(Boolean))
assert(medicineWeights(as(4),20,true)[0]>0)
for(let i=0;i<5;i++){
  assert.equal(medicineWeights(as(i),100,false)[2],0)
  assert.equal(medicineWeights(as(i),59,true)[3],0)
  assert(medicineWeights(as(i),100,true)[3]>0)
}
const opts={kind:'rumor',target,drug:0,listener:-2,scene:0}
const garden=preview(h,base.life,{...opts,scene:1})
const room=preview(h,base.life,opts)
assert(garden.chance>room.chance&&garden.exposure>room.exposure)
const guarded=reload(base)
guarded.life.people[target].wardUntil=guarded.life.turn+3
const reduced=preview(h,guarded.life,opts)
assert(reduced.chance<room.chance&&reduced.exposure>room.exposure)
console.log('PASS personality, feud thresholds, scene, protection')

// The same undeniable charge can end in a pardon or punishment.
// If summoned while away, confinement must bring the player home.
const {prestige}=await mod('rank')
const rng=Math.random
for(const favored of [true,false]){
  const c=reload(base)
  act(c,'go',8)
  const a=c.life.people[me],b=c.life.people[target]
  for(const [i,liked] of [[me,favored],[target,!favored]]){
    const p=c.life.people[i]
    prestige(c.life,i,liked?500:-p.honor,'御前评议')
    p.affection=liked?920:0
  }
  a.impression=favored?25:-25
  b.impression=-a.impression
  c.life.affair={stage:'defend',title:'御前问话',text:'旧案',kind:'poison',actor:me,target,
    prior:-95,severity:5,evidence:95,success:true}
  Math.random=()=>.45
  act(c,'schemeDefend',3)
  Math.random=rng
  assert.equal(c.life.people[me].offenses,1)
  assert.equal(c.life.affair.title,favored?'御前宽免':'降旨责罚')
  act(c,'schemeFinish')
  if(!favored){
    assert(c.life.people[me].banUntil>c.life.turn)
    assert.equal(reload(c).life.at,-1)
    rejected(c,'go',8)
  }
}
console.log('PASS deliberate pardon, outside summons and confinement')

// Even a loyal witness cannot always avert exile. The six-xun sentence
// and subsequent decision must both survive a save inside the hearing.
{
  let c=reload(base)
  const m=householdStaff(h,c.life,me)[0]
  m.loyalty=100;m.bond=100;m.stats[2]=90
  Object.assign(c.life.people[me],{offenses:6,affection:-100,impression:-25})
  Object.assign(c.life.people[target],{affection:1000,impression:25})
  c.life.affair={stage:'defend',title:'御前问话',text:'旧案',kind:'poison',actor:me,target,
    prior:-95,severity:5,evidence:98,success:true}
  try{
    Math.random=()=>.999
    act(c,'schemeDefend',1)
  }finally{Math.random=rng}
  c=reload(c)
  assert(c.life.affair.text.includes(m.name+'跪了下来'))
  assert.match(c.life.affair.text,/移居冷宫 6 旬/)
  assert.match(quote(h,c.life,me,0,true).reason,/冷宫/)
  assert.equal(c.life.staff.reports.filter(e=>e.kind==='案情').length,1)
  act(c,'schemeFinish')
  while(c.life.writs.length)act(c,'rankAccept')
  assert.equal(c.life.staff.coldScene,2)
  act(c,'retinueAnswer',1)
  assert.equal(reload(c).life.people[me].banUntil,c.life.turn+4)
  assert.equal(c.life.staff.reports.filter(e=>e.kind==='案情').length,1)
}
console.log('PASS personal maid plea, cold palace scene and single briefing')

// Neither an unseen guard nor another person's private standing is a tooltip.
const {initialMonth,restoreMonth,duskActor,duskPlot,restoreScheme}=await mod('intrigue')
const {intrigueView}=await mod('intrigue-view')
const seenPlan=c=>intrigueView(c,household(c),{}).html
const shop=reload(base)
act(shop,'schemeOpen',target)
act(shop,'schemeTab',1)
const lead=householdStaff(h,shop.life,me)[0]
lead.loyalty=29
assert(seenPlan(shop).includes(lead.name))
assert(seenPlan(shop).includes('maids/'+String(lead.face).padStart(3,'0')+'.png'))
rejected(shop,'schemeMaid',0)
lead.loyalty=40
assert(!quote(h,shop.life,me,0,true).reason)
rejected(shop,'schemeMaid',3)
lead.loyalty=75
lead.last=shop.life.turn
rejected(shop,'schemeMaid',0)
lead.last=-1
const price=quote(h,shop.life,me,3,true).price
act(shop,'schemeMaid',3)
assert(shop.life.log[0].text.includes(lead.name))
assert.equal(shop.life.people[me].silver,500-price)
assert.equal(shop.life.ap,5)
assert.equal(householdStaff(h,shop.life,me)[0].last,shop.life.turn)
act(shop,'schemeClose')
act(shop,'retinueOpen')
rejected(shop,'retinueWork',0)
console.log('PASS chosen maid portrait, refusal and displayed price')

// Use matching stats so the caps cannot hide a difference in staff.
const even={...h,rows:h.rows.map(({i})=>({...h.rows[me],i}))}
const test=structuredClone(base.life)
for(const i of [me,target]){
  for(const m of householdStaff(even,test,i))Object.assign(m,{skill:0,loyalty:50})
  test.people[i].stock.fill(1)
}
for(const [job,kind] of [['check','poison'],['watch','frame'],['whisper','slander']]){
  const plan={...opts,kind,drug:1}
  const initial=preview(even,test,plan),estimate=preview(even,test,plan,me,true)
  test.staff.homes[target][job]=test.turn+3
  const shield=preview(even,test,plan)
  assert(shield.chance<initial.chance&&shield.exposure>initial.exposure)
  assert.deepEqual(preview(even,test,plan,me,true),estimate)
  test.staff.homes[target][job]=test.turn
  assert.deepEqual(preview(even,test,plan),initial)
}
const own=householdStaff(h,test,me)[0],enemy=householdStaff(h,test,target)[0]
const unassisted=preview(even,test,opts)
own.skill=2
assert(preview(even,test,opts).chance>unassisted.chance)
own.skill=5
assert(preview(even,test,opts).exposure<unassisted.exposure)
own.skill=0
enemy.skill=3
assert(preview(even,test,opts).chance<unassisted.chance)
assert.deepEqual(preview(even,test,opts,me,true).hint,unassisted.hint)
console.log('PASS staffed protections, rare talents and private estimates')

const plain=reload(base),hidden=reload(guarded)
act(plain,'schemeOpen',target)
act(hidden,'schemeOpen',target)
hidden.life.people[target].affection=997
hidden.life.people[target].gains[4]=700
assert.equal(seenPlan(plain),seenPlan(hidden))
assert.doesNotMatch(seenPlan(plain),/好争|慎争|避争|好胜|她已加强防备|她心计更高/)
for(const c of [plain,hidden])act(c,'schemeKind',1)
assert.equal(seenPlan(plain),seenPlan(hidden))
assert.notEqual(preview(h,plain.life,plain.life.scheme).chance,preview(h,hidden.life,hidden.life.scheme).chance)

const month=initialMonth(h,3)
assert.deepEqual(initialMonth(h,5),month)
assert.deepEqual(restoreMonth(h,{v:4},3),month)
for(const key of ['major','minor']){
  const spent={...month,[key]:month[key+'Cap']}
  assert.deepEqual(restoreMonth(h,{v:5,schemeMonth:spent},4),spent)
  assert.throws(()=>restoreMonth(h,{v:5,schemeMonth:{...spent,[key]:spent[key]+1}},4))
}
const evening=structuredClone(base.life)
evening.ap=0
restoreScheme(evening,{v:4,planner:target},me)
assert.deepEqual(evening.planner,[target])
assert.throws(()=>restoreScheme(evening,{v:5,planner:[target,target]},me))
assert.throws(()=>restoreScheme(evening,{v:5,planner:[me]},me))

// One opponent with a full medicine chest. A friend is not a target.
// Once a feud starts, even an unsuccessful action spends one monthly slot.
for(const [key,drug] of [['minor',0],['major',1]]){
  const d=structuredClone(base.life)
  d.turn=3
  d.schemeMonth=initialMonth(h,3)
  const cap=d.schemeMonth[key+'Cap']
  d.people.forEach((p,i)=>{if(i!==me&&i!==target)p.dead=true})
  d.people[target].stock[drug]=cap+1
  d.links[me][target]=d.links[target][me]=70
  Math.random=()=>.01
  assert.deepEqual(duskActor(h,d,new Set()),[])
  d.links[me][target]=d.links[target][me]=-90
  assert.deepEqual(duskActor(h,d,new Set()),[target])
  Math.random=()=>.99
  const notes=[]
  for(let attempt=1;attempt<=cap+1;attempt++){
    d.planner=[target]
    duskPlot(h,d,(_,text)=>notes.push(text))
    assert.equal(d.schemeMonth[key],Math.min(attempt,cap))
    assert.equal(d.planner.length,0)
  }
  assert.equal(d.people[target].stock[drug],1)
  assert.equal(d.affair,null)
  assert.equal(notes.length,0)
  Math.random=rng
}
console.log('PASS hidden information, v4 queue, monthly caps and unobserved attempts')

// A third party suffers the estrangement, but only the instigator is sentenced.
// The same incident must remain anonymous when there was no public charge.
const quartet=h.rows.length>=4?base:court(4)
const palace=household(quartet)
const [actor,victim,listener]=palace.rows.map(r=>r.i).filter(i=>i!==palace.me)
Object.assign(palace.rows[actor],{name:'虞昭华',nature:1})
palace.rows[victim].name='柳灵犀'
palace.rows[listener].name='阮昭华'
palace.emperorId=1
function news(success,seen,move=.5,recipient=listener,pardon=false){
  const d=structuredClone(quartet.life),a=d.people[actor]
  d.turn=12
  d.schemeMonth=initialMonth(palace,d.turn)
  d.planner=[actor]
  d.people.forEach((p,i)=>{
    if(![actor,victim,listener,palace.me].includes(i))p.dead=true
    if(i!==actor)d.links[i][actor]=d.links[actor][i]=i===victim?-90:25
  })
  a.silver=0
  a.gains[4]=999
  if(move===0)a.stock[0]=1
  a.affection=pardon?1000:-100
  d.people[victim].affection=pardon?-100:1000
  const recipients=[listener,palace.me].sort((a,b)=>a-b)
  if(move!==.5)recipients.unshift(-2,-1)
  const rolls=[.5,.99,move,(recipients.indexOf(recipient)+.5)/recipients.length,0,.999,
    success ? .001 : .999,seen ? .001 : .999]
  const entries=[]
  try{
    Math.random=()=>rolls.shift()??.001
    duskPlot(palace,d,(life,text,kind)=>entries.push({turn:life.turn,text,kind}))
  }finally{Math.random=rng}
  assert.equal(entries.length,success||seen?1:0)
  if(move===0){
    const messages=d.staff.reports.filter(e=>e.kind==='案情')
    const known=seen&&!pardon
    assert.equal(messages.length,success||known?1:0)
    if(messages.length){
      assert.equal(messages[0].name,householdStaff(palace,d,palace.me)[0].name)
      assert.equal(messages[0].text.includes('虞昭华'),known)
      assert(messages[0].text.includes('柳灵犀'))
      if(!known)assert.doesNotMatch(messages[0].text,/下毒|免罚|案犯/)
    }
  }
  if(pardon)assert.equal(a.offenses,1)
  if(entries.length){
    assert.equal(entries[0].kind,3)
    assert.equal(entries[0].turn,12)
    return entries[0].text
  }
}
assert.match(news(true,true),/虞昭华假传口信，挑拨阮昭华与柳灵犀的交情。阮昭华近来见了柳灵犀，总要绕道走。为此，虞昭华受罚/)
assert.match(news(false,true),/挑拨阮昭华与柳灵犀的交情，未能得逞。为此，虞昭华受罚/)
assert.doesNotMatch(news(true,false),/虞昭华|查明|受罚/)
assert.doesNotMatch(news(true,true,.5,listener,true),/虞昭华|查明|受罚|免罚/)
assert.equal(news(false,false),undefined)
assert.match(news(true,true,.25,-2),/虞昭华在皇帝面前中伤柳灵犀/)
assert.match(news(true,true,.25,-1),/虞昭华在太后面前中伤柳灵犀/)
assert.match(news(true,true,.25),/虞昭华在阮昭华面前中伤柳灵犀/)
assert.match(news(true,true,.01),/虞昭华散布了诋毁柳灵犀的流言/)
assert.match(news(true,true,.9),/虞昭华诬告柳灵犀逾制失仪/)
assert.match(news(true,true,0),/虞昭华向柳灵犀下毒/)
assert.match(news(false,true,0),/虞昭华向柳灵犀下毒，未能得逞/)
assert.doesNotMatch(news(true,false,0),/虞昭华|下毒/)
assert.doesNotMatch(news(true,true,0,listener,true),/虞昭华|下毒/)
assert.equal(news(false,false,0),undefined)
console.log('PASS public charges link the right people in one dated entry without exposing unseen plots')
