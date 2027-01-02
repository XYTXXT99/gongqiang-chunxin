import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const {faceCounts}=await import('../game/face-catalog.js?v='+build)
const {serviceList,serviceAct,buildService,restoreService,npcService}=await import('../game/service.js?v='+build)
const h={me:0,rows:[{p:{}},{p:{}}]}
const fixture=()=>({turn:0,ap:5,log:[],links:[[0,-15],[-15,0]],staff:{homes:h.rows.map(()=>buildService(()=>.5))},
  people:h.rows.map(()=>({energy:70,silver:20,banUntil:0,gains:Array(10).fill(0),
    honor:1,ledger:[],office:2,confirmed:-1,doctor:false,at:-1}))})
const restore=d=>restoreService(structuredClone(d.staff.homes[0]),d.turn)
const d=fixture(),p=d.people[0]
assert.deepEqual(restore(d),d.staff.homes[0])
assert.deepEqual(serviceList(h,d,0).map(x=>x.role),['侍卫','太监','太医'])
assert.throws(()=>serviceAct(h,d,0,1,2))
assert.throws(()=>serviceAct(h,d,0,-1,0))
for(const [k,key] of ['watch','whisper','check'].entries()){
  serviceAct(h,d,0,k,0)
  assert.equal(d.staff.homes[0][key],3)
  assert.throws(()=>serviceAct(h,d,0,k,1))
}
assert.equal(p.silver,12)
d.turn++
p.confirmed=0
for(let k=0;k<3;k++){
  assert.throws(()=>serviceAct(h,d,0,k,0))
  serviceAct(h,d,0,k,1)
}
assert.equal(p.honor,2)
assert.equal(p.gains[4],1)
assert.equal(p.gains[0],3)
assert.equal(p.silver,13)
assert.equal(p.energy,82)
assert(p.doctor)
assert.equal(d.ap,5)
assert.equal(d.log.length,6)
assert.deepEqual(restore(d),d.staff.homes[0])
d.turn++
assert.throws(()=>serviceAct(h,d,0,1,1),/本月/)
d.turn++
p.banUntil=6
assert.throws(()=>serviceAct(h,d,0,1,1),/禁足/)
assert.throws(()=>serviceAct(h,d,0,2,1),/请过脉/)
p.doctor=false
serviceAct(h,d,0,2,1)
const bad=structuredClone(d)
bad.staff.homes[0].officers[0].face=faceCounts.guards+1
assert.throws(()=>restore(bad))
const rewind=structuredClone(d)
rewind.staff.homes[0].watch=99
assert.throws(()=>restore(rewind))

for(let k=0;k<3;k++){
  for(let choice=2;choice<4;choice++){
    const c=fixture(),home=c.staff.homes[0],officer=home.officers[k]
    officer.bond=50
    assert.equal(serviceList(h,c,0)[k].actions.length,4)
    serviceAct(h,c,0,k,choice)
    assert.equal(officer.bond,60)
    assert.equal(serviceList(h,c,0)[k].actions.length,2)
    c.turn++
    assert.throws(()=>serviceAct(h,c,0,k,choice))
    if(choice===2){
      serviceAct(h,c,0,k,0)
      assert.equal(home[['watch','whisper','check'][k]],5)
      assert.equal(c.people[0].silver,[18,19,18][k])
    }else{
      serviceAct(h,c,0,k,1)
      assert.equal(c.people[0][['honor','silver','energy'][k]],[3,27,96][k])
    }
    assert.deepEqual(restore(c),home)
  }
}
const peer=fixture()
const random=Math.random
try{
  Math.random=()=>0
  assert.equal(npcService(h,peer,1),true)
  assert.equal(peer.staff.homes[1].watch,3)
  assert.equal(peer.staff.homes[0].watch,0)
  assert.equal(peer.log.length,0)
}finally{Math.random=random}
console.log('PASS palace offices, timed protections, monthly duties, trust choices, confinement and private NPC actions')
