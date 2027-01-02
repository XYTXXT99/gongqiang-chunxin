import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {advance,startSelection}=await import('./legacy-selection.js')
const {act,begin,restoreGame,household}=await mod('life')
const {selectionAt}=await mod('intake')
const {initialMonth}=await mod('intrigue')
const {newChild}=await mod('heirs')
const {candidates,wed}=await mod('weddings')
const {relation}=await mod('kin')
const {birthdayOf}=await mod('birthday')
const copy=x=>JSON.parse(JSON.stringify(x))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
housed(base)
const h=household(base),n=h.rows.length
function morning(c,t){
  const d=c.life
  Object.assign(d,{turn:t-1,ap:0,night:{stage:'alone'},writs:[],schemeMonth:initialMonth(household(c),t-1)})
  Object.assign(d.festival,{entries:[],stage:''})
  act(c,'rise')
  const loaded=restoreGame(copy(c))
  assert.deepEqual(copy(loaded),copy(c))
  return loaded
}
const dates=Array.from({length:540},(_,t)=>t).filter(selectionAt)
assert.equal(selectionAt(0),'大选')
assert.deepEqual(dates,[0,72,159,180,288,339,396,504,519])
assert.deepEqual(dates.slice(-2).map(selectionAt),['小选','大选'])
const outer=base.life.court.clans.slice(n).map(x=>x.name)
let c=copy(base)
for(const t of dates.slice(1)){
  const before=c.life.people.length
  c=morning(c,t)
  const d=c.life,hh=household(c),l=d.people.length
  const big=selectionAt(t)==='大选'
  assert(l>=before+Number(big&&before<30)&&l<=Math.min(30,before+(big?10:5)))
  assert.equal(new Set(hh.rows.map(r=>r.entry.face)).size,l)
  assert.equal(new Set(hh.rows.map(r=>r.name)).size,l)
  assert.equal(new Set(d.ids).size,l)
  assert.deepEqual(d.court.clans.slice(l).map(x=>x.name),outer)
  for(const r of hh.rows.slice(before)){
    assert.equal(r.joined,t)
    assert.equal(d.people[r.i].rankTurn,t)
    assert.equal(r.level,r.initialLevel)
    assert(d.court.deeds[r.i].some(x=>x.text.includes(selectionAt(t))))
    assert(!r.place.includes('undefined'))
  }
  for(const r of h.rows)assert.equal(birthdayOf(h,base.life,r.i),birthdayOf(hh,d,r.i))
}
const damaged=copy(c)
damaged.life.admissions[0].slot=c.selection.entrants.find(x=>x.slot!==-1).slot
assert.throws(()=>restoreGame(damaged))
const late=copy(base)
late.life.turn=720
const k={...newChild(h,{mother:h.me,born:27,name:'景宁',boy:true}),destiny:'督修渠堰',stage:8}
late.life.children=[k]
const mate=candidates(h,late.life,k)[0]
wed(h,late.life,k,0)
assert.equal(relation(late.life,h.me,mate.clan),'marriage')
const old=copy(late)
old.life.v=11
old.life.schemeMonth=initialMonth(h,720)
old.life.festival.entries=[]
delete old.life.weddings[0].branch
delete old.life.admissions
delete old.life.birthdays
delete old.life.family
delete old.birthday
const migrated=restoreGame(old)
assert.equal(migrated.life.weddings[0].branch,mate.clan-n)
assert.equal(migrated.life.people.length,n)
assert(migrated.life.pickBirthday)
act(migrated,'birthdaySet',6)
assert.equal(restoreGame(copy(migrated)).birthday,6)
assert.throws(()=>act(migrated,'birthdaySet',12))
const next=morning(migrated,828),nextH=household(next),child=next.life.children[0]
const after=candidates(nextH,next.life,child)[0]
assert.equal(after.name,mate.name)
assert.equal(after.house,mate.house)
assert.equal(after.clan-mate.clan,nextH.rows.length-n)
assert.equal(relation(next.life,h.me,after.clan),'marriage')
assert.equal(child.bonds.length,nextH.rows.length)
assert.equal(child.visits.length,nextH.rows.length)
console.log('PASS admissions through year 15, shared selection year, extra households, old weddings and child bonds')
