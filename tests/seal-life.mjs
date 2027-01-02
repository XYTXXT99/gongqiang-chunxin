import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,halls,ranks}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {need,prestige,holders,constraint,lower,reviewRanks,task,sealCase,commission,serviceHint}=await mod('rank')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done';base.selection=startSelection(base)
base.selection.king.id=0;base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base);housed(base)
const h=household(base),me=h.me
assert(h.rows.length>=9&&h.rows[me].level>0)
function clock(c,t){
  c.life.turn=t
  c.life.schemeMonth=initialMonth(h,t)
}
function setup(level){
  const c=reload(base)
  clock(c,37)
  c.life.people.forEach((p,i)=>{
    const office=i===me?level:1
    Object.assign(p,{office,quarters:[h.order[i],office<3?1:0,office>=5],honor:0,ready:-1,
      affection:700,elder:70-h.rows[i].initialRegard})
  })
  return c
}
const review=c=>reviewRanks(household(c),c.life)
const {rankBook,rankScene}=await mod('rank-view')
const {audienceReply,coronation,courtOptions,turnFavor,taskBlock,waitingList}=await mod('rank')
const {beginNight}=await mod('lantern')
const {mandate}=await mod('seal')
const j=h.rows.find(a=>a.i!==me).i
const person=c=>c.life.people[me]
const queen=(c,i=me)=>Object.assign(c.life.people[i],{
  office:9,quarters:[halls.length,0,false],silver:150,affection:45,elder:-h.rows[i].initialRegard,honor:70
})

// Exact 0.18 review fixture. Keep the last draw of each matter until all 20 appear. Then
// change only the method or the date; this is not an ordinary play win rate.
const seen=new Map()
for(let seed=0;seed<100&&seen.size<20;seed++){
  const world={...h,seed}
  const c=setup(9),d=c.life,p=queen(c),w=d.people[j]
  p.silver=60
  p.serviceBook.voice.trust=-5
  Object.assign(w,{office:7,quarters:[h.order[j],0,true],affection:1000,resonance:18})
  w.inquest.clout=61;w.inquest.wins=6
  clock(c,156)
  reviewRanks(world,d)
  assert.equal(p.serviceBook.notice,156)
  const offer=sealCase(world,d,h.rows[me])
  const wins=[0,0,0,0,0,0]
  seen.set(offer.title,wins)
  assert.equal(mandate(world,156,offer.id)[1],offer.reason)
  for(const [index,n] of [-1,4,5,6,4,4].entries()){
    const x=structuredClone(c),a=person(x)
    if(index>=4)clock(x,index===4?162:163)
    const shown=rankBook(world,x.life)
    assert.ok(shown.includes(offer.reason))
    if(index===4)assert.match(shown,/最后机会/)
    if(index===5)assert.match(shown,/来不及/)
    if(n>=0)task(world,x.life,h.rows[me],n)
    if(n===4)assert.equal(a.silver,60-offer.cost)
    if(index<4){clock(x,159);reviewRanks(world,x.life)}
    clock(x,165);reviewRanks(world,x.life)
    if(a.office===9)wins[index]++
    if(index===5)assert.ok(x.life.log.some(e=>e.text.includes('移交内务府')))
  }
}
assert.equal(seen.size,20)
const wins=[...seen.values()].reduce((a,b)=>a.map((v,k)=>v+b[k]))
for(const count of wins.slice(1,4))assert.ok(count>0&&count<20)
assert.equal(wins[1],wins[4])
assert.equal(wins[5],0)
console.log('Twenty subjects ignoring, paying, delegating, saving, 3 turns or 2 turns left',wins)

// Existing in-flight private payment remains charged exactly once and
// receives its promised first return according to the original rule.
{
  const c=setup(9),d=c.life,p=queen(c)
  clock(c,156)
  Object.assign(p.serviceBook,{petition:156,ruling:{id:10,n:0,j},notice:156})
  for(const a of d.people)
    for(const k of ['retired','loss','from','decided','branch','target','result','backed','streak','challenged','coin','appointment','reply'])
      delete a.serviceBook.voice[k]
  const restored=reload(c)
  assert.equal(person(restored).serviceBook.voice.retired,-1)
  assert.equal(person(restored).serviceBook.ruling.priority,undefined)
  clock(restored,159);review(restored)
  assert.equal(person(restored).serviceBook.rescue,159)
  assert.equal(person(restored).silver,150)
  assert.deepEqual(reload(restored).life.people[me].serviceBook,person(restored).serviceBook)
  const broken=structuredClone(c)
  person(broken).serviceBook.ruling.priority=5
  assert.throws(()=>reload(broken))
}

// One response per lost office. A prior peak alone does not invent a
// retroactive invitation. Three turns later the act is part of her history.
for(const n of [3,4,5]){
  const c=setup(6),p=person(c)
  p.silver=150
  assert.equal(courtOptions(h,c.life,h.rows[me]).length,0)
  lower(h,c.life,me,1,'试降')
  act(c,'rankAccept')
  assert.match(rankBook(h,c.life),/旧部候问/)
  const ap=c.life.ap
  act(c,'rankShare',n)
  assert.equal(c.life.ap,ap-1)
  const saved=reload(c),voice=person(saved).serviceBook.voice
  assert.equal(voice.branch,n)
  assert.equal(voice.result,-1)
  assert.equal(voice.from,6)
  assert.equal(person(saved).silver,n===5?132:150)
  assert.throws(()=>turnFavor(h,saved.life,h.rows[me],n))
  clock(saved,39);review(saved)
  assert.equal(voice.result,-1)
  clock(saved,40);review(saved)
  assert.ok([0,1].includes(voice.result))
  assert.deepEqual(person(reload(saved)).serviceBook.voice,voice)
}

// An incumbent is challenged by name. If she leaves before the hearing,
// the interaction does not benefit or punish a replacement.
for(const n of [6,7]){
  const c=setup(8),d=c.life,p=person(c)
  queen(c,j)
  clock(c,115)
  prestige(d,me,999,'实绩')
  assert.ok(waitingList(h,d).includes(h.rows[j].name))
  assert.equal(courtOptions(h,d,h.rows[me]).length,2)
  act(c,'rankShare',n)
  const saved=reload(c),voice=person(saved).serviceBook.voice
  assert.equal(voice.target,j)
  assert.equal(courtOptions(h,saved.life,h.rows[me]).length,0)
  lower(h,saved.life,j,1,'旧事问责')
  clock(saved,120);review(saved)
  assert.equal(voice.result,0)
}

// A successful request produces a warning, never an instantaneous ouster.
{
  const c=setup(8),d=c.life,p=person(c),incumbent=queen(c,j)
  clock(c,115)
  Object.assign(p,{affection:1000,resonance:18,nights:18})
  Object.assign(p.inquest,{clout:62,wins:6})
  prestige(d,me,999,'实绩')
  turnFavor(h,d,h.rows[me],6)
  clock(c,120);review(c)
  assert.equal(p.serviceBook.voice.result,1)
  assert.equal(incumbent.serviceBook.notice,120)
  assert.equal(incumbent.office,9)
  assert.equal(holders(d,9),1)
  assert.equal(person(reload(c)).serviceBook.voice.target,j)
}

// Senior NPCs relinquish the seal, but stay alive with their former
// household ties. They cannot immediately regain the seat or join a night.
{
  const c=setup(4),d=c.life,p=queen(c,j)
  clock(c,2883);review(c)
  assert.equal(p.serviceBook.voice.retired,2883)
  assert.equal(p.office,5)
  assert.equal(holders(d,9),0)
  assert.ok(!p.dead)
  assert.ok(taskBlock(d,j))
  assert.ok(rankScene(c,h,{stamp:'晚春',season:'spring'}).html.includes('荣养'))
  const s=reload(c)
  assert.equal(s.life.people[j].serviceBook.voice.retired,2883)
  prestige(s.life,j,999,'礼遇')
  clock(s,2884);review(s)
  assert.equal(s.life.people[j].office,5)
  s.life.ap=0
  for(const [i,a] of s.life.people.entries())if(i!==j)a.banUntil=3000
  beginNight(h,s.life,()=>{})
  assert.equal(s.life.night.target,-1)
  const mine=setup(9)
  queen(mine)
  clock(mine,2883);review(mine)
  assert.equal(person(mine).serviceBook.voice.retired,-1)
  assert.equal(person(mine).office,9)
}
{
  const c=setup(8)
  clock(c,140)
  const replies=new Set()
  for(let seed=0;seed<80;seed++){
    const world={...h,seed},q=coronation(world,c.life,h.rows[j])
    const n=audienceReply(world,c.life,h.rows[j],q)
    assert.equal(audienceReply(world,reload(c).life,h.rows[j],q),n)
    replies.add(n)
  }
  assert.equal(replies.size,3)
}
console.log('PASS costs, deadlines, 0.18 migration, former office, hearing and retirement')

// Commissioning an NPC is not authority to make the player's decision.
// Refusal and silence both preserve trust and produce no future personal debt.
{
  const {officeRequest}=await mod('rank')
  const c=setup(4),d=c.life
  queen(c,j)
  for(let seed=0;seed<10000;seed++){
    const world={...h,seed}
    if(sealCase(world,d,h.rows[j]).j!==me)continue
    task(world,d,h.rows[j],5)
    break
  }
  assert.equal(officeRequest(h,d).issuer,h.rows[j].name)
  assert.match(rankBook(h,d),/托付待答/)
  for(const n of [8,9,0]){
    let x=housed(reload(c))
    if(n){
      const ap=x.life.ap,energy=person(x).energy
      act(x,'rankShare',n)
      assert.equal(x.life.ap,ap-1)
      assert.equal(person(x).energy,n===8?energy-8:energy)
      x=reload(x)
      assert.equal(officeRequest(h,x.life),null)
      assert.throws(()=>turnFavor(h,x.life,h.rows[me],n))
    }
    const before=x.life.links[me][j]
    clock(x,40);review(x)
    const v=x.life.people[j].serviceBook.voice
    assert.equal(officeRequest(h,x.life),null)
    if(n===8){
      assert.notEqual(x.life.links[me][j],before)
    }else{
      assert.equal(x.life.links[me][j],before)
      assert.equal(v.debts[0][2],-1)
    }
    clock(x,58);review(x)
    if(n!==8)assert.equal(x.life.links[me][j],before)
    assert.ok(x.life.log.every(e=>!e.text.includes('你自称一手经办')))
    assert.equal(reload(x).life.people[j].serviceBook.voice.debts.length,0)
  }
}
console.log('PASS explicit delegation consent, refusal, expiration and follow-up')
