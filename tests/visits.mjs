import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,gateChoice}=await mod('selection')
const {act,begin,household,restoreGame,HOME}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {renderTravel}=await mod('travel')
const {ladyView}=await mod('lady-view')
const {usedCall,callCost,rankWeight,salutation,rebukeCost}=await mod('visits')
const {question,taleCount,legacyTaleCount,revisit}=await mod('visit-tales')
const copy=x=>JSON.parse(JSON.stringify(x))
const reload=c=>{
  const v=restoreGame(copy(c))
  assert.deepEqual(copy(v),copy(c))
  return v
}
let seed=9376
const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
Math.random=random
let base
for(let attempt=0;attempt<100;attempt++){
  const c=fresh()
  allocate(c)
  c.stage='done';c.selection=startSelection(c)
  for(let k=0;k<3;k++)c.selection=advance(c,1)
  if(c.selection.gate)c.selection=gateChoice(c,0)
  for(let k=0;k<2;k++)c.selection=advance(c,1)
  if(c.selection.step!==5||household(c).rows.length<3)continue
  c.life=begin(c);base=housed(c);break
}
assert(base)
const h=household(base),me=h.me,[peer,other]=h.rows.map(r=>r.i).filter(i=>i!==me)
const self=c=>c.life.people[me]
const card=c=>ladyView(c,household(c),peer).body
function call(c,invite,j=peer){act(c,'call',{invite,peer:j})}
function knock(c,draw){
  // Control only the host's decision; incidental actions use the normal stream.
  let first=true
  Math.random=()=>first?(first=false,draw):random()
  try {act(c,'knock')}finally{Math.random=random}
}
function morning(c,t){
  const d=c.life
  Object.assign(d,{turn:t-1,ap:0,night:{stage:'alone'},writs:[],schemeMonth:initialMonth(household(c),t-1)})
  Object.assign(d.festival,{entries:[],stage:''})
  act(c,'rise')
  return reload(c)
}
for(const invite of [true,false]){
  for(const expected of ['out','no','met']){
    let c=copy(base)
    call(c,invite)
    act(c,'dismiss')
    assert.deepEqual(c,copy(base))
    if(expected==='out')c.life.people[peer].at=1
    const money=self(c).silver,energy=self(c).energy
    call(c,invite)
    knock(c,expected==='no'?.999:0)
    assert.equal(c.life.trip.phase,expected)
    assert.equal(c.life.ap,4)
    assert.equal(self(c).energy,energy-callCost(invite))
    assert.equal(self(c).silver,money)
    const historic=copy(c)
    for(const p of historic.life.people)delete p.callKinds
    const restored=restoreGame(historic)
    assert(usedCall(self(restored),peer,invite))
    assert(!usedCall(self(restored),peer,!invite))
    c=reload(c)
    const dismiss=copy(c)
    act(dismiss,'dismiss')
    const legacy=copy(dismiss)
    delete self(legacy).callKinds
    assert.deepEqual(self(restoreGame(legacy)).callKinds,self(dismiss).callKinds)
    assert.match(card(dismiss),invite?/已下帖/:/已拜访/)
    assert.match(card(dismiss),invite?/前往寝殿/:/邀来小坐/)
    call(dismiss,invite)
    const old=copy(dismiss)
    assert.throws(()=>act(dismiss,'knock'),/本旬/)
    assert.deepEqual(copy(dismiss),old)
    if(expected==='met')act(c,'talk',0)
    assert.match(renderTravel(c).html,/switchCall/)
    act(c,'switchCall')
    assert.equal(c.life.trip.phase,'gate')
    assert.equal(c.life.trip.invite,!invite)
    assert.equal(c.life.ap,4)
    c=reload(c)
    c.life.people[peer].at=HOME
    c.life.people[peer].energy=80
    knock(c,expected==='met'?0:.999)
    assert.equal(c.life.trip.phase,expected==='met'?'met':'no')
    assert.equal(c.life.ap,3)
    assert.equal(self(c).energy,energy-11)
    assert(!usedCall(self(c),other,invite))
    assert(usedCall(self(c),peer,invite)&&usedCall(self(c),peer,!invite))
    assert.doesNotMatch(renderTravel(c).html,/switchCall/)
    act(c,'dismiss')
    c=reload(c)
    assert.match(card(c),/已下帖/)
    assert.match(card(c),/已拜访/)
    const clean=morning(c,1)
    assert(!usedCall(self(clean),peer,true)&&!usedCall(self(clean),peer,false))
  }
}
console.log('PASS two call directions, accepted and failed, both rejected, charges, same-person lock, old records and reset')
for(const invite of [true,false]){
  let c=copy(base)
  c.life.ap=1
  call(c,invite);knock(c,0)
  assert.equal(c.life.ap,0)
  c=reload(c)
  assert.equal(c.life.trip.phase,'met')
  act(c,'storyVisit',0)
  assert.equal(c.life.trip.phase,'done')
  assert.throws(()=>act(c,'storyVisit',0))
  assert.throws(()=>act(c,'switchCall'))
  assert.doesNotMatch(renderTravel(c).html,/switchCall/)
  c=reload(c);act(c,'dismiss')
  assert(c.life.night)
  assert(!c.life.trip)
  reload(c)
}
const late=morning(copy(base),159)
const newcomer=late.life.people.length-1
assert(newcomer>=base.life.people.length)
late.life.writs=[]
housed(late)
call(late,true,newcomer)
knock(late,.999)
assert(usedCall(self(late),newcomer,true))
assert(!usedCall(self(late),newcomer,false))
reload(late)
console.log('PASS later candidate, fifth-action continuation, dismissal and night')
for(const invite of [true,false])for(let type=0;type<5;type++)for(const bond of [-25,5,70]){
  const lines=[],odds=[]
  for(const level of [1,2,3]){
    const d=copy(base.life)
    d.people[me].office=2;d.people[peer].office=level
    d.links[me][peer]=bond
    lines.push(salutation(d,me,peer,type,invite,'平礼').join(''))
    odds.push(rankWeight(d.people[me],d.people[peer],bond,invite))
  }
  assert.equal(new Set(lines).size,3)
  assert(odds[0]>odds[1]&&odds[1]>odds[2])
}
assert(rebukeCost({office:0},{office:9})>rebukeCost({office:9},{office:0}))
const topics=new Set()
for(const gap of [-1,0,1])for(let month=0;month<3;month++)for(let first=0;first<2;first++)for(let follow=0;follow<2;follow++){
  const c=copy(base),d=c.life
  d.turn=3*month
  d.people[peer].office=2;self(c).office=2+gap
  d.links[me][peer]=d.links[peer][me]=20
  d.trip={peer,phase:'met',invite:!!first,quote:'',result:'',spot:HOME}
  const q=question(h,d,peer)
  topics.add(q.id)
  assert.equal(q.echo,false)
  assert.match(renderTravel(c).html,/storyVisit/)
  act(c,'storyVisit',first)
  assert(c.life.trip.result.includes(q.options[first][1]))
  assert(!question(h,c.life,peer))
  c.life.turn+=9
  self(c).office=2-gap
  c.life.trip.phase='met'
  const later=question(h,c.life,peer)
  assert(revisit(c.life.people[peer],c.life.turn))
  assert(later.echo&&later.id===q.id&&later.line.includes(q.options[first][4]))
  if(gap)assert.match(later.line,/行礼的人换了/)
  act(c,'storyVisit',follow)
  assert(c.life.trip.result.includes(later.options[follow][1]))
  assert(!question(h,c.life,peer))
  assert.equal(c.life.chronicle.events.filter(e=>e.person===peer&&e.line.includes(q.title)).length,2)
}
assert.equal(topics.size,legacyTaleCount)
assert(taleCount>legacyTaleCount)
const broken=copy(base)
self(broken).callKinds=[4]
assert.throws(()=>restoreGame(broken))
console.log('PASS rank, temperament, friendship, roles, all nine stories and their 36 endings, reverse precedence and invalid copies')

const {encounters}=await mod('exchanges')
for(const [k,t] of [21,12,0,3,21,12].entries()){
  const id=37+k,e=encounters[id],rank=1-k%3
  assert.equal(e.when,k<3?'door':'garden')
  assert.equal(e.options.length,3)
  const d=copy(base.life)
  d.turn=t
  d.people[me].office=3
  for(const r of [-1,0,1]){
    d.people[peer].office=3+r
    assert.equal(e.available(h,d,peer),rank===r)
    d.turn+=9
    assert(!e.available(h,d,peer))
    d.turn-=9
  }
  const c=copy(base)
  c.life.event={id,peer}
  const pending=reload(c)
  act(pending,'resolve',1)
  assert(pending.life.log.some(x=>x.text.includes(e.options[1].after)))
  assert(pending.life.encounterLog.some(a=>a[0]===id))
  reload(pending)
}
console.log('PASS 6 seasonal rank encounters, old indices retained, saved choice and cooldown')

const {roster}=await mod('chamber')
for(const invite of [true,false]){
  const tired=copy(base)
  self(tired).energy=callCost(invite)-1
  call(tired,invite)
  assert.throws(()=>knock(tired,0),/乏了/)
  assert(!usedCall(self(tired),peer,invite))
  assert.equal(tired.life.ap,5)
  const quiet=copy(base)
  quiet.life.people[peer].energy=0
  call(quiet,invite);knock(quiet,0)
  assert.equal(quiet.life.trip.phase,'no')
  act(quiet,'dismiss')
  const tag=roster(quiet,true)
  assert.equal(tag.includes('已下帖'),invite)
  const noRecord=copy(quiet)
  delete self(noRecord).callKinds
  noRecord.life.log=[]
  const legacy=restoreGame(noRecord)
  for(const kind of [true,false])assert(usedCall(self(legacy),peer,kind))
  const c=copy(base)
  call(c,invite);knock(c,.999)
  assert.equal(c.life.trip.phase,'no')
  act(c,'switchCall')
  c.life.people[peer].at=HOME
  c.life.people[peer].energy=85
  knock(c,0)
  assert.equal(c.life.trip.phase,'met')
  act(c,'talk',0)
  assert.equal(c.life.ap,3)
  reload(c)
}
for(const gap of [-1,0,1]){
  const c=copy(base)
  call(c,false);knock(c,0)
  self(c).office=2+gap
  self(c).honor=20
  c.life.people[peer].office=2
  const hello=copy(c)
  act(hello,'talk',0)
  assert(hello.life.trip.result.includes(['请安','清谈','叙话'][gap+1]))
  const fee=rebukeCost(self(c),c.life.people[peer])
  act(c,'talk',6)
  assert.equal(self(c).honor,20-fee)
  assert(c.life.trip.result.includes('威望 -'+fee))
}
console.log('PASS tired host and caller, old flag fallback, declined then accepted, current-rank greeting, rebuke and roster')
