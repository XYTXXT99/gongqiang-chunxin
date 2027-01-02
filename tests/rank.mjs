import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,halls,ranks}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {need,prestige,holders,constraint,lower,reviewRanks,task,sealCase,commission,serviceHint}=await mod('rank')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done';base.selection=startSelection(base)
base.selection.king.id=0;base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base);housed(base)
const h=household(base),me=h.me
assert(h.rows.length>=9&&h.rows[me].level>0)
function clock(c,t){
  c.life.turn=t
  c.life.schemeMonth=initialMonth(h,t)
}
function setup(level){
  const c=reload(base)
  clock(c,37)
  c.life.people.forEach((p,i)=>{
    const office=i===me?level:1
    Object.assign(p,{office,quarters:[h.order[i],office<3?1:0,office>=5],honor:0,ready:-1,
      affection:700,elder:70-h.rows[i].initialRegard})
  })
  return c
}
const review=c=>reviewRanks(household(c),c.life)
const person=c=>c.life.people[me]
function stewardship(c,i){
  const p=c.life.people[i]
  p.serviceBook.jobs=[0,1,2,3,0,1].map((n,k)=>[18+3*k,n,2])
  p.lastDuty=33
  c.life.people.forEach((a,j)=>{
    if(i!==j)c.life.links[i][j]=c.life.links[j][i]=55
  })
}

// The old save stored only the original appointment and subsequent demotions.
const old=structuredClone(base)
old.life.v=6
delete old.life.writs;delete old.life.important
for(const p of old.life.people){
  for(const key of ['office','quarters','rankTurn','hold','lastDuty','ready','ledger'])delete p[key]
  p.demotions=0
}
Object.assign(person(old),{demotions:1,honor:14})
const migrated=reload(old)
assert.equal(migrated.life.v,12)
assert.equal(person(reload(migrated)).office,h.rows[me].level-1)
assert.equal(person(migrated).honor,14)

// A full bar moves a junior consort into the main hall. A loss before the
// morning review revokes eligibility, and a second loss can cost her rank.
const wing=setup(2)
prestige(wing.life,me,999,'御前伴驾')
assert.equal(person(wing).honor,need[2])
prestige(wing.life,me,-2,'失仪')
assert.equal(person(wing).ready,-1)
review(wing)
assert.equal(person(wing).office,2)
prestige(wing.life,me,2,'御前赏赐')
clock(wing,38);review(wing)
assert.equal(household(wing).rows[me].wing,0)
assert.match(reload(wing).life.writs[0].text,/迁至/)
act(wing,'rankAccept')
assert.equal(wing.life.ap,5)
prestige(wing.life,me,-100,'失仪')
clock(wing,40);review(wing)
assert.equal(person(reload(wing)).office,2)
assert(person(wing).hold>40)

// Nine applicants compete for eight seats. An NPC can take the seal. When
// she loses it, each newly vacant seat is filled from the next waiting list.
const full=setup(5)
const candidates=h.rows.filter(r=>r.i!==me).slice(0,8).map(r=>r.i).concat(me)
for(const [n,i] of candidates.entries()){
  const p=full.life.people[i]
  Object.assign(p,{office:5,quarters:[h.order[i],0,true],honor:need[5],ready:n+1})
  stewardship(full,i)
}
const census=c=>[6,7,8,9].map(n=>holders(c.life,n))
for(const [turn,counts] of [[37,[4,0,0,0]],[38,[4,2,0,0]],[40,[4,2,1,0]],[41,[4,2,1,1]]]){
  clock(full,turn)
  for(const i of candidates)prestige(full.life,i,999,'宫务有功')
  review(full)
  assert.deepEqual(census(full),counts)
  assert.match(constraint(h,full.life,me),/候缺/)
}
assert.equal(person(full).honor,need[5])
assert.equal(reload(full).life.writs[0].to,9)
const crowded=structuredClone(full)
Object.assign(person(crowded),{office:6,honor:0,ready:-1})
assert.throws(()=>reload(crowded))
const collision=structuredClone(full)
person(collision).quarters=collision.life.people[candidates.find(i=>full.life.people[i].office===6)].quarters
assert.throws(()=>reload(collision))
act(full,'rankAccept')
const queen=full.life.people.findIndex(p=>p.office===9)
assert.equal(lower(household(full),full.life,queen,1,'失仪'),ranks[5])
act(full,'rankAccept')
clock(full,43)
// Make the successor stand out on merit. An equally strong field may now delay the seal.
for(const p of full.life.people)if(p.office!==8)p.serviceBook.jobs=[]
for(const i of candidates)prestige(full.life,i,999,'宫务有功')
review(full)
assert.equal(person(full).office,6)
assert.deepEqual(census(reload(full)),[4,2,1,1])
assert.equal(new Set(full.life.people.map(p=>p.quarters.slice(0,2).join('/'))).size,h.rows.length)

// Save between the question and the answer. A deferred coronation keeps
// the earned prestige, while a successful reply opens a single edict.
for(const pass of [true,false]){
  let c=setup(8)
  Object.assign(person(c),{rankTurn:36,hold:37,affection:pass?700:180,elder:(pass?70:30)-h.rows[me].initialRegard})
  if(pass)stewardship(c,me)
  prestige(c.life,me,999,'太后嘉许')
  review(c);c=reload(c)
  assert.equal(c.life.writs[0].kind,'ask')
  assert.throws(()=>act(c,'rankAccept'))
  act(c,'queenReply',pass?1:0)
  assert.equal(c.life.writs[0].kind,pass?'edict':'delay')
  c=reload(c)
  assert.equal(person(c).office,pass?9:8)
  if(pass)assert.equal(person(c).quarters[0],halls.length)
  else assert.equal(person(c).honor,need[8])
  act(c,'rankAccept')
  assert.equal(c.life.writs.length,0)
  if(!pass){
    clock(c,38);review(c)
    assert.equal(c.life.writs.length,0)
  }
}
console.log('PASS old ranks, promotion, relocation, restraint, seat limits, vacancy and coronation decisions')

// Annual eligibility belongs to the woman, including later admission classes.
{
  const c=setup(8),h2=household(c)
  h2.rows[me].joined=72
  clock(c,107)
  prestige(c.life,me,999,'宫务有功')
  assert.match(constraint(h2,c.life,me),/满一年/)
  reviewRanks(h2,c.life)
  assert.equal(c.life.writs.length,0)
  clock(c,108)
  reviewRanks(h2,c.life)
  assert.equal(c.life.writs[0].kind,'ask')
}
// Imperial favour alone cannot clear any of the three replies.
for(let answer=0;answer<3;answer++){
  const c=setup(8)
  const p=person(c)
  p.affection=1000;p.elder=100-h.rows[me].initialRegard
  for(const r of h.rows)c.life.links[me][r.i]=c.life.links[r.i][me]=0
  prestige(c.life,me,999,'御前伴驾')
  review(c)
  act(c,'queenReply',answer)
  assert.equal(c.life.writs[0].kind,'delay')
}
// A full junior holder earns acting credit in a crowded court. A lack of
// assignments can cost an incumbent a seat, but only after advance notice.
{
  const c=setup(5)
  const chairs=candidates.slice(0,4)
  for(const i of chairs)Object.assign(c.life.people[i],{office:6,quarters:[h.order[i],0,true],affection:30,elder:-h.rows[i].initialRegard})
  stewardship(c,me)
  const p=person(c)
  prestige(c.life,me,999,'宫务有功')
  clock(c,48);review(c)
  const challenged=chairs.find(i=>c.life.people[i].serviceBook.notice===48)
  assert.notEqual(challenged,undefined)
  assert.equal(c.life.people[challenged].office,6)
  assert.equal(p.serviceBook.acting,1)
  const saved=reload(c)
  assert.deepEqual(person(saved).serviceBook,p.serviceBook)
  clock(saved,57);review(saved)
  assert.equal(person(saved).office,6)
  assert.equal(saved.life.people[challenged].office,5)
  assert.equal(holders(reload(saved).life,6),4)
  assert(saved.life.people[challenged].hold>saved.life.turn)
  assert.equal(person(saved).serviceBook.acting,0)
}
// The same case and witness persist on reload. A ruler can spend silver, ask
// another household for help or accept the cost of frugality. Only one
// settlement is permitted, even across a save during a pending order.
for(const reply of [0,1,2]){
  let c=setup(9)
  Object.assign(person(c),{quarters:[halls.length,0,false],silver:60})
  const story=sealCase(h,c.life,h.rows[me])
  c=reload(c)
  assert.deepEqual(sealCase(h,c.life,h.rows[me]),story)
  task(h,c.life,h.rows[me],4+reply)
  assert.equal(person(c).silver,reply===0?24:60)
  const previous=c.life.links[me][story.j]
  assert.equal(sealCase(h,c.life,h.rows[me]),null)
  c=reload(c)
  assert.match(serviceHint(h,c.life,h.rows[me]),/回禀/)
  clock(c,39);review(c)
  assert(person(c).serviceBook.ruling)
  clock(c,40);review(c)
  assert.equal(person(c).serviceBook.ruling,null)
  const bond=c.life.links[me][story.j]
  if(reply===1)assert.notEqual(bond,previous)
  if(reply===2)assert.equal(bond,previous-2)
  assert(sealCase(h,c.life,h.rows[me])) // A new quarter began at turn 39.
  c=reload(c)
  clock(c,41);review(c)
  assert.equal(c.life.links[me][story.j],bond)
}
{
  const c=setup(5),p=person(c)
  const focus=commission(h,c.life)
  assert.throws(()=>task(h,c.life,h.rows[me],4))
  const before=Math.random
  try{
    Math.random=()=>.99
    task(h,c.life,h.rows[me],focus)
    const earned=p.honor
    clock(c,40)
    task(h,c.life,h.rows[me],focus)
    assert(p.honor-earned<earned)
  }finally{Math.random=before}
  const fake=structuredClone(c)
  person(fake).serviceBook.jobs.push([40,1,2])
  assert.throws(()=>reload(fake))
  delete p.serviceBook
  assert.equal(person(reload(c)).serviceBook.jobs.length,0)
}
console.log('PASS personal tenure, evidence, two-stage seat contest, commission focus, regency decisions and migration')

// No vacancy is created on the warning alone. A successful order resolves
// before the next quarterly hearing. Ignoring the hearing can cost the seal.
for(const defend of [true,false]){
  let c=setup(9)
  const rival=candidates[0]
  Object.assign(person(c),{quarters:[halls.length,0,false],silver:60,affection:45,elder:-h.rows[me].initialRegard})
  Object.assign(c.life.people[rival],{office:7,quarters:[h.order[rival],0,true]})
  stewardship(c,rival)
  c.life.people[rival].serviceBook.jobs=c.life.people[rival].serviceBook.jobs.map(([t,n,v])=>[t+12,n,v])
  c.life.people[rival].lastDuty=45
  clock(c,48);review(c)
  assert.equal(person(c).serviceBook.notice,48)
  assert.equal(person(c).office,9)
  if(defend)task(h,c.life,h.rows[me],4)
  c=reload(c)
  clock(c,51);review(c)
  c=reload(c)
  clock(c,57);review(c)
  assert.equal(person(c).office,defend?9:8)
  assert.equal(person(reload(c)).office,defend?9:8)
}
console.log('PASS quarterly review of the seal, warning, recovery and removal')

// In some reigns the seal is entrusted on trial. Select a genuine policy
// with a stable world seed for each path, including a crown held in abeyance.
for(const objective of [0,1,2]){
  const c=setup(8)
  clock(c,100)
  const p=person(c)
  p.silver=100
  p.rankTurn=80
  p.hold=81
  const world=household(c)
  let scene
  for(let i=0;i<500;i++){
    world.seed=i
    scene=sealCase(world,c.life,world.rows[me])
    if(scene?.trial===objective)break
  }
  assert.equal(scene.trial,objective)
  if(objective===1){
    stewardship(c,scene.j)
    c.life.links[me][scene.j]=c.life.links[scene.j][me]=100
    for(const a of c.life.people[scene.j].serviceBook.jobs)a[0]+=63
  }
  assert.match(serviceHint(world,c.life,world.rows[me]),/试理宫务|试着管理宫务/)
  prestige(c.life,me,999,'候旨')
  task(world,c.life,world.rows[me],4+objective)
  assert.deepEqual(person(reload(c)).serviceBook.ruling,p.serviceBook.ruling)
  clock(c,102)
  reviewRanks(world,c.life)
  assert.equal(c.life.writs.length,0)
  clock(c,103)
  reviewRanks(world,c.life)
  assert.equal(p.serviceBook.ruling,null)
  assert.equal(p.serviceBook.rescue,103)
  assert.equal(c.life.writs[0].kind,'ask')
  assert.equal(p.silver,objective===0?64:100)
  assert.equal(sealCase(world,c.life,world.rows[me]),null)
  const failed=setup(8)
  clock(failed,100)
  const q=person(failed)
  q.serviceBook.debate=90
  q.silver=50
  task(world,failed.life,world.rows[me],4+(objective===0?2:0))
  clock(failed,103)
  reviewRanks(world,failed.life)
  assert.equal(q.serviceBook.rescue,-1)
  prestige(failed.life,me,999,'候旨')
  clock(failed,112)
  reviewRanks(world,failed.life)
  assert.equal(failed.life.writs.length,0)
  assert.equal(q.hold,121)
  assert.equal(sealCase(world,failed.life,world.rows[me]).trial,objective)
  clock(failed,144)
  assert.equal(sealCase(world,failed.life,world.rows[me]),null)
}
console.log('PASS trial decisions, pending review, retry and no permanent bar to coronation')
