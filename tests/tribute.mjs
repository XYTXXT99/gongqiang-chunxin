import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {tributeResult,taste,styles,preferredStyle}=await mod('tribute')
const {effectsOf}=await mod('traits')
const {favoredArt}=await mod('lantern')
const event={name:'上元节',praise:'朕竟忘了看灯。',miss:'你倒叫灯抢了风头。'}
const h={seed:902,me:0,emperorId:0,rows:[0,1].map(index=>{
  const p={stats:[4,5,6,5,3,3,1,1,1,1],traits:[],hidden:[]}
  return {index,p,e:effectsOf(p)}
})}
function day(level,extra={}){
  return {turn:31,beloved:-1,people:h.rows.map(()=>({
    dead:false,banUntil:0,energy:80,impression:0,affection:100,office:0,honor:15,ready:-1,ledger:[],
    gains:[0,0,0,0,0,0,...Array(4).fill(level-100)],...extra
  }))}
}
const serve=(d,prep=0,style=0,i=0,art=1)=>tributeResult(h,d,i,event,{art,prep},style)
const weak=day(100,{energy:10})
const miss=serve(weak)
assert.equal(miss.tier,0)
assert.equal(weak.people[0].impression,-3)
assert.equal(weak.people[0].affection,93)
assert.equal(weak.people[0].honor,12)
assert.equal(weak.people[1].honor,15)
assert.equal(weak.people[0].ledger[0].why,'上元节献礼')
assert.match(miss.changes,/御前印象 −3/)
const best=day(999,{impression:24,affection:999,honor:35})
const won=serve(best,2)
assert.equal(won.tier,3)
assert.equal(best.people[0].ready,best.turn)
assert.equal(best.people[0].affection,1000)
assert.equal(best.people[0].impression,25)
assert.equal(won.changes,'御前印象 +1　皇帝好感 +1　威望 +1')
const low=day(100,{impression:-24,affection:-99,honor:0,energy:0})
assert.equal(serve(low).changes,'御前印象 −1　皇帝好感 −1　威望 0')
assert.throws(()=>serve(day(500),3))
assert.throws(()=>serve(day(500),1,3))
assert.throws(()=>serve(day(500,{banUntil:32})))
assert.throws(()=>serve(day(500,{dead:true})))
assert.equal(styles.length,3)
let festive=false
for(let k=0;k<6;k++){
  h.emperorId=k
  assert(taste(h).length<=20)
  const art=favoredArt[k],style=preferredStyle(h)
  assert(styles[style])
  for(let i=0;i<2;i++){
    const run=(prep,extra={},which=art)=>serve(day(480,extra),prep,style,i,which)
    const baseline=run(0)
    assert.deepEqual(run(0),baseline)
    assert(run(1).score>baseline.score&&run(2).score>run(1).score)
    assert(run(0,{energy:10}).score<baseline.score)
    assert(run(0,{},(art+1)%4).score<baseline.score)
    assert.notEqual(run(0,{affection:850}).line,baseline.line)
    const peak=serve(day(950),2,style,i,art)
    if(peak.line===event.praise)festive=true
    // The same guest receives the same judgement regardless of the player slot.
    h.me=1
    assert.deepEqual(run(0),baseline)
    h.me=0
  }
}
assert(festive)
const a=day(400),b=day(400)
const first=serve(a,1,1,0),second=serve(a,2,2,1)
assert.deepEqual(serve(b,2,2,1),second)
assert.deepEqual(serve(b,1,1,0),first)
assert.deepEqual(a,b)
console.log('PASS tribute grades, limits, preparation, six tastes, reactions and shared settlement')
