import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {encounters}=await mod('exchanges')
const {fresh,allocate}=await mod('character')
const {advance,gateChoice,startSelection}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')

for(const [start,end,when] of [[0,5,'gate'],[5,11,'garden'],[11,16,'door'],[16,19,'gate'],[19,29,'door'],[29,37,'garden']]){
  assert.equal(encounters.slice(start,end).length,end-start)
  for(const e of encounters.slice(start,end)){
    assert.equal(e.when,when)
    assert.equal(e.text.split('{她}').length,2)
    assert.equal(e.options.length,3)
    for(const o of e.options){
      assert(o.text&&o.after&&Number.isInteger(o.delta))
      assert.doesNotMatch(o.text+o.after,/[{}]/)
    }
  }
}

// The peer isn't necessarily the second resident in the edict.
function check(id,setup,undo){
  const h={me:1,rows:[0,1].map(i=>({index:i,joined:0,p:{town:i},palace:i})),session:{gate:null,entrants:[{},{}]}}
  const d={turn:36,people:[0,1].map(()=>({office:2,rankTurn:0,ledger:[],past:{friend:-1,faith:0},lastVisit:-1,alertAt:-1})),
    family:[0,1].map(i=>({father:i,root:i,branch:-1})),links:[[0,0],[0,0]],children:[],weddings:{}}
  const available=()=>encounters[id].available(h,d,0)
  assert.equal(available(),false)
  setup(d,h)
  assert.equal(available(),true)
  assert.equal(encounters[id].available(h,d,1),false)
  d.people[0].dead=true
  assert.equal(available(),false)
  d.people[0].dead=false
  undo(d,h)
  assert.equal(available(),false)
}
const favor=d=>d.people[0].past={friend:1,faith:4}
check(19,d=>d.people[1].past.letter={peer:0,choice:-1,due:39},d=>d.people[1].past.letter.choice=0)
check(20,d=>{favor(d);d.links[1][0]=-1},d=>d.people[0].past.friend=-1)
check(21,d=>{d.turn=24;d.family[0]={...d.family[1]}},d=>d.family[0].father=0)
check(22,(d,h)=>h.rows[0].joined=d.turn,d=>d.turn+=9)
const edict=(d,why)=>{d.people[0].rankTurn=d.turn;d.people[0].ledger=[{turn:d.turn,why}]}
check(23,d=>edict(d,'晋封所用'),d=>edict(d,'降位后重定'))
check(24,d=>{d.turn=216;d.children=[{guardian:0,mother:1,born:36}]},d=>d.children[0].guardian=1)
check(25,d=>{d.links[1][0]=30;d.people[1].alertAt=d.turn},d=>d.turn+=5)
check(26,(d,h)=>{d.turn=10;h.rows[0].palace=1},d=>d.turn+=9)
check(27,d=>{
  d.turn=800;d.links[1][0]=10;d.children=[{guardian:0,mother:0,born:36}]
  d.weddings[0]={turn:700,children:[{born:790}]}
},d=>d.turn+=36)
check(28,(d,h)=>{d.turn=25*36;h.session.gate={choice:1}},(d,h)=>h.session.gate=null)
check(29,d=>{d.links[1][0]=-10;d.people[0].lastVisit=30;d.people[1].lastVisit=32},d=>d.people[1].lastVisit=-1)
check(30,d=>d.family[0].root=1,d=>d.family[0].father=1)
check(31,d=>d.people.forEach(p=>p.office=5),d=>d.people[1].office=6)
check(32,d=>{d.turn=18;favor(d);d.links[1][0]=30},d=>d.people[0].past.faith=0)
check(33,(d,h)=>{d.turn=18;h.rows[0].p.town=1},d=>d.turn+=9)
check(34,d=>{
  d.turn=700;d.links[1][0]=10;d.children=[{guardian:1,mother:1,born:36}];d.weddings[0]={turn:d.turn}
},d=>d.turn+=12)
check(35,d=>{d.turn=20*36+6;d.links[1][0]=10},(d,h)=>h.rows[0].joined=72)
check(36,d=>edict(d,'降位后重定'),d=>d.turn+=6)

let seed=6578
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let c
for(let i=0;i<100;i++){
  c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c)
  c.selection.gate=null
  for(let n=0;n<5;n++)c.selection=advance(c,1)
  if(c.selection.step===5&&household(c).rows.length>1)break
}
for(const event of [0,4,16,17,18]){
  const draft=structuredClone(c)
  draft.selection.step=3
  draft.selection.gate={event,choice:-1}
  const pending=reload(draft)
  pending.selection=gateChoice(pending,1)
  assert.deepEqual(reload(pending).selection.gate,{event,choice:1})
}
c.life=begin(c)
housed(c)
const {me}=household(c),peer=me===0?1:0
for(const id of [5,15,...Array.from({length:18},(_,n)=>n+19)]){
  c.life.event={id,peer}
  const pending=reload(c)
  assert.deepEqual(pending.life.event,c.life.event)
  act(pending,'resolve',1)
  assert.equal(pending.life.event,null)
  assert(pending.life.log.some(l=>l.text.includes(encounters[id].options[1].after)))
  assert.equal(reload(pending).life.event,null)
}
console.log('PASS 21 new encounters, all relationship gates, stable old and new selection and visit saves')
