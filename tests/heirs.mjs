import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const build=JSON.parse(fs.readFileSync(new URL('../version.json',import.meta.url))).build
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {petitionMorning}=await mod('mandates')
const {prestige}=await mod('rank')
const {newChild,nurseryMorning,mendHousehold,moveBlock}=await mod('heirs')
const {milestones}=await mod('heir-tales')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
function court(){
  for(let i=0;i<100;i++){
    const c=fresh()
    allocate(c)
    c.stage='done';c.selection=startSelection(c)
    c.selection.king.id=0;c.selection.gate=null
    for(let j=0;j<5;j++)c.selection=advance(c,1)
    if(c.selection.step!==5||household(c).rows.length<3)continue
    c.life=begin(c);housed(c)
    return c
  }
  throw Error('未能生成多人后宫')
}
const base=court(),h=household(base),me=h.me,peer=me?0:1
const son={mother:me,born:27,boy:true,name:'景安'}
const daughter={mother:peer,born:28,boy:false,name:'静宜'}
const clock=(c,t)=>{
  // This isolated nursery fixture jumps over mornings. Settle any real NPC
  // petitions due in that interval, as nextTurn would; do not relax restore validation.
  for(const r of h.rows){
    const v=c.life.people[r.i].serviceBook.voice
    if(v.pending&&v.sent+2<=t){c.life.turn=v.sent+2;petitionMorning(h,c.life,r,prestige)}
  }
  c.life.turn=t;c.life.schemeMonth=initialMonth(h,t)
  // This fixture skips all banquets up to and including the target day.
  c.life.festival.entries=c.life.festival.entries.filter(e=>e.turn>t)
}
clock(base,28)
base.life.links[me][peer]=base.life.links[peer][me]=30
base.life.children=[newChild(h,son),newChild(h,daughter)]
const child=c=>c.life.children[0]
const open=(c,i=0)=>{act(c,'heirOpen');act(c,'heirSelect',i)}

// A course is free, but cannot be switched twice in the same month.
const home=reload(base)
open(home)
act(home,'heirStudy');act(home,'heirPlan',2)
act(home,'heirStudy')
assert.throws(()=>act(home,'heirPlan',3))
act(home,'heirBack')
const otherFavor=home.life.children[1].favor
act(home,'heirCare',2)
assert.equal(home.life.ap,4)
assert.equal(child(home).lastCourt,28)
assert.notEqual(child(home).favor,child(base).favor)
assert.equal(home.life.children[1].favor,otherFavor)
assert.deepEqual(reload(home).life.children,home.life.children)
act(home,'heirBack')
assert.throws(()=>act(home,'heirCare',0))

// A foster parent teaches. The birth mother can still visit independently.
const foster=reload(base)
open(foster)
act(foster,'heirFoster');act(foster,'heirMove',peer)
assert.equal(child(foster).guardian,peer)
assert.equal(child(foster).mother,me)
assert.equal(foster.life.ap,4)
act(foster,'heirBack')
assert.throws(()=>act(foster,'heirMove',me))
assert.throws(()=>act(foster,'heirCare',1))
act(foster,'heirCare',0)
assert(child(foster).bonds[me]>child(base).bonds[me])
const loss=reload(foster)
loss.life.people[peer].dead=true
mendHousehold(h,loss.life,()=>{})
assert.equal(child(loss).guardian,me)
assert.equal(loss.life.children[1].guardian,-1)
assert.deepEqual(reload(loss).life.children,loss.life.children)
act(foster,'heirHome')
clock(foster,30)
nurseryMorning(h,foster.life,()=>{})
assert.equal(child(foster).stage,1)
assert.equal(foster.life.nursery,null)
assert(moveBlock(foster.life,child(foster),me,me))
clock(foster,31)
nurseryMorning(h,foster.life,()=>{})
open(foster);act(foster,'heirMove',me)
assert.equal(child(reload(foster)).guardian,me)

const invitation=reload(base)
invitation.life.children[1].offer=28
open(invitation,1);act(invitation,'heirMove',me)
assert.equal(invitation.life.ap,5)
assert.equal(reload(invitation).life.children[1].guardian,me)

// Follow a boy and a girl through the same calendar. The other household
// resolves each choice itself, and reloading a pending decision is safe.
let years=reload(base),prompts=0
for(let t=29;t<=daughter.born+648;t++){
  clock(years,t)
  nurseryMorning(h,years.life,()=>{})
  if(!years.life.nursery)continue
  assert.equal(t,son.born+milestones[prompts++])
  years=reload(years)
  assert.equal(years.life.nursery.page,'story')
  assert.throws(()=>act(years,'heirBack'))
  act(years,'heirAnswer',prompts%3)
  years=reload(years)
  act(years,'heirBack')
}
assert.equal(prompts,milestones.length)
assert.equal(child(reload(years)).notes.filter(n=>n.kept).length,milestones.length)
for(const [i,k] of reload(years).life.children.entries()){
  assert(k.destiny)
  assert.equal(k.stage,milestones.length)
  assert(k.stats.every((n,j)=>n>=base.life.children[i].stats[j]&&n<=999))
}
const old=structuredClone(years)
old.life.v=5;old.life.children=[son,daughter]
delete old.life.nursery
const migrated=reload(old)
assert.deepEqual(reload(migrated).life.children,reload(old).life.children)
assert(child(migrated).destiny)
child(migrated).stats[0]=1000
assert.throws(()=>reload(migrated))
console.log('PASS parenting, fostering, monthly limits, invitations, guardians, milestones, adulthood and old saves')
