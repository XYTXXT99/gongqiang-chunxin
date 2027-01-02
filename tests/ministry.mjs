import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {ministryMorning}=await mod('ministry')
const {familyHead}=await mod('kin')
const {neighborView}=await mod('chamber')
const {ministryView}=await mod('ministry-view')
const {buildClans,postTitle}=await mod('clans')
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done'
base.selection=startSelection(base)
base.selection.king.id=0
base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
housed(base)
const h=household(base),me=h.me
const peer=h.rows.find(r=>r.i!==me&&r.p.rank>1&&r.p.rank<9).i
const clans=base.life.court.clans
assert.equal(clans.length,h.rows.length+6)
const officials=clans.filter((_,i)=>familyHead(base.life,i)===i)
assert.equal(new Set(officials.map(a=>a.name)).size,officials.length)
assert.notDeepEqual(buildClans({...h,seed:h.seed^1}).map(a=>a.name),clans.map(a=>a.name))
for(const [i,a] of clans.entries()){
  const head=clans[familyHead(base.life,i)]
  for(const key of ['name','age','office','job','town','rank','merit','heat'])assert.equal(a[key],head[key])
  assert(a.name&&a.mother&&a.siblings&&a.origin)
  if(i<h.rows.length){
    for(const key of ['job','rank','birth','town'])assert.equal(a[key],h.rows[i].p[key])
  }else assert(a.rank>0)
}

// Reopening an old save must not redraw relatives, even after other random rolls.
const old=structuredClone(base)
old.life.v=9
delete old.life.court
const migrated=reload(old)
assert.equal(migrated.life.v,12)
assert.deepEqual(migrated.life.court.clans,clans)
assert.deepEqual(reload(migrated).life.court,migrated.life.court)
assert.deepEqual(reload(old).life.court.clans,clans)
const corrupt=structuredClone(migrated)
corrupt.life.court.clans[peer].name='错置的名帖'
assert.throws(()=>reload(corrupt))

// A stranger's public biography includes her father's post, never private scores.
const folio=c=>[0,1,2,3].map(page=>neighborView(c,peer,page).body)
const pages=folio(migrated)
assert(pages[1].includes(clans[peer].name))
assert(pages[1].includes(postTitle(clans[peer])))
assert.doesNotMatch(pages.join(''),/皇帝好感|心计|廉洁|野心|好争|避争|慎争/)
const hidden=structuredClone(migrated)
Object.assign(hidden.life.court.clans[peer],{merit:100,ability:0,integrity:0,ambition:100,heat:100})
Object.assign(hidden.life.people[peer],{affection:999,energy:1})
hidden.life.people[peer].gains[4]+=100
assert.deepEqual(folio(hidden),pages)

const send=(c,i,n)=>act(c,'courtMove',{i,n})
const c=reload(base)
assert.equal(c.life.court.docket.i,me)
assert.equal(c.life.court.docket.start,0)
assert.throws(()=>send(c,peer,0))
assert.throws(()=>send(c,peer,1))
const tired=reload(base)
tired.life.people[me].energy=3
assert.throws(()=>send(tired,me,0))
send(c,me,0)
assert.equal(c.life.ap,base.life.ap-1)
assert.equal(c.life.people[me].energy,base.life.people[me].energy-4)
assert.throws(()=>send(reload(c),me,0))

// Exercise the real clock. Expanded NPC content can introduce a legitimate evening case;
// resolve its choices before advancing the date instead of assuming no pending event.
for(let t=1;t<=3;t++){
  act(c,'next')
  for(let k=0;k<12&&c.life.turn<t;k++){
    const d=c.life,a=d.affair,n=d.night
    if(a){if(a.stage==='result')act(c,'schemeFinish');else if(a.stage==='plead')act(c,'schemePlead',-1);else act(c,'schemeDefend',0)}
    else if(n){if(n.stage==='intercept')act(c,'intercept',0);else if(n.stage==='welcome')act(c,'welcome',0);else if(n.stage==='talk')act(c,'talkNight',0);else if(n.stage==='art')act(c,'showArt',n.episode?0:4);else if(n.stage==='result'&&d.people[me].confirmed===d.turn)act(c,'pulse');else act(c,'rise')}
    else if(d.ap)act(c,'next')
    else assert.fail('unexpected blocked evening')
  }
  housed(c)
  assert.equal(c.life.turn,t)
  const {court}=reload(c).life
  if(t===1){
    assert.equal(court.docket.start,0)
    assert(court.news.some(x=>x.turn===1&&x.i===me))
    assert.throws(()=>send(c,me,0))
  }else if(t===2){
    assert.equal(court.docket,null)
    assert(court.news.some(x=>x.turn===2&&x.i===me))
  }else assert.equal(court.docket.start,3)
}
send(c,me,0)

// A paid review can backfire even after hearing the morning audience.
const review=reload(base)
act(review,'go',14)
const clue=review.life.court.day.hint
assert(clue&&!ministryView(h,review.life).body.includes(clue))
act(review,'observe')
assert(ministryView(h,review.life).body.includes(clue))
assert.equal(reload(review).life.court.heard,0)
const before=review.life.people[me]
const poor=reload(review)
poor.life.people[me].silver=5
assert.throws(()=>send(poor,me,1))
send(review,me,1)
const after=reload(review).life.people[me]
assert.equal(after.silver,before.silver-6)
assert.equal(after.energy,before.energy-6)
assert(after.affection<before.affection&&after.honor<before.honor)
assert.throws(()=>send(review,me,0))

// The same petition can turn a borderline verdict. A baseless accusation
// cannot be made conclusive even by a hostile household.
function decide(letter,proof){
  const game=reload(base),d=game.life,a=d.court.clans[me]
  Object.assign(a,{heat:50,integrity:40})
  Object.assign(d.court.docket,{kind:'impeach',proof,help:0})
  if(letter)send(game,me,0)
  game.life.turn=2
  ministryMorning(household(game),game.life)
  return game.life.court.clans[me].rank
}
assert.equal(decide(false,64),clans[me].rank+1)
assert.equal(decide(true,64),clans[me].rank)
assert.equal(decide(false,10),clans[me].rank)

// Exercise both sides of the same verdict on the player and a different household.
function audition(c){
  const {job,rank,town,birth,stats,traits,court,selection}=c
  return structuredClone({job,rank,town,birth,stats,traits,court,selection})
}
for(const [i,up] of [[me,true],[peer,false]]){
  const game=reload(base),d=game.life,a=d.court.clans[i],p=d.people[i]
  const initial=audition(game),office=a.rank,honor=p.honor
  Object.assign(a,up?{merit:85,integrity:90,ability:80,heat:10}:{merit:34,integrity:40,ability:40,heat:55})
  Object.assign(d.court.docket,{i,kind:up?'commend':'impeach',help:0,proof:75})
  d.turn=2
  ministryMorning(household(game),d)
  assert.equal(d.court.docket,null)
  assert.equal(a.rank,office+(up?-1:1))
  assert(up?p.honor>honor:p.honor<honor)
  assert(d.court.news.some(x=>x.turn===2&&x.i===i))
  assert.deepEqual(audition(game),initial)
  d.turn=3
  ministryMorning(household(game),d)
  assert.equal(d.court.docket.start,3)
}
console.log('前朝名册、旧档家世、公开小传、干预与升黜通过。')
