import {festivals,program} from './festival-tales.js?v=1500'
import {styles,tributeResult,preferredStyle} from './tribute.js?v=1500'
import {fineOf} from './traits.js?v=1500'
import {favoredArt} from './lantern.js?v=1500'
import {moveHeart} from './heart.js?v=1500'
import {prestige,atDesk} from './rank.js?v=1500'
import {record,publicDeed,familyEcho} from './records.js?v=1500'
import {report,staffStage} from './retinue.js?v=1500'

export const office=11
export const artNames=['音律','舞艺','才学','刺绣']
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const allowed=(d,i)=>!d.people[i].dead&&d.people[i].banUntil<=d.turn
const month=t=>Math.floor(t/3)
const invalid=()=>{throw Error('节令名帖不完整，无法读取。')}

// Turn zero is the first xun of March. Store the actual feast turn, never a
// month number: two successive feasts may have entries at the same time.
export function feast(turn,ahead=0){
  const m=month(turn)+ahead
  const event=festivals.find(f=>f.month===(m+2)%12+1)
  return event?{...event,turn:3*m+event.xun}:null
}
export const dateOf=e=>['','正','二','三','四','五','六','七','八','九','十','冬','腊'][e.month]+'月'+['上旬','中旬','下旬'][e.xun]
export const entryFor=(d,i,turn)=>d.festival.entries.find(x=>x.i===i&&x.turn===turn)
export function episode(h,event){
  // A different first story across saves, and a different one next year.
  return event.episodes[((h.seed>>>event.month)+Math.floor((event.turn+6)/36))%event.episodes.length]
}
export function festivalStage(d){
  return d?.festival?.stage&&atDesk(d)&&!d.writs.length&&!staffStage(d)&&!d.people[d.staff.owner].dead?d.festival.stage:''
}
export function arrive(d){
  const f=d.festival
  if(!f.announce||!d.staff.chosen||d.staff.page!==-1||!d.ap)return
  f.announce=false
  const event=feast(d.turn,1)
  if(!event)return
  const when=event.month===1?'来年正月':'下月'
  const date=when+['上旬','中旬','下旬'][event.xun]
  report(d,date+'是'+event.name+'。'+event.invite+'若想献礼，本月内去宫城的尚衣局递张名帖就好。','节令')
}
export function startFestival(h,d){
  d.festival={entries:[],stage:'',choice:-1,gain:'',review:null,history:[],announce:false}
  festivalMorning(h,d,true)
}
export function festivalMorning(h,d,joining=false){
  const f=d.festival
  f.entries=f.entries.filter(x=>x.turn>=d.turn)
  if(joining||d.turn%3===0){
    f.announce=!!feast(d.turn,1)
    arrive(d)
  }
  const event=feast(d.turn)
  if(event?.turn!==d.turn||!d.ap||d.people[h.me].dead)return
  // An old save on the day of a feast can still attend after coming home.
  // Do not interrupt a night or another scene to redo a past event.
  f.stage='invite'
  if(!allowed(d,h.me))settle(h,d,event,false)
}

// The office assigns a different piece to each early applicant in a given art.
// Once all four are in use two guests can perform different takes on one theme.
export const giftName=(e,x)=>program(e,e.turn,x.variant)[x.art]
export function proposal(d,event,art){
  const n=d.festival.entries.filter(x=>x.turn===event.turn&&x.art===art).length
  return {art,variant:n%4}
}
export function signupBlock(d,i,event){
  if(!d.ap||!event||event.turn!==feast(d.turn,1)?.turn)return '已经封帖。'
  if(!allowed(d,i))return '禁足中，不便出门。'
  return entryFor(d,i,event.turn)?'已经递过名帖。':''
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
  const x={i,turn:event.turn,...proposal(d,event,art),prep:0,last:-1}
  d.festival.entries.push(x)
  d.people[i].at=office
  return event.name+' · 已向尚衣局递上名帖，献「'+giftName(event,x)+'」。'
}
const practice=['把最易断开的两句连弹了几回。','换了双软底鞋，重新量过场中步子。','又斟酌了两处用字，誊清一遍。','对着日光理开丝线，补齐边角的暗针。']
function prepare(d,i,event){
  const x=event&&entryFor(d,i,event.turn),why=prepBlock(d,i,x)
  if(why)throw Error(why)
  x.last=d.turn;x.prep++
  d.people[i].at=office
  d.people[i].energy-=6
  return '「'+giftName(event,x)+'」'+practice[x.art]+'　筹备 '+x.prep+'/2　精力 −6'
}
export function deskAction(h,d,action,n){
  if(d.at!==office||d.story||d.trip||d.night||d.event||d.scheme||d.royal||d.nursery||d.affair||
    !d.ap||!allowed(d,h.me))throw Error('请到尚衣局的礼案前。')
  const event=feast(d.turn,1)
  let line
  if(action==='feastSign')line=sign(d,h.me,event,n)
  else if(action==='feastPrep'&&int(n,0,1))line=prepare(d,h.me,feast(d.turn,n))
  else throw Error('请重新查看名帖。')
  record(d,line)
  d.news=line
}
export function npcFestival(h,d,r){
  const i=r.i,p=d.people[i]
  if(!allowed(d,i))return false
  const upcoming=feast(d.turn,1)
  if(upcoming&&!signupBlock(d,i,upcoming)&&Math.random()<[.046,.067,.045,.032,.074][r.nature]){
    const options=fineOf(r.p,p.gains).slice(6).map((v,j)=>v+Math.random()*270+(j===favoredArt[h.emperorId]?90:0))
    sign(d,i,upcoming,options.indexOf(Math.max(...options)))
    return true
  }
  const x=d.festival.entries.filter(y=>y.i===i&&!prepBlock(d,i,y)).sort((a,b)=>a.turn-b.turn)[0]
  if(x&&p.energy>=24&&Math.random()<.17){
    prepare(d,i,feast(d.turn,month(x.turn)-month(d.turn)))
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
  const option=episode(h,event).options[choice]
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
  const f=d.festival,me=h.me,booked=entryFor(d,me,event.turn)
  const contenders=[]
  for(const r of h.rows){
    const i=r.i,player=i===me
    if(!allowed(d,i)||player&&!attend)continue
    const x=entryFor(d,i,event.turn)
    const coin=(salt)=>((Math.imul(h.seed^Math.imul(r.index+1,7919)^Math.imul(event.turn+salt,104729),0x9e3779b1)>>>0)/4294967296)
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
    attend?'随席同乐。':allowed(d,me)?'辞宴，在宫中歇下。':'禁足未赴宴，尚衣局免去礼数。'
  const summary=event.name+' · '+self+'　'+news
  record(d,summary,mine||winner?6:4)
  f.history.unshift({turn:d.turn,text:summary})
  f.history.length=Math.min(f.history.length,16)
  f.entries=f.entries.filter(x=>x.turn!==event.turn)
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
  ['她指着你的杯底，「还藏着半朵花呢。」','她附耳说了一桩席间趣事，你险些把茶洒在裙上。'],
  ['「好，我先干了！」她喝到一半才发觉茶还烫。','「你可来了，我留了一碟你爱吃的。」'],
  ['她用衣袖挡了挡风，叫你小心热茶。','她把你的冷茶换了，悄悄把坐褥往你身边挪。'],
  ['她将茶盏举到灯边，夸你的杯子选得好。','她取下鬓边一支花，笑着要和你换个颜色戴。']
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
    settle(h,d,feast(d.turn),false)
  }
  arrive(d)
}
export function attendFeast(h,d,action,n){
  const f=d.festival,event=feast(d.turn)
  if(event?.turn!==d.turn||!allowed(d,h.me))throw Error('眼下并无宫宴。')
  switch(f.stage){
    case 'invite':
      if(action==='feastSkip')return settle(h,d,event,false)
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
        f.stage='';f.choice=-1;f.gain='';f.review=null
        return
      }
  }
  throw Error('席间的事还没办完。')
}
export function restoreFestival(h,d,raw){
  if(raw.v<9){startFestival(h,d);return}
  const f=raw.festival
  if(!f||!Array.isArray(f.entries)||f.entries.length>h.rows.length*2||!Array.isArray(f.history)||
    f.history.length>16||!['','invite','play','offer','result'].includes(f.stage)||typeof f.announce!=='boolean'||
    typeof f.gain!=='string'||f.gain.length>48)invalid()
  const seen=new Set()
  const entries=f.entries.map(x=>{
    if(!x||!int(x.i,0,h.rows.length-1)||!int(x.turn,d.turn,d.turn+5)||!int(x.art,0,3)||!int(x.variant,0,3)||!int(x.prep,0,2)||
      !int(x.last,-1,d.turn)||!!x.prep!==(x.last>=0)||x.last>=x.turn||x.turn!==feast(x.turn)?.turn||
      month(x.turn)>month(d.turn)+1||seen.has(x.turn+'-'+x.i))invalid()
    seen.add(x.turn+'-'+x.i)
    return {i:x.i,turn:x.turn,art:x.art,variant:x.variant,prep:x.prep,last:x.last}
  })
  const history=f.history.map((a,j)=>{
    if(!a||!int(a.turn,0,d.turn)||feast(a.turn)?.turn!==a.turn||j&&a.turn>=f.history[j-1].turn||
      typeof a.text!=='string'||a.text.length>600)invalid()
    return {turn:a.turn,text:a.text}
  })
  const {stage,choice,gain,announce}=f,done=history[0]?.turn===d.turn
  if(stage&&(feast(d.turn)?.turn!==d.turn||!d.ap||!allowed(d,h.me)||done!==(stage==='result'))||
      !stage&&entries.some(x=>x.turn===d.turn)||stage==='offer'&&!entries.some(x=>x.turn===d.turn&&x.i===h.me)||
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
  d.festival={entries,stage,choice,gain,review,history,announce}
}
