import {birthdayOf} from './birthday.js?v=2800'
import {festivals,program} from './festival-tales.js?v=2800'
import {styles,tributeResult,preferredStyle} from './tribute.js?v=2800'
import {fineOf} from './traits.js?v=2800'
import {favoredArt} from './lantern.js?v=2800'
import {moveHeart} from './heart.js?v=2800'
import {prestige,atDesk,initiative} from './rank.js?v=2800'
import {record,publicDeed,familyEcho} from './records.js?v=2800'
import {report,staffStage} from './retinue.js?v=2800'

export const office=11
export const artNames=['音律','舞艺','才学','刺绣']
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const allowed=(d,i)=>!d.people[i].dead&&d.people[i].banUntil<=d.turn
const month=t=>Math.floor(t/3)
const invalid=()=>{throw Error('节令名帖不完整，无法读取。')}

// A ticket is addressed by (turn, festival id). Keep the original program id
// when moving the imperial birthday. Two feasts can share a day, never a ticket.
export function annualFeasts(day){
  return festivals.map(e=>e.royal?
    {...e,id:e.month,month:1+Math.floor(day/3),xun:day%3}:{...e,id:e.month})
    .sort((a,b)=>a.month-b.month||a.xun-b.xun||a.id-b.id)
}
const calendars=Array.from({length:36},(_,day)=>annualFeasts(day))
function monthEvents(day,m){
  return calendars[day].filter(e=>e.month===(m+2)%12+1).map(e=>({...e,turn:m*3+e.xun}))
}
export const feasts=(d,ahead=0)=>monthEvents(d.festival.day??10,month(d.turn)+ahead)
const same=(x,e)=>x.turn===e.turn&&x.id===e.id
function pending(d){
  return feasts(d).filter(e=>e.turn===d.turn&&!d.festival.history?.some(x=>same(x,e)))
}
// Numeric calls read the pre-0.17 calendar for older timeline consumers.
// During a double banquet, a result belongs to the feast just recorded.
export function feast(d,ahead=0,slot=0){
  if(typeof d==='number')return monthEvents(10,month(d)+ahead)[slot]??null
  if(ahead)return feasts(d,ahead)[slot]??null
  if(d.festival.stage==='result')return feasts(d).find(e=>same(d.festival.history[0],e))
  return pending(d)[0]??null
}
export const dateOf=e=>['','正','二','三','四','五','六','七','八','九','十','冬','腊'][e.month]+'月'+['上旬','中旬','下旬'][e.xun]
export function entryFor(d,i,turn,event=turn===d.turn?feast(d):null){
  return d.festival.entries.find(x=>x.i===i&&x.turn===turn&&(!event||x.id===event.id))
}
export function episode(h,event,d){
  // Keep an interrupted old banquet on its original story until it ends.
  const count=d?.festival?.legacy?2:event.episodes.length
  const tale=event.episodes[((h.seed>>>(event.id??event.month))+Math.floor((event.turn+6)/36))%count]
  if(!tale.echo||!d)return tale
  const last=d.festival.history.find(x=>x.id===event.id&&x.turn===event.turn-36)
  const echo=tale.echo[last?.choice]
  return echo?{...tale,text:tale.text+echo}:tale
}
export function festivalStage(d){
  return d?.festival?.stage&&atDesk(d)&&!d.writs.length&&!staffStage(d)&&!d.people[d.staff.owner].dead?d.festival.stage:''
}
export function arrive(d){
  const f=d.festival
  if(!f.announce||!d.staff.chosen||d.staff.page!==-1||!d.ap)return
  f.announce=false
  const events=feasts(d,1)
  if(!events.length)return
  const notice=events.map(event=>{
    const when=event.month===1?'来年正月':'下月'
    return when+['上旬','中旬','下旬'][event.xun]+'是'+event.name+'。'+event.invite
  }).join('')
  report(d,notice+(events.length>1?'两场宴会可以分别报名献礼。':'')+'想参加献礼的话，本月内去尚衣局报名就好。','节令')
}
export function startFestival(h,d){
  d.festival={day:birthdayOf(h,d,-2),entries:[],stage:'',choice:-1,gain:'',review:null,history:[],announce:false}
  festivalMorning(h,d,true)
}
function nextInvite(h,d){
  const f=d.festival
  f.stage='';f.choice=-1;f.gain='';f.review=null
  delete f.legacy
  for(const event of pending(d)){
    if(d.ap&&allowed(d,h.me)){
      f.stage='invite'
      break
    }
    settle(h,d,event,false)
  }
}
export function festivalMorning(h,d,joining=false){
  const f=d.festival
  f.entries=f.entries.filter(x=>x.turn>=d.turn)
  if(joining||d.turn%3===0){
    f.announce=!!feast(d,1)
    arrive(d)
  }
  if(d.ap&&!d.people[h.me].dead&&!f.stage)nextInvite(h,d)
}

// The office assigns a different piece to each early applicant in a given art.
// Once all four are in use two guests can perform different takes on one theme.
export const giftName=(e,x)=>program(e,e.turn,x.variant)[x.art]
export function proposal(d,event,art){
  const n=d.festival.entries.filter(x=>same(x,event)&&x.art===art).length
  return {art,variant:n%4}
}
export function signupBlock(d,i,event){
  if(!d.ap||!event||!feasts(d,1).some(e=>same(e,event)))return '已经封帖。'
  if(!allowed(d,i))return '禁足中，不便出门。'
  return entryFor(d,i,event.turn,event)?'已经递过名帖。':''
}
export function prepBlock(d,i,x){
  if(!x||!d.ap||x.turn<=d.turn)return '宴期已至。'
  if(!allowed(d,i))return '禁足中，不便出门。'
  if(x.prep>=2)return '已备妥'
  if(x.last===d.turn)return '本旬已筹备'
  return d.people[i].energy<6?'精力不足':''
}
function sign(d,i,event,art){
  const why=signupBlock(d,i,event)
  if(why||!int(art,0,3))throw Error(why||'请先择一件节礼。')
  const x={i,id:event.id,turn:event.turn,...proposal(d,event,art),prep:0,last:-1}
  d.festival.entries.push(x)
  d.people[i].at=office
  return event.name+' · 已向尚衣局递上名帖，献「'+giftName(event,x)+'」。'
}
const practice=['把最易断开的两句连弹了几回。','换了双软底鞋，重新量过场中步子。','又斟酌了两处用字，誊清一遍。','对着日光理开丝线，补齐边角的暗针。']
function prepare(d,i,event){
  const x=event&&entryFor(d,i,event.turn,event),why=prepBlock(d,i,x)
  if(why)throw Error(why)
  x.last=d.turn;x.prep++
  d.people[i].at=office
  d.people[i].energy-=6
  return '「'+giftName(event,x)+'」'+practice[x.art]+'　筹备 '+x.prep+'/2　精力 −6'
}
export function deskAction(h,d,action,n){
  if(d.at!==office||d.story||d.trip||d.night||d.event||d.scheme||d.royal||d.nursery||d.affair||
    !d.ap||!allowed(d,h.me))throw Error('请到尚衣局的礼案前。')
  let line
  if(action==='feastSign'&&int(n,0,7))line=sign(d,h.me,feast(d,1,Math.floor(n/4)),n%4)
  else if(action==='feastPrep'&&int(n,0,3))line=prepare(d,h.me,feasts(d,n%2)[Math.floor(n/2)])
  else throw Error('请重新查看名帖。')
  record(d,line)
  d.news=line
}
export function npcFestival(h,d,r){
  const i=r.i,p=d.people[i]
  if(!allowed(d,i))return false
  const events=feasts(d,1).filter(e=>!entryFor(d,i,e.turn,e))
  const upcoming=events.length>1&&r.entry.dice[0]<.5?events[1]:events[0]
  const keen=initiative(h,r)>.81
  if(upcoming&&Math.random()<[.046,.067,.045,.032,.074][r.nature]+(keen?.085:0)){
    const options=fineOf(r.p,p.gains).slice(6).map((v,j)=>v+Math.random()*270+(j===favoredArt[h.emperorId]?90:0))
    sign(d,i,upcoming,options.indexOf(Math.max(...options)))
    return true
  }
  const x=d.festival.entries.filter(y=>y.i===i&&!prepBlock(d,i,y)).sort((a,b)=>a.turn-b.turn)[0]
  if(x&&p.energy>=24&&Math.random()<(keen?.34:.17)){
    prepare(d,i,feasts(d,month(x.turn)-month(d.turn)).find(e=>same(e,x)))
    return true
  }
  return false
}
function benefit(h,d,i,fx,event){
  const p=d.people[i],r=h.rows[i],m=d.staff.homes[i].crew[0]
  function give(obj,key,label,n,cap){
    const delta=Math.max(0,Math.min(n,cap-obj[key]))
    obj[key]+=delta
    return [label,delta]
  }
  switch(fx){
    case 'heart':return ['皇帝好感',moveHeart(h,d,i,6,'festival')]
    case 'elder':return give(p,'elder','太后好感',2,100-r.initialRegard)
    case 'bond':return give(m,'bond',m.name+'好感',6,100)
    case 'energy':return give(p,'energy','精力',14,100)
    case 'prestige':return ['威望',prestige(d,i,2,event.name+'赴宴')]
    case 'silver':return give(p,'silver','银两',5,20000000)
    default:{
      const art=Number(fx.slice(-1)),stat=6+art
      return give(p.gains,stat,artNames[art],Math.min(6,999-fineOf(r.p,p.gains)[stat]),999)
    }
  }
}
function play(h,d,i,event,choice){
  const option=episode(h,event,d).options[choice]
  if(!int(choice,0,2)||!option)throw Error('请重新选择。')
  const [label,delta]=benefit(h,d,i,option.fx,event)
  if(i===h.me){
    d.festival.choice=choice
    d.festival.gain=label+(delta?' +'+delta:'已满')
    record(d,event.name+' · '+option.label+'。'+option.line+'　'+d.festival.gain,4)
  }
}
// One resolution per feast. Only the guest's own review and the prize read
// aloud at the banquet are public; private standings stay in each household.
function settle(h,d,event,attend,style){
  const f=d.festival,me=h.me,booked=entryFor(d,me,event.turn,event)
  const contenders=[]
  for(const r of h.rows){
    const i=r.i,player=i===me
    if(!allowed(d,i)||player&&!attend)continue
    const x=entryFor(d,i,event.turn,event)
    const coin=(salt)=>((Math.imul(h.seed^Math.imul(r.index+1,7919)^Math.imul(event.turn+salt,104729)^Math.imul(event.id,65537),0x9e3779b1)>>>0)/4294967296)
    if(!player){
      if(!x&&coin(7)<.28)continue
      play(h,d,i,event,Math.floor(coin(23)*3))
    }
    if(!x)continue
    const route=player?style:coin(41)<.45?preferredStyle(h):Math.floor(coin(85)*styles.length)
    const result=tributeResult(h,d,i,event,x,route)
    contenders.push({i,art:x.art,variant:x.variant,result,tie:coin(103)})
  }
  contenders.sort((a,b)=>b.result.score-a.result.score||b.tie-a.tie)
  const winner=contenders[0]?.result.tier>=2?contenders[0]:null
  let news=''
  if(winner){
    const x=winner,i=x.i,p=d.people[i],silver=Math.min(12,20000000-p.silver)
    p.silver+=silver
    const who=h.rows[i].rank+h.rows[i].name
    news=who+'凭「'+giftName(event,x)+'」拔得头筹，获赏纹银 '+silver+' 两。'
    familyEcho(d,i,4,1,event.name+'献礼夺魁')
  }else if(contenders.length)news='这一席礼毕，陛下未点头名。'
  else news='今岁无人献礼，席上只行家宴。'
  // The public roll is in seating order. It never encodes the private scores.
  const roll=contenders.map(x=>({i:x.i,art:x.art,variant:x.variant})).sort((a,b)=>a.i-b.i)
  for(const x of roll){
    const line=x.i===winner?.i?news:h.rows[x.i].name+'献「'+giftName(event,x)+'」。'
    publicDeed(d,x.i,event.name+' · '+line,'festival')
  }
  const mine=contenders.find(x=>x.i===me)?.result
  const self=mine?'「'+giftName(event,booked)+'」'+mine.title+' · '+mine.score+' 分。'+mine.changes:
    attend?'随席同乐。':allowed(d,me)?'辞宴，在宫中歇下。':'因禁足没去宴会，尚衣局免去了这次礼数。'
  const summary=event.name+' · '+self+'　'+news
  record(d,summary,mine||winner?6:4)
  f.history.unshift({turn:d.turn,id:event.id,text:summary,choice:attend&&!f.legacy?f.choice:-1})
  f.history.length=Math.min(f.history.length,16)
  f.entries=f.entries.filter(x=>!same(x,event))
  if(attend){
    f.review={news,roll,guest:-1,reply:'',art:mine?booked.art:-1,score:mine?.score??-1,title:mine?.title||'',line:mine?.line||'',changes:mine?.changes||''}
    f.stage='result'
  }else{
    f.stage=''
    if(!allowed(d,me)&&d.staff.page===-1)report(d,summary,'节令')
    return news
  }
}
const thanks=[
  ['杯盏轻轻一碰，她将一枚蜜枣搁在你碟里。','她替你斟上七分茶，正是你惯喝的浓淡。'],
  ['她指着你的杯底，「还藏着半朵花呢。」','她附耳说了一件宴席上趣事，你险些把茶洒在裙上。'],
  ['「好，我先干了！」她喝到一半才发觉茶还烫。','「你可来了，我留了一碟你爱吃的。」'],
  ['她用衣袖挡了挡风，叫你小心热茶。','她把你的冷茶换了，悄悄把坐褥往你身边挪。'],
  ['她将茶杯举到灯边，夸你的杯子选得好。','她取下鬓边一支花，笑着要和你换个颜色戴。']
]
function tea(h,d,event,j){
  const review=d.festival.review,me=h.me
  if(review.guest!==-1||!int(j,0,d.people.length-1)||j===me||!review.roll.some(x=>x.i===j))throw Error('席间只得这一盏茶。')
  const r=h.rows[j],before=d.links[me][j],close=before>=30
  const line=before< -30?'她隔着席面举了举杯，杯沿却没沾唇。':
    before< -9?'她原已转身，听你道了一声节安，还是回身接了茶。':thanks[r.nature][close?1:0]
  const after=Math.min(100,before+(before< -30?0:close?4:3))
  d.links[me][j]=d.links[j][me]=after
  d.people[j].acquainted=true
  review.guest=j
  review.reply=r.name+' · '+line+(after>before?'　情谊 +'+(after-before):'')
  record(d,event.name+'敬茶 · '+review.reply,1)
}
export function closePending(h,d){
  // A legacy save can resume away from home with a pending invitation.
  if(d.festival.stage==='invite'&&(!d.ap||!allowed(d,h.me))){
    nextInvite(h,d)
  }
  arrive(d)
}
export function attendFeast(h,d,action,n){
  const f=d.festival,event=feast(d)
  if(event?.turn!==d.turn||!allowed(d,h.me))throw Error('眼下并无宫宴。')
  switch(f.stage){
    case 'invite':
      if(action==='feastSkip'){
        const line=settle(h,d,event,false)
        nextInvite(h,d)
        return line
      }
      if(action==='feastAttend'){f.stage='play';return}
      break
    case 'play':
      if(action!=='feastPlay')break
      play(h,d,h.me,event,n)
      if(entryFor(d,h.me,d.turn))f.stage='offer'
      else settle(h,d,event,true)
      return
    case 'offer':
      if(action==='feastOffer'&&int(n,0,styles.length-1)){
        settle(h,d,event,true,n)
        return
      }
      break
    case 'result':
      if(action==='feastTea')return tea(h,d,event,n)
      if(action==='feastDone'){
        nextInvite(h,d)
        return
      }
  }
  throw Error('席间的事还没办完。')
}
export function restoreFestival(h,d,raw){
  if(raw.v<9){startFestival(h,d);return}
  const f=raw.festival,day=birthdayOf(h,d,-2)
  if(!f||f.day!==undefined&&f.day!==day||!Array.isArray(f.entries)||f.entries.length>h.rows.length*3||!Array.isArray(f.history)||
    f.history.length>16||!['','invite','play','offer','result'].includes(f.stage)||typeof f.announce!=='boolean'||
    typeof f.gain!=='string'||f.gain.length>48)invalid()
  const eventOf=x=>{
    const events=monthEvents(day,month(x.turn)).filter(e=>e.turn===x.turn)
    const event=f.day===undefined&&events.length===1?events[0]:events.find(e=>e.id===x.id)
    if(!event)invalid()
    return event
  }
  const seen=new Set()
  const entries=f.entries.map(x=>{
    if(!x||!int(x.i,0,h.rows.length-1)||!int(x.turn,d.turn,d.turn+5)||!int(x.art,0,3)||!int(x.variant,0,3)||!int(x.prep,0,2)||
      !int(x.last,-1,d.turn)||!!x.prep!==(x.last>=0)||x.last>=x.turn||month(x.turn)>month(d.turn)+1)invalid()
    const {id}=eventOf(x),key=x.turn+'-'+id+'-'+x.i
    if(seen.has(key))invalid()
    seen.add(key)
    return {i:x.i,id,turn:x.turn,art:x.art,variant:x.variant,prep:x.prep,last:x.last}
  })
  let prev
  const history=f.history.map(a=>{
    if(!a||!int(a.turn,0,d.turn)||typeof a.text!=='string'||a.text.length>600||
      a.choice!==undefined&&!int(a.choice,-1,2))invalid()
    const {id}=eventOf(a)
    if(prev&&(a.turn>prev.turn||a.turn===prev.turn&&id>=prev.id))invalid()
    prev={turn:a.turn,id,text:a.text,choice:a.choice??-1}
    return prev
  })
  const {stage,choice,gain,announce}=f
  d.festival={day,entries,stage,choice,gain,history,announce}
  if(stage&&stage!=='invite'&&(f.day===undefined||f.legacy===true))d.festival.legacy=true
  const today=monthEvents(day,month(d.turn)).filter(e=>e.turn===d.turn)
  const done=history.filter(x=>x.turn===d.turn).reverse()
  if(done.some((x,i)=>x.id!==today[i]?.id))invalid()
  const active=stage==='result'?done.at(-1):today[done.length]
  if(stage&&(!active||!d.ap||!allowed(d,h.me))||
      entries.some(x=>x.turn===d.turn&&(!stage||done.some(e=>same(x,e))))||
      stage==='offer'&&!entryFor(d,h.me,d.turn,active)||
      (['offer','result'].includes(stage)?!int(choice,0,2):choice!==-1)||
      (stage!=='invite'&&stage&&(!atDesk(d)||d.writs.length||staffStage(d))))invalid()
  let review=null
  if(stage==='result'){
    const a=f.review
    if(!a||!int(a.art,-1,3)||!int(a.score,-1,100)||(a.art===-1)!==(a.score===-1)||
      ![a.news,a.title,a.line,a.changes].every(x=>typeof x==='string'&&x.length<=240))invalid()
    if(!Array.isArray(a.roll)||a.roll.length>h.rows.length||!int(a.guest,-1,h.rows.length-1)||
      typeof a.reply!=='string'||a.reply.length>240||(a.guest===-1)!==!a.reply)invalid()
    const roll=a.roll.map((x,n)=>{
      if(!x||!int(x.i,0,h.rows.length-1)||!allowed(d,x.i)||!int(x.art,0,3)||!int(x.variant,0,3)||n&&a.roll[n-1].i>=x.i)invalid()
      return {i:x.i,art:x.art,variant:x.variant}
    })
    if(a.guest===h.me||a.guest>=0&&!roll.some(x=>x.i===a.guest)||
      (roll.find(x=>x.i===h.me)?.art??-1)!==a.art)invalid()
    const {news,art,score,title,line,changes,guest,reply}=a
    review={news,roll,guest,reply,art,score,title,line,changes}
  }else if(f.review!==null)invalid()
  d.festival.review=review
}
