import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {staffStage,buildStaff,report,exile}=await mod('retinue')
const {buildService}=await mod('service')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
base.royalBirthday=9 // April feast so the newly chosen maid has an announcement.
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
const h=household(base),me=h.me,home=c=>c.life.staff.homes[me]
assert.equal(staffStage(base.life),'pick')
assert.throws(()=>act(base,'go',-2))
let skilled=0,count=0
for(let i=0;i<100;i++){
  const {homes}=buildStaff({...h,seed:i},base.life,buildService)
  const names=new Set()
  for(const {crew} of homes){
    assert.equal(crew.length,4)
    assert.equal(new Set(crew.map(m=>m.face)).size,4)
    for(const m of crew){
      assert(!names.has(m.name))
      names.add(m.name)
      if(m.skill)skilled++
      count++
    }
  }
}
assert(skilled/count>.08&&skilled/count<.12)
console.log('PASS distinct faces and names, skills',skilled,'/',count)
const old=c=>{
  const x=structuredClone(c)
  x.life.v=7
  delete x.life.staff
  return reload(x)
}
assert.deepEqual(old(base).life.staff,base.life.staff)
act(base,'retinueSelect',3)
const c=reload(base)
assert.equal(c.life.staff.pick,3)
const before=home(c).crew.map(m=>m.name)
act(c,'retinuePick',3)
assert.equal(c.life.staff.reports[0].kind,'节令')
act(c,'retinueHear')
assert.deepEqual(home(c).crew.map(m=>m.name),[before[3],...before.slice(0,3)])
assert.equal(c.life.ap,5)
const journey=reload(c)
act(journey,'go',-2)
const away=old(journey)
assert.equal(staffStage(away.life),'')
act(away,'go',-1)
assert.equal(staffStage(away.life),'pick')
assert.deepEqual(home(away).crew,home(base).crew)
console.log('PASS stable auditions, no forced interruption away from home')
const switcher=reload(c)
act(switcher,'retinueOpen')
act(switcher,'retinueTab',1)
const former=home(switcher).crew[0].loyalty
act(switcher,'retinueWork',5)
assert.equal(home(switcher).crew[0].name,before[0])
assert.equal(home(switcher).crew[1].loyalty,former-6)
assert.equal(reload(switcher).life.staff.page,0)
act(switcher,'retinueTab',2)
assert.throws(()=>act(switcher,'retinueWork',5))
act(switcher,'retinueBack')
for(let i=0;i<2;i++)report(switcher.life,'太医诊得喜脉。','喜脉')
const news=reload(switcher)
assert.equal(news.life.staff.unread,1)
assert.equal(staffStage(news.life),'news')
assert.equal(news.life.staff.reports[0].name,before[0])
act(news,'retinueHear')
assert.equal(reload(news).life.staff.unread,0)
assert.equal(news.life.ap,4)
console.log('PASS transfer limit, reporter identity and deduplication')
home(c).crew[0].bond=30
act(c,'retinueOpen')
act(c,'retinueListen')
const talk=reload(c)
assert(talk.life.staff.talking)
act(talk,'retinueAnswer',0)
assert.equal(home(talk).crew[0].tale,1)
assert.throws(()=>act(talk,'retinueWork',0))
assert.equal(talk.life.ap,4)
act(talk,'retinueTab',4)
act(talk,'retinueWork',0)
assert.equal(home(reload(talk)).watch,3)
assert.equal(talk.life.ap,3)
act(talk,'retinueTab',1)
talk.life.ap=1
act(talk,'retinueWork',0)
const dusk=reload(talk)
assert.equal(dusk.life.staff.page,-1)
assert(dusk.life.night||dusk.life.affair)
assert.equal(staffStage(old(dusk).life),'')
console.log('PASS mid-conversation save, per-xun work limits and last action')
const trial=reload(news)
home(trial).crew[0].bond=100
home(trial).crew[0].loyalty=50
exile(h,trial.life,me)
report(trial.life,'另有旨意。','旨意')
const cold=reload(trial)
assert.equal(staffStage(cold.life),'cold')
assert.equal(cold.life.staff.coldScene,2)
act(cold,'retinueAnswer',1)
assert.equal(cold.life.people[me].banUntil,4)
assert.equal(staffStage(reload(cold).life),'news')
assert.match(cold.life.staff.answer,/早两旬/)
act(cold,'retinueHear')
assert.equal(reload(cold).life.staff.answer,'')
console.log('PASS full affection unlocks petition even with ordinary loyalty')
