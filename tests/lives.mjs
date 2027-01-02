import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {advance,startSelection}=await import('./legacy-selection.js')
const {begin,household,restoreGame}=await mod('life')
const {request,answer,yearMorning,intention,restorePast,lifeRetrospect}=await mod('years')
const {lifeMorning,confidences}=await mod('lives')
const {faithOf}=await mod('promises')
const {otherLetters,laterLetters,replies}=await mod('late-letters')
const {ladyView}=await mod('lady-view')
let rng=9376
Math.random=()=>(rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296
const c=fresh()
allocate(c)
c.stage='done'
c.selection=startSelection(c)
c.selection.king.id=0
c.selection.gate=null
for(let j=0;j<5;j++)c.selection=advance(c,1)
c.life=begin(c)
housed(c)
const h=household(c),me=h.me,[a,b,cousin]=h.rows.filter(r=>r.i!==me).map(r=>r.i)
const n=h.rows.length
assert(n>=4)
const copy=()=>structuredClone(c.life)
const read=d=>restoreGame(JSON.parse(JSON.stringify({...c,life:d}))).life
const time=(d,i)=>restorePast(d.people[i].past,i,n,d.turn)
const old=copy()
old.people[a].past={friend:me,faith:9,year:-1,letter:null}
old.people[me].past={friend:-1,faith:0,year:-1,letter:{id:35,peer:a,choice:-1,due:9}}
const oldSave=read(old)
assert.equal(faithOf(oldSave.people[a].past,me),9)
assert.equal(request(h,oldSave).title,'下一场春雨')
assert.deepEqual(read(oldSave).people[a].past,oldSave.people[a].past)
assert.throws(()=>restorePast({...oldSave.people[a].past,debts:[[me,25,-1,-1,0]]},a,n,0))
assert.throws(()=>restorePast({...oldSave.people[a].past,read:[12,12]},a,n,0))
assert.throws(()=>restorePast({...oldSave.people[a].past,aim:{kind:'friend',peer:a,since:0,until:36,start:0}},a,n,0))
console.log('PASS legacy single favour and sealed letter, duplicate topics and impossible wishes')

const d=copy()
for(const giver of [me,b,cousin]){
  d.people[giver].past.letter={id:0,peer:a,choice:-1,due:d.turn+9}
  d.people[giver].silver+=100
  d.links[giver][a]=d.links[a][giver]=0
  answer(h,d,giver,giver===me?0:1)
  d.turn=d.people[giver].past.letter.due
  yearMorning(h,d)
}
const owes=time(d,a)
assert.equal(faithOf(owes,me),9)
assert.equal(faithOf(owes,b),4)
assert.equal(faithOf(owes,cousin),4)
assert(owes.debts.some(x=>x[0]===me&&x[2]===0&&x[3]===0))
d.people[b].alertAt=d.turn
assert.equal(intention(h,d,h.rows[a]),'friend')
// Remove other correspondents to test this exact pair's return letter.
for(const r of h.rows)if(r.i!==me&&r.i!==a)d.people[r.i].dead=true
d.people[me].past.letter=null
d.turn=72
for(;d.turn<100&&!request(h,d);d.turn++)yearMorning(h,d)
assert.equal(request(h,d).title,'又到汤沸时')
d.people[me].past=time(d,me)
assert.equal(request(h,d).title,'又到汤沸时')
console.log('PASS multiple remembered promises and a sequel addressed to the original pair')

const future=copy()
const topics=new Set(),byYear=new Map(),phase=new Set()
let late=0,most=0
for(future.turn=0;future.turn<36*55;future.turn++){
  yearMorning(h,future)
  if(future.turn%36===0)byYear.clear()
  for(const r of h.rows){
    const p=future.people[r.i]
    if(p.past.aim)phase.add(p.past.aim.kind)
    if(!p.past.letter)continue
    byYear.set(r.i,p.past.letter.id)
    if(p.past.letter.id>=36+otherLetters.length&&p.past.letter.id<36+otherLetters.length+laterLetters.length){
      assert(future.turn>=30*36)
      late++
    }
  }
  const l=request(h,future)
  if(l){topics.add(l.title);answer(h,future,me,2)}
  assert.equal(new Set(byYear.values()).size,byYear.size)
  most=Math.max(most,byYear.size)
}
assert.equal(topics.size,55)
assert(late>0&&most>=2&&phase.size>=4)
assert.equal(replies.length,12)
assert.equal(otherLetters.length+laterLetters.length,32)
for(const letter of [...otherLetters,...laterLetters,...replies.map(a=>a[2])]){
  assert.equal(letter.length,6)
  assert(letter.every(s=>typeof s==='string'&&s.length>0))
}
for(const r of h.rows)assert.deepEqual(time(future,r.i),future.people[r.i].past)
console.log('PASS 55 years of letters with no repeated titles, distinct simultaneous requests and durable lives')

const story=copy(),woman=story.people[a],other=h.rows[a]
woman.acquainted=true
woman.past.aim={kind:'friend',peer:me,since:0,until:36,start:0}
story.turn=36
story.links[me][a]=story.links[a][me]=65
lifeMorning(h,story,other)
assert.equal(woman.past.chapters[0][3],1)
assert.notEqual(woman.past.aim.kind,'friend')
assert(confidences(h,story,other).length>1)
assert.match(ladyView({...c,life:story},h,a,3).body,/私下说过的话/)
woman.acquainted=false
assert(!confidences(h,story,other).length)
assert(!ladyView({...c,life:story},h,a,3).body.includes('私下说过的话'))
woman.past=owes
woman.silver=20
story.people[me].office=9
story.people[me].rankTurn=35
lifeMorning(h,story,h.rows[me])
story.turn++
story.people[me].office=5
lifeMorning(h,story,h.rows[me])
lifeMorning(h,story,h.rows[me])
assert.equal(woman.silver,14)
assert.equal(story.people[me].past.hand,a)
assert.match(lifeRetrospect(h,story),/六两银子/)
story.beloved=me
story.people[me].milestone=3
story.people[me].dead=true
assert.match(lifeRetrospect(h,story),/卸印情犹在/)
assert.equal(lifeRetrospect(h,story,a),'')
const hh={...h,rows:h.rows.map(r=>({...r,name:'<img src=x>'}))}
assert(!lifeRetrospect(hh,story).includes('<img'))
console.log('PASS private goals, paid help on loss of the seal, safe memorial and posthumous text')
