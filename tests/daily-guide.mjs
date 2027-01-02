import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household}=await mod('life')
const {dailyAdvice}=await mod('daily-guide')
let seed=73025
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5){c.life=begin(c);housed(c);break}
}
const h=household(c),i=h.me,d=c.life,p=d.people[i]
p.perilUntil=d.turn+4;p.serviceBook.notice=d.turn;p.energy=22
const before=JSON.stringify(d),a=dailyAdvice(h,d)
assert.equal(JSON.stringify(d),before)
assert.equal(a[0].action,'schemeProtect');assert.match(a[0].detail,/42%/)
assert(a.some(x=>x.action==='rankBook'&&x.label==='复审将近'))
assert(a.length<=4)
p.wardUntil=d.turn+3
assert.match(dailyAdvice(h,d)[0].detail,/15%/)
d.ap=0
assert(dailyAdvice(h,d)[0].disabled)
p.dead=true
assert.deepEqual(dailyAdvice(h,d),[])
console.log('PASS read-only actual deadlines, warning/mitigation and actionable day priorities')
