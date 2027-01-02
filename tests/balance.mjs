import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {seasonalCredit,omenCredit,need}=await mod('rank')
const {giftPrice,teaPrice}=await mod('life')
const {climate,recommendations,blankVoice}=await mod('mandates')
const d={turn:108},p={office:7,affection:800,lastVisit:-1,lastMail:-1,lastGarden:-1,elder:0,
 inquest:{last:-1,tried:-1},past:{papers:[]},serviceBook:{voice:blankVoice(),jobs:[]}}
const g={k:2,best:42,active:-1,tended:0,backing:0,witnesses:0,rates:[0,0,42,0,31,0,0,0]}
assert.deepEqual(seasonalCredit(d,p,g),{amount:5,route:2},'old reputation remains useful but not an entire seasonal reward')
p.serviceBook.jobs=[[105,1,2]]
assert.deepEqual(seasonalCredit(d,p,g),{amount:10,route:4},'current real duty can beat a stale higher reputation without stacking the two')
p.lastVisit=107
assert.deepEqual(seasonalCredit(d,p,g),{amount:14,route:2},'fresh imperial evidence remains viable')
p.lastVisit=-1;p.serviceBook.jobs=[];p.office=2
assert.deepEqual(seasonalCredit(d,p,g),{amount:9,route:2},'lower ranks retain a gentler on-ramp')
p.office=7;p.serviceBook.voice.omens=108
assert(omenCredit(p,108)>omenCredit(p,168))
assert(omenCredit(p,108)<49 && omenCredit(p,189)===0)
assert.equal(need[7],265,'existing saved prestige thresholds do not change')
for(let level=0;level<10;level++){
 const r={level,e:{purchaseRate:1}}
 if(level<=4){assert.equal(giftPrice(r),6);assert.equal(teaPrice(r),8)}
 else{assert(giftPrice(r)>6);assert(teaPrice(r)>8)}
}
assert(giftPrice({level:8,e:{purchaseRate:.85}})<giftPrice({level:8,e:{purchaseRate:1}}))
assert(teaPrice({level:9})>teaPrice({level:5}))
const choices=new Set()
for(let seed=0;seed<30;seed++){
 const a=climate({seed,emperorId:seed%6},d)
 assert(a.a!==a.b&&a.a!==a.watch&&a.b!==a.watch);choices.add(a.a)
 assert.deepEqual(a,climate({seed,emperorId:seed%6},d))
}
assert(choices.size>=5)
const world={seed:14,emperorId:0}
const resident={i:0}
const base={kin:[],regard:0,clout:0,base:Array(8).fill(0),allies:1,witnesses:0,sworn:1,networkSize:1,backing:0,m:{a:5,b:4,watch:2}}
p.energy=20;p.silver=10;p.banUntil=0;p.office=2
p.serviceBook.voice=blankVoice()
const dig={turn:108,people:[p]}
assert.equal(recommendations(world,dig,resident,base)[5].why,'','one truly close friend can sponsor in a tiny court')
assert(recommendations(world,dig,resident,{...base,networkSize:6})[5].why)
assert(recommendations(world,dig,resident,{...base,sworn:0})[5].why)
console.log('PASS rank-fair costs, current evidence, diminishing special favor, small-court friendship and varying court climate')
