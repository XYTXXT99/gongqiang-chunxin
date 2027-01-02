import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {begin,restoreGame,household}=await mod('life')
const {faceCounts,baseFaces}=await mod('face-catalog')
const found=Object.fromEntries(Object.keys(faceCounts).map(k=>[k,new Set()]))
let seed=1807
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
for(let i=0;i<240;i++){
  const c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c)
  const s=c.selection
  found.emperors.add(s.king.face);found.dowagers.add(s.mother.face)
  const entrants=s.entrants.filter(r=>r.slot>=0)
  assert.equal(new Set(entrants.map(r=>r.face)).size,entrants.length)
  for(const r of entrants)found.consorts.add(r.face)
  // Complete selected runs, testing actual saved staff and offices.
  if(i%3!==0)continue
  s.gate=null
  for(let j=0;j<5;j++)c.selection=advance(c,1)
  try{c.life=begin(c)}catch(e){if(e.message==='尚未留牌。')continue;throw e}
  if(!c.life?.staff)continue
  const homes=c.life.staff.homes
  const all=homes.flatMap(h=>h.crew.map(m=>m.face))
  assert.equal(new Set(all).size,Math.min(all.length,faceCounts.maids))
  for(const home of homes){
    for(const m of home.crew)found.maids.add(m.face)
    found.guards.add(home.officers[0].face);found.eunuchs.add(home.officers[1].face);found.physicians.add(home.officers[2].face)
  }
  const again=restoreGame(JSON.parse(JSON.stringify(c)))
  assert.deepEqual(again.life.staff.homes,homes)
  assert.equal(again.selection.king.face,c.selection.king.face)
  assert.equal(again.selection.mother.face,c.selection.mother.face)
  assert.deepEqual(again.selection.entrants.map(r=>r.face),c.selection.entrants.map(r=>r.face))
}
for(const [role,ids] of Object.entries(found)){
  assert([...ids].some(n=>n>baseFaces[role]),'new pool is not reached: '+role)
  assert([...ids].every(n=>n>=1&&n<=faceCounts[role]),'invalid ID: '+role)
}
console.log('PASS new IDs reached by all seven roles, no repeated available household faces, reload keeps each identity')
