// Exercise added stories with the same engine and save reader as the UI.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,gateChoice}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {places}=await mod('outings')
const {placeStories01}=await mod('place-stories-01')
const {placeStories02}=await mod('place-stories-02')
const {newWalks,restoreWalks,drawStory,rememberStory}=await mod('echoes')
const {royalQuestions,royalDialogueId,selectedRoyalQuestion,takeRoyalQuestion,restoreRoyalQuestions}=await mod('royal-dialogue')
const {romanticMoment,afterOptions}=await mod('romance-night')
const {continueNight,restoreNight,questionOf,nightReply}=await mod('lantern')
const {record}=await mod('records')
let seed=20270102
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const copy=x=>JSON.parse(JSON.stringify(x))
function start(){
 for(let k=0;k<200;k++){
  const c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c)
  for(let j=0;j<3;j++)c.selection=advance(c,1)
  if(c.selection.gate)c.selection=gateChoice(c,0)
  for(let j=0;j<2;j++)c.selection=advance(c,1)
  if(c.selection.step===5){c.life=begin(c);return housed(c)}
 }
 throw Error('no admission')
}
const c=start(),h=household(c),i=h.me,base=copy(c)
const texts=new Set(),outcomes=new Set()
let paths=0
for(const story of [...placeStories01,...placeStories02]){
 const {at,text,gate}=story,events=places[at].events,id=events.findIndex(e=>e.text===text)
 assert(id>=0);assert(!texts.has(text));texts.add(text)
 for(let a=0;a<2;a++)for(let b=0;b<2;b++){
  const x=restoreGame(copy(base)),p=x.life.people[i]
  p.office=gate==='high'?7:gate==='mid'?4:2
  const turn=gate==='late'?150:0
  assert(events[id].when(p,turn))
  x.life.at=at;x.life.story={id};p.silver=100;p.energy=50
  act(x,'story',a)
  assert(x.life.news.startsWith(events[id].options[a].line))
  assert.equal(x.life.people[i].walksBook.pending[0][1],id+a+1)
  assert(x.life.people[i].walksBook.seen.includes(at*256+id))
  const restored=restoreGame(copy(x))
  const q=restored.life.people[i],reply=id+a+1
  assert.equal(drawStory(places,q,at,restored.life.turn+5),reply)
  restored.life.story={id:reply}
  act(restored,'story',b)
  const e=events[reply].options[b]
  assert(restored.life.news.startsWith(e.line));assert(!restored.life.people[i].walksBook.pending.length)
  assert(restored.life.people[i].walksBook.seen.includes(at*256+reply))
  assert.deepEqual(restoreGame(copy(restored)).life.people[i].walksBook,restored.life.people[i].walksBook)
  assert(!outcomes.has(e.line));outcomes.add(e.line);paths++
 }
}
assert.equal(paths,168)
const oldWalks={today:[],pending:[],recent:[0,1,0,1]}
assert.deepEqual(restoreWalks(oldWalks,places,0).seen,[0,1])
for(const at of places.keys()){
 const p={office:4,rankTurn:0,walksBook:newWalks()},seen=new Set()
 const eligible=places[at].events.filter(e=>e.returns==null&&(!e.when||e.when(p,150))).length
 for(let k=0;k<eligible;k++){
  const id=drawStory(places,p,at,150+k*6);assert(!seen.has(id));seen.add(id)
  rememberStory(places,p,at,id,0,150+k*6)
  const ending=p.walksBook.pending[0]
  if(ending)rememberStory(places,p,at,ending[1],0,150+k*6+5)
 }
}
console.log('PASS 42 local narrative openers, 168 distinct complete paths, save restoration, nonrepeating deck, legacy duplicate recent list')
const qtext=new Set(),rtext=new Set()
let replies=0
for(let king=0;king<6;king++)for(let band=0;band<4;band++)for(let j=0;j<3;j++){
 const level=[0,2,4,7][band],id=royalDialogueId(level,(j+.1)/3)
 assert.equal(id,band*3+j)
 const q=selectedRoyalQuestion(king,id)
 assert(q.ask)
 const row=JSON.stringify(q);assert(!qtext.has(row));qtext.add(row)
 assert.equal(q.options.length,3)
 const d=copy(c.life),hh={...h,emperorId:king}
 d.ap=0;d.at=-1;d.night={stage:'talk',target:i,first:i,rival:-1,welcome:0,answer:-1,art:-1,show:1,tone:1,delta:0,companion:false,bond:level,heartDelta:0,dialogue:id}
 assert.deepEqual(restoreNight(d,copy(d.night),i),d.night)
 assert.equal(questionOf(hh,d),q)
 for(let answer=0;answer<3;answer++){
  const x=copy(d);x.night.answer=answer
  assert.equal(new Set([0,1,2].map(g=>nightReply(hh,x,g))).size,3)
  replies++
 }
}
assert.equal(qtext.size,72)
const deck={}
for(const bond of [0,2,4,7]){
 const picks=[]
 for(let k=0;k<6;k++)picks.push(takeRoyalQuestion(deck,bond,.01))
 assert.equal(new Set(picks.slice(0,3)).size,3)
 assert.equal(new Set(picks.slice(3,6)).size,3)
 assert.notEqual(picks[2],picks[3])
}
assert.deepEqual(restoreRoyalQuestions(copy(deck)),deck)
assert.throws(()=>restoreRoyalQuestions({royalAsked:[[0,2],[0,-1],[0,-1],[0,-1]]}))

for(let king=0;king<6;king++)for(let level=0;level<8;level++){
 const hh={...h,emperorId:king},d=copy(c.life)
 d.ap=0;d.at=-1;d.night={stage:'result',target:i,first:i,rival:-1,welcome:0,answer:0,art:4,show:1,tone:1,delta:0,companion:false,bond:level,heartDelta:0}
 const moment=romanticMoment(hh,d);assert(moment.text&&moment.speech&&moment.title)
 rtext.add(moment.text+' '+moment.speech)
 assert.deepEqual(romanticMoment(hh,copy(d)),moment)
 assert.equal(afterOptions(hh,d).length,3)
 for(let n=0;n<3;n++){
  const x=copy(d),before=copy(x.people)
  continueNight(hh,x,'nightAfter',n,record);assert.deepEqual(x.people,before)
  assert.equal(x.night.after,n);assert.deepEqual(restoreNight(x,copy(x.night),i),x.night)
  assert.throws(()=>continueNight(hh,x,'nightAfter',n,record))
 }
}
const legacy=copy(c.life);legacy.beloved=i;legacy.night={bond:-1,tone:2,companion:false};const direct=copy(legacy);direct.night.bond=7;assert.deepEqual(afterOptions(h,legacy),afterOptions(h,direct));assert.deepEqual(romanticMoment(h,legacy),romanticMoment(h,direct))
console.log('PASS 72 contextual questions, '+replies+' choice replies, '+rtext.size+' distinct romantic personality/affection scenes, 144 one-time farewell choices')
const signatures=new Set(),origins=new Set(),kings=new Set(),rosters=new Set()
for(let j=0;j<100;j++){
 seed=(2711393*(j+1)+9376)>>>0
 const x=start(),hh=household(x)
 signatures.add(JSON.stringify([hh.rows.map(r=>[r.name,r.nature,r.level]),hh.world.king.name,x.life.chronicle.origin]))
 origins.add(x.life.chronicle.origin);kings.add(hh.emperorId);rosters.add(hh.rows.length)
 const y=restoreGame(copy(x));assert.deepEqual(copy(y),copy(x))
}
assert.equal(signatures.size,100);assert.equal(origins.size,7);assert.equal(kings.size,6)
console.log('PASS 100 seeded starts, '+signatures.size+' distinct household signatures, '+origins.size+' chronicle origins, '+kings.size+' emperor personalities, '+rosters.size+' roster sizes')
