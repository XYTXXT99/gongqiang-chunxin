import {housed} from './housed.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const build=JSON.parse(fs.readFileSync(new URL('../version.json',import.meta.url))).build
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household,restoreGame}=await mod('life')
const {renderChamber,neighborView}=await mod('chamber')
const {initialMonth}=await mod('intrigue')
const {tierOf,moveHeart,royalMorning}=await mod('heart')
const {gardenScene}=await mod('garden')
const {birthScene}=await mod('private-scenes')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const reload=c=>restoreGame(JSON.parse(JSON.stringify(c)))
function court(){
  for(let i=0;i<100;i++){
    const c=fresh()
    allocate(c)
    c.stage='done';c.selection=startSelection(c)
    c.selection.king.id=0;c.selection.gate=null
    for(let j=0;j<5;j++)c.selection=advance(c,1)
    if(c.selection.step!==5||household(c).rows.length<3)continue
    c.life=begin(c);housed(c)
    return c
  }
  throw Error('未能生成多人后宫')
}
const base=court(),h=household(base),me=h.me,peer=me?0:1
const old=structuredClone(base)
old.life.v=4;old.life.planner=-1
old.life.people[me].gains[1]=-160
const c=housed(reload(old))
assert.equal(c.life.people[me].gains[1],-160)
assert.deepEqual(c.life.links,old.life.links)
assert.doesNotMatch(neighborView(c,peer).body,/好争|避争|慎争|好胜|皇帝好感/)
act(c,'royalOpen')
const mail=reload(c)
act(mail,'royalReply',1)
assert.equal(mail.life.ap,4)
assert.throws(()=>act(mail,'royalReply',1))
const read=reload(mail)
act(read,'royalClose')
act(read,'royalOpen')
assert.throws(()=>act(read,'royalReply',1))
assert.equal(read.life.ap,4)
for(const i of [me,peer]){
  const d=structuredClone(base.life)
  moveHeart(h,d,i,1200,'intrigue')
  assert.equal(d.people[i].affection,1000)
  moveHeart(h,d,i,-1200,'intrigue')
  assert.equal(d.people[i].affection,-100)
  for(const [n,t] of [[-1,0],[0,1],[200,2],[350,3],[500,4],[800,5],[900,6]]){
    d.people[i].affection=n
    assert.equal(tierOf(d,i),t)
  }
  const at=t=>gardenScene(h,d,i,0,0,t)
  assert.notEqual(at(2).text,at(5).text)
  assert.notDeepEqual(at(2).choices,at(5).choices)
  const child={mother:i,born:27,boy:true,name:''}
  assert.notEqual(birthScene(h,d,i,child,2).text,birthScene(h,d,i,child,5).text)
}

function morning(c,turn){
  c.life.turn=turn;c.life.schemeMonth=initialMonth(h,turn)
  royalMorning(h,c.life,()=>{})
}
const birth=reload(base)
birth.life.people[me].confirmed=0
morning(birth,27)
assert.equal(birth.life.royal.kind,'birth')
const naming=reload(birth)
act(naming,'royalReply',2)
const recovered=reload(naming)
act(recovered,'royalClose')
morning(recovered,28)
assert.equal(recovered.life.children.length,1)
assert(recovered.life.children[0].name)
const other=reload(base)
other.life.people[peer].confirmed=0
morning(other,27)
assert.equal(other.life.royal,null)
assert.equal(reload(other).life.children[0].mother,peer)

const ready={affection:960,nights:9,walks:5,resonance:10,impression:10}
let vows=reload(base)
Object.assign(vows.life.people[me],ready)
for(const [step,turn] of [27,33,42].entries()){
  morning(vows,turn)
  assert.equal(vows.life.royal.step,step)
  assert.equal(renderChamber(reload(vows)).html,renderChamber(vows).html)
  if(step===2){
    const refuse=reload(vows)
    act(refuse,'royalReply',2);act(refuse,'royalClose')
    morning(refuse,60)
    assert.equal(refuse.life.beloved,-1)
    assert.equal(refuse.life.royal,null)
  }
  act(vows,'royalReply',step===0?1:0)
  vows=reload(vows)
  act(vows,'royalClose')
}
assert.equal(vows.life.beloved,me)
assert.equal(tierOf(vows.life,me),7)
assert.equal(vows.life.people[me].keepsake,2)
Object.assign(vows.life.people[peer],ready,{milestone:2,keepsake:1,since:30})
morning(vows,54)
assert.equal(reload(vows).life.beloved,me)
const rival=reload(base)
Object.assign(rival.life.people[peer],ready,{milestone:2,keepsake:1,since:30})
Math.random=()=>.1
morning(rival,54)
assert.equal(reload(rival).life.beloved,peer)
assert.equal(rival.life.royal,null)
assert.doesNotMatch(renderChamber(rival).html,/真爱|落款/)
console.log('PASS letters, old saves, privacy, affection, births, choice and exclusive love for either resident')
