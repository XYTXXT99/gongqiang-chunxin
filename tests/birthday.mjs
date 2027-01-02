import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,act,restoreGame}=await mod('life')
const {birthdayOf,birthdayLabel,birthdayList,birthdayCards,birthdayAct,birthdayEnd,birthdayMorning,
  hasBirthday,birthdayHint,restoreBirthdays,startBirthdays}=await mod('birthday')

let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const c=fresh()
allocate(c)
c.birthday=6
c.stage='done'
c.selection=startSelection(c)
c.selection.king.id=0
c.selection.gate=null
for(let n=0;n<5;n++)c.selection=advance(c,1)
c.life=begin(c)
housed(c)
const h=household(c),me=h.me
const [a,b,f]=h.rows.map(r=>r.i).filter(i=>i!==me)
const move=(d,i,n)=>{d.links[me][i]=d.links[i][me]=n}
const today=(d,i=me)=>birthdayCards(h,d).find(x=>x.i===i)
const answer=(d,i,k)=>birthdayAct(h,d,'birthdayRespond',(i+2)*10+k)
const when=i=>(birthdayOf(h,c.life,i)+30)%36
function day(i=me){
  const d=structuredClone(c.life)
  d.turn=when(i)
  for(const row of d.links)row.fill(0)
  d.people[me].silver=50
  startBirthdays(h,d)
  return d
}
const load=c=>restoreGame(JSON.parse(JSON.stringify(c)))
assert.equal(birthdayLabel(0),'正月上旬')
assert.equal(birthdayLabel(35),'十二月下旬')
assert.equal(birthdayOf(h,c.life,me),6)
assert.equal(when(-2),(c.royalBirthday+30)%36)
assert.equal(birthdayList(h,c.life).length,h.rows.length+2)
assert.equal(birthdayList(h,c.life)[0].wait,0)
assert(!birthdayList(h,c.life).some(x=>x.wait<0||x.wait>=36))
const d=day()
move(d,a,50)
move(d,b,15)
d.family=d.people.map((_,i)=>({father:i,root:i,branch:-1}))
d.family[b]={...d.family[me]}
assert(hasBirthday(d))
assert.match(birthdayHint(h,d),/你的生辰/)
assert.throws(()=>birthdayAct(h,d,'birthdayInvite',f))
for(const i of [a,b])birthdayAct(h,d,'birthdayInvite',i)
assert.equal(today(d).guests.filter(g=>g.selected).length,2)
d.people[b].banUntil=1
assert.equal(today(d).guests.length,1)
const money=d.people[me].silver,cost=today(d).choices[1].cost
assert(!answer(d,me,1).paid)
assert.equal(d.people[me].silver,money-cost)
assert.equal(d.links[me][a],54)
assert.equal(d.links[me][b],15)
assert.equal(d.links[a][me],54)
assert.match(today(d).result,/应邀/)
assert.throws(()=>answer(d,me,0))
assert.throws(()=>birthdayAct(h,d,'birthdayInvite',a))
assert.equal(d.birthdays.history.length,1)
const old=structuredClone(d)
restoreBirthdays(h,d,{...old,v:12})
assert.deepEqual(d.birthdays,old.birthdays)
old.birthdays.events.push(old.birthdays.events[0])
assert.throws(()=>restoreBirthdays(h,d,{...old,v:12}))
restoreBirthdays(h,d,{v:11})
assert.equal(today(d).result,'')
assert.equal(d.birthdays.history.length,0)

const x=day(a)
move(x,a,90)
startBirthdays(h,x)
assert(today(x,a).invited)
assert.equal(today(x,a).guests.length,0)
x.people[me].silver=0
assert(today(x,a).choices[1].block)
assert.throws(()=>answer(x,a,1))
x.people[me].silver=10
answer(x,a,1)
assert.equal(x.links[me][a],97)
assert(x.people[a].acquainted)
assert.equal(x.people[me].silver,6)
const y=day(a)
assert(!today(y,a).invited)
answer(y,a,0)
assert.equal(y.links[me][a],1)
const z=day(a)
z.people[a].office=9
assert(today(z,a).fixed)
z.people[a].office=4
assert(!today(z,a).fixed)
z.people[a].dead=true
assert(!today(z,a))
assert.throws(()=>answer(z,a,1))
console.log('PASS birthday roster, hosting, invitations, relatives, gifts, changing ranks and restrictions')

for(const i of [-2,-1,a]){
  const d=day(i)
  if(i===a)d.people[a].office=9
  const card=today(d,i)
  assert(card.fixed)
  const skip=structuredClone(d)
  skip.people[me].banUntil=skip.turn+1
  assert.throws(()=>answer(skip,i,1))
  assert.equal(today(skip,i).choices.length,0)
  birthdayEnd(h,skip)
  assert(skip.birthdays.history.some(x=>x.text.includes(card.title)))
  const n=skip.birthdays.history.length
  birthdayEnd(h,skip)
  assert.equal(skip.birthdays.history.length,n)
  assert.equal(skip.people[me].silver,50)
  const before=[d.people[me].affection,d.people[me].elder,d.links[me][a]]
  answer(d,i,1)
  const after=[d.people[me].affection,d.people[me].elder,d.links[me][a]]
  assert(after[[-2,-1,a].indexOf(i)]>before[[-2,-1,a].indexOf(i)])
  d.turn+=36
  birthdayMorning(h,d)
  assert.equal(today(d,i).result,'')
  assert.equal(d.birthdays.history.length,1)
}
const locked=day()
locked.staff.homes[me].cold=locked.people[me].banUntil=1
assert.match(today(locked).title,/长门/)
assert.equal(today(locked).guests.length,0)
answer(locked,me,0)
const queen=day()
queen.people[me].office=9
assert(today(queen).fixed)
assert(today(queen).choices.every(o=>!/静过/.test(o.label)))
answer(queen,me,0)
assert.match(today(queen).result,/寿桃/)

// Two concurrent celebrations must remain independently addressable.
const shared={...h,rows:h.rows.map(r=>r.i===me?{...r,p:{...r.p,birthday:c.royalBirthday}}:r)}
const same=day(-2)
startBirthdays(shared,same)
for(const i of [me,-2])birthdayAct(shared,same,'birthdayRespond',(i+2)*10)
assert.equal(same.birthdays.history.length,2)
console.log('PASS court rites, automatic settlement, cold palace and simultaneous birthdays')

// Actual entry actions, save and reload around pending invitations.
move(c.life,a,80)
act(c,'birthdayInvite',a)
const back=load(c)
assert(today(back.life).guests.find(g=>g.i===a).selected)
const ap=back.life.ap
act(back,'birthdayRespond',today(back.life).choices[1].n)
assert.equal(back.life.ap,ap)
assert.deepEqual(load(back).life.birthdays,back.life.birthdays)
assert.throws(()=>act(back,'birthdayRespond',(me+2)*10))
console.log('PASS birthday desk actions, migration, duplicate rejection and reload')

const automatic=day(-2)
automatic.people[me].silver=0
for(const p of automatic.people)p.affection=0
birthdayEnd(h,automatic)
assert.equal(automatic.people[me].affection,0)
assert(automatic.people[a].affection>0)
const afterRites=structuredClone(automatic.people)
birthdayEnd(h,automatic)
assert.deepEqual(automatic.people,afterRites)
const legacyDay=day()
legacyDay.pickBirthday=true
birthdayEnd(h,legacyDay)
assert(!legacyDay.pickBirthday)
const gathering=day(a)
gathering.people[a].silver=100
gathering.links[a][b]=gathering.links[b][a]=90
startBirthdays(h,gathering)
birthdayEnd(h,gathering)
assert(gathering.links[b][a]>90)
assert.equal(gathering.links[b][a],gathering.links[a][b])
assert(gathering.people[a].silver<100)
assert.equal(gathering.people[me].silver,50)
const family=day()
family.children.push({mother:me,guardian:me,born:family.turn-18*36,name:'云安'})
assert.match(today(family).scene,/云安早早递来贺帖/)
family.weddings[0]={turn:family.turn,children:[{name:'兰兰',born:family.turn}]}
assert.match(today(family).scene,/兰兰踩上去的/)
family.weddings[0].children[0].born-=8*36
assert.match(today(family).scene,/兰兰也随云安递了贺帖/)
console.log('PASS NPC family gifts, independent birthday budgets, anniversaries and children’s greetings')
