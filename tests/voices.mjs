import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,restoreGame}=await mod('life')
const {answer,request,yearMorning,yearSummary,restorePast,sharedLetter}=await mod('years')
const {threads,motives,followups}=await mod('late-letters')
const {lifeMorning,lifeRetrospect,confidences}=await mod('lives')
const {newChild,npcParent}=await mod('heirs')
const {initialMonth}=await mod('intrigue')
const {record}=await mod('records')
let seed=9376
const roll=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
Math.random=roll
const c=fresh()
allocate(c)
c.stage='done';c.selection=startSelection(c)
c.selection.king.id=0;c.selection.gate=null
for(let j=0;j<5;j++)c.selection=advance(c,1)
c.life=begin(c);housed(c)
const h=household(c),me=h.me,peer=me?0:1,r=h.rows[peer]
const freshLife=()=>structuredClone(c.life)
const tick=(d,t)=>{
  d.turn=t
  d.schemeMonth=initialMonth(h,t)
  d.festival.entries=d.festival.entries.filter(e=>e.turn>t)
}
const reload=d=>restoreGame(JSON.parse(JSON.stringify({...c,life:d}))).life
const friend=d=>{
  d.people[peer].acquainted=true
  d.links[me][peer]=d.links[peer][me]=42
}
const children=freshLife()
tick(children,28)
friend(children)
children.children=[newChild(h,{mother:peer,born:27,boy:false,name:'小雨'}),newChild(h,{mother:peer,born:28,boy:true,name:'青松'})]
children.children[0].bonds[peer]=100
children.children[1].bonds[peer]=32
const goal={kind:'child',peer:-1,start:32,since:28,until:64}
children.people[peer].past.aim={...goal}
const old=reload(children)
assert.equal(old.people[peer].past.aim.child,undefined)
lifeMorning(h,old,r)
assert.equal(old.people[peer].past.aim.child,1)
assert.match(confidences(h,old,r)[0],/青松/)
assert.deepEqual(reload(old).people[peer].past,old.people[peer].past)
const wrong=structuredClone(old)
wrong.people[peer].past.aim.child=2
assert.throws(()=>reload(wrong))
const turned=structuredClone(old)
turned.turn=64
turned.children[0].destiny='已成年'
lifeMorning(h,turned,r)
assert.deepEqual(turned.people[peer].past.chapters[0],[64,'child',-1,0,1])
const moved=structuredClone(old)
moved.children[1].guardian=me
lifeMorning(h,moved,r)
assert.equal(moved.people[peer].past.chapters[0][3],0)
const paid=structuredClone(old)
const original=paid.people[peer].energy
const turnRolls=[0,.25,.52,.52]
Math.random=()=>turnRolls.shift()??0
assert.ok(npcParent(h,paid,r,record))
Math.random=roll
assert.equal(paid.children[1].visits[peer],28)
assert.equal(paid.children[0].visits[peer],-1)
assert.equal(original-paid.people[peer].energy,4)
paid.turn=29
lifeMorning(h,paid,r)
lifeMorning(h,paid,r)
assert.equal(paid.people[peer].past.aim.visits,1)
paid.children[1].bonds[peer]=45
paid.turn=64
lifeMorning(h,paid,r)
assert.equal(paid.people[peer].past.chapters[0][3],1)
assert(paid.court.deeds[peer].some(e=>e.text.includes('青松')))
for(const n of [0,2,3]){
  const d=structuredClone(old)
  d.children[1].bonds[peer]=100
  d.people[peer].past.aim.start=100
  for(let t=0;t<n;t++){
    d.turn=29+t*3
    d.children[1].visits[peer]=d.turn
    lifeMorning(h,d,r)
  }
  d.turn=64
  lifeMorning(h,d,r)
  assert.equal(d.people[peer].past.chapters[0][3],Number(n>=3))
}
console.log('PASS a single child across migration, transfer, dated care, close bonds and adulthood')
const later=freshLife()
friend(later)
later.people[peer].past.origins=[[2,'friend',me,1]]
later.people[peer].silver=50
later.people[me].alertAt=200
later.turn=200
const money=later.people[me].silver
lifeMorning(h,later,r)
lifeMorning(h,later,r)
assert.equal(later.people[peer].silver,45)
assert.equal(later.people[me].silver,money+5)
const memory=restorePast(later.people[peer].past,peer,h.rows.length,later.turn)
assert.equal(memory.returned,200)
const stranger=structuredClone(later)
stranger.people[peer].acquainted=false
assert.deepEqual(confidences(h,stranger,r),[])
console.log('PASS private memory, one-time delayed aid after four years, no player expenditure')
assert.equal(threads.length,132)
assert.equal(motives.length,threads.length)
assert.equal(followups.length,52)
for(const [id,n,delay,item] of followups){
  assert(id>=0&&id<threads.indexOf(item))
  assert(n===1||n===0)
  assert(delay>=1)
  assert.equal(item.length,6)
}
assert(motives.every(a=>/^[0-4]{2}$/.test(a)&&a[0]!==a[1]))
const play=(id,want,n)=>{
  const d=freshLife()
  friend(d)
  const p=d.people[me]
  p.silver=100
  p.past.letter={peer,id,choice:-1,due:9,want,fee:17}
  const q=request(h,d)
  assert(q.hint)
  const once=reload(d)
  assert.deepEqual(request(h,once),q)
  answer(h,d,me,n)
  tick(d,p.past.letter.due)
  yearMorning(h,d)
  assert.equal(p.silver,n===0?83:100)
  const receipt=p.past.papers[0]
  assert.deepEqual(receipt,[d.turn,peer,id,n,n===0?17:0,want===n?2:3])
  const post=reload(d)
  assert.deepEqual(post.people[me].past.papers,p.past.papers)
  yearMorning(h,post)
  assert.equal(post.people[me].past.papers.length,1)
  const memo=lifeRetrospect(h,d)
  assert.ok(memo.includes(q.title)&&memo.includes(threads[id][2+n]))
  assert.equal(memo.includes('支银17两'),n===0)
  assert.equal(sharedLetter(h,d,peer).includes('支银17两'),n===0)
  assert.ok(!memo.includes('她曾托你办的事，你没有失信。'))
  d.turn=30
  assert(yearSummary(h,d).includes(q.title))
  return d.links[peer][me]
}
assert(play(3,0,0)>play(3,0,1))
assert(play(3,1,1)>play(3,1,0))
const legacy=freshLife()
friend(legacy)
legacy.people[me].past.letter={id:3,peer,choice:0,due:3}
const cost=legacy.people[me].silver
const oldLetter=reload(legacy)
oldLetter.turn=3
yearMorning(h,oldLetter)
assert.equal(oldLetter.people[me].silver,cost)
assert.equal(oldLetter.people[me].past.papers[0][4],-1)
assert.ok(!lifeRetrospect(h,oldLetter).includes('支银'))
console.log('PASS both answers can be preferred, stable terms and exact cost, no extra payment on 0.18 saves')
const circle=freshLife()
friend(circle)
for(const a of h.rows)if(a.i!==me&&a.i!==peer)circle.people[a.i].dead=true
circle.people[me].past.read=[17,51]
circle.people[me].past.papers=[[300,peer,51,1,0,1],[4,peer,17,1,0,2]]
circle.people[peer].past.friend=me
circle.people[peer].past.faith=8
circle.people[peer].past.debts=[[me,8,51,1,300]]
const choose=(base,year)=>{
  const d=structuredClone(base)
  for(d.turn=year*36;d.turn<(year+1)*36;d.turn++){
    yearMorning(h,d)
    if(request(h,d))return request(h,d).title
  }
}
assert.notEqual(choose(circle,9),'归乡账')
assert.equal(choose(circle,11),'归乡账')
circle.people[me].past.papers[1][5]=0
assert.notEqual(choose(circle,11),'归乡账')
console.log('PASS the ten-year sequel remembers the right person, topic, answer, deadline and actual fulfilment')
