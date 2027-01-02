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
const {record}=await mod('records')
const {beginNight,continueNight,restoreNight,questionOf,nightReply}=await mod('lantern')
const {afterhours}=await mod('lantern-lines')
const h=household(base),i=h.me
act(base,'retinuePick',0)
act(base,'retinueHear')
act(base,'retinueOpen')
const startSeed=seed
function scenario(rank,rivals,why){
  const d=structuredClone(base.life),p=d.people[i]
  d.ap=0
  d.people.forEach(q=>{
    if(q===p)return
    if(rivals.length)q.office=rivals.pop()
    else q.dead=true
    q.banUntil=3
  })
  d.schemeMonth.minor=d.schemeMonth.minorCap
  p.office=rank
  p.affection=30
  if(why)p.ledger=[{turn:d.turn,why,delta:1}]
  return d
}
const scenes={
  backRow:()=>scenario(2,[3,6,7]),
  between:()=>scenario(4,[1,3,6]),
  teaLid:()=>scenario(7,[1,3,6]),
  hairpins:()=>scenario(9,[1,3,6]),
  newTitle:()=>scenario(3,[1,4,6],'晋封所用'),
  oldTitle:()=>scenario(5,[1,4,6],'降位后重定'),
  sameStep:()=>scenario(1,[1,1,1]),
  oneLamp:()=>scenario(2,[]),
  shortTable:()=>scenario(1,[3,6])
}
const find=(d,key)=>{
  for(let k=0;k<200;k++){
    h.seed=k
    d.night=null
    beginNight(h,d,()=>{})
    if(d.night.topic===key)return
  }
  assert.fail(key)
}
for(const [key,scene] of Object.entries(scenes)){
  const d=scene()
  find(d,key)
  const q=afterhours[key]
  assert.equal(questionOf(h,d),q)
  assert.equal(new Set(q.options.map(o=>o.style)).size,3)
  const check=x=>assert.deepEqual(restoreNight(x,JSON.parse(JSON.stringify(x.night)),i),x.night)
  check(d)
  continueNight(h,d,'welcome',0,record)
  check(d)
  const prior=structuredClone(d)
  delete prior.night.topic
  check(prior)
  assert.notEqual(questionOf(h,prior),q)
  const outcomes=new Set()
  for(let j=0;j<3;j++){
    const x=structuredClone(d)
    continueNight(h,x,'talkNight',j,record)
    check(x)
    assert.equal(new Set([0,1,2].map(n=>nightReply(h,x,n))).size,3)
    const answer=nightReply(h,x)
    continueNight(h,x,'showArt',4,record)
    check(x)
    outcomes.add(x.night.heartDelta)
    assert.equal(questionOf(h,x),q)
    assert(x.log[0].text.includes(answer))
    const next=scene()
    next.log=x.log
    beginNight(h,next,()=>{})
    assert.notEqual(next.night.topic,key)
  }
  assert(outcomes.size>=2,key)
  const pregnant=scene()
  pregnant.people[i].confirmed=0
  beginNight(h,pregnant,()=>{})
  assert(!pregnant.night.topic)
}
assert.equal(seed,startSeed)
console.log('PASS nine contextual evening conversations, rank and household conditions, 27 choices, replies, save stages, cooldown and unchanged RNG')
