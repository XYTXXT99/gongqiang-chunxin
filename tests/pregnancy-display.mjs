import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {pregnancyInfo,condition}=await mod('lantern')
for(let n=0;n<27;n++){
 const d={turn:100+n},p={confirmed:100,recoverUntil:0,dead:false}
 const info=pregnancyInfo(d,p)
 assert.equal(info.weeks,Math.floor((14+n*10)/7))
 assert.equal(info.days,(14+n*10)%7);assert.equal(info.dueTurn,127);assert.equal(info.leftXun,27-n)
 assert(info.label.includes('周'))
}
assert.equal(pregnancyInfo({turn:127},{confirmed:100}),null)
assert(condition({turn:127},{confirmed:100}).postpartum)
assert.equal(pregnancyInfo({turn:101},{confirmed:-1,recoverUntil:103}),null)
assert.equal(pregnancyInfo({turn:101},{confirmed:100,dead:true}),null)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,act,restoreGame}=await mod('life')
const {profileView,renderChamber}=await mod('chamber')
const {ministryView}=await mod('ministry-view')
const {promotionChecklist}=await mod('rank')
let seed=73025;Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5){c.life=begin(c);housed(c);break}
}
const h=household(c),i=h.me,p=c.life.people[i]
p.confirmed=c.life.turn
const before=JSON.stringify(c.life)
assert.match(profileView(c,0).body,/孕 2 周/)
assert.match(profileView(c,0).body,/预计.*分娩/)
assert.match(renderChamber(c).html,/pregBadge/)
assert.equal(JSON.stringify(c.life),before)
const beforeGates=promotionChecklist(h,c.life)
assert(beforeGates.some(x=>x.label==='威望'));assert(beforeGates.some(x=>x.label==='位分名额'))
p.banUntil=c.life.turn+3;assert.equal(promotionChecklist(h,c.life).find(x=>x.label==='宫中处分').ok,false);p.banUntil=0
const clan=ministryView(h,c.life,4)
assert.match(JSON.stringify(clan),/三年小选/)
const save=restoreGame(JSON.parse(JSON.stringify(c)))
assert.deepEqual(pregnancyInfo(save.life,save.life.people[i]),pregnancyInfo(c.life,p))
act(save,'heirOpen')
assert.match(renderChamber(save).html,/你的身孕/)
assert.match(renderChamber(save).html,/孕 2 周/)
console.log('PASS weeks across all 27 pregnancy xun, estimated due date, no state mutation, birth/recovery boundaries, old-save and profile/heir displays')
