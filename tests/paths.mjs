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
const {accept,standingCase}=await mod('rank')
const {newChild}=await mod('heirs')
const {paths,causes}=await mod('mandates')
const others=h.rows.map(a=>a.i).filter(i=>i!==me)
function candidate(k){
  const c=setup(8),d=c.life,p=d.people[me],t=121
  clock(c,t)
  Object.assign(p,{rankTurn:54,honor:need[8],ready:t-1,hold:0,affection:125,elder:20-h.rows[me].initialRegard,resonance:0})
  p.serviceBook.rescue=110
  const v=p.serviceBook.voice,clan=d.court.clans[me]
  clan.merit=clan.heat=30
  d.beloved=-1
  for(const j of others){
    d.links[me][j]=d.links[j][me]=0
    d.people[j].past.friend=-1
  }
  // Two credible rivals. No gate is bypassed and no friends by default.
  for(const j of others.slice(0,2)){
    const a=d.people[j]
    a.office=7;a.honor=4;a.affection=1000;a.resonance=16
    a.inquest.clout=54;a.inquest.wins=5
  }
  if(k===0)for(let j=0;j<3;j++){
    const a=newChild(h,{mother:me,born:18+j*32,name:['初儿','安儿','宁儿'][j],boy:!!j})
    a.bonds[me]=80;d.children.push(a)
  }
  if(k===1){p.elder=100-h.rows[me].initialRegard;v.visits=12}
  if(k===2){p.affection=1000;p.nights=20;p.resonance=16;d.beloved=me}
  if(k===3){p.inquest.clout=62;p.inquest.wins=4}
  if(k===4)p.serviceBook.jobs=Array.from({length:6},(_,j)=>[t-18+3*j,j%4,2])
  if(k===5)for(const j of others.slice(0,4)){
    d.links[me][j]=d.links[j][me]=80
    Object.assign(d.people[j].past,{friend:me,faith:9})
  }
  if(k===6)Object.assign(clan,{merit:100,heat:0})
  if(k===7)v.omens=t-10
  return c
}
// These are boundary fixtures, not an estimate of user win rates.
for(let k=0;k<paths.length;k++){
  let wins=0,miss=0
  const opening=candidate(k)
  for(let n=0;n<150&&!(wins&&miss);n++){
    const c=structuredClone(opening),world={...household(c),seed:n},d=c.life
    if(n%2)for(const j of others.slice(0,2))Object.assign(d.people[j],{affection:450,resonance:4,inquest:{...d.people[j].inquest,clout:16,wins:1}})
    if(k!==5)assert.ok(d.links[me].every((v,i)=>i===me||v===0))
    reviewRanks(world,d)
    if(d.writs[0]?.kind==='ask')accept(world,d,'queenReply',n%3)
    if(d.people[me].office===9){
      assert.ok(d.writs.some(x=>x.text.includes(causes[k])),paths[k])
      wins++
    }else miss++
  }
  assert.ok(wins&&miss,paths[k]+' needs both outcomes')
  console.log(paths[k],'can succeed and can fail')
}
{
  const c=setup(4),p=c.life.people[me]
  clock(c,40);const before=p.energy,ap=c.life.ap
  act(c,'rankPlea',2)
  assert.equal(c.life.ap,ap-1)
  assert.equal(c.life.people[me].energy,before-9)
  const b=reload(c)
  assert.throws(()=>act(b,'rankPlea',2),/回音/)
  const results=[c,b].map(x=>{
    clock(x,41);review(x)
    assert.equal(x.life.people[me].serviceBook.voice.pending,true)
    clock(x,42);review(x)
    const a=x.life.people[me],v=a.serviceBook.voice
    assert.equal(v.pending,false)
    assert.equal(standingCase(household(x),x.life).offers[2].why,'本季已呈荐帖')
    return [a.honor,v.route,v.grace]
  })
  assert.deepEqual(...results)
}
{
  const c=setup(9),d=c.life,p=d.people[me]
  p.quarters=[halls.length,0,false];p.silver=500
  const titles=new Set()
  for(let m=0;m<20;m++){
    clock(c,Math.max(0,m*9-6))
    titles.add(sealCase(h,d,h.rows[me]).title)
  }
  assert.equal(titles.size,20)
  clock(c,37);task(h,d,h.rows[me],4)
  clock(c,40);review(c)
  assert.equal(p.serviceBook.voice.debts.length,1)
  lower(h,d,me,1,'试降')
  clock(c,57);review(c)
  assert.equal(p.serviceBook.voice.debts.length,1)
  clock(c,58);review(c)
  assert.equal(p.serviceBook.voice.debts.length,0)
  assert.equal(d.log.filter(m=>m.text.includes('旧政 · ')).length,1)
  clock(c,59);review(c)
  assert.equal(d.log.filter(m=>m.text.includes('旧政 · ')).length,1)
}
{
  const c=setup(3),d=c.life
  clock(c,38)
  const child=newChild(h,{mother:others[0],born:25,boy:true,name:'安儿'})
  child.offer=36;d.children.push(child)
  act(c,'heirOpen')
  const before=JSON.stringify(c.life)
  assert.match(act(c,'heirSeason').message,/托养/)
  assert.equal(JSON.stringify(c.life),before)
}
console.log('Petition restore and cooldown, seal rotation, delayed decision after loss, foster pause passed.')
{
  const {waitingList,favors}=await mod('rank')
  const {rankBook}=await mod('rank-view')
  const c=setup(5);let d=c.life,p=d.people[me]
  Object.assign(p,{honor:need[5],ready:355})
  p.serviceBook.acting=5
  for(const j of others.slice(0,4))Object.assign(d.people[j],{office:6,quarters:[h.order[j],0,true],rankTurn:418})
  const peer=others[4]
  d.links[me][peer]=d.links[peer][me]=60
  clock(c,431)
  assert.equal(favors(h,d,h.rows[me]).length,0)
  clock(c,434)
  const head=d.family[me].father
  d.court.clans[head].heat=60
  assert.match(waitingList(h,d),/任期尚短/)
  assert.match(rankBook(h,d),/rankShare/)
  assert.match(act(c,'rankShare',1).message,/协理/)
  d=c.life;p=d.people[me]
  assert.equal(p.honor,66)
  assert.equal(p.ready,-1)
  assert.equal(p.serviceBook.acting,1)
  assert.equal(d.court.clans[head].heat,45)
  assert.equal(reload(c).life.people[me].serviceBook.voice.turned,434)
  p.serviceBook.acting=6
  prestige(d,me,100,'勤勉')
  assert.throws(()=>act(c,'rankShare',2),/不能转恩/)
  clock(c,470)
  const award=d.people[peer].honor
  act(c,'rankShare',2)
  d=c.life;p=d.people[me]
  assert.equal(d.people[peer].honor,award+36)
  const k=newChild(h,{mother:me,born:493,boy:false,name:'昭儿'})
  d.children.push(k)
  clock(c,506);p.serviceBook.acting=4;prestige(d,me,96,'勤勉')
  const heart=k.bonds[me]
  act(c,'rankShare',0)
  assert.equal(c.life.children.at(-1).bonds[me],heart+12)
}
console.log('Public waiting notice, voluntary transfer, household, old friend, child, cooldown passed.')
