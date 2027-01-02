import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {advance,startSelection}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {request,yearMorning,blankPast,answer}=await mod('years')
const {newWalks,restoreWalks,rememberStory,drawStory}=await mod('echoes')
const {places}=await mod('outings')
const {birthScene}=await mod('private-scenes')
const {namedChild}=await mod('lineage')
const {availableSeats}=await mod('intake')
const {hasBirthday}=await mod('birthday')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const c=fresh()
allocate(c)
c.birthday=6
c.royalBirthday=26
c.stage='done'
c.selection=startSelection(c)
c.selection.king.id=0
c.selection.gate=null
for(let j=0;j<5;j++)c.selection=advance(c,1)
c.life=begin(c)
housed(c)
const h=household(c),me=h.me,peer=me?0:1
assert(hasBirthday(c.life))
act(c,'heirOpen')
const state=JSON.stringify(c.life.birthdays)
const info=act(c,'heirSeason')
assert.match(info.message,/生辰/)
assert.equal(c.life.turn,0)
assert.equal(c.life.ap,5)
assert(!c.life.nursery)
assert.equal(JSON.stringify(reload(c).life.birthdays),state)
console.log('PASS a new season cannot silently decline an unanswered invitation')

// The first day can be saved even with several unfinished errands and an
// unopened letter. No duplicate costs are applied when resuming a reply.
const player=c.life.people[me]
player.past.letter={id:0,choice:-1,peer,due:9}
const letter=request(h,c.life)
assert.equal(letter.days,9)
const copy=reload(c)
const before=copy.life.people[me].silver
act(copy,'yearAnswer',0)
assert.equal(copy.life.people[me].silver,before-letter.price)
assert.throws(()=>act(copy,'yearAnswer',0))
assert.equal(copy.life.ap,5)
const d=reload(copy).life
d.links[me][peer]=d.links[peer][me]=7
d.turn=d.people[me].past.letter.due
yearMorning(h,d)
assert.equal(d.people[peer].past.friend,me)
assert.equal(d.people[peer].past.faith,9)
assert(d.echo.text.includes(letter.title))
yearMorning(h,d)
assert.equal(d.people[peer].past.faith,9)
const bad=structuredClone(c)
bad.life.people[me].past.letter.peer=me
assert.throws(()=>reload(bad))
const era=structuredClone(c.life)
era.people.forEach(p=>p.past=blankPast())
const themes=new Set()
for(era.turn=0;era.turn<1080;era.turn++){
  yearMorning(h,era)
  const q=request(h,era)
  if(q){themes.add(q.title);answer(h,era,me,2)}
}
assert.equal(themes.size,30)
console.log('PASS 30 different yearly letters, trust, delayed replies and save boundaries')

assert.equal(places.length,14)
for(const [at,site] of places.entries()){
  const origins=site.events.map((e,id)=>e.opens?id:-1).filter(id=>id>=0)
  const legacy=[0,2,3,4,5,7,10,13].includes(at)?[2,5,8,11]:[2,5,8]
  assert.deepEqual(origins.slice(0,legacy.length),legacy)
  for(const id of origins)for(const n of [0,1]){
    const p={walksBook:newWalks()}
    rememberStory(places,p,at,id,n,40)
    p.walksBook=restoreWalks(p.walksBook,places,40)
    assert.equal(site.events[drawStory(places,p,at,40)].returns,undefined)
    const later=drawStory(places,p,at,45)
    assert.equal(later,id+n+1)
    rememberStory(places,p,at,later,0,45)
    assert.equal(p.walksBook.pending.length,0)
  }
}
console.log('PASS both continuations of all 50 outings, including resume and no same-day payoff')

const dynasty={children:[]}
for(let j=0;j<150;j++){
  const i=j%h.rows.length,k={born:0,mother:i,boy:true}
  dynasty.children.push(k)
  const names=birthScene(h,dynasty,i,k,2).choices.map(x=>x.name)
  assert.equal(new Set(names).size,3)
  assert.ok(!dynasty.children.some(x=>names.includes(x.name)))
  k.name=names[j%3]
}
const [first,next]=dynasty.children
next.name=first.name
assert.notEqual(namedChild(dynasty,first),namedChild(dynasty,next))
assert.equal(next.name,first.name)
const prior={people:Array.from({length:31},()=>({dead:false}))}
assert.equal(availableSeats(prior),0)
prior.people[8].dead=true
assert.equal(availableSeats(prior),0)
prior.people[9].dead=true
assert.equal(availableSeats(prior),1)
assert.equal(prior.people.length,31)
console.log('PASS cross-household names, legacy duplicates and living seat limit')
