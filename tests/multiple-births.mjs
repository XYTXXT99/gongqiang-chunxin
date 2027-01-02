import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {begin,household}=await mod('life')
const {birthMultiplicity,royalMorning,royalAct,restoreRoyal,royalScene}=await mod('heart')
const {record}=await mod('records')
const {restoreChild,nurseryMorning,nurseryAct,newChild}=await mod('heirs')
const {imperialChildrenBook,childrenBook}=await mod('royal-view')
let seed=72395;Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const copy=x=>JSON.parse(JSON.stringify(x))
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5&&household(c).rows.length>1){c.life=begin(c);housed(c);break}
}
const h=household(c),me=h.me,npc=h.rows.find(r=>r.i!==me).i
const counts=[0,0,0,0],examples={}
for(let j=0;j<100000;j++){
 const x={...h,seed:j},d={people:h.rows.map(()=>({confirmed:5}))}
 const n=birthMultiplicity(x,d,me)
 counts[n]++;examples[n]??=j
 assert.equal(birthMultiplicity(x,d,me),n)
}
assert(counts[1]>97000&&counts[1]<98500)
assert(counts[2]>1600&&counts[2]<2400)
assert(counts[3]>50&&counts[3]<160)
console.log('100,000 deterministic pregnancy draws',counts.slice(1))
function state(hh,mother,count){
 const d=copy(c.life);d.turn=27;d.ap=5;d.at=-1;d.royal=null;d.night=null;d.children=[]
 d.people.forEach(p=>{p.confirmed=-1})
 const p=d.people[mother];p.confirmed=0;p.honor=0
 let chosen
 for(let s=0;s<100000;s++){const xx={...hh,seed:s};if(birthMultiplicity(xx,d,mother)===count){chosen=xx;break}}
 assert(chosen)
 royalMorning(chosen,d,record)
 assert.equal(d.children.length,count)
 assert.equal(p.honor,22) // one delivery, not per baby
 assert.equal(new Set(d.children.map(k=>k.seed)).size,count)
 assert.equal(new Set(d.children.map(k=>k.face)).size,count)
 assert(d.children.every(k=>k.mother===mother&&k.born===27&&k.stage===0))
 if(count>1)assert.deepEqual(d.children.map(k=>[k.litter,k.birthOrder]),Array.from({length:count},(_,j)=>[count,j]))
 return {h:chosen,d}
}
for(const mother of [me,npc])for(const count of [1,2,3]){
 const {h:hh,d}=state(h,mother,count)
 const reload=()=>{
  const raw=copy(d),out={...d,people:copy(d.people)}
  restoreRoyal(out,raw,me,hh)
  assert.deepEqual(copy(out.children),copy(d.children))
  assert.deepEqual(copy(out.royal),copy(d.royal))
 }
 reload()
 if(mother===me){
  const before=d.people[me].affection
  for(let j=0;j<count;j++){
   assert.equal(d.royal.child,j)
   assert.equal(d.royal.answer,-1)
   const scene=royalScene(hh,d,me,d.royal)
   if(count>1)assert.match(scene.title,/胞胎/)
   const prior=d.people[me].affection
   royalAct(hh,d,'royalReply',2,record)
   assert(d.children[j].name)
   assert(j===0?d.people[me].affection>=prior:d.people[me].affection===prior)
   assert.equal(d.ap,5)
   reload()
   royalAct(hh,d,'royalClose',0,record)
   reload()
  }
  assert.equal(d.royal,null)
  assert(d.people[me].affection-before<=11)
 }else{assert.equal(d.royal,null);assert(d.children.every(k=>k.name))}
 assert.equal(new Set(d.children.map(k=>k.name)).size,count)
 // Same-day growth milestones are queued individually.
 if(mother===me&&count>1){
  d.turn=27+36;d.ap=5;d.at=-1
  // All twins reach the same date; process the milestone via ordinary queue.
  nurseryMorning(hh,d,record)
  for(let loops=0;loops<12&&d.nursery;loops++){
   if(d.nursery.page==='story')nurseryAct(hh,d,'heirAnswer',0,record)
   else nurseryAct(hh,d,'heirHome',0,record)
  }
  assert(d.children.every(k=>k.name&&k.seed))
 }
}
const roster=copy(c.life)
roster.children=[newChild(h,{mother:me,born:27,boy:false,name:'云儿'}),newChild(h,{mother:npc,born:28,boy:false,name:'安儿'})]
roster.turn=30
assert.match(imperialChildrenBook(h,roster),/皇帝膝下皇嗣 · 2 人/)
assert.match(imperialChildrenBook(h,roster),/安儿/)
assert.match(imperialChildrenBook(h,roster),/云儿/)
assert.match(childrenBook(roster,me),/膝下皇嗣 · 1 人/)
assert(!childrenBook(roster,me).includes('安儿'))
console.log('PASS emperor registry shows every NPC and player child, personal list remains scoped')
console.log('PASS singleton/twins/triplets for player and NPC, rare deterministic probabilities, independent faces/seeds, one reward, sequential naming, save/restore and same-date growth')
