import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))

let seed=6578
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function court(){
  for(let i=0;i<100;i++){
    const c=fresh()
    allocate(c)
    c.stage='done'
    c.selection=startSelection(c)
    c.selection.king.id=0
    c.selection.gate=null
    for(let j=0;j<5;j++)c.selection=advance(c,1)
    if(c.selection.step!==5||household(c).rows.length<2)continue
    c.life=begin(c)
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
assert.deepEqual(base.life.links,old.life.links)
assert.deepEqual(base.life.people[me].stock,[0,0,0,0])
base.life.people[me].silver=500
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
const {disposition,medicineWeights,preview}=await mod('intrigue')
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
const rng=Math.random
for(const favored of [true,false]){
  const c=reload(base)
  act(c,'go',8)
  const a=c.life.people[me],b=c.life.people[target]
  a.honor=favored?100:0
  b.honor=100-a.honor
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
