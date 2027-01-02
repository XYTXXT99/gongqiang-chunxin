import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {preview,initialMonth,schemeAction}=await mod('intrigue')
const {intrigueView}=await mod('intrigue-view')
const {record}=await mod('records')
const {caseMorning,canPlot,usePlot,memory,remember,inquire,npcInquiry}=await mod('inquest')
let seed=87643
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function rig(xs,fn){
  const saved=Math.random
  try{Math.random=()=>xs.shift()??.999;return fn()}finally{Math.random=saved}
}
function court(){
  for(let loop=0;loop<99;loop++){
    const c=fresh()
    allocate(c)
    c.stage='done'
    c.selection=startSelection(c)
    c.selection.king.id=0;c.selection.gate=null
    for(let j=0;j<5;j++)c.selection=advance(c,1)
    if(c.selection.step!==5||household(c).rows.length<6)continue
    c.life=begin(c)
    return housed(c)
  }
  throw Error('未能生成多人后宫')
}
const base=court(),h=household(base),me=h.me,[peer,other]=h.rows.filter(x=>x.i!==me).map(x=>x.i)
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
const alter=(p)=>[p.silver,p.honor,p.affection,p.impression,p.elder]
{
  const c=reload(base),d=c.life
  for(const p of d.people)delete p.inquest
  assert.equal(reload(c).life.people[me].inquest.files.length,0)
  const blocked={target:peer,kind:'frame',listener:-2,scene:2,drug:0}
  d.people[peer].banUntil=d.turn+3
  assert.match(preview(h,d,blocked).reason,/禁足/)
  d.people[peer].banUntil=0
  d.people[other].banUntil=3
  assert.match(preview(h,d,{...blocked,kind:'slander',listener:other}).reason,/禁足/)
  d.people[other].banUntil=0
  d.staff.homes[other].cold=3
  assert.match(preview(h,d,{...blocked,kind:'divide',listener:other}).reason,/禁足/)
}
console.log('PASS 0.17 old records and confined defendants or listeners')
{
  const c=reload(base)
  act(c,'schemeOpen',peer)
  act(c,'schemeKind',3)
  rig([.999,.999],()=>act(c,'schemeCommit'))
  act(c,'schemeFinish')
  assert.equal(c.life.schemeMonth.major,1)
  assert.equal(canPlot(c.life,me,'minor'),false)
  assert.equal(canPlot(c.life,other,'minor'),true)
  const d=reload(c).life
  d.turn++;caseMorning(h,d,record)
  assert.equal(d.schemeMonth.major,0)
  assert.equal(canPlot(d,me,'major'),false)
  assert.equal(canPlot(d,other,'major'),true)
  usePlot(d,me,'minor')
  assert.throws(()=>usePlot(d,me,'minor'))
  d.turn++
  usePlot(d,me,'minor')
  assert.equal(d.schemeMonth.minor,2)
  assert(canPlot(d,other,'minor'))
  d.turn++;d.schemeMonth=initialMonth(h,d.turn)
  caseMorning(h,d,record)
  assert(canPlot(d,me,'major'))
}
console.log('PASS shared slots returned after an unseen miss, personal spacing and cooldown preserved')
{
  const c=reload(base),target=c.life.people[peer]
  target.silver=3;target.affection=-97;target.honor=2
  const before=alter(target)
  act(c,'schemeOpen',peer);act(c,'schemeKind',3)
  rig([0,0],()=>act(c,'schemeCommit'))
  assert.equal(c.life.affair.stage,'defend')
  assert.deepEqual(c.life.affair.loss.slice(0,3),[3,7,3])
  const next=reload(c)
  assert.deepEqual(next.life.affair,c.life.affair)
  rig([],()=>act(next,'schemeDefend',3))
  assert.deepEqual(alter(next.life.people[peer]),before)
  assert.match(next.life.affair.text,/礼册已更正/)
  assert.equal(next.life.people[peer].inquest.files.length,0)
  assert.ok(memory(next.life,peer,me)<0)
  assert.deepEqual(reload(next).life.people[peer].inquest,next.life.people[peer].inquest)
}
console.log('PASS full redress restores exactly what was lost after a saved hearing')
{
  const c=reload(base),d=c.life
  // Use the same action as the other resident. Neither the anonymous scene
  // nor the victim's evidence drawer may reveal the concealed suspect.
  const otherCourt={...h,me:peer}
  d.people[me].silver=45
  d.people[me].honor=20
  const before=alter(d.people[me])
  schemeAction(otherCourt,d,'schemeOpen',me,record)
  schemeAction(otherCourt,d,'schemeKind',3,record)
  rig([0,.99],()=>schemeAction(otherCourt,d,'schemeCommit',0,record))
  schemeAction(otherCourt,d,'schemeFinish',0,record)
  assert.equal(d.people[me].inquest.files.length,1)
  const power=d.people[peer].inquest.clout
  assert(power>0)
  act(c,'schemeOpen',peer);act(c,'schemeTab',3)
  assert.equal(reload(c).life.scheme.page,3)
  const view=intrigueView(c,h,{season:'spring',time:'day'}).html
  assert(!view.includes(h.rows[peer].name))
  assert.match(view,/礼单|旧礼册/)
  assert.throws(()=>act(c,'schemeInquire',0))
  const bad=reload(c)
  bad.life.people[me].inquest.files[0].actor=h.rows.length
  assert.throws(()=>reload(bad))
  const closed=reload(c)
  act(closed,'schemeLetGo',0)
  assert.equal(closed.life.ap,5)
  assert.equal(closed.life.people[me].inquest.files.length,0)
  const next=reload(c),state=next.life
  state.turn+=36;state.schemeMonth=initialMonth(h,state.turn)
  caseMorning(h,state,record)
  assert.equal(state.people[me].inquest.files[0].trace,2)
  assert.match(state.log[0].text,/底册/)
  rig([0],()=>act(next,'schemeInquire',0))
  const out=next.life
  assert.equal(out.ap,4)
  assert.equal(out.people[me].inquest.files.length,0)
  assert(out.people[me].inquest.clout>0)
  assert(out.people[peer].inquest.clout<power)
  assert(out.people[peer].offenses>0)
  assert.equal(out.people[me].silver,before[0]-8)
  assert.equal(out.people[me].honor,before[1]+4)
  assert.equal(out.people[me].affection,before[2])
  assert(out.log.some(v=>v.text.includes(h.rows[peer].name)&&v.text.includes('旧案重审')))
  const second=structuredClone(c.life)
  second.turn+=108
  caseMorning(h,second,record)
  assert.equal(second.people[me].inquest.files.length,0)
}
console.log('PASS invisible perpetrator, one-year trail, investigation cost, redress, reversal and expiry')
{
  const d=structuredClone(base.life)
  remember(d,me,peer,-16)
  const tie=d.people[me].inquest.ties[0]
  const friend=d.links[me][peer]
  d.turn=tie[4]
  caseMorning(h,d,record)
  assert.equal(d.links[me][peer],friend-5)
  assert.equal(d.links[peer][me],d.links[me][peer])
  caseMorning(h,d,record)
  assert.equal(d.links[peer][me],friend-5)
  remember(d,other,peer,12,1)
  assert(memory(d,other,peer)>0)
}
console.log('PASS delayed grudges and gratitude with a single anniversary callback')
{
  const c=reload(base),d=c.life
  const otherCourt={...h,me:peer}
  d.people[me].silver=60
  schemeAction(otherCourt,d,'schemeOpen',me,record)
  rig([0,.99],()=>schemeAction(otherCourt,d,'schemeCommit',0,record))
  schemeAction(otherCourt,d,'schemeFinish',0,record)
  d.turn++
  caseMorning(h,d,record)
  assert.throws(()=>inquire(h,d,me,0,record,true))
  rig([.999],()=>inquire(h,d,me,0,record))
  d.turn+=6;d.schemeMonth=initialMonth(h,d.turn)
  const trial=reload(c)
  act(trial,'schemeOpen')
  act(trial,'schemeTab',3)
  assert.match(intrigueView(trial,h,{season:'spring',time:'day'}).html,/查后私了/)
  const before=trial.life.people[me].inquest.clout
  rig([0],()=>act(trial,'schemeInquire',4))
  assert(trial.life.people[me].inquest.clout>before)
  assert(trial.life.people[peer].offenses===0)
  assert(memory(trial.life,peer,me)>0)
  assert(!trial.life.court.deeds[peer].some(v=>v.text.includes('旧案重审')))
  assert.equal(reload(trial).life.people[peer].inquest.ties[0][3],4)
  const open=reload(c)
  rig([0],()=>inquire(h,open.life,me,0,record))
  assert(open.life.people[peer].offenses>0)
  assert(open.life.court.deeds[peer].some(v=>v.text.includes('旧案重审')))
}
console.log('PASS identical minor case can be settled privately or entered on the public record')
{
  const c=reload(base),d=c.life
  const trial=d.people[peer]
  trial.silver=50;trial.energy=60
  schemeAction(h,d,'schemeOpen',peer,record)
  schemeAction(h,d,'schemeKind',3,record)
  rig([0,.999],()=>schemeAction(h,d,'schemeCommit',0,record))
  schemeAction(h,d,'schemeFinish',0,record)
  d.turn++
  caseMorning(h,d,record)
  const r={...h.rows[peer],nature:2}
  const hh={...h,seed:(101-((r.index*41+3*17)%101))%101}
  const money=trial.silver
  assert(rig([0,0],()=>npcInquiry(hh,d,r,record)))
  assert.equal(trial.energy,52)
  assert.equal(trial.silver,money-8+10)
  assert(d.people[me].offenses>0)
  assert.equal(trial.inquest.files.length,0)
  assert.equal(npcInquiry(hh,d,r,record),false)
}
console.log('PASS NPC pays investigation fees, cannot retry twice and can reverse a player scheme')
