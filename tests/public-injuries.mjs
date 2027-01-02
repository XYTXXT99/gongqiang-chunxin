import assert from 'node:assert/strict'
import {housed} from './housed.mjs'
const {fresh,allocate}=await import('../game/character.js?v=3100')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,restoreGame}=await import('../game/life.js?v=3102')
const {schemeAction}=await import('../game/intrigue.js?v=3102')
const {record,publicInjury,restorePublicInjuries}=await import('../game/records.js?v=3102')
const {ladyView}=await import('../game/lady-view.js?v=3100')
let seed=6578
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function rig(xs,fn){const saved=Math.random;try{Math.random=()=>xs.shift()??.999;return fn()}finally{Math.random=saved}}
function court(){
 for(let n=0;n<100;n++){const c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.king.id=0;c.selection.gate=null;for(let j=0;j<5;j++)c.selection=advance(c,1);if(c.selection.step!==5||household(c).rows.length<3)continue;c.life=begin(c);return housed(c)}
 throw Error('未能生成多人后宫')
}
const base=court(),h0=household(base),me=h0.me,target=h0.rows.find(r=>r.i!==me).i
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
for(const drug of [0,1,2]){
 let c=reload(base),d=c.life,h=household(c)
 d.people[me].stock[drug]=1;d.people[me].energy=100;d.people[target].confirmed=drug===2?d.turn:-1
 schemeAction(h,d,'schemeOpen',target,record);schemeAction(h,d,'schemeKind',4,record);schemeAction(h,d,'schemeDrug',drug,record)
 const turn=d.turn;rig([0,.999],()=>schemeAction(h,d,'schemeCommit',0,record))
 const pattern=[/身子不适/,/脸上留下伤痕/,/没能保住这一胎/][drug]
 assert(d.affair.success);assert.equal(d.affair.target,target)
 const matches=d.court.deeds[target].filter(x=>pattern.test(x.text));assert.equal(matches.length,1);assert.equal(matches[0].turn,turn);assert(!matches[0].text.includes(h.rows[me].name));assert(!matches[0].text.includes('下毒'))
 assert.match(ladyView(c,h,target,3).body,pattern)
 schemeAction(h,d,'schemeFinish',0,record)
 if(drug===2){assert.equal(d.people[target].confirmed,-1);assert.equal(d.people[target].recoverUntil,turn+3)}
 c=reload(c);assert.match(ladyView(c,household(c),target,3).body,pattern)
 assert.equal(c.life.court.deeds[target].filter(x=>pattern.test(x.text)).length,1)
 // Simulate old build omitting victim record; restore using the definite recovery field or journal.
 const old=structuredClone(c);old.life.court.deeds[target]=old.life.court.deeds[target].filter(x=>!pattern.test(x.text));const migrated=reload(old)
 assert(migrated.life.court.deeds[target].some(x=>pattern.test(x.text)))
 assert.equal(reload(migrated).life.court.deeds[target].filter(x=>pattern.test(x.text)).length,1)
}
{
 const c=reload(base),d=c.life,h=household(c);d.people[me].stock[2]=1;d.people[me].energy=100;d.people[target].confirmed=d.turn
 schemeAction(h,d,'schemeOpen',target,record);schemeAction(h,d,'schemeKind',4,record);schemeAction(h,d,'schemeDrug',2,record)
 rig([.999,.999],()=>schemeAction(h,d,'schemeCommit',0,record))
 assert(!d.affair.success);assert.equal(d.people[target].confirmed,d.turn);assert(!d.court.deeds[target].some(x=>x.text.includes('没能保住这一胎')))
}
// Ambiguous names cannot cause a third party to receive a fabricated old injury.
{
 const h={me:0,rows:[{i:0,name:'主控'},{i:1,name:'南书苒'},{i:2,name:'南书苒'}]}
 const d={turn:20,people:[{recoverUntil:0},{recoverUntil:0},{recoverUntil:0}],court:{deeds:[[],[],[]]},log:[{kind:3,turn:5,text:'听说，南书苒没能保住这一胎，需要休养三旬。'}]}
 restorePublicInjuries(h,d);assert.equal(d.court.deeds[1].length,0);assert.equal(d.court.deeds[2].length,0)
 d.people[2].recoverUntil=8;restorePublicInjuries(h,d);assert.equal(d.court.deeds[2][0].turn,5);assert.equal(d.court.deeds[1].length,0)
}
console.log('PASS actual illness, scars and miscarriage enter affected NPC folio; hidden culprit stays hidden, failure has no injury; save reload and migration deduplicate')
