// The 0.23 place stories append one opener and two separate replies per site.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {advance,gateChoice,startSelection}=await mod('selection')
const {act,begin,household,restoreGame}=await mod('life')
const {newWalks,restoreWalks,rememberStory,drawStory}=await mod('echoes')
const {places}=await mod('outings')
const sites=[0,2,3,4,5,7,10,13],id=11
const legacyPlaces=places.map((p,i)=>({...p,events:p.events.slice(0,sites.includes(i)?14:11)}))
const copy=x=>JSON.parse(JSON.stringify(x))
const reload=c=>restoreGame(copy(c))
let seed=100
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function opening(){
  for(let attempt=0;attempt<20;attempt++){
    const c=fresh()
    allocate(c)
    c.stage='done'
    c.selection=startSelection(c)
    for(let j=0;j<3;j++)c.selection=advance(c,1)
    if(c.selection.gate)c.selection=gateChoice(c,0)
    for(let j=0;j<2;j++)c.selection=advance(c,1)
    if(c.selection.step===5){c.life=begin(c);return housed(c)}
  }
  assert.fail('no accepted opening')
}
const base=opening(),me=household(base).me
const player=c=>c.life.people[me]
const lines=new Set()
let resolved=0
for(const at of sites){
  const events=legacyPlaces[at].events
  const seen=[0,1,2,5,8].map(i=>at*256+i)
  assert.equal(events.length,14)
  assert(events[id].opens)
  // Exhaust the existing deck so each eligible opener is the sole fresh draw.
  for(const office of [0,4,5,8,9])for(const turn of [0,35,36,80]){
    const p={office,rankTurn:0,walksBook:{...newWalks(),recent:seen.slice()}}
    const eligible=at===0?office<5:at===3?turn<36:at===4?office>=5:at!==13||turn>=36&&office<9
    assert.equal(drawStory(legacyPlaces,p,at,turn)===id,eligible)
    if(!eligible)continue
    for(const n of [0,1]){
      const q=copy(p)
      rememberStory(places,q,at,id,n,turn)
      q.walksBook=restoreWalks(copy(q.walksBook),legacyPlaces,turn)
      assert(drawStory(legacyPlaces,q,at,turn)<2)
      // A promotion, demotion or anniversary cannot retract a promised ending.
      q.office=office<5?9:0
      q.rankTurn=turn+4
      assert.equal(drawStory(legacyPlaces,q,at,turn+36),id+1+n)
    }
  }
  for(const e of events.slice(id)){
    assert.equal(e.options.length,2)
    assert.notDeepEqual(e.options[0].effect,e.options[1].effect)
    for(const opt of e.options){
      assert(opt.label&&opt.line&&!lines.has(opt.line))
      lines.add(opt.line)
      assert(Object.values(opt.effect).some(x=>x<0))
      assert(!(opt.effect.silver<0)) // an NPC or a penniless player cannot get stuck
    }
  }
  // Resolve already-open scenes through the actual game and save reader. Rank
  // eligibility applies only to the draw, never to a saved decision.
  for(const n of [0,1]){
    const c=reload(base)
    c.life.at=at
    c.life.story={id}
    player(c).silver=0
    player(c).energy=50
    player(c).honor=10
    const opened=reload(c)
    act(opened,'story',n)
    assert(opened.life.news.startsWith(events[id].options[n].line))
    const wait=reload(opened),reply=id+1+n
    assert.equal(player(wait).walksBook.pending[0][1],reply)
    assert.equal(events[reply].returns,id)
    for(const k of [0,1]){
      const scene=reload(wait)
      scene.life.story={id:drawStory(places,player(scene),at,scene.life.turn+5)}
      const saved=reload(scene),prior=copy(player(saved))
      act(saved,'story',k)
      const {line,effect}=events[reply].options[k]
      assert(saved.life.news.startsWith(line))
      assert.equal(player(saved).energy,prior.energy+(effect.energy??0))
      assert.equal(player(saved).silver,prior.silver+(effect.silver??0))
      assert.equal(saved.life.story,null)
      assert.deepEqual(player(reload(saved)).walksBook.pending,[])
      resolved++
    }
  }
}
assert.equal(lines.size,48)
assert.equal(resolved,32)
console.log('PASS 8 place stories, 16 saved paths, 32 distinct endings, rank and tenure gates')
