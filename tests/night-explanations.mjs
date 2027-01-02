import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,courtOf,royalNameCount,royalNameAt}=await mod('selection')
const {kings}=await mod('audience')
const {begin,household,restoreGame}=await mod('life')
const {continueNight,restoreNight,nightFeedback,nightReason}=await mod('lantern')
const {restoreHeart,tierOf}=await mod('heart')
const {record}=await mod('records')
const {romanticMoment}=await mod('romance-night')
let seed=73025
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const copy=x=>JSON.parse(JSON.stringify(x))
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5){c.life=begin(c);housed(c);break}
}
const h=household(c),i=h.me
const outcomes={ordinary:0,companion:0,negative:0}
for(let king=0;king<6;king++)for(const love of [-50,30,240,650,900])for(const pregnant of [false,true])for(let w=0;w<3;w++)for(let answer=0;answer<3;answer++)for(let art=0;art<5;art++){
 const d=copy(c.life),hh={...h,emperorId:king,seed:12345678+king*3319,world:{...h.world,king:kings[king]}}
 d.turn=3;d.ap=0;d.at=-1;d.event=d.story=d.trip=null
 const p=d.people[i];p.affection=love;p.confirmed=pregnant?0:-1
 const visits=p.visits
 d.night={stage:'art',target:i,first:i,rival:-1,welcome:w,answer,art:-1,show:1,tone:1,delta:0,companion:false,bond:tierOf(d,i),heartDelta:0}
 continueNight(hh,d,'showArt',art,record)
 const n=d.night,f=n.feedback
 assert(f&&Object.keys(f).length===8)
 assert.equal(n.heartDelta,p.affection-love)
 assert(nightReason(n)&&nightFeedback(n).includes('言谈')&&nightFeedback(n).includes('威望'))
 assert.deepEqual(restoreNight(d,copy(n),i),n)
 if(pregnant){
  outcomes.companion++
  assert(n.companion&&n.heartDelta>=0&&n.delta>=0&&p.visits===visits)
  assert.match(nightReason(n),/孕/)
 }else{
  outcomes.ordinary++
  if(n.heartDelta<0){outcomes.negative++;assert.equal(n.tone,0)}
 }
 const memory=p.heartLedger
 if(n.heartDelta&&memory){
  assert.equal(memory[0].delta,n.heartDelta)
  assert.equal(memory[0].after,p.affection)
  assert(memory[0].reason)
  assert.deepEqual(restoreHeart(p,p,{v:12,turn:d.turn}).heartLedger,memory)
 }
 assert(romanticMoment(hh,d).text)
}
assert(outcomes.negative>0,'regular encounters remain capable of coherent negative outcomes')
const legacy='萧珩 沈琰 姜承颐 裴琅 赵景昀 李衡 周行简 谢桓 楚廷之 宋昶 顾怀瑾 许晏之'.split(' ')
assert.deepEqual(legacy.map((_,i)=>royalNameAt(i)),legacy)
assert(royalNameCount>30000)
assert.equal(new Set(Array.from({length:royalNameCount},(_,i)=>royalNameAt(i))).size,royalNameCount)
const names=new Set()
for(let k=0;k<100;k++){
 seed=(9376+2701393*(k+1))>>>0
 const x=fresh();allocate(x);x.stage='done';x.selection=startSelection(x)
 const king=courtOf(x.selection).kingName
 assert(king!==x.name)
 names.add(king)
}
assert(names.size>=98)
console.log('PASS all '+(outcomes.ordinary+outcomes.companion)+' night outcomes, '+outcomes.companion+' protected pregnancy companions, '+outcomes.negative+' explained ordinary negative outcomes; '+royalNameCount+' unique emperor names, '+names.size+'/100 distinct starts, legacy indices intact')
