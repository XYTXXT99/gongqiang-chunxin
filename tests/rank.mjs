import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,halls,ranks}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {need,prestige,holders,constraint,lower,reviewRanks}=await mod('rank')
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
