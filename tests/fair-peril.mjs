// Actual game logic: fatal outcomes must be announced and defensible for both
// sides. No rerolls, no hidden AI advantages, and no automatic invincibility.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,act,household,restoreGame}=await mod('life')
const {preview,duskPlot,dangerActive,lethalPrepared,npcRespondToPeril,clearExpiredPeril,lethalRiskCeiling}=await mod('intrigue')
const {renderChamber}=await mod('chamber')
const {record}=await mod('records')
const clone=x=>JSON.parse(JSON.stringify(x))
let seed=102019
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let base
for(let k=0;k<100;k++){
 const c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5&&household(c).rows.length>1){c.life=begin(c);base=housed(c);break}
}
assert(base)
const h=household(base),me=h.me,npc=h.rows.find(r=>r.i!==me).i
const action=target=>({kind:'poison',drug:3,scene:0,target,listener:-2})
const c=restoreGame(clone(base)),d=c.life,a=d.people[me],b=d.people[npc]
a.stock[3]=1;b.silver=100
const o=preview(h,d,action(npc),me)
assert(o.prep&&!o.reason);assert(o.chance<=42)
act(c,'schemeOpen',npc);act(c,'schemeKind',4);act(c,'schemeDrug',3)
const ap=c.life.ap,energy=c.life.people[me].energy
act(c,'schemeCommit')
assert.equal(c.life.people[me].stock[3],1)
assert.equal(c.life.ap,ap-1);assert.equal(c.life.people[me].energy,energy-6)
assert(!c.life.people[npc].dead);assert(dangerActive(c.life,npc))
assert.equal(c.life.people[me].lethalPlan.at,c.life.turn)
const saved=restoreGame(clone(c));assert.deepEqual(clone(saved),clone(c))
assert(preview(h,c.life,action(npc),me).reason.includes('下一旬'))
const bad=clone(c);bad.life.people[me].lethalPlan.target=me
assert.throws(()=>restoreGame(bad))
const other=h.rows.find(r=>r.i!==me&&r.i!==npc)
if(other)assert(preview(h,c.life,action(other.i),me).reason.includes('另一件'))
// NPC with a loaded scheme and only one opponent must also warn rather than
// resolve a fatal outcome on the first action.
const z=clone(base.life)
z.people.forEach((p,i)=>{if(i!==me&&i!==npc)p.dead=true})
z.people[npc].energy=100;z.people[npc].stock=[0,0,0,1]
z.links[npc][me]=z.links[me][npc]=-100;z.ap=0;z.planner=[npc]
const random=Math.random;Math.random=()=>.5
duskPlot(h,z,record)
Math.random=random
assert(z.people[npc].lethalPlan)
assert(!z.people[me].dead&&z.people[npc].stock[3]===1)
assert(dangerActive(z,me));assert(z.news.includes('警讯')||z.news.includes('动静'))
z.turn++
assert(lethalPrepared(z,npc,me))
const unguarded=preview(h,z,action(me),npc)
assert(unguarded.chance<=42)
const hidden=preview(h,z,action(me),npc,true)
assert(npcRespondToPeril(h,z,me))
assert(!npcRespondToPeril(h,z,me))
const guarded=preview(h,z,action(me),npc)
assert(guarded.chance<=15&&guarded.chance<=unguarded.chance&&guarded.exposure>=unguarded.exposure)
assert.deepEqual(preview(h,z,action(me),npc,true),hidden)
z.staff.homes[me].watch=z.turn+3
assert.equal(lethalRiskCeiling(z,me),7);assert(preview(h,z,action(me),npc).chance<=7)
z.turn+=4;clearExpiredPeril(z)
assert(!dangerActive(z,me)&&!z.people[npc].lethalPlan)
const ui=restoreGame(clone(base))
ui.life.people[me].perilUntil=ui.life.turn+4
assert.match(renderChamber(ui).html,/警讯/)
const old=clone(ui);delete old.life.people[me].perilUntil
assert(!dangerActive(restoreGame(old).life,me))
act(ui,'schemeOpen',npc);assert.equal(ui.life.scheme.page,0);act(ui,'schemeClose')
act(ui,'schemeProtect');assert.equal(ui.life.scheme.page,2)
const prior=ui.life.ap
act(ui,'schemeGuard');assert.equal(ui.life.ap,prior-1);assert(ui.life.people[me].wardUntil>ui.life.turn)
console.log('PASS symmetric two-stage fatal danger, explicit counterplay, stock/action cost, hidden estimates, save validation, expiry and guarded/unprotected caps')
