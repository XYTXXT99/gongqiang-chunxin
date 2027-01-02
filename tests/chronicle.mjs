import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {advance,startSelection}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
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
const {chapter,decide,dueAt,readYears}=await mod('chronicle')
const {bookView,closedView}=await mod('chronicle-view')
const h=household(c),i=h.me
const legacy=structuredClone(c)
delete legacy.life.chronicle
const copy=reload(legacy)
assert.equal(legacy.life.chronicle,undefined)
assert.deepEqual(copy.life.chronicle,c.life.chronicle)
assert.throws(()=>act(c,'sealYears',2),/未到/)
const poor=structuredClone(c)
poor.life.people[i].silver=0
const old=structuredClone(poor.life)
assert.throws(()=>act(poor,'writePage',0),/银两/)
assert.deepEqual(poor.life,old)
const starts=new Set(),firstChoices=new Set()
for(let origin=0;origin<3;origin++)for(let pick=0;pick<3;pick++){
  const d=structuredClone(c.life),b=d.chronicle
  b.origin=origin
  if(pick===2)b.peer=-1
  if(pick===1&&b.peer>=0)d.people[b.peer].dead=true
  d.people[i].silver=1000
  starts.add(chapter(h,d).title)
  firstChoices.add(chapter(h,d).opts[pick].label)
  for(let n=0;n<10;n++){
    d.turn=dueAt(b)
    const q=chapter(h,d)
    assert.equal(q.n,n)
    assert.equal(q.opts.length,3)
    assert.doesNotMatch(q.text,/undefined|NaN/)
    assert.ok(bookView(h,d,0).includes(q.title))
    const cost=q.opts[pick].effects.silver||0,was=d.people[i].silver
    const answer=decide(h,d,pick)
    assert.equal(d.people[i].silver,was+cost)
    assert.doesNotMatch(answer,/undefined|NaN/)
    assert.deepEqual(readYears(h,d,JSON.parse(JSON.stringify(b))),b)
    assert.equal(chapter(h,d),null)
    assert.throws(()=>decide(h,d,pick))
  }
  assert.equal(d.turn,1080)
  assert.equal(dueAt(b),Infinity)
  assert.ok(bookView(h,d,1).includes('findYear'))
  assert.throws(()=>readYears(h,d,{...b,closed:3}))
  assert.throws(()=>readYears(h,d,{...b,peer:i}))
}
assert.equal(starts.size,3)
assert.equal(firstChoices.size,9)
const ap=c.life.ap
act(c,'writePage',2)
assert.equal(c.life.ap,ap-1)
assert.deepEqual(reload(c).life.chronicle,c.life.chronicle)
assert.throws(()=>act(c,'writePage',0))
const endings=new Set()
for(let n=0;n<3;n++){
  const story=reload(c)
  story.life.people[i].serviceBook.voice.fallen=1
  const before=structuredClone(story.life)
  act(story,'sealYears',n)
  assert.throws(()=>act(story,'next'),/续写/)
  const closed=reload(story)
  assert.equal(closed.life.chronicle.closed,n)
  const {html}=closedView(h,closed.life)
  assert.match(html,/unseal/)
  endings.add(html)
  act(closed,'unseal')
  assert.deepEqual(closed.life.chronicle,before.chronicle)
  assert.equal(closed.life.turn,before.turn)
  assert.equal(closed.life.ap,before.ap)
}
assert.equal(endings.size,3)
console.log('PASS legacy initialization, 90 chapter choices, costs, deadlines, invalid records, three endings and resuming')
