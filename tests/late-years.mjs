import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {household,begin,act,restoreGame}=await mod('life')
const {newChild,mendHousehold}=await mod('heirs')
const {record}=await mod('records')
const {initialMonth}=await mod('intrigue')
const {petitionMorning}=await mod('mandates')
const {prestige}=await mod('rank')
const {newSuccession,successionMorning,restoreSuccession,wish,counsel,crownWork}=await mod('succession')
const {debate,consultation,marriage}=await mod('dynasty-view')
const {ministryMorning,restoreCourt}=await mod('ministry')
const {official}=await mod('elders')
const {familyHead,ageAt}=await mod('kin')
const {ministryView}=await mod('ministry-view')
const {wed,weddingMorning,restoreWeddings,familyVisit}=await mod('weddings')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
housed(base)
const h=household(base),me=h.me,other=me?0:1
const copy=structuredClone
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
function clock(d,turn){
  // Direct clock jumps skip rank mornings in this family-only fixture.
  for(const r of h.rows){
    const v=d.people[r.i].serviceBook.voice
    if(v.pending&&v.sent+2<=turn){d.turn=v.sent+2;petitionMorning(h,d,r,prestige)}
  }
  d.turn=turn
  d.schemeMonth=initialMonth(h,turn)
  d.festival.entries=d.festival.entries.filter(x=>x.turn>turn)
}
function candidate(i,born,boy=true){
  for(let j=0;j<24;j++){
    const k=newChild(h,{mother:i,born:born+j,name:'星河',boy})
    if(!boy||!wish(k).includes('让兄弟'))return {...k,destiny:'督修渠堰',stage:8}
  }
  throw Error('no candidate')
}
function verify(d){
  const out=copy(d)
  restoreSuccession(h,out,d)
  assert.deepEqual(out.succession,d.succession)
}
const d=copy(base.life)
const front=candidate(me,1),next=candidate(other,32)
const late=candidate(me,178)
d.children=[front,next,{...late,stage:6,destiny:''}]
for(let t=723;t<=876;t+=9){
  clock(d,t)
  if(t>=late.born+648)d.children[2]=late
  successionMorning(h,d)
  verify(d)
  if(t<795)assert.equal(d.succession.crown,-1)
}
assert(d.succession.crown>=0&&d.succession.rounds>4)
assert.match(debate(h,d),/监国/)
assert.match(consultation(h,d,front),/合力办差/)
const child=d.succession.crown===0?2:0
const {due}=crownWork(d)
counsel(h,d,child,4)
assert.throws(()=>counsel(h,d,child,3))
assert.equal(d.succession.council.orders[child],4)
verify(d)
const tampered=copy(d)
tampered.succession.council.orders[child]=7
assert.throws(()=>restoreSuccession(h,{},tampered))
clock(d,due)
successionMorning(h,d)
assert.equal(d.succession.council.orders[child],undefined)
assert(d.children[child].notes.length>0)
verify(d)
// Old seals stay valid. The first new annual review is ahead of the migration.
const old=copy(d)
delete old.succession.council
old.succession.last=old.succession.appointed
old.succession.news=[]
restoreSuccession(h,old,copy(old))
assert.equal(old.succession.crown,d.succession.crown)
assert(crownWork(old).due>old.turn)
verify(old)
// A disgraced holder is warned before losing the seal. A younger prince
// who has repeatedly delivered must be able to overtake him.
const challenger=copy(d)
const queen=challenger.succession.crown
const heir=queen===2?1:2
for(let y=0;y<36&&challenger.succession.crown===queen;y++){
  for(const [i,k] of challenger.children.entries()){
    k.stats.fill(i===heir?999:10)
    k.favor=i===heir?950:0
    k.mood=i===heir?99:0
    challenger.succession.merit[i]=i===heir?20:-14
  }
  const prior=challenger.succession.council.warning
  clock(challenger,crownWork(challenger).due)
  successionMorning(h,challenger)
  if(challenger.succession.crown!==queen)assert.equal(prior,heir)
  verify(challenger)
}
assert.equal(challenger.succession.crown,heir)
// The interface submits new decisions through normal lifecycle actions.
// Check player expenditure, save/resume, and delayed feedback for a daughter.
const c=copy(base)
clock(c.life,720)
const daughter=candidate(me,27,false)
c.life.children=[daughter]
c.life.people[me].silver=100
wed(h,c.life,daughter,0)
clock(c.life,756)
assert.match(marriage(h,c.life,daughter),/席间家话/)
act(c,'heirOpen');act(c,'heirSelect',0);act(c,'heirMarriage')
act(c,'heirVisit',1)
assert.equal(c.life.ap,4)
assert.equal(c.life.people[me].silver,76)
assert.equal(c.life.weddings[0].project.done,0)
assert.deepEqual(reload(c).life.weddings,c.life.weddings)
clock(c.life,759)
weddingMorning(h,c.life)
assert(c.life.weddings[0].project.done)
assert.throws(()=>familyVisit(h,c.life,c.life.children[0],2))
assert.deepEqual(reload(c).life.weddings,c.life.weddings)
// Unique names across a large next generation. Permuting load order
// or visiting a grandchild cannot redraw that child's name.
const families=copy(base.life)
clock(families,900)
for(let i=0;i<135;i++){
  const k=candidate(me,i+1,i%2===0)
  families.children.push(k)
  wed(h,families,k,1)
}
for(let y=0;y<21;y++){
  clock(families,927+y*36)
  weddingMorning(h,families)
}
const names=Object.values(families.weddings).flatMap(w=>w.children.map(b=>b.name))
assert(names.length>150)
assert.equal(names.length,new Set(names).size)
const restored=copy(families)
restoreWeddings(h,restored,families)
assert.deepEqual(families.weddings,restored.weddings)
// Public genealogy retains the father, while duties pass to a younger relative.
const court=copy(base.life)
const fathers=court.court.clans.map(a=>a.name)
clock(court,1440)
ministryMorning(h,court)
const heads=court.court.clans.filter((_,i)=>familyHead(court,i)===i)
assert.equal(new Set(heads.map(official)).size,heads.length)
assert.deepEqual(court.court.clans.map(a=>a.name),fathers)
for(const a of heads){
  const born=a.successor
  assert.ok(born&&ageAt(born.age,born.day,court.turn,born.since)<=72)
  assert.ok(a.rank===0||a.rank>=5)
}
assert.match(ministryView(h,court,2).body,/族中接任/)
const courtView=copy(court)
restoreCourt(h,courtView,court)
assert.deepEqual(courtView.court,court.court)
const misc=copy(court)
misc.court.clans[0].successor.name='冒名'
assert.throws(()=>restoreCourt(h,courtView,misc))
// Multiple bereaved siblings keep their own last memories.
const children=copy(base.life)
clock(children,440)
children.children=[180,220,268].map(born=>newChild(h,{mother:me,born,name:'喜儿',boy:false}))
children.children.forEach(k=>k.bonds[me]=90)
children.people[me].dead=true
mendHousehold(h,children,record)
assert.equal(new Set(children.children.map(k=>k.notes[0].text)).size,3)
console.log('PASS later heirs, reappointment, child decisions, grandchildren, grief, retiring officials and migration')
