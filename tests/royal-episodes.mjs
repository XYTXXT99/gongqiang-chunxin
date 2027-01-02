import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {housed} from './housed.mjs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,allocate}=await mod('character')
const {startSelection,advance}=await mod('selection')
const {begin,household}=await mod('life')
const {episodes,pickEpisode,startEpisode,finishEpisode,question,outcome,restoreEpisodeBook,isFollow}=await mod('royal-episodes')
const {royalAct,restoreRoyal}=await mod('heart')
const {continueNight,restoreNight}=await mod('lantern')
const {record}=await mod('records')
let seed=72395;Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const copy=x=>JSON.parse(JSON.stringify(x))
let c
for(let k=0;k<100;k++){
 c=fresh();allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let j=0;j<5;j++)c.selection=advance(c,1)
 if(c.selection.step===5){c.life=begin(c);housed(c);break}
}
const h=household(c),me=h.me
let roots=0,branches=0,followups=0
for(const [id,e] of episodes.entries()){
 assert.equal(e.paths.length,3);assert.equal(e.follow.length,2);roots++
 const distinct=new Set()
 for(let a=0;a<3;a++)for(let b=0;b<2;b++){
  const x={id},o=outcome(x,a,b)
  assert(o.text&&o.first&&o.second);distinct.add(o.text);branches++
  const d=copy(c.life),p=d.people[me];d.turn=12;d.ap=0;d.at=-1;d.event=d.story=d.trip=d.royal=null
  p.affection=400;p.confirmed=-1
  startEpisode(p,x)
  if(e.mode==='night'){
   d.night={stage:'talk',target:me,first:me,rival:-1,welcome:0,answer:-1,art:-1,delta:0,show:1,tone:1,companion:false,bond:3,heartDelta:0,episode:x}
   assert.deepEqual(restoreNight(d,copy(d.night),me),d.night)
   continueNight(h,d,'talkNight',a,record)
   assert.deepEqual(restoreNight(d,copy(d.night),me),d.night)
   continueNight(h,d,'showArt',b,record)
   assert.deepEqual(restoreNight(d,copy(d.night),me),d.night)
  }else{
   p.lastRoyalAudience=d.turn
   d.royal={kind:'audience',tier:3,answer:-1,delta:0,episode:x,second:-1,credit:0}
   royalAct(h,d,'royalReply',a,record);assert.equal(d.royal.delta,0)
   const temp=copy(d);restoreRoyal(temp,copy(d),me,h);assert.deepEqual(temp.royal,d.royal)
   royalAct(h,d,'royalEpisodeEnd',b,record)
   restoreRoyal(temp,copy(d),me,h);assert.deepEqual(temp.royal,d.royal)
  }
  assert.deepEqual(p.imperialBook.pending,[{id,first:a,second:b,at:12}])
  assert.deepEqual(restoreEpisodeBook(p,12).imperialBook,p.imperialBook)
  const f={id,first:a,second:b}
  assert(question(f).ask===e.paths[a].ends[b].later)
  for(let j=0;j<2;j++){assert(outcome(f,j,4).text);followups++}
  finishEpisode(p,f,0,4,18);assert.equal(p.imperialBook.pending.length,0)
 }
 assert.equal(distinct.size,6)
}
for(let king=0;king<6;king++)for(const mode of ['night','day']){
 const hh={...h,emperorId:king},d=copy(c.life),p=d.people[me];d.turn=10;p.affection=350
 let seen=new Set()
 for(let j=0;j<100;j++){
  const x=pickEpisode(hh,d,me,3,mode,.55);if(!x)break
  assert(!isFollow(x))
  if(seen.has(x.id)){assert.equal(mode,'day');assert(p.imperialBook.seen.indexOf(x.id)<3);break}
  seen.add(x.id);startEpisode(p,x)
 }
 assert(seen.size>=5,king+' '+mode+' '+seen.size)
}
console.log('PASS '+roots+' distinct scenes, '+branches+' authored outcomes, '+followups+' follow-up replies, head/branch/result restore and no immediate repeats')
