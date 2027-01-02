import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {newChild}=await mod('heirs')
const {successionMorning,adviceBlock,npcCounsel,wish}=await mod('succession')
const {journal}=await mod('journal')
const {debate,marriage}=await mod('dynasty-view')
const {weddingMorning}=await mod('weddings')
const {scenesFor}=await mod('album-hooks')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
const base=fresh()
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
housed(base)
const h=household(base),me=h.me,peer=me?0:1
function clock(d,t){
  d.turn=t
  d.schemeMonth=initialMonth(h,t)
  d.festival.entries=d.festival.entries.filter(x=>x.turn>t)
}
clock(base.life,720)
function grown(mother,born,name,boy=true){
  return {...newChild(h,{mother,born,name,boy}),destiny:'督修渠堰',stage:8,stats:[700,750,800,750,800,850]}
}
const ready=k=>!wish(k).includes('让兄弟')
const entrant=(i,t,name,will)=>Array.from({length:13},(_,j)=>grown(i,t+j,name)).find(k=>ready(k)===will)
base.life.children=[entrant(me,27,'景安',true),grown(me,43,'明姝',false),entrant(peer,44,'怀瑾',true),
  entrant(peer,57,'知远',false)]
base.life.v=10
delete base.life.succession
delete base.life.weddings
const c=reload(base)
assert.equal(c.life.v,12)
assert.deepEqual(c.life.weddings,{})
assert.equal(c.life.succession.crown,-1)
act(c,'heirOpen');act(c,'heirTab',2)
const overview=debate(h,c.life)
assert(overview.includes('怀瑾')&&!overview.includes(wish(c.life.children[2])))
assert.throws(()=>act(c,'heirContest',2))
assert.throws(()=>act(c,'heirContest',1))
act(c,'heirContest',0)
const start=reload(c).life
const energy=start.people[me].energy
act(c,'heirCounsel',2)
assert.deepEqual(scenesFor(c,'heirCounsel',2,start),[102])
assert.equal(c.life.ap,4)
assert.equal(c.life.people[me].energy,energy-6)
assert.equal(Object.keys(c.life.succession.ties).length,1)
assert(adviceBlock(c.life,0,me,0))
assert.deepEqual(reload(c).life.succession,c.life.succession)
act(c,'heirHome');act(c,'heirOpen')
act(c,'heirSelect',1);act(c,'heirMarriage')
const before=reload(c).life
act(c,'heirWed',1)
assert.deepEqual(scenesFor(c,'heirWed',1,before),[104])
assert.equal(c.life.ap,3)
assert(journal(reload(c).life,6).includes('今日成婚'))
assert(journal(reload(c).life,8).includes('今日成婚'))
act(c,'heirBack');act(c,'heirMarriage');act(c,'heirVisit')
assert.equal(c.life.ap,2)
assert.deepEqual(reload(c).life.weddings,c.life.weddings)
act(c,'heirHome')
const d=c.life
for(let t=721;t<=812;t++){
  clock(d,t)
  weddingMorning(h,d)
  successionMorning(h,d)
  const copy=structuredClone(d.succession)
  successionMorning(h,d)
  assert.deepEqual(d.succession,copy)
  assert.deepEqual(reload(c).life.succession,d.succession)
  assert(d.succession.voices.every(x=>d.court.clans[x.clan].rank&&!([1,3].includes(x.i))))
  if(t===723)assert.equal(adviceBlock(d,0,me,1),'')
}
const s=d.succession
assert([0,2].includes(s.crown))
assert.equal(s.rounds,4)
assert.equal(d.important.filter(x=>x.text.includes('诏立')).length,1)
assert(d.staff.reports.some(x=>x.text.includes('皇太子')))
assert(adviceBlock(d,0,me,1))
assert(d.weddings[2])
assert(!/意中人|琴瑟和鸣|邀入宫/.test(marriage(h,d,d.children[2])))
const illegal=structuredClone(c)
illegal.life.succession.crown=1
assert.throws(()=>reload(illegal))
const declined=reload(base).life
declined.children=[declined.children[3]]
for(let t=723;t<840;t+=9){
  clock(declined,t)
  successionMorning(h,declined)
}
assert.equal(declined.succession.crown,-1)
const lone=reload(base).life
lone.children=lone.children.slice(0,1)
for(let t=723;t<786;t+=9){
  clock(lone,t)
  successionMorning(h,lone)
  assert.equal(lone.succession.crown,-1)
}
clock(lone,786);successionMorning(h,lone)
assert.equal(lone.succession.crown,0)
const auto=reload(base).life
let used=0
for(let t=720;t<765;t++){
  clock(auto,t)
  if(npcCounsel(h,auto,h.rows[peer])){
    used++
    assert.equal(npcCounsel(h,auto,h.rows[peer]),false)
  }
}
assert(used>0)
console.log('PASS private intentions, migration, marriage, sibling ties, counsel limits, court, unique or vacant succession')
