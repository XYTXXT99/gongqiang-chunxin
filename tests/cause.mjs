import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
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
  d.people[other].serviceBook.voice.retired=d.turn
  assert.equal(canPlot(d,other,'minor'),false)
  assert.equal(canPlot(d,other,'major'),false)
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
  assert.match(state.log[0].text,/底册|原始记录/)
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

// Cases introduced with 0.19. All choices operate on the same restored state.
const {coldTrail,caseTitle,casePause,caseSignal,remaining,afterJudgment,guarantees}=await mod('inquest')
const {caseKey,openEchoes}=await mod('casebook')
const {journal}=await mod('journal')
const {judge}=await mod('judgment')
const to=(c,t)=>{
  const d=c.life
  d.turn=t;d.schemeMonth=initialMonth(h,t)
  caseMorning(h,d,record)
  return c
}
const enter=c=>{
  housed(c)
  if(!c.life.scheme)act(c,'schemeOpen')
  act(c,'schemeTab',3)
  return c
}
const viewOf=c=>intrigueView(c,h,{season:'spring',time:'day'}).html
const trial=(a=peer,j=me,age=36)=>{
  const c=reload(base),d=c.life
  d.people[j].silver=60
  coldTrail(h,d,{actor:a,target:j,kind:'rumor',severity:1,ready:-1,evidence:0,loss:[0,1,0,1,0]},record)
  return to(c,age)
}
const bookOf=c=>c.life.people[me].inquest
{
  const c=reload(base),d=c.life
  d.people[me].silver=60
  for(const [i,to] of [[peer,-2],[other,-1]]){
    const go=(a,n)=>schemeAction({...h,me:i},d,a,n,record)
    go('schemeOpen',me);go('schemeKind',1);go('schemeListener',to)
    rig([0,.99],()=>go('schemeCommit',0))
    go('schemeFinish',0)
  }
  const b=bookOf(c)
  for(let n=0;n<4;n++)coldTrail(h,d,{actor:peer,target:me,kind:'rumor',severity:1,
    ready:-1,evidence:0,loss:[0,0,0,0,0]},record)
  assert.equal(b.files.length,6)
  const copy=reload(enter(to(c,36))),all=bookOf(copy).files
  assert.equal(all.length,6)
  assert.equal(new Set(all.map(f=>caseTitle(h,me,f))).size,6)
  assert.match(caseTitle(h,me,all[4]),/太后跟前/)
  assert.match(caseTitle(h,me,all[5]),/御前/)
  assert(!viewOf(copy).includes(h.rows[peer].name))
  assert(!viewOf(copy).includes(h.rows[other].name))
  const id=all[5].id
  const msg=rig([0],()=>act(copy,'schemeInquire',10+2*id)).message
  assert.match(msg,/皇帝好感/)
  assert.equal(bookOf(copy).files.length,5)
  assert.equal(bookOf(copy).files.some(f=>f.id===id),false)
  for(const k of [0,4,8]){
    const text=journal(reload(copy).life,k)
    assert.match(text,/旧案重审/)
    assert.match(text,/两份记录放到一处/)
  }
  const stale=enter(reload(copy))
  assert.equal((journal(stale.life,4).match(/旧案重审/g)||[]).length,1)
  stale.life.log=[]
  assert.match(journal(stale.life,4),/旧案重审/)
  const closeId=bookOf(stale).files[2].id
  act(stale,'schemeLetGo',-closeId)
  assert.throws(()=>act(stale,'schemeLetGo',-closeId))
  assert.equal(bookOf(stale).files.length,4)
  // A four-case save predates serial numbers and the casebook.
  const old=structuredClone(c),ledger=bookOf(old)
  ledger.files=ledger.files.slice(-4)
  for(const f of ledger.files){delete f.id;delete f.listener}
  delete ledger.pledges;delete ledger.serial;delete ledger.book
  const migrated=reload(old)
  assert.deepEqual(bookOf(migrated).files.map(f=>f.id),[4,3,2,1])
  assert.match(caseTitle(h,me,bookOf(migrated).files[2]),/太后跟前/)
  assert.deepEqual(bookOf(reload(migrated)),bookOf(migrated))
  const malformed=structuredClone(copy)
  bookOf(malformed).files[1].id=bookOf(malformed).files[0].id
  assert.throws(()=>reload(malformed))
}
console.log('PASS six independent dockets, legacy migration, masked actors, correct audience, journal filters')
{
  const c=trial()
  to(c,107)
  assert.match(casePause(c.life),/封卷/)
  const season=reload(c)
  act(season,'heirOpen')
  assert.match(act(season,'heirSeason').message,/封卷/)
  assert.equal(season.life.turn,107)
  for(const attempts of [0,1]){
    const v=enter(reload(c)),f=bookOf(v).files[0]
    f.attempts=attempts
    assert.equal(remaining(v.life,me,f),1)
    assert.match(viewOf(v),/仅余一次机会/)
    const {message}=rig([.999],()=>act(v,'schemeInquire',0))
    assert.match(message,/无时间再访/)
    assert.doesNotMatch(message,/旬后再访/)
    assert.equal(remaining(v.life,me,bookOf(v).files[0]),0)
    to(v,108)
    assert.equal(bookOf(reload(v)).files.length,0)
    assert.equal(bookOf(reload(v)).book[0].lines.at(-1)[0],108)
  }
  const early=trial(peer,me,35)
  assert.match(rig([.999],()=>inquire(h,early.life,me,0,record)),/1 旬后再访/)
}
console.log('PASS last available inquiry, one-year evidence, blocked fast forward and expiry')
{
  const v=enter(trial())
  Object.assign(v.life.people[peer],{dead:true,at:-1,confirmed:-1,recoverUntil:0})
  const before=v.life.people[me].silver
  const msg=rig([0],()=>act(v,'schemeInquire',4)).message
  assert.match(msg,/没有公开|还没公开/)
  assert.equal(v.life.court.deeds[peer].some(x=>x.text.includes('旧案重审')),false)
  const x=enter(reload(v)),id=bookOf(x).files[0].id
  assert.match(viewOf(x),/确认公开重审/)
  const ap=x.life.ap
  act(x,'schemePublish',id)
  assert.throws(()=>act(x,'schemePublish',id))
  assert.equal(x.life.ap,ap)
  assert.equal(x.life.people[me].silver,before-8)
  assert(x.life.court.deeds[peer].some(x=>x.text.includes('旧案重审')))
  const quiet=enter(reload(v))
  act(quiet,'schemeLetGo',0)
  assert.equal(quiet.life.court.deeds[peer].length,0)
  assert.equal(bookOf(to(v,42)).files.length,0)
  assert.equal(v.life.court.deeds[peer].length,0)
}
{
  const v=enter(trial()),d=v.life
  d.links[me][peer]=d.links[peer][me]=-60
  remember(d,peer,me,-24)
  assert.match(rig([0],()=>act(v,'schemeInquire',4)).message,/退回调解书/)
  assert.equal(guarantees(d,me).length,0)
  assert.equal(d.people[peer].offenses,0)
  const refused=enter(reload(v))
  assert.match(viewOf(refused),/私了未成/)
  act(refused,'schemePublish',bookOf(refused).files[0].id)
  assert.equal(refused.life.people[peer].offenses,1)
  assert.equal(bookOf(to(v,42)).files.length,0)
  assert.equal(d.people[peer].offenses,0)
}
console.log('PASS refusal after a feud or death, one charge only, seal or publish explicitly')
const hearing=(actor,target)=>({actor,target,evidence:42,kind:'frame',severity:3,success:false})
{
  const c=trial(me,peer),d=c.life,old=d.links[me][peer]
  rig([0],()=>inquire(h,d,peer,0,record,true))
  assert.equal(caseSignal(d),'待答')
  assert.equal(d.links[me][peer],old)
  assert.equal(guarantees(d,me).length,0)
  assert.doesNotMatch(d.log[0].text,/私下认了/)
  const t=enter(reload(c)),f=t.life.people[peer].inquest.files[0]
  assert.match(viewOf(t),/不愿立约/)
  const key=caseKey(peer,f),no=reload(t)
  act(no,'schemeReply',2*key+1)
  assert.equal(no.life.people[me].offenses,1)
  assert.equal(guarantees(no.life,me).length,0)
  const timeout=to(reload(t),42)
  assert.equal(timeout.life.people[me].offenses,1)
  assert.equal(guarantees(timeout.life,me).length,0)
  act(t,'schemeReply',2*key)
  assert.throws(()=>act(t,'schemeReply',2*key))
  assert.equal(t.life.links[me][peer],old+4)
  assert.equal(t.life.people[me].offenses,0)
  assert.equal(guarantees(t.life,me).length,1)
  const k=hearing(peer,other)
  assert.notEqual(judge(h,reload(t).life,k,1).witness?.i,me)
  const revoke=reload(t)
  act(revoke,'schemePledge',3*key)
  act(revoke,'schemePledge',3*key+1)
  assert.notEqual(judge(h,reload(revoke).life,k,1).witness?.i,me)
  act(revoke,'schemePledge',3*key+2)
  assert.equal(revoke.life.links[me][peer],old-4)
  assert.equal(guarantees(revoke.life,me).length,0)
  act(t,'schemePledge',3*key)
  const ready=reload(t),s=ready.life
  const out=judge(h,s,k,1)
  assert.equal(out.witness.i,me)
  afterJudgment(h,s,k,out,record)
  assert.equal(guarantees(s,me).length,0)
  assert.match(s.log[0].text,/还清/)
  assert.doesNotMatch(s.log[0].text,/undefined|NaN/)
  assert.notEqual(judge(h,reload(ready).life,k,1).witness?.i,me)
}
console.log('PASS player can decline, decline by silence without confessing, sign, revoke, break or honour exactly once')
{
  const c=trial()
  rig([0],()=>inquire(h,c.life,me,0,record,true))
  const old=c.life.links[me][peer]
  const untouched=enter(to(reload(c),81))
  assert.equal(untouched.life.links[me][peer],old)
  assert.doesNotMatch(viewOf(untouched),/代为求情/)
  assert.match(viewOf(untouched),/尚未履约/)
  const migrated=reload(c)
  bookOf(migrated).ties=[[peer,36,7,1,81]]
  migrated.life.people[peer].inquest.pledges=[]
  assert.equal(bookOf(reload(migrated)).ties[0][4],81)
  delete bookOf(migrated).serial
  assert.equal(bookOf(to(reload(migrated),81)).ties[0][4],-1)
  for(const r of [0,.999]){
    const v=reload(c),k=hearing(me,other)
    const out=rig([r],()=>judge(h,v.life,k,1))
    assert.equal(out.oath.kept,r===0)
    afterJudgment(h,v.life,k,out,record)
    assert.equal(guarantees(v.life,me).length,0)
    assert.equal(memory(reload(v).life,me,peer)>0,r===0)
    assert.match(v.life.log[0].text,r===0?/依约出面/:/没有守住/)
  }
}
console.log('PASS only an actual intercession creates a gratitude callback, including legacy correction')
{
  for(const hidden of [false,true]){
    const c=trial()
    rig([0],()=>inquire(h,c.life,me,0,record,hidden))
    const t=hidden?144:108
    const v=enter(to(reload(c),t)),x=openEchoes(v.life,me)[0]
    assert(x)
    assert.match(viewOf(v),hidden?/调解书/:/誊本/)
    act(v,'schemeReturn',x.key*2+1)
    assert.throws(()=>act(v,'schemeReturn',x.key*2+1))
    const later=to(reload(v),396)
    const y=openEchoes(later.life,me)[0]
    assert.equal(y.key,x.key)
    assert.match(viewOf(later),hidden?/调解原契/:/留一份赏银/)
    const loose=reload(later)
    loose.life.people[me].office=9
    assert.match(viewOf(loose),/如今由你掌印/)
    act(later,'schemeReturn',y.key*2)
    assert.equal(openEchoes(reload(later).life,me).length,0)
    assert.equal(bookOf(later).book[0].lines.at(-1)[0],396)
  }
}
console.log('PASS two- and three-year consequences remembered a decade later, different decision when crowned')
