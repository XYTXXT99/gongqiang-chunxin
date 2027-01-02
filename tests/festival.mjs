import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {staffStage}=await mod('retinue')
const {canRise}=await mod('lantern')
const {awaiting}=await mod('rank')
const {feast,episode,entryFor,festivalStage,giftName}=await mod('festival')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
// The original campaign has a fixed pending spring celebration.
delete base.royalBirthday
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
const h=household(base),me=h.me
const notices=c=>c.life.staff.reports.filter(x=>x.kind==='节令')
const entry=(c,t)=>entryFor(c.life,me,t)

// Pass ordinary scenes through the actual clock. Leave the target invitation open.
function until(c,t){
  for(let step=0;step<500;step++){
    const d=c.life
    if(d.affair)act(c,({plead:'schemePlead',defend:'schemeDefend'})[d.affair.stage]||'schemeFinish',0)
    else if(d.night)act(c,canRise(h,d)?'rise':({intercept:'intercept',welcome:'welcome',talk:'talkNight',art:'showArt',result:'pulse'})[d.night.stage],0)
    else if(d.royal)act(c,d.royal.answer<0?'royalReply':'royalClose',0)
    else if(d.nursery)act(c,d.nursery.page==='story'?'heirAnswer':'heirBack',0)
    else if(awaiting(d))act(c,d.writs[0].kind==='ask'?'queenReply':'rankAccept',0)
    else if(staffStage(d)==='news')act(c,'retinueHear')
    else if(d.at!==-1)act(c,'go',-1)
    else if(d.turn===t)return
    else if(festivalStage(d))act(c,'feastSkip')
    else act(c,'next')
  }
  assert.fail('未能推进至第 '+t+' 旬')
}

act(base,'retinuePick',0)
assert.equal(staffStage(base.life),'news')
assert.equal(notices(reload(base)).length,1)
assert.match(notices(base)[0].text,/万寿节.*尚衣局/)
act(base,'retinueHear')
const c=reload(base)
assert.throws(()=>act(c,'feastSign',0))
act(c,'go',11)
act(c,'feastSign',0)
assert.equal(c.life.ap,4)
assert.throws(()=>act(c,'feastSign',1))
const energy=c.life.people[me].energy
act(c,'feastPrep',1)
assert.equal(c.life.ap,3)
assert.equal(c.life.people[me].energy,energy-6)
assert.throws(()=>act(c,'feastPrep',1))
assert.equal(entry(reload(c),4).prep,1)
const gift=giftName(feast(4),entry(c,4))
until(c,3)
act(c,'go',11)
act(c,'feastSign',3)
act(c,'feastPrep',0)
assert.equal(entry(reload(c),4).prep,2)
assert.equal(entry(c,6).prep,0)
const duplicate=structuredClone(c)
duplicate.life.festival.entries.push(entry(duplicate,4))
assert.throws(()=>reload(duplicate))
console.log('PASS personal announcement, signup, preparation and overlapping entries')

const barred=reload(c)
act(barred,'go',-1)
barred.life.people[me].banUntil=5
until(barred,4)
assert.equal(festivalStage(barred.life),'')
assert.match(reload(barred).life.festival.history[0].text,/禁足/)
assert(!entry(barred,4)&&entry(barred,6))
assert.throws(()=>act(barred,'go',11))
until(c,4)
assert.equal(festivalStage(c.life),'invite')
assert.throws(()=>act(c,'next'))
act(c,'feastAttend')
const guest=reload(c)
assert.equal(festivalStage(guest.life),'play')
act(guest,'feastPlay',0)
assert.equal(festivalStage(guest.life),'offer')
const copy=reload(guest)
for(const x of [guest,copy])act(x,'feastOffer',1)
assert.deepEqual(guest.life.festival.review,copy.life.festival.review)
assert.equal(guest.life.festival.review.art,0)
assert.equal(guest.life.festival.history.length,1)
assert(!entry(guest,4)&&entry(guest,6))
assert.throws(()=>act(guest,'feastOffer',1))
const result=reload(guest)
assert.equal(festivalStage(result.life),'result')
const list=result.life.festival.review.roll
assert.equal(giftName(feast(4),list.find(x=>x.i===me)),gift)
const visitor=list.find(x=>x.i!==me)
assert(visitor&&!('score' in visitor))
act(result,'feastTea',visitor.i)
assert(result.life.people[visitor.i].acquainted)
assert.equal(result.life.links[me][visitor.i],result.life.links[visitor.i][me])
assert.throws(()=>act(reload(result),'feastTea',visitor.i))
act(result,'feastDone')
assert.equal(result.life.ap,5)
assert.equal(festivalStage(result.life),'')
console.log('PASS confinement, scene saves, deterministic score and single settlement')

const unbooked=reload(base)
until(unbooked,4)
act(unbooked,'feastAttend')
act(unbooked,'feastPlay',1)
assert.equal(festivalStage(unbooked.life),'result')
assert.equal(reload(unbooked).life.festival.review.score,-1)
act(unbooked,'feastDone')
until(unbooked,26)
act(unbooked,'go',11)
act(unbooked,'feastSign',1)
until(unbooked,27)
assert.match(notices(unbooked)[0].text,/来年正月.*上元节/)
act(unbooked,'go',11)
act(unbooked,'feastSign',2)
assert(entry(unbooked,29)&&entry(unbooked,31))
until(unbooked,29)
act(unbooked,'feastSkip')
assert(!entry(unbooked,29))
assert.equal(entry(reload(unbooked),31).art,2)
until(unbooked,31)
assert.equal(festivalStage(unbooked.life),'invite')
for(const t of [4,6,12,16,18,29,31,34]){
  assert.equal(feast(t).turn,t)
  assert.equal(feast(t).name,feast(t+36).name)
  assert.notEqual(episode(h,feast(t)).title,episode(h,feast(t+36)).title)
}
console.log('PASS unregistered play, year-end skip, next-year booking and recurring dates')

// v8 had no feast screen. An upgraded save may already be out on the day.
const old=structuredClone(c)
old.life.v=8
delete old.life.festival
old.life.staff.reports=old.life.staff.reports.filter(x=>x.kind!=='节令')
old.life.at=old.life.people[me].at=11
old.life.ap=1
const last=reload(old)
assert.equal(festivalStage(last.life),'')
assert.equal(last.life.at,11)
act(last,'feastSign',2)
const late=reload(last)
assert.equal(late.life.ap,0)
assert.equal(late.life.festival.stage,'')
assert.equal(entry(late,6).art,2)
console.log('PASS migration away from home and final-action booking')
