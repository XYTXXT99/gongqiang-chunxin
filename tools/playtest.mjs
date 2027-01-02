// Replay auto-allocated characters through game actions. No browser saves.
// e.g. node tools/playtest.mjs child 2 2 12
// People not in the starting household enter through the normal selection rules.
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=name=>import('../game/'+name+'.js?v='+build)
const {fresh,allocate,family}=await mod('character')
const {startSelection,advance,gateChoice}=await mod('selection')
const {act,begin,household,restoreGame,costs}=await mod('life')
const {mailBlock}=await mod('heart')
const {staffStage}=await mod('retinue')
const {feasts,signupBlock,entryFor,festivalStage,prepBlock}=await mod('festival')
const {canRise}=await mod('lantern')
const {awaiting,taskBlock}=await mod('rank')
const {fineOf}=await mod('traits')
const {request}=await mod('years')
const {sealCase,commission}=await mod('rank')
const {careBlock}=await mod('heirs')
const {preview,quote,dangerActive}=await mod('intrigue')
const {moveOptions}=await mod('ministry')
const {inquiryBlock,canPlot}=await mod('inquest')
const {standingCase}=await mod('rank')
let seed=0
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const argmax=xs=>xs.indexOf(Math.max(...xs))
function start(id){
 seed=(id*2701393+6713)>>>0
 for(let i=0;i<100;i++){
  const c=fresh()
  allocate(c)
  c.stage='done';c.selection=startSelection(c)
  for(let j of [0,argmax(c.stats.slice(6)),0])c.selection=advance(c,j)
  if(c.selection.gate)c.selection=gateChoice(c,0)
  for(let j=0;j<2;j++)c.selection=advance(c,0)
  if(c.selection.step!==5)continue
  c.life=begin(c)
  return c
 }
}
function run(id,mode,years=10){
 let c=start(id),h=household(c),me=h.me,init=h.rows[me],stop=years*36
 const top=argmax(c.stats.slice(6)),daily=mode!=='idle'
 const route=mode==='shadow'?3:mode==='close'?5:['child','elder','heart','scheme','duty','friend','clan'].indexOf(mode)
 let lastPlot=-1
 const result={id,mode,name:init.name,king:h.world.king.name,family:family(c),start:init.level,peak:init.level,crown:null}
 let prev=init.level, warned=new Set(),guardResponses=0
 function go(a,n){
   const poison=a==='schemeCommit'&&c.life.scheme.kind==='poison'
   act(c,a,n)
   if(poison&&!result.crown){
     result.use=(result.use||0)+1
     if(c.life.affair?.success)result.success=(result.success||0)+1
   }
 }
 function move(loc){
   if(c.life.at===loc)return
   go('go',loc)
   // Returning home may open the attendant's report before the chosen action.
   if(staffStage(c.life)==='news')go('retinueHear')
 }
 for(let j=0;j<60000;j++){
  const d=c.life,p=d.people[me],t=d.turn
  if(dangerActive(d,me))warned.add(p.perilUntil)
  if(d.people.length!==h.rows.length)h=household(c)
  if(p.office!==prev){
    prev=p.office
    result.peak=Math.max(prev,result.peak)
    if(prev===9&&result.crown===null){
      result.crown=t
      result.reason=d.log.find(e=>e.text.includes('册立中宫'))?.text
      result.children=d.children.filter(k=>k.mother===me).length
    }
  }
  if(p.dead||t>=stop){
    restoreGame(JSON.parse(JSON.stringify(c)))
    return {...result,end:t,final:p.office,alive:!p.dead,warnings:warned.size,guardResponses,death:p.dead?d.log.find(e=>e.text.includes(init.name)&&e.text.includes('离世'))?.text:null}
  }
  if(d.night){
    if(d.night.stage==='intercept')go('intercept',0)
    else if(d.night.stage==='welcome')go('welcome',0)
    else if(d.night.stage==='talk')go('talkNight',0)
    else if(d.night.stage==='art')go('showArt',d.night.episode?0:top)else if(!canRise(h,d))go('pulse')
    else go('rise')
    continue
  }
  if(awaiting(d)){if(d.writs[0].kind==='ask')go('queenReply',0);else go('rankAccept');continue}
  let staff=staffStage(d)
  if(staff){if(staff==='pick')go('retinuePick',0);else if(staff==='cold')go('retinueAnswer',0);else go('retinueHear');continue}
  let fest=festivalStage(d)
  if(fest){if(fest==='invite')go(daily?'feastAttend':'feastSkip');else if(fest==='play')go('feastPlay',0);else if(fest==='offer')go('feastOffer',0);else go('feastDone');continue}
  if(d.nursery){if(d.nursery.page==='story')go('heirAnswer',0);else go('heirBack');continue}
  if(d.royal){go(d.royal.answer<0?'royalReply':'royalClose',0);continue}
  if(d.trip){
   let q=d.trip.phase
   if(q==='gate')go('knock')
   else if(q==='met')go('talk',p.silver>=18?1:0)
   else go('dismiss')
   continue
  }
  if(d.affair){let ph=d.affair.stage;if(ph==='plead')go('schemePlead',0);else if(ph==='defend')go('schemeDefend',0);else go('schemeFinish');continue}
  if(d.event){go('resolve',0);continue}
  if(d.story){go('story',0);continue}
  if(daily&&process.env.GUARD_WARNINGS!=='0'&&dangerActive(d,me)&&p.wardUntil<=t&&d.ap){
    move(-1);go('schemeProtect');go('schemeGuard');guardResponses++;continue
  }
  if(!daily||p.banUntil>t){go('next');continue}
  if(mode==='adapt'||route>=0){
   const q=request(h,d),order=sealCase(h,d,h.rows[me])
   const fs=feasts(d,1),slot=fs.findIndex(e=>!signupBlock(d,me,e)),prep=fs.findIndex(e=>!prepBlock(d,me,entryFor(d,me,e.turn,e)))
   const buddies=d.links[me].map((v,i)=>[i,v]).filter(([i,v])=>i!==me&&!d.people[i].dead&&d.people[i].banUntil<=t).sort((a,b)=>b[1]-a[1])
   const friend=buddies.slice(0,4).filter(([i,v])=>v<(mode==='close'?72:43)).at(0)
   const talents=fineOf(c,p.gains).slice(6),weak=talents.indexOf(Math.min(...talents)),jobs=p.serviceBook.jobs,k=commission(h,d)
   const needNow=!jobs.some(j=>Math.floor(j[0]/9)===Math.floor(t/9)&&j[1]===k&&j[2]>0)
   const newest=[0,1,2,3].map(x=>jobs.findLastIndex(j=>j[1]===x&&j[2]>0))
   const plan=needNow?k:argmax(newest.map((v,i)=>-v*2000+talents[[2,3,0,1][i]]-(jobs.at(-1)?.[1]===i?20000:0)))
   const v=p.serviceBook.voice
   const eligible=route>=0&&p.office<9&&p.energy>=9&&!v.pending&&(v.sent<0||Math.floor((v.sent+6)/9)<Math.floor((t+6)/9))&&!standingCase(h,d,h.rows[me]).offers[route].why
   const kid=route===0?d.children.findIndex(k=>k.mother===me&&!careBlock(d,k,me,0)&&k.bonds[me]<78):-1
   if(route===3){
     const index=p.inquest.files.findIndex(f=>!inquiryBlock(d,me,f))
     if(index>=0){move(-1);go('schemeOpen',-1);go('schemeTab',3);go('schemeInquire',10+2*p.inquest.files[index].id);continue}
   }
   if(mode==='shadow'&&t%5===0&&(p.caseAt<0||t-p.caseAt>=9)&&p.banUntil<=t&&lastPlot!==t&&p.energy>=6&&p.inquest.clout<58&&d.ap>1){
     lastPlot=t
     const drug=0
     const fare=quote(h,d,me,drug,false)
     const other=h.rows.filter(r=>r.i!==me&&d.links[me][r.i]<=19&&!d.people[r.i].dead&&d.people[r.i].banUntil<=t&&!p.inquest.targets.some(v=>v[0]===r.i&&t-v[1]<18)).sort((a,b)=>d.people[b.i].office-d.people[a.i].office)
     if(other.length&&canPlot(d,me,'minor')){
       const a=other[0];move(-1);go('schemeOpen',a.i)
       const med=t%15===0&&(!fare.reason||p.stock[drug])
       if(med){
         go('schemeKind',4);go('schemeDrug',drug)
         if(!p.stock[drug]){go('schemeTab',1);go('schemeBuy',drug);go('schemeTab',0)}
       }
       const estimate=preview(h,c.life,c.life.scheme,me,true)
       if(estimate.exposure>43||estimate.reason)go('schemeClose')
       else go('schemeCommit')
       continue
     }
   }
   if(mode==='shadow'&&p.wardUntil<=t&&p.alertAt>=t-3&&p.alertAt>=0){go('schemeOpen');go('schemeTab',2);go('schemeGuard');continue}
   if(mode==='scheme'&&t%8===0&&lastPlot!==t&&p.energy>=6&&p.inquest.clout<50){
     lastPlot=t
     const other=h.rows.filter(r=>r.i!==me&&!d.people[r.i].dead&&d.people[r.i].banUntil<=t).sort((a,b)=>d.people[b.i].office-d.people[a.i].office)
     const choices=other.flatMap(r=>['rumor','frame','slander'].map((kind,index)=>{
       const x=preview(h,d,{page:0,target:r.i,scene:0,listener:-2,kind,drug:0})
       return {...x,who:r.i,slot:[0,3,1][index],v:x.chance-1.5*x.exposure+d.people[r.i].office*3-(p.inquest.targets.some(a=>a[0]===r.i&&t-a[1]<18)?50:0)}
     })).filter(a=>!a.reason).sort((a,b)=>b.v-a.v)
     if(choices.length&&choices[0].exposure<37){
       const a=choices[0];move(-1);go('schemeOpen',a.who);go('schemeKind',a.slot);go('schemeCommit');continue
     }
   }
   if(route===6&&d.court.clans[me].merit-d.court.clans[me].heat<90&&!moveOptions(h,d,me,me)[0].block){move(-1);go('courtMove',{i:me,n:0})}
   else if(eligible&&(route!==3||p.inquest.clout>=(mode==='shadow'?41:28))){move(-1);go('rankPlea',route)}
   else if(kid>=0){move(-1);go('heirOpen');go('heirSelect',kid);go('heirCare',0)}
   else if(!taskBlock(d,me)&&(route<0||route===4||order||p.office===9||t%6===0)){
    move(-1)
    go('rankDuty',order&&(order.trial!==0||p.silver>=order.cost)?4+(order.trial>=0?order.trial:p.silver>=order.cost?0:1):plan)
   }
   else if(q){move(-1);go('yearAnswer',p.silver>=q.price+18?0:1)}
   else if(slot>=0){move(11);go('feastSign',top+4*slot)}
   else if(prep>=0){move(11);go('feastPrep',1+prep*2)}
   else if(!mailBlock(d,me)){move(-1);go('royalOpen')}
   else if(p.energy<12){move(-1);go('do',4)}
   else if(!p.walksBook.today.includes(7)&&(p.lastGarden!==t||p.elder+init.initialRegard<65)){move(7);go('explore',route===1?0:1)}
   else if((route===5||route<0)&&friend&&!p.seen.length){move(-1);go('call',{invite:false,peer:friend[0]})}
   else if(talents[weak]<800&&p.energy>=costs[weak]){move(-1);go('do',weak)}
   else if(p.energy<40){move(-1);go('do',4)}
   else go('next')
  }else throw Error('unknown mode')
 }
 throw Error('run did not reach target')
}
const [mode='child',lo='2',hi=lo,years='12']=process.argv.slice(2)
if(!['child','elder','heart','duty','friend','adapt','scheme','idle','clan','close','shadow'].includes(mode)
  ||![lo,hi,years].every(x=>Number.isSafeInteger(+x)&&+x>0)||+hi<+lo)throw Error('Expected mode, first ID, last ID, years')
for(let id=+lo;id<=+hi;id++)console.log(JSON.stringify(run(id,mode,+years)))
