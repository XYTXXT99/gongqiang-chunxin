import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
base.royalBirthday=9 // April feast so the newly chosen maid has an announcement.
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
const {coldStory,nextTale}=await mod('retinue')
const {storyFor,readThread,afterTale}=await mod('maid-tales')
const {workAtHome}=await mod('maid')
const h=household(base),i=h.me
const crew=c=>c.life.staff.homes[i].crew
act(base,'retinuePick',0)
act(base,'retinueHear')
act(base,'retinueOpen')
const stories=new Set(),prng=seed
for(let temper=0;temper<6;temper++)for(let pick=0;pick<2;pick++){
  const c=structuredClone(base),d=c.life,m=crew(c)[0]
  m.temper=temper
  m.loyalty=pick===0?26:68
  const run=(bond,k,stage,extra)=>{
    d.turn++
    m.bond=bond
    assert(nextTale(m))
    workAtHome(h,d,'retinueTab',k)
    workAtHome(h,d,'retinueListen')
    const q=storyFor(m,k)
    assert.equal(q.extra,extra)
    if(extra===0)stories.add(q.line)
    const before=JSON.stringify(m)
    assert.deepEqual(storyFor(m,k),q)
    workAtHome(h,d,'retinueBack')
    assert.equal(JSON.stringify(m),before)
    workAtHome(h,d,'retinueListen')
    const text=workAtHome(h,d,'retinueAnswer',pick)
    assert.ok(text.includes(q.options[pick][0]))
    assert.equal(m.tale,stage)
    assert.deepEqual(readThread(m,assert.fail).thread,m.thread)
    assert.doesNotMatch(q.line+text,/undefined|NaN/)
    assert.throws(()=>workAtHome(h,d,'retinueWork',0))
  }
  run(20,0,1,-1)
  run(32,0,1,0)
  run(45,0,2,-1)
  const b=crew(c)
  ;[b[0],b[1]]=[b[1],b[0]]
  assert.match(storyFor(m,1).line,/从前做贴身/)
  run(60,1,2,1)
  run(72,1,3,-1)
  run(100,1,4,-1)
  assert.match(coldStory(m,2).words,pick?/自己挑/:/红线/)
  run(100,1,4,2)
  assert(!nextTale(m))
  assert.deepEqual(m.thread.answers,[pick,pick,2+pick,2+pick])
  assert.deepEqual(m.thread.steps,[pick,pick,pick])
  assert(afterTale(m))
}
assert.equal(stories.size,12)
assert.equal(seed,prng)
console.log('PASS 6 temperaments, both answers, 4 original stages and 3 side stories, transfer, no extra random draws')
for(let n=0;n<4;n++){
  let c=structuredClone(base)
  const m=crew(c)[0]
  m.bond=100;m.tale=n
  act(c,'retinueListen')
  c=reload(c)
  assert(c.life.staff.talking)
  assert.equal(crew(c)[0].thread,undefined)
  act(c,'retinueAnswer',1)
  const t=crew(reload(c))[0].thread
  assert.deepEqual(t.answers,[...Array(n).fill(-1),1])
  assert.equal(crew(c)[0].tale,n+1)
  const bad=structuredClone(c)
  crew(bad)[0].thread.answers[n]=8
  assert.throws(()=>reload(bad))
}
const old=structuredClone(base)
crew(old)[0].tale=4
crew(old)[0].bond=100
assert(!nextTale(crew(reload(old))[0]))
assert.doesNotMatch(coldStory(crew(old)[0],2).words,/红线|许我/)
console.log('PASS loading at each old conversation without inventing past choices, validation, legacy completion')
