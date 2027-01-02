import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {begin,household,act,restoreGame}=await mod('life')
const {initialMonth}=await mod('intrigue')
const {relation,familyHead,parentDay}=await mod('kin')
const {moveOptions,petition,ministryMorning,npcPetition}=await mod('ministry')
const {ministryView}=await mod('ministry-view')
const {ladyView}=await mod('lady-view')
const {birthdayOf,birthdayLabel}=await mod('birthday')
const {judge}=await mod('judgment')
const {newChild}=await mod('heirs')
const {npcCounsel,successionMorning,wish}=await mod('succession')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const c=fresh()
allocate(c)
c.stage='done'
c.selection=startSelection(c)
c.selection.king.id=0
c.selection.gate=null
for(let n=0;n<5;n++)c.selection=advance(c,1)
c.life=begin(c)
housed(c)
const h=household(c),d=c.life
// In this seeded intake, one daughter joins an older sister and another
// joins the player's clan. Use the real morning transition and saved roster.
const later=structuredClone(c)
const dusk=later.life
Object.assign(dusk,{turn:338,schemeMonth:initialMonth(h,338),ap:0,night:{stage:'alone'}})
dusk.festival.entries=dusk.festival.entries.filter(x=>x.turn>dusk.turn)
act(later,'rise')
const restored=restoreGame(JSON.parse(JSON.stringify(later)))
const extended=household(restored),day=restored.life
const arrivals=extended.rows.slice(h.initial)
const junior=arrivals.find(r=>familyHead(day,r.i)!==r.i)
const elder=familyHead(day,junior.i)
assert(day.links[elder][junior.i]>=30)
assert.equal(day.court.clans[elder].name,day.court.clans[junior.i].name)
assert(ministryView(extended,day,2,junior.i).body.includes(birthdayLabel(parentDay(extended,day,elder,day.court.clans[elder].name))))
assert(ladyView(restored,extended,junior.i,1).body.includes(extended.rows[elder].name))
assert(arrivals.some(r=>relation(day,h.me,r.i)==='clan'))
assert.match(ministryView(extended,day,4).body,/10年8月上旬　大选/)
const b=d.family.findIndex((f,i)=>f.father!==i)
const a=familyHead(d,b),other=h.rows.find(r=>![h.me,a,b].includes(r.i)).i
const {clans}=d.court
d.family[h.me].root=a
for(const links of d.links)links.fill(0)
assert.equal(relation(d,a,b),'sister')
assert.equal(relation(d,h.me,a),'clan')
const roster=ministryView(h,d,1).body
assert.equal(roster.split('<b>'+clans[a].name+'</b>').length-1,1)
assert(roster.includes(h.rows[a].name)&&roster.includes(h.rows[b].name))
assert(ladyView(c,h,b).body.includes(birthdayLabel(birthdayOf(h,d,b))))
assert(ladyView(c,h,b,1).body.includes('data-do="courtLady" data-v="'+a+'"'))
const book=ministryView(h,d,4).body
assert.match(book,/3年3月上旬/)
assert.match(book,/5年8月上旬/)
const married=structuredClone(d)
married.family[other].branch=1
married.children=[{mother:h.me,guardian:-1}]
married.weddings={0:{branch:1}}
assert.equal(relation(married,h.me,other),'marriage')
assert.equal(relation(married,h.me,married.people.length+1),'marriage')
assert.match(ladyView({life:married},h,other,1).body,/姻亲/)

// One father, one case. Either daughter can send his household a letter.
d.court.docket={start:0,i:a,peer:-1,kind:'commend',topic:0,proof:100,help:0}
Object.assign(clans[a],{rank:4,ability:95,merit:85})
assert(moveOptions(h,d,b,b)[1].show)
assert.throws(()=>petition(h,d,b,a,3))
petition(h,d,b,b,0)
assert.equal(d.court.docket.help,6)
assert.equal(clans[a].merit,89)
for(const p of d.people)p.honor=0
d.turn=2
ministryMorning(h,d)
assert.equal(clans[a].rank,3)
assert.equal(clans[b].rank,3)
assert.equal(clans[b].merit,clans[a].merit)
assert(ladyView(c,h,b,3).body.includes(d.court.news[0].text))
assert.deepEqual([a,b,h.me,other].map(i=>d.people[i].honor),[7,7,1,0])
assert.match(d.important[0].text,/族中来信/)
for(d.turn=3;d.turn<90;d.turn+=3){
  ministryMorning(h,d)
  assert.notEqual(d.court.docket.i,b)
  assert.notEqual(d.court.docket.peer,b)
}

// A neutral relative may intercede. A feud can outweigh the family tie.
const scene={actor:a,target:other,evidence:40,kind:'rumor',severity:1,success:false}
const rand=Math.random
Math.random=()=>0
assert.match(judge(h,structuredClone(d),scene,1).text,/同出一门/)
const feud=structuredClone(d)
feud.links[b][a]=feud.links[a][b]=-50
assert.doesNotMatch(judge(h,feud,scene,1).text,/同出一门/)
Math.random=rand
const aide=structuredClone(d)
aide.court.docket={i:h.me,kind:'commend',help:0,proof:75}
let helped=false
for(aide.turn=90;aide.turn<600&&!helped;aide.turn++)helped=npcPetition(h,aide,h.rows[b])
assert(helped)

// A relative may help a willing prince but her father signs once.
const boys=Array.from({length:16},(_,n)=>({...newChild(h,{mother:h.me,born:18+n,name:'景安',boy:true}),
  destiny:'督修渠堰',stage:8,stats:[700,750,800,750,800,850]}))
d.children=[boys.find(k=>!wish(k).includes('让兄弟'))]
for(const [i,clan] of clans.entries())Object.assign(clan,{rank:i===a||i===b?1:0,heat:0,merit:95})
d.turn=723
successionMorning(h,d)
assert.deepEqual(d.succession.voices,[{clan:a,i:0}])
const energy=d.people[b].energy,merit=d.succession.merit[0]
for(;d.turn<1200;d.turn++)if(npcCounsel(h,d,h.rows[b]))break
assert(d.turn<1200)
assert.equal(d.succession.merit[0],merit+2)
assert.equal(d.people[b].energy,energy-6)
assert(!npcCounsel(h,d,h.rows[b]))
console.log('PASS shared fathers, collateral prestige, family petitions, judgment and succession support')
