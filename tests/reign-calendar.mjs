import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate,randomize}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame,calendar}=await mod('life')
const {staffStage}=await mod('retinue')
const {birthdayOf,birthdayCards}=await mod('birthday')
const {personDay,maidDay}=await mod('kin')
const {feast,feasts,episode,entryFor,annualFeasts,festivalStage,giftName}=await mod('festival')
const {festivalBook,registry,festivalView}=await mod('festival-view')
const {canRise}=await mod('lantern')
const {awaiting}=await mod('rank')
const {scenesFor}=await mod('album-hooks')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const seedling=fresh()
allocate(seedling)
seedling.stage='done'
seedling.selection=startSelection(seedling)
seedling.selection.king.id=0
seedling.selection.gate=null
for(let n=0;n<5;n++)seedling.selection=advance(seedling,1)
function open(day){
  const c=structuredClone(seedling)
  if(day==null)delete c.royalBirthday
  else c.royalBirthday=day
  c.birthday=day??7
  c.life=begin(c)
  act(c,'retinuePick',1)
  return c
}
function until(c,t){
  for(let step=0;step<700;step++){
    const d=c.life
    if(d.affair)act(c,({plead:'schemePlead',defend:'schemeDefend'})[d.affair.stage]||'schemeFinish',0)
    else if(d.night)act(c,canRise(household(c),d)?'rise':({intercept:'intercept',welcome:'welcome',talk:'talkNight',art:'showArt',result:'pulse'})[d.night.stage],0)
    else if(d.royal)act(c,d.royal.answer<0?'royalReply':'royalClose',0)
    else if(d.nursery)act(c,d.nursery.page==='story'?'heirAnswer':'heirBack',0)
    else if(awaiting(d))act(c,d.writs[0].kind==='ask'?'queenReply':'rankAccept',0)
    else if(staffStage(d)==='news')act(c,'retinueHear')
    else if(d.at!==-1)act(c,'go',-1)
    else if(d.turn===t)return
    else if(festivalStage(d))act(c,'feastSkip')
    else act(c,'next')
  }
  assert.fail('clock stalled')
}
const ranges=[new Set(),new Set(),new Set()]
for(let n=0;n<450;n++){
  const c=fresh()
  ranges[0].add(c.birthday);ranges[1].add(c.royalBirthday)
  randomize(c)
  ranges[2].add(c.birthday)
}
assert.deepEqual(ranges.map(s=>s.size),[36,36,36])
for(let day=0;day<36;day++){
  const c=reload(open(day)),h=household(c),d=c.life
  assert.equal(birthdayOf(h,d,-2),day)
  assert.equal(birthdayOf(h,d,h.me),day)
  assert.equal(annualFeasts(day).length,8)
  const event=annualFeasts(day).find(e=>e.royal)
  assert.equal((event.month-1)*3+event.xun,day)
  assert.equal(personDay(h,'甲','guard/1'),personDay(h,'乙','guard/1'))
  const m=d.staff.homes[h.me].crew[0]
  assert.equal(maidDay(h,m),maidDay(h,{...m,name:'临时易名'}))
}
const beginDay=open(6)
until(beginDay,0)
assert.equal(feast(beginDay.life).name,'万寿节')
act(beginDay,'feastSkip')
assert(birthdayCards(household(beginDay),beginDay.life).some(card=>card.i===-2))
assert(birthdayCards(household(beginDay),beginDay.life).some(card=>card.i===beginDay.life.staff.owner))
console.log('PASS independent birthdays, all 36 reigning dates and the arrival day')

for(const [day,t,other] of [[12,3,'端午节'],[1,27,'上元节'],[21,12,'中秋节']]){
  let c=open(day)
  until(c,t)
  const h=household(c),me=h.me
  const dates=feasts(c.life,1)
  assert.equal(dates.length,2)
  assert(dates.some(e=>e.name===other))
  assert(dates.some(e=>e.name==='万寿节'))
  assert.match(festivalBook(h,c.life).body,/万寿节/)
  const text=c.life.staff.reports.find(x=>x.turn===t&&x.kind==='节令').text
  assert(text.includes('万寿节')&&text.includes(other))
  if(day===1)assert(text.includes('来年正月'))
  if(festivalStage(c.life))act(c,'feastSkip')
  act(c,'go',11)
  const view=registry(h,c.life).body
  assert.equal(view.match(/data-do="feastSign"/g).length,8)
  for(const n of [0,5])act(c,'feastSign',n)
  for(const n of [1,3])act(c,'feastPrep',n)
  const registered=reload(c)
  const first=dates[0].turn
  until(c,first)
  const barred=structuredClone(registered)
  barred.life.people[me].banUntil=dates[1].turn+1
  act(barred,'go',-1)
  until(barred,dates[1].turn)
  assert.equal(festivalStage(barred.life),'')
  assert.equal(reload(barred).life.festival.history.slice(0,2).filter(e=>e.text.includes('禁足')).length,2)
  const skipped=reload(c)
  act(skipped,'feastSkip')
  until(skipped,dates[1].turn)
  assert.equal(feast(skipped.life).id,dates[1].id)
  assert.equal(entryFor(skipped.life,me,dates[1].turn).art,1)
  for(const [n,event] of dates.entries()){
    until(c,event.turn)
    c=reload(c)
    const d=c.life
    assert.equal(festivalStage(d),'invite')
    assert.equal(feast(d).id,event.id)
    const gift=giftName(event,entryFor(d,me,d.turn))
    if(event.royal)assert.match(gift,/寿|松风|长生调|千秋引|鹤鸣曲|双鹤|瑞云舞|献桃舞|绕殿春风/)
    act(c,'feastAttend')
    if(event.royal)assert(scenesFor(c,'feastAttend',0,d).includes(61))
    assert.equal(festivalView(c,h,calendar(d.turn)).title,event.name)
    assert(episode(h,event).title)
    act(c,'feastPlay',1)
    c=reload(c)
    assert.equal(festivalStage(c.life),'offer')
    act(c,'feastOffer',0)
    c=reload(c)
    assert.equal(feast(c.life).id,event.id)
    assert.equal(c.life.festival.review.art,n)
    assert.equal(c.life.festival.history[0].id,event.id)
    assert.equal(c.life.festival.history[0].choice,1)
    assert.throws(()=>act(c,'feastOffer',0))
    act(c,'feastDone')
  }
  assert.equal(festivalStage(c.life),'')
  assert.deepEqual(reload(c).life.festival.history.slice(0,2).map(row=>row.id),dates.map(e=>e.id).reverse())
}
console.log('PASS overlapping tickets, reminders, tribute, CG, skipping, confinement, save stages and year boundaries')

const original=open(null)
until(original,0)
act(original,'go',11)
act(original,'feastSign',1)
delete original.life.festival.day
original.life.festival.entries.forEach(x=>delete x.id)
const migrated=reload(original)
assert.equal(birthdayOf(household(migrated),migrated.life,-2),10)
assert.equal(entryFor(migrated.life,migrated.life.staff.owner,4).art,1)
const broken=structuredClone(migrated)
broken.life.festival.day=5
assert.throws(()=>reload(broken))
until(migrated,4)
act(migrated,'feastAttend')
delete migrated.life.festival.day
migrated.life.festival.entries.forEach(x=>delete x.id)
const interrupted=reload(migrated)
const legacy=interrupted.life
assert(legacy.festival.legacy)
assert(feast(legacy).episodes.slice(0,2).includes(episode(household(interrupted),feast(legacy),legacy)))
act(interrupted,'feastPlay',0)
act(interrupted,'feastOffer',0)
assert.equal(interrupted.life.festival.history[0].choice,-1)
act(interrupted,'feastDone')
assert(!interrupted.life.festival.legacy)
console.log('PASS old birthday and pending signup migration')

const campaign=household(open(12))
for(const e of annualFeasts(12)){
  const turn=((e.month+9)%12)*3+e.xun
  const years=[0,1,2,3].map(y=>({...e,turn:turn+y*36}))
  assert.equal(new Set(years.map(event=>episode(campaign,event).title)).size,4)
  const first=years.find(event=>episode(campaign,event)===e.episodes[2])
  const second={...first,turn:first.turn+36}
  const follow=(choice,id=e.id)=>episode(campaign,second,{festival:{history:[{id,turn:first.turn,choice}]}}).text
  const base=episode(campaign,second)
  assert.equal(follow(-1),base.text)
  assert.equal(follow(0,-1),base.text)
  for(const [choice,echo] of base.echo.entries())assert.equal(follow(choice),base.text+echo)
}
console.log('PASS 32 festival scenes and 24 responses to choices from the previous year')

const retry=structuredClone(seedling),dates=new Set()
for(let n=0;n<12;n++){
  retry.selection=startSelection(retry,true)
  dates.add(retry.royalBirthday)
  assert.equal(retry.birthday,seedling.birthday)
}
assert(dates.size>1)
console.log('PASS retry draws the new emperor’s birthday while keeping the player’s')
