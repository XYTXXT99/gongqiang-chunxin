import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,routineBatch,begin,household,restoreGame,costs}=await mod('life')
const {fineOf}=await mod('traits')
let seed=28379
const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
Math.random=random
const clone=x=>JSON.parse(JSON.stringify(x))
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5){c.life=begin(c);housed(c);break}
}
const h=household(c),i=h.me
for(let action=0;action<=4;action++){
 const a=restoreGame(clone(c)),b=restoreGame(clone(c))
 a.life.people[i].energy=b.life.people[i].energy=action===4?10:100
 const initial=seed,expected=routineBatch(a,action*4+3)
 seed=initial
 for(let n=0;n<expected.completed;n++)act(b,'do',action)
 assert.deepEqual(a.life,b.life,'batch must be equivalent to manual actions')
 assert.equal(a.life.ap,c.life.ap-expected.completed)
 assert(expected.completed>0&&expected.completed<=3)
 assert.deepEqual(restoreGame(clone(a)).life,a.life)
}
const low=restoreGame(clone(c))
low.life.people[i].energy=costs[1]+1
const result=act(low,'routineBatch',1*4+3)
assert.equal(result.completed,1)
assert.equal(low.life.people[i].energy,1)
const danger=restoreGame(clone(c))
danger.life.people[i].perilUntil=danger.life.turn+4
const snapshot=clone(danger)
assert.throws(()=>act(danger,'routineBatch',2))
assert.deepEqual(clone(danger),snapshot)
act(danger,'schemeProtect');act(danger,'schemeGuard')
const done=act(danger,'routineBatch',2)
assert(done.completed>=1)
const max=restoreGame(clone(c))
max.life.people[i].energy=100
assert.throws(()=>act(max,'routineBatch',4*4+3))
assert.equal(max.life.ap,c.life.ap)
console.log('PASS batch actions match manual engine rolls, charge every action, stop on low energy and new danger, save cleanly')
