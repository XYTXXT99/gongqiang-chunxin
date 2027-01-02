// Long-form replay of a new character. Report only, never reads or writes a save bank.
// Usage: node tools/decades.mjs 9376 1440
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance,gateChoice}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {staffStage}=await mod('retinue')
const {canRise}=await mod('lantern')
const {awaiting}=await mod('rank')
const {festivalStage}=await mod('festival')
const {renderChamber}=await mod('chamber')
const {chapter}=await mod('chronicle')
const {bookView}=await mod('chronicle-view')
const start=Number(process.argv[2]||9376),limit=Number(process.argv[3]||1440)
assert(Number.isSafeInteger(start)&&start>0&&Number.isSafeInteger(limit)&&limit>0)
let seed=start
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const roll=n=>Math.floor(Math.random()*n)
function newGame(){
 for(let i=0;i<200;i++){
  const c=fresh()
  allocate(c)
  c.stage='done'
  c.selection=startSelection(c)
  for(let j=0;j<3;j++)c.selection=advance(c,1)
  if(c.selection.gate)c.selection=gateChoice(c,0)
  for(let j=0;j<2;j++)c.selection=advance(c,1)
  if(c.selection.step!==5)continue
  c.life=begin(c)
  return c
 }
}
const c=newGame(),me=household(c).me
let actions=0,checks=0
function go(a,n=0){
  if(++actions>200*(limit+1))throw Error('No progress')
  act(c,a,n)
  const d=c.life
  if(a==='rise'&&d.turn%18===0){
    const raw=JSON.parse(JSON.stringify(c))
    const restored=restoreGame(structuredClone(raw))
    assert.deepEqual(JSON.parse(JSON.stringify(restored)),raw)
    const h=household(restored)
    assert.doesNotMatch(renderChamber(restored).html,/undefined|NaN/)
    assert.doesNotMatch(bookView(h,restored.life,1),/undefined|NaN/)
    checks++
  }
}
function run(){
 while(c.life.turn<limit){
  const h=household(c)
  const d=c.life,p=d.people[me]
  if(d.affair)go(({plead:'schemePlead',defend:'schemeDefend'})[d.affair.stage]||'schemeFinish',0)
  else if(p.dead)return
  else if(d.night)go(canRise(h,d)?'rise':({intercept:'intercept',welcome:'welcome',talk:'talkNight',art:'showArt',result:'pulse'})[d.night.stage],0)
  else if(d.royal)go(d.royal.answer<0?'royalReply':'royalClose',0)
  else if(d.nursery)go(d.nursery.page==='story'?'heirAnswer':'heirBack',0)
  else if(awaiting(d))go(d.writs[0].kind==='ask'?'queenReply':'rankAccept',0)
  else if(staffStage(d))go(({news:'retinueHear',pick:'retinuePick',cold:'retinueAnswer'})[staffStage(d)],0)
  else if(festivalStage(d)){
   go(({invite:'feastAttend',play:'feastPlay',offer:'feastOffer',result:'feastDone'})[d.festival.stage],roll(3))
  }else if(d.at!==-1)go('go',-1)
  else if(d.event)go('resolve',0)
  else if(d.story)go('story',0)
  else {
    const page=chapter(household(c),d)
    if(page){
      let pick=(start+page.n)%3
      if(p.silver+(page.opts[pick].effects.silver||0)<0)pick=2
      go('writePage',pick)
      continue
    }
    go('next')
  }
 }
}
run()
const {turn,people,chronicle}=c.life
assert(turn===limit||people[me].dead)
assert.deepEqual(restoreGame(structuredClone(c)).life.chronicle,chronicle)
console.log({start,turn,actions,checks,pages:chronicle.pages.length,dead:people[me].dead})
