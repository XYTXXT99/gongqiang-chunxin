import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household}=await mod('life')
const {newChild}=await mod('heirs')
const {prestige}=await mod('rank')
const {record}=await mod('records')
const {question,restoreTale,decideVisit,visitCost,taleCount,legacyTaleCount,originalTaleCount,recallVisit,availableMemory}=await mod('visit-tales')
const {threads,motives,rootIds,followups,followupIds}=await mod('late-letters')
const {nextLetter,extraLetterEligible}=await mod('years')
const {greet,response}=await mod('exchanges')
const {afterhours}=await mod('lantern-lines')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.king.id=0;c.selection.gate=null
for(let j=0;j<5;j++)c.selection=advance(c,1)
c.life=begin(c);housed(c)
const original=household(c),i=original.me,j=original.rows.find(r=>r.i!==i).i
const copy=structuredClone
const change=(d,a,b,n)=>{
 const old=d.links[a][b];d.links[a][b]=d.links[b][a]=Math.min(100,Math.max(-100,old+n));return d.links[a][b]-old
}
const {visitStories01}=await mod('visit-stories-01')
const {visitStories02}=await mod('visit-stories-02')
const extended=[...visitStories01,...visitStories02]
let tested=0
for(let id=legacyTaleCount;id<taleCount;id++){
 let selected
 const d=copy(c.life);d.turn=180;d.children=[newChild(original,{mother:j,born:100,boy:false,name:'小宁'})]
 d.links[i][j]=d.links[j][i]=55;d.people[i].silver=100;d.people[i].honor=20
 d.people[j].office=2
 for(const gap of [-1,0,1]){
  d.people[i].office=2+gap
  for(let hseed=0;hseed<1000;hseed++){
   const h={...original,seed:hseed,rows:original.rows.map((r,k)=>k===j&&id>=originalTaleCount?{...r,nature:extended[id-originalTaleCount].nature}:r)}
   if(question(h,d,j)?.id===id){selected={h,state:copy(d)};break}
  }
  if(selected)break
 }
 assert(selected,'unreachable arc '+id)
 const {h,state}=selected
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let k=0;k<2;k++){
  const x=copy(state),open=()=>x.trip={peer:j,phase:'met',invite:false,quote:'',result:'',spot:-1}
  const pick=n=>{
   const q=question(h,x,j),old=x.people[i].silver
   open();decideVisit(h,x,n,change,prestige,record)
   assert.equal(x.people[i].silver,old-visitCost(q.options[n]))
   assert.equal(x.trip.phase,'done')
   assert.throws(()=>decideVisit(h,x,n,change,prestige,record))
   const fixture=restoreTale(x.people[j],x.turn,()=>{throw Error('invalid tale')})
   assert.deepEqual(fixture.callTale,x.people[j].callTale)
   return q
  }
  let q=pick(a)
  assert.equal(q.id,id);assert(!q.echo)
  assert(!question(h,x,j))
  x.turn+=9; q=pick(b);assert(q.echo&&!q.final)
  assert(!question(h,x,j))
  x.turn+=36;q=pick(k);assert(q.final&&q.id===id)
  assert.equal(x.people[j].callTale.third,k);assert(!question(h,x,j))
  assert(x.chronicle.events.filter(e=>e.person===j&&e.line.includes(q.title)).length>=3)
  const memory=x.people[j].callMemories[0]
  assert.deepEqual(memory,[id,a,b,k,x.turn,-1])
  assert.equal(availableMemory(x.people[j],x.turn+8,50),null)
  const recalled=recallVisit(x.people[j],x.turn+9,50)
  assert(recalled.line.includes(q.title)&&recalled.line.includes(q.options[k][0]))
  assert(recalled.bonus>=0&&recalled.bonus<=2)
  assert.equal(recallVisit(x.people[j],x.turn+10,50),null)
  assert.deepEqual(restoreTale(x.people[j],x.turn+9,()=>{throw Error('invalid memory')}).callMemories,x.people[j].callMemories)
  // The story's subsequent timestamp checks still use the actual turn.
  x.people[j].callMemories[0][5]=-1

  const tampered=copy(x.people[j]);tampered.callTale.closed=x.people[j].callTale.end
  assert.throws(()=>restoreTale(tampered,x.turn,()=>{throw Error('invalid tale')}))
  tested++
 }
}
assert.equal(tested,(taleCount-legacyTaleCount)*8)
console.log('PASS all evolving arcs and complete choice paths, persistent stage dates, one-time cost and ending')
const d=copy(c.life);d.turn=720
d.links[i][j]=d.links[j][i]=40
d.people[j].office=2
assert(!extraLetterEligible(original,d,original.rows[i],j,104))
d.people[j].office=6
assert(extraLetterEligible(original,d,original.rows[i],j,104))
assert(!extraLetterEligible(original,d,original.rows[i],j,105))
d.children=[newChild(original,{mother:j,born:630,boy:true,name:'小安'})]
assert(extraLetterEligible(original,d,original.rows[i],j,105))
assert(extraLetterEligible(original,d,original.rows[i],j,103))
d.links[i][j]=0;assert(!extraLetterEligible(original,d,original.rows[i],j,103))
assert.equal(new Set([...rootIds,...followupIds]).size,threads.length)
assert(threads.every(x=>x.length===6&&x.every(a=>typeof a==='string'&&a.length)))
assert.equal(threads.length,132);assert.equal(motives.length,132)
for(let k=32;k<followups.length;k++){
 const [id,n,years,item]=followups[k],f=followupIds[k]
 assert.equal(threads[f],item)
 const x=copy(d),p=x.people[i].past
 p.papers=[[36,j,id,n,n===0?6:0,2]]
 p.read=[]
 x.turn=36+years*36-1
 assert.notEqual(nextLetter(x,i,j),f)
 x.turn++;assert.equal(nextLetter(x,i,j),f)
 p.papers[0][5]=0;assert.notEqual(nextLetter(x,i,j),f)
 p.papers[0][5]=2;p.read=[f];assert.notEqual(nextLetter(x,i,j),f)
}
console.log('PASS contextual letters, exact prior choice, actual completion, delayed sequel and retained IDs')
for(let nature=0;nature<5;nature++)for(const value of [-20,5,65]){
 const variants=new Set(Array.from({length:12},(_,turn)=>greet(nature,value,{turn,person:j})))
 assert(variants.size>=2)
 const ctx={turn:15,person:j}
 assert.equal(response(nature,value,'chat',ctx),response(nature,value,'chat',ctx))
}
for(const key of ['missedVisit','busyCourt','childChoice','familyLetter','sealWarning','trustedFriend','usualMeal','laterYears']){
 const q=afterhours[key];assert(q.ask&&q.options.length===3)
 assert(q.options.every(e=>e.tones.length===3&&new Set(e.tones).size===3))
}
console.log('PASS stable human dialogue variations and eight contextual royal questions')
