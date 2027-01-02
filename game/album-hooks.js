import {QUEEN,awaiting} from './rank.js?v=3100'
import {condition} from './lantern.js?v=3100'
import {tierOf} from './heart.js?v=3100'
import {childTale} from './heir-tales.js?v=3100'
import {feast} from './festival.js?v=3100'
import {gradeOf} from './tribute.js?v=3100'
import {staffStage} from './retinue.js?v=3100'
import {familyHead} from './kin.js?v=3100'

const gardens={1:26,3:27,7:28}
const outings={2:97,6:98,9:99}
const celebrations={1:59,2:60,4:61,5:62,7:63,8:64,9:65,12:66}
const plots={rumor:77,slander:78,divide:79,frame:80,poison:81}
const cases={commend:84,impeach:85,rumor:86}
const tales={
  满月留影:41,满月的虎头鞋:42,周岁抓周:43,小小掌柜:44,枕边小客:45,
  开蒙那日:46,第一张功课:47,围场边的约定:48,破了一角的灯:49,
  两封家书:50,匣底的花样:50,御前一问:51,半日闲:52,重开旧匣:53,一席之地:54
}

function imperial(d,before,action,me,add){
  const p=d.people[me],night=d.night,e=d.royal
  if(before.beloved!==me&&d.beloved===me)add(4)
  if(e&&!before.royal){
    if(e.kind==='garden'){
      if(e.at===0)add(e.variant===0?17+Math.min(e.tier,6):23+e.variant)
      else add(gardens[e.at])
    }
    if(e.kind==='vow'&&e.step===1)add(35)
    if(e.kind==='birth'&&d.children[e.child].mother===me)add(d.children[e.child].boy?39:40)
  }
  // A letter can be opened and put away without ever sending it.
  if(action==='royalReply'&&before.royal?.answer===-1&&e?.answer>=0){
    if(e.kind==='letter')add(29+Math.floor((d.turn+6)/9)%4)
    if(e.kind==='vow'&&e.step===0&&e.answer<2)add(33+e.answer)
    if(e.kind==='vow'&&e.step===2&&e.answer===2)add(36)
  }

  if(!night)return
  if(!before.night||before.night.stage==='intercept'&&action==='intercept'){
    if(night.stage==='alone')add(96)
    if(night.stage==='away'&&night.first===me&&night.rival===night.target)add(95)
    if(night.stage==='welcome'&&night.target===me){
      if(condition(d,p).pregnant)add(38)
      else if(!p.visits)add(2)
      else if(p.visits%4===1)add(10)
    }
  }
  if(night.target!==me)return
  // Alternate later arrivals and conversations. Only show a conversation
  // once the player has welcomed him and the actual dialogue is on screen.
  if(action==='welcome'&&before.night?.stage==='welcome'&&night.stage==='talk'&&
    p.visits>0&&p.visits%4!==1&&!condition(d,p).pregnant){
    add(11+Math.min(5,night.bond<0?tierOf(d,me):night.bond))
  }
  if(action==='showArt'&&!night.episode&&before.night?.stage==='art'&&night.stage==='result')add(5+night.art)
  // Conception is already rolled after the performance, but the player has
  // not yet heard the physician's news at that point.
  if(action==='pulse'&&before.night?.stage==='result'&&night.stage==='pulse')add(37)
}

function family(d,before,me,add){
  if(d.succession.crown>=0&&before.succession.crown<0)add(101)
  // A new birth has its own scene. For older children, care can also pass
  // automatically to a surviving parent. Neither a proposal nor opening
  // the nursery counts as actually entrusting a child.
  d.children.forEach((k,i)=>{
    const old=before.children[i]
    if(!old||k.mother!==me&&old.guardian!==me&&k.guardian!==me)return
    const home=d.weddings[i],was=before.weddings[i]
    if(home&&!was)add(k.boy?103:104)
    if(home&&was){
      if(home.children.length>was.children.length)add(105)
      if(home.lastVisit!==was.lastVisit&&home.children.some(b=>d.turn-b.born>=108))add(106)
    }
    if(k.stage>old.stage){
      // The game sends the same tale title home when a foster mother
      // answers. Only the final tale needs the court to compute a career.
      if(old.stage===7)add(k.boy?55:56)
      else add(tales[childTale(null,d,k,old.stage).title])
    }
    if(k.guardian!==old.guardian&&k.guardian>=0)add(k.guardian===k.mother?58:57)
  })
}

function decrees(d,before,action,me,add){
  // Decrees can wait behind another scene or an earlier edict. The stored
  // writ is the authoritative notice of a move, even after loading mid-queue.
  const old=before.writs[0]
  if(action==='rankAccept'&&old?.i===me&&old.kind==='edict'&&old.text.includes('迁至'))add(73)
  if(!awaiting(d)||awaiting(before)&&action!=='queenReply'&&action!=='rankAccept')return
  const writ=d.writs[0]
  if(writ.i!==me)return
  if(writ.kind==='ask')add(75)
  if(writ.kind==='delay')add(76)
  if(writ.kind==='edict')add(writ.to<writ.from?74:writ.to===QUEEN?3:writ.to>=6?72:71)
}

function court(d,before,action,me,add){
  const {docket:q,clans,day,news}=d.court
  const home=familyHead(d,me)
  if(action==='observe'&&d.court.heard===d.turn&&before.court.heard!==d.turn){
    add(83)
    if(q?.start===d.turn&&q.i!==home)add(cases[q.kind])
  }
  // The opening case always concerns our own family. Show it on hearing
  // the maid's letter, not before the player has even chosen her.
  if(action==='retinueHear'&&q?.i===home&&before.staff.reports.slice(0,before.staff.unread)
    .some(r=>r.kind==='前朝'&&r.turn===q.start))add(cases[q.kind])
  if(d.turn===before.turn)return
  const was=before.court.clans[home].rank,now=clans[home].rank
  if(was!==now)add(now&&(!was||now<was)?87:88)
  // An unranked family can still be ordered to pay compensation.
  else if(!now&&d.turn%3===2&&day?.mood<0&&news[0]?.i===home&&news[0].turn===d.turn)add(88)
}

// Evaluate only after a successful action. This function neither rolls for
// scenes nor changes a save. Multiple independent events can share a turn.
export function scenesFor(c,action,n,before){
  const d=c.life
  if(!d)return []
  if(action==='begin')return before?[]:[1]
  if(!before)return []
  const me=d.staff.owner
  if(d.people[me].dead)return []
  const ids=new Set(),add=id=>{if(id)ids.add(id)}
  imperial(d,before,action,me,add)
  decrees(d,before,action,me,add)
  family(d,before,me,add)
  if(action==='heirCounsel'&&before.nursery?.page==='contest'&&d.nursery?.page==='result')add(102)

  if(action==='feastAttend'&&d.festival.stage==='play')add(celebrations[feast(d)?.id])
  if(action==='feastOffer'&&d.festival.stage==='result'){
    const r=d.festival.review
    if(r.art>=0&&gradeOf(r.score)>=2)add(67+r.art)
  }

  // A new incident can be queued directly behind the previous one. Leave
  // anonymous attacks anonymous and do not replay a plot at the verdict.
  const k=d.affair
  if(k&&(!before.affair||action==='schemeFinish')&&(k.actor===me||k.target===me&&k.actor>=0))add(plots[k.kind])
  if((action==='schemeDefend'||action==='schemePlead')&&k?.stage==='result')add(82)

  court(d,before,action,me,add)
  if(action==='retinuePick'&&d.staff.chosen&&!before.staff.chosen)add(89)
  if((action==='retinueAnswer'&&before.staff.talking)||
    (action==='retinueWork'&&before.staff.page===0&&n===0))add(90)
  if(staffStage(d)==='cold'&&staffStage(before)!=='cold')add(91)
  if(action==='retinueAnswer'&&before.staff.coldScene===2&&!d.staff.coldScene)add(92)
  if(action==='knock'&&d.trip?.phase==='met'&&d.links[me][d.trip.peer]>=0)add(93)
  if(action==='talk'&&n===5&&d.trip?.phase==='done')add(94)
  if(action==='explore')add(outings[before.at])
  if(Math.floor((d.turn+6)/36)>Math.floor((before.turn+6)/36))add(100)
  return [...ids]
}
