import assert from 'node:assert/strict'
import {housed} from './housed.mjs'
const {fresh,allocate}=await import('../game/character.js?v=3100')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,restoreGame}=await import('../game/life.js?v=3103')
const {birthMultiplicity,royalMorning}=await import('../game/heart.js?v=3100')
const {schemeAction}=await import('../game/intrigue.js?v=3103')
const {record}=await import('../game/records.js?v=3103')
const {beginMaternal,maternalMorning,maternalLabel,restoreMaternal}=await import('../game/maternal.js?v=3103')
const {fineOf}=await import('../game/traits.js?v=3100')
let seed=6578
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function court(){
 for(let n=0;n<100;n++){const c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.king.id=0;c.selection.gate=null;for(let j=0;j<5;j++)c.selection=advance(c,1);if(c.selection.step!==5||household(c).rows.length<3)continue;c.life=begin(c);return housed(c)}
 throw Error('未能生成多人后宫')
}
const c=court(),h=household(c),me=h.me,npc=h.rows.find(r=>r.i!==me).i
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
const body=(d,i)=>fineOf(h.rows[i].p,d.people[i].gains)[0]
for(const i of [me,npc])for(const count of [1,2,3]){
 const d=structuredClone(c.life);d.turn=27;d.people.forEach(p=>p.confirmed=-1);d.people[i].confirmed=0
 let hh;for(let k=0;k<100000;k++){const x={...h,seed:k};if(birthMultiplicity(x,d,i)===count){hh=x;break}}
 const before=body(d,i)
 royalMorning(hh,d,record)
 const loss=before-body(d,i)
 assert(loss>0);assert.equal(d.people[i].maternal.loss,loss);assert.equal(d.children.length,count)
 const a=body(d,i);assert.equal(beginMaternal(hh,d,h.rows[i],'birth',count),0);assert.equal(body(d,i),a)
 assert.deepEqual(restoreMaternal(d.people[i],d.turn).maternal,d.people[i].maternal)
 assert.match(maternalLabel(d,d.people[i]),/产后调养/)
 const poor=structuredClone(d),well=structuredClone(d)
 for(let n=1;n<=6;n++){
  poor.turn=well.turn=27+n;poor.people[i].energy=0;poor.people[i].doctor=false
  well.people[i].energy=100;well.people[i].doctor=true
  maternalMorning(poor,h.rows[i]);maternalMorning(well,h.rows[i])
 }
 assert(body(well,i)>=body(poor,i));assert(body(well,i)<=before)
 assert(!poor.people[i].maternal);assert(!well.people[i].maternal)
}
{const d=structuredClone(c.life);d.turn=27;d.people.forEach(p=>p.confirmed=-1);d.people[me].confirmed=0;royalMorning(h,d,record);const loaded=reload({...c,life:d});assert.equal(body(loaded.life,me),body(d,me));assert.deepEqual(loaded.life.people[me].maternal,d.people[me].maternal)}
let full=0,partial=0,benefit=0
for(let k=0;k<100;k++){
 const a=structuredClone(c.life),r=h.rows[npc];a.turn=14;a.people[npc].confirmed=0
 const before=body(a,npc);beginMaternal({...h,seed:k},a,r,'loss')
 const b=structuredClone(a)
 for(let n=1;n<=6;n++){a.turn=b.turn=14+n;a.people[npc].energy=10;a.people[npc].doctor=false;b.people[npc].energy=100;b.people[npc].doctor=true;maternalMorning(a,r);maternalMorning(b,r)}
 if(body(b,npc)===before)full++;if(body(a,npc)<before)partial++;if(body(b,npc)>body(a,npc))benefit++
}
assert(full>0&&partial>0&&benefit>0)
const d=c.life;d.people[me].stock[2]=1;d.people[me].energy=100;d.people[npc].confirmed=d.turn
const old=body(d,npc)
schemeAction(h,d,'schemeOpen',npc,record);schemeAction(h,d,'schemeKind',4,record);schemeAction(h,d,'schemeDrug',2,record)
const saved=Math.random,rolls=[0,.999];Math.random=()=>rolls.shift()??.999;schemeAction(h,d,'schemeCommit',0,record);Math.random=saved
assert(d.affair.success);assert(body(d,npc)<old);assert.equal(d.people[npc].maternal.kind,'loss')
schemeAction(h,d,'schemeFinish',0,record)
assert.equal(body(reload(c).life,npc),body(d,npc))
const legacy=structuredClone(c);delete legacy.life.people[npc].maternal;legacy.life.people[npc].gains[0]=0
assert(!reload(legacy).life.people[npc].maternal)
console.log('PASS both player and NPC births (single/twins/triplets), loss, no double damage, old saves, six-xun recovery; full/partial/benefited',full,partial,benefit)
