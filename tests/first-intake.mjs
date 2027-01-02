// Genuine 0.23 openings, including a court whose only resident is the player.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startSelection as legacy} from './legacy-selection.js'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {kings,grandCount}=await mod('audience')
const {startSelection,advance,gateChoice,results}=await mod('selection')
const {begin,act,restoreGame,household}=await mod('life')
const {renderPalace,registerOf}=await mod('palace')
const {renderChamber}=await mod('chamber')
const {ministryView}=await mod('ministry-view')
const {selectionAt,intake}=await mod('intake')
const {canRise}=await mod('lantern')
const {initialMonth}=await mod('intrigue')
const copy=x=>JSON.parse(JSON.stringify(x))
const reload=c=>restoreGame(copy(c))
const roster=c=>results(c).accepted.map(a=>[a.index,a.name,a.rank,a.place])
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const pick=c=>{
  for(let j=0;j<3;j++)c.selection=advance(c,1)
  if(c.selection.gate)c.selection=gateChoice(c,0)
  c.selection=advance(c,0)
}
const player=()=>{
  const c=fresh()
  allocate(c)
  c.stage='done'
  return c
}
const lots=Array.from({length:100},(_,i)=>i)
assert.equal(selectionAt(0),'大选')
const averages=kings.map(k=>{
  const seats=lots.map(n=>grandCount(k,n))
  assert.deepEqual([...new Set(seats)],[1,2,3,4,5,6,7,8,9,10])
  return seats.reduce((x,y)=>x+y,0)/seats.length
})
assert(averages[0]>averages[2]&&averages[2]>averages[3]&&averages[3]>averages[4]&&averages[4]>averages[5]&&averages[5]>averages[1])
// A pending or completed 0.22 interview keeps the old rooms, faces and order.
const old=player()
old.selection=legacy(old)
old.selection.king.id=0
const resume=reload(old)
pick(old)
pick(resume)
assert.equal(roster(old).length,18)
assert.deepEqual(roster(resume),roster(old))
old.selection=advance(old,0)
old.life=begin(old)
assert.equal(reload(old).life.people.length,18)
resume.selection=startSelection(resume,true)
assert.equal(resume.selection.version,2)
pick(resume)
assert(roster(resume).length<=10)
console.log('PASS original roster retained for a pending and a completed selection, retry uses new rules')
function oneMorning(c){
  const h=household(c)
  const me=h.me
  housed(c)
  assert.doesNotMatch(renderChamber(c).html,/undefined|NaN/)
  assert.match(ministryView(h,c.life,4).body,/首届大选/)
  intake(h,c.life,()=>assert.fail('duplicate opening'),()=>0)
  assert.equal(h.rows.length,c.selection.seats)
  act(c,'next')
  for(let i=0;i<16&&c.life.turn===0;i++){
    const d=c.life
    if(d.night){
      const a=canRise(h,d)?'rise':({intercept:'intercept',welcome:'welcome',talk:'talkNight',art:'showArt',result:'pulse'})[d.night.stage]
      act(c,a,0)
    }else if(d.affair){
      act(c,({plead:'schemePlead',defend:'schemeDefend'})[d.affair.stage]||'schemeFinish',0)
    }else if(d.event)act(c,'resolve',0)
    else assert.fail('unhandled first night')
  }
  assert.equal(c.life.turn,1)
  assert.equal(c.life.people.length,c.selection.seats)
  assert.equal(household(c).me,me)
  assert.deepEqual(copy(reload(c)),copy(c))
}
const seen=new Set(),kinds=new Set()
let rejected=0,solo
for(let i=1;i<=240;i++){
  seed=i
  // Every new roll, including ones that send the player home, must respect
  // the same quota. Try a different character after a dismissal.
  for(let attempt=0;attempt<48;attempt++){
    const c=player()
    c.selection=startSelection(c)
    const s=c.selection
    assert.equal(s.seats,grandCount(kings[s.king.id],Math.floor(s.mood*100)))
    assert.match(renderPalace(c).html,/大选/)
    assert.deepEqual(copy(reload(c).selection),copy(s))
    pick(c)
    const {accepted,self,list}=results(c)
    assert.equal(accepted.length,s.seats)
    assert.equal(new Set(accepted.map(r=>r.entry.slot)).size,s.seats)
    assert(list.every(r=>r.rank||accepted.every(w=>w.preference>=r.preference)))
    assert.deepEqual(roster(reload(c)),roster(c))
    assert.match(registerOf(c),RegExp('首届大选留牌　'+s.seats+' 人'))
    assert.doesNotMatch(renderPalace(c).html,/undefined|NaN/)
    c.selection=advance(c,0)
    if(!self.rank){
      assert.equal(c.selection.step,4)
      assert.match(renderPalace(c).html,/赐花归家/)
      rejected++
      continue
    }
    assert.equal(c.selection.step,5)
    c.life=begin(c)
    assert.equal(c.life.people.length,s.seats)
    assert.deepEqual(c.life.ids,accepted.map(r=>r.index))
    if(s.seats===1&&!solo)solo=copy(c)
    if(!seen.has(s.seats)||!kinds.has(s.king.id))oneMorning(c)
    seen.add(s.seats)
    kinds.add(s.king.id)
    break
  }
  if(seen.size===10&&kinds.size===kings.length&&rejected>0)break
}
assert.equal(seen.size,10)
assert.equal(kinds.size,kings.length)
assert(rejected>0)
assert.equal(household(solo).me,0)
assert.equal(solo.life.chronicle.peer,-1)
for(const seats of [undefined,0,11,1.7]){
  const bad=copy(solo)
  bad.selection.seats=seats
  assert.throws(()=>restoreGame(bad))
}
console.log('PASS 1–10 seats with all emperor personalities, acceptance or dismissal, first night and reload',averages)
// Moving the clock only for the scheduled admission check. A solitary court
// can receive its next intake and no one replaces the original resident.
housed(solo)
const d=solo.life,h=household(solo)
Object.assign(d,{turn:158,ap:0,night:{stage:'alone'},writs:[],schemeMonth:initialMonth(h,158)})
Object.assign(d.festival,{entries:[],stage:''})
act(solo,'rise')
const restored=reload(solo),after=household(restored)
assert.equal(after.initial,1)
assert.equal(after.me,0)
assert.equal(after.rows[0].name,h.rows[0].name)
assert(restored.life.admissions.length>=1&&restored.life.admissions.length<=10)
assert.deepEqual(copy(restored),copy(solo))
console.log('PASS first great selection cannot run twice, solitary household accepts later residents')
