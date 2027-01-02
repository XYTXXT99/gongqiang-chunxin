import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await import('./legacy-selection.js')
const {act,begin,household}=await mod('life')
const {newChild}=await mod('heirs')
const {milestones}=await mod('heir-tales')
const {feast}=await mod('festival')
const {scenesFor}=await mod('album-hooks')
let seed=9376
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const base=fresh()
allocate(base)
base.stage='done';base.selection=startSelection(base)
base.selection.king.id=0;base.selection.gate=null
for(let j=0;j<5;j++)base.selection=advance(base,1)
base.life=begin(base)
const h=household(base),me=h.me,other=me?0:1
const seen=new Set()
function check(c,action,n,before,want){
  const snapshot=JSON.stringify([before,c.life]),random=seed
  const ids=scenesFor(c,action,n,before)
  assert.deepEqual(ids,[].concat(want),action)
  assert.deepEqual(scenesFor(c,'go',0,c.life),[],'viewing the same scene again')
  assert.equal(seed,random)
  assert.equal(JSON.stringify([before,c.life]),snapshot)
  for(const id of ids)seen.add(id)
}
function play(c,action,want,n){
  const before=c.life
  act(c,action,n)
  check(c,action,n,before,want)
}
check(base,'begin',null,null,1)
play(base,'retinueSelect',[],1)
play(base,'retinuePick',89,1)
play(base,'retinueHear',({commend:84,impeach:85,rumor:86})[base.life.court.docket.kind])
const d=base.life
function simulate(action,want,after,before={},n){
  check({life:{...d,...before,...after}},action,n,{...d,...before},want)
}
for(let i=0;i<4;i++){
  const c=structuredClone(base)
  c.life.turn=9*i
  play(c,'royalOpen',[]);play(c,'royalClose',[])
  play(c,'royalOpen',[]);play(c,'royalReply',29+i,1);play(c,'royalClose',[])
}

const welcome={first:me,target:me,rival:-1,stage:'welcome',bond:1}
const people=patch=>d.people.map((p,i)=>i===me?{...p,...patch}:p)
simulate('next',2,{night:welcome})
simulate('next',10,{night:welcome,people:people({visits:1})})
simulate('next',38,{night:welcome,people:people({visits:1,confirmed:0})})
// Even with conception already rolled, only the diagnosis may reveal it.
simulate('showArt',5,{night:{...welcome,stage:'result',art:0},people:people({confirmed:0})},
  {night:{...welcome,stage:'art'}},0)
// Episode branch numbers are not talent indices and must not award unrelated CGs.
simulate('showArt',[],{night:{...welcome,stage:'result',art:0,episode:{id:0}}},{night:{...welcome,stage:'art',episode:{id:0}}},0)
for(let i=0;i<8;i++){
  const c=structuredClone(base)
  c.life.night={...welcome,bond:i};c.life.ap=0
  c.life.people[me].visits=2
  play(c,'welcome',11+Math.min(5,i),0)
  play(c,'talkNight',[],0)
  play(c,'showArt',5+i%5,i%5)
  c.life.people[me].confirmed=c.life.turn
  play(c,'pulse',37)
  simulate('explore',17+Math.min(6,i),{royal:{kind:'garden',at:0,variant:0,tier:i}})
}
for(const [id,at,variant] of [[24,0,1],[25,0,2],[26,1,0],[27,3,0],[28,7,0]])
  simulate('explore',id,{royal:{kind:'garden',at,variant,tier:1}})
for(const [step,answer,id] of [[0,0,33],[0,1,34],[0,2,[]],[2,0,4],[2,1,[]],[2,2,36]]){
  const c=structuredClone(base)
  c.life.royal={kind:'vow',step,answer:-1,tier:6}
  c.life.people[me].milestone=step
  play(c,'royalReply',id,answer)
}
simulate('rise',35,{royal:{kind:'vow',step:1}})
simulate('next',95,{night:{stage:'away',first:me,rival:other,target:other}})
simulate('next',96,{night:{stage:'alone'}})
simulate('next',[],{night:{stage:'away',first:other,target:other},beloved:other})

// Both variants of every age, plus a foster child and a different household.
const child=newChild(h,{mother:me,born:0,boy:true,name:'小满'})
for(const boy of [true,false])
  simulate('rise',boy?39:40,{children:[{...child,boy}],royal:{kind:'birth',child:0}})
const samples=[[41,42],[43],[44,45],[46,47],[48,49,50],[52,51],[54,53],[55,56]]
for(const [stage,ids] of samples.entries())for(const [i,id] of ids.entries()){
  const c=structuredClone(base)
  c.life.turn=milestones[stage]
  c.life.children=[{...child,stage,seed:id===49?5:i+1,boy:id!==56,mother:id===50?other:me}]
  c.life.nursery={page:'story',index:0,filter:0}
  play(c,'heirAnswer',id,0)
}
const foster={...child,guardian:other},away={...foster,mother:other}
simulate('heirMove',57,{children:[foster]},{children:[child]})
simulate('heirMove',58,{children:[child]},{children:[foster]})
simulate('rise',[],{children:[{...away,stage:1}]},{children:[away]})
for(let turn=0;turn<36;turn++){
  const f=feast(turn)
  if(f?.turn===turn)simulate('feastAttend',59+[1,2,4,5,7,8,9,12].indexOf(f.month),
    {festival:{stage:'play'}},{turn,festival:{stage:'invite'}})
}
for(let art=0;art<4;art++)for(const score of [66,67,100])
  simulate('feastOffer',score<67?[]:67+art,{festival:{stage:'result',review:{art,score}}})

const edict={kind:'edict',i:me,from:8,to:9,text:'迁至凤仪宫。'}
for(const [from,to,id] of [[8,9,3],[0,1,71],[5,6,72],[5,4,74]])
  simulate('rise',id,{writs:[{...edict,from,to}]})
simulate('rise',[],{writs:[{...edict,i:other}]})
simulate('rise',[],{writs:[edict],royal:{kind:'letter'}})
simulate('royalClose',3,{royal:null},{writs:[edict],royal:{kind:'letter'}})
simulate('rankAccept',73,{writs:[]},{writs:[edict]})
for(const [kind,id] of [['ask',75],['delay',76]])simulate('rise',id,{writs:[{...edict,kind}]})
for(const [i,kind] of ['rumor','slander','divide','frame','poison'].entries()){
  const affair={kind,actor:me,target:other,stage:'defend',success:false}
  simulate('schemeCommit',77+i,{affair})
  simulate('schemeDefend',82,{affair:{...affair,stage:'result'}},{affair})
  simulate('next',[],{affair:{kind,actor:-1,target:me,stage:'result',success:true}})
}
for(const [i,kind] of ['commend','impeach','rumor'].entries()){
  const court={...d.court,docket:{start:0,i:other,kind}}
  simulate('rise',[],{court})
  simulate('observe',[83,84+i],{court:{...court,heard:0}},{court})
}
const office=rank=>({...d.court,clans:d.court.clans.map((x,i)=>i===me?{...x,rank}:x)})
for(const [from,to,id] of [[9,8,87],[0,9,87],[1,2,88],[9,0,88]])
  simulate('rise',id,{turn:2,court:office(to)},{turn:1,court:office(from)})
const cold={...d.staff,coldScene:2}
simulate('retinueAnswer',90,{staff:d.staff},{staff:{...d.staff,talking:true}})
simulate('schemeFinish',91,{affair:null},{staff:cold,affair:{stage:'result'}})
simulate('retinueAnswer',92,{staff:d.staff},{staff:cold})
const visit=phase=>({trip:{peer:other,phase}})
simulate('knock',93,visit('met'),visit('gate'))
simulate('talk',94,visit('done'),visit('met'),5)
for(const [i,at] of [2,6,9].entries())simulate('explore',97+i,{ap:4},{at})
simulate('rise',100,{turn:30},{turn:29})
simulate('rise',101,{succession:{...d.succession,crown:0}})
simulate('heirCounsel',102,{nursery:{page:'result'}},{nursery:{page:'contest'}})
const home={children:[],lastVisit:-1},grand={...home,children:[{born:2}]}
for(const boy of [true,false])simulate('heirWed',boy?103:104,{weddings:{0:home}},{children:[{...child,boy}]})
simulate('rise',105,{weddings:{0:grand}},{weddings:{0:home},children:[child]})
simulate('rise',[],{weddings:{0:grand}},{weddings:{0:home},children:[away]})
simulate('heirVisit',106,{weddings:{0:{...grand,lastVisit:113}}},{turn:113,weddings:{0:grand},children:[child]})
assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:106},(_,i)=>i+1))
console.log('PASS 106 scene triggers, choice timing, hidden events and side-effect checks')

const {cards,artURL,cleanBook,readAlbum,collect,pendingAlbum,viewed,mergeAlbum,unreadAlbum,exportAlbum}=await mod('album')
assert.deepEqual(cards.map(c=>c.id),[...seen].sort((a,b)=>a-b))
assert.equal(new Set(cards.map(c=>c.chapter)).size,11)
const images=new Set()
for(const path of [...cards.map(c=>artURL(c.id)),'game/art/cg/previews.webp','game/art/cg/kin.webp']){
  const bytes=readFileSync(new URL('../'+path,import.meta.url))
  assert.equal(bytes.toString('ascii',8,12),'WEBP')
  images.add(bytes.toString('base64'))
}
assert.equal(images.size,108)
const store=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
}})
assert.deepEqual(collect([89,89,107],1,0).show,[89])
assert.deepEqual(readAlbum(),{})
assert.deepEqual(pendingAlbum(),{89:{turn:1,count:1}})
assert.equal(unreadAlbum(),true)
assert.equal(viewed(12),false)
assert.equal(viewed(89),true)
assert.equal(unreadAlbum(),false)
assert.equal(viewed(89),true)
assert.equal(readAlbum()[89].count,1)
assert.deepEqual(collect([84],1,0,true).show,[84])
assert.deepEqual(collect([3,90],1,0,true).show,[3,90])
assert.equal(readAlbum()[90],undefined)
assert.deepEqual(Object.keys(pendingAlbum()),['3','84','90'])
for(const id of [3,84,90])viewed(id)
assert.deepEqual(collect([89,90,95],2,1).show,[95])
assert.deepEqual(collect([89,89,90],2,2).show,[89,90])
assert.deepEqual(collect([40],3,3).show,[])
assert.deepEqual(readAlbum()[89],{count:3,turn:1,source:'viewed'})
assert.deepEqual(readAlbum()[40],{count:1,turn:3,source:'kept'})
assert.deepEqual(collect([40],4,1,true).show,[40])
viewed(40)
assert.deepEqual(collect([40],4,1,true).show,[])
assert.deepEqual(collect([40],4,0,true).show,[])
assert.deepEqual(collect([40],5,0,false).show,[40])
assert.equal(readAlbum()[40].source,'viewed')
assert.deepEqual(cleanBook({5:{turn:0,count:0},6:{turn:0,count:'5'},107:{turn:0,count:1}}),{})
const partial={89:{count:1,turn:0},50:{count:4,turn:5}}
mergeAlbum(partial);mergeAlbum(partial)
assert.equal(readAlbum()[89].count,3)
assert.equal(readAlbum()[89].source,'viewed')
assert.deepEqual(readAlbum()[50],{count:4,turn:5,source:'legacy'})
assert.deepEqual(collect([50],6,0,true).show,[50])
assert.equal(readAlbum()[50].source,'legacy')
viewed(50)
assert.equal(readAlbum()[50].source,'viewed')
assert.deepEqual(Object.keys(pendingAlbum()),['95'])
assert.equal(readAlbum()[95],undefined)
assert.equal(store.size,1)
const file=exportAlbum()
assert.equal(file[95],undefined)
assert.deepEqual(file.pending,{95:{turn:2,count:1}})
const restored=await import('../game/album.js?test=restored')
assert.deepEqual(restored.readAlbum(),readAlbum())
assert.deepEqual(restored.pendingAlbum(),pendingAlbum())
restored.viewed(95)
assert.equal(unreadAlbum(),false)
assert.equal(readAlbum()[95].count,1)
mergeAlbum(file)
assert.deepEqual(pendingAlbum(),{})
assert.equal(readAlbum()[95].source,'viewed')
assert.equal(unreadAlbum(),false)
delete globalThis.localStorage
assert.equal(collect([4],6,0).saved,false)
assert.equal(readAlbum()[4],undefined)
assert.equal(viewed(4),false)
assert.equal(readAlbum()[4].count,1)
assert.equal(exportAlbum()[4].source,'viewed')
console.log('PASS 106 unique pictures, pending vs viewed, same-turn reveals, explicit collection mode, legacy backups, refresh and storage fallback')
