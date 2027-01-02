import {faceCounts,faceIds} from './face-catalog.js?v=3000'
import {assess,entryLevel,ranks,halls} from './selection.js?v=3000'
import {grandCount} from './audience.js?v=3000'
import {validName} from './character.js?v=3000'
import {natures} from './exchanges.js?v=3000'
import {effectsOf} from './traits.js?v=3000'
import {buildClans,surname} from './clans.js?v=3000'
import {kinBond,kinName,relation,ageAt,syncFamily} from './kin.js?v=3000'
import {birthdayOf} from './birthday.js?v=3000'
import {residence,residences,palaceNames} from './rank.js?v=3000'
import {newHome,report} from './retinue.js?v=3000'
import {buildService} from './service.js?v=3000'
import {publicDeed,record} from './records.js?v=3000'

export const courtLimit=30
export const availableSeats=d=>Math.max(0,courtLimit-d.people.filter(p=>!p.dead).length)
export function selectionAt(t){
  if(t===0)return '大选'
  const year=Math.floor((t+6)/36)+1
  return t>0&&t%36===0&&year%3===0?'小选':t%36===15&&year%5===0?'大选':''
}
function stream(seed){
  return n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return n==null?seed/4294967296:Math.floor(seed*n/4294967296)
  }
}
function entrant(h,e,i){
  const {slot,name,face,joined,palace,wing,kind,anchor,rank,town}=e
  const roll=stream(h.seed^Math.imul(1+slot,0x9e3779b1)^Math.imul(joined,0x85ebca6b))
  const p={...h.pool[slot],name,town}
  if(kind==='sister'){
    const parent=h.rows[anchor].p
    p.job=rank?(parent.job===1?1:0):parent.job<2?2:parent.job
    p.rank=rank
    if(p.job>=2||p.birth===2)p.birth=0
  }
  const nature=roll(natures.length),best=p.stats.slice(6).indexOf(Math.max(...p.stats.slice(6)))
  const entry={slot,name,face,nature,moves:[roll(3),roll(3)?best:roll(4),roll(3)],dice:Array.from({length:8},()=>roll())}
  const marks=assess(p,entry,h.session),level=entryLevel(marks.merit)
  return {...marks,entry,p,name,i,age:p.age,nature,level,initialLevel:level,initialRegard:marks.regard,rank:ranks[level],
    joined,index:20+i-h.initial,palace,wing,alone:false,e:effectsOf(p)}
}
function append(h,e){
  const i=h.rows.length,a=h.family[e.anchor]
  const f={father:e.kind==='sister'?a.father:i,root:a?.root??i,branch:a?.branch??e.branch}
  h.family.push(f)
  const r=entrant(h,e,i)
  h.rows.push(r)
  return r
}
const int=(x,l,u)=>Number.isInteger(x)&&x>=l&&x<=u
const invalid=()=>{throw Error('历届入宫名册不完整，无法读取。')}
function usedBy(h){
  const all=[...h.session.entrants,...h.rows.slice(h.initial).map(r=>r.entry)]
  return {slots:new Set(all.map(x=>x.slot)),faces:new Set(all.map(x=>x.face)),
    names:new Set([...all.map(x=>x.name),h.rows[h.me].name.trim(),h.world.kingName])}
}
// Only save the inputs. A seniority change, a father's promotion, or
// reloading the game cannot change a previous round of interviews.
export function readAdmissions(h,d){
  if(!d||d.v<12)return []
  if(!Array.isArray(d.admissions)||d.admissions.length>100)invalid()
  const {slots,faces,names}=usedBy(h)
  const outer=buildClans(h).slice(h.initial)
  let prev=0,count=0
  return d.admissions.map(e=>{
    if(!e)invalid()
    const {slot,name,face,joined,palace,wing,kind,anchor,branch,town,rank}=e
    const event=selectionAt(joined)
    count=prev===joined?count+1:1
    if(!int(joined,Math.max(1,prev),d.turn)||!event||count>(event==='大选'?10:5)||
      !int(slot,0,99)||slots.has(slot)||!int(face,1,faceCounts.consorts)||faces.has(face)||!validName(name)||names.has(name)||
      (!int(palace,0,palaceNames.length-1)||palace===halls.length)||!int(wing,0,3)||!int(town,0,15)||!int(rank,0,9)||
      !int(anchor,-1,h.rows.length-1)||!int(branch,-1,5)||!['','sister','clan'].includes(kind))invalid()
    const a=h.rows[anchor],base=h.pool[slot]
    if(a){
      if(!kind||branch!==-1||surname(name)!==surname(a.name)||town!==a.p.town||
        kind==='sister'&&a.p.birth===2)invalid()
    }else if(branch>=0){
      if(kind!=='clan'||town!==outer[branch].town||surname(name)!==surname(outer[branch].name))invalid()
    }else if(kind||town!==base.town||name!==base.name)invalid()
    if(kind!=='sister'){
      if(rank!==base.rank)invalid()
      // Old cohorts could join the clan of a previously admitted sister
      // whose parent's promoted office changed her job class but not town.
      // Preserve that recorded family and biography, while still rejecting
      // an invented birthplace for unrelated candidates.
      if((town>=13)!==(base.job===4)&&!(kind==='clan'&&a&&town===a.p.town&&(a.p.job===4)===(base.job===4)))invalid()
    }
    prev=joined;slots.add(slot);faces.add(face);names.add(name)
    const clean={slot,name,face,joined,palace,wing,kind,anchor,branch,town,rank}
    append(h,clean)
    return clean
  })
}
export function appendAdmissions(h,d){
  for(const e of d?.admissions||[])append(h,e)
}

function proposals(h,d,big){
  const draw=stream(h.seed^Math.imul(d.turn,0x27d4eb2d))
  const {slots,faces,names}=usedBy(h)
  const roster=Array.from({length:100},(_,i)=>i)
  const pool=roster.filter(i=>!slots.has(i)),portraits=faceIds("consorts").filter(i=>!faces.has(i))
  const take=list=>list.splice(draw(list.length),1)[0],list=[]
  for(const a of d.court.clans)names.add(a.name)
  for(const home of d.staff.homes)for(const m of home.crew)names.add(m.name)
  // Keep the candidate stream independent of the decree and of later reloads.
  const lots=draw(100)
  const wanted=Math.min(availableSeats(d),big?grandCount(h.world.king,lots):Math.floor(lots*6/100))
  if(!wanted)return []
  while(pool.length&&portraits.length&&list.length<Math.max(wanted+3,big?9:5)){
    const slot=take(pool),base=h.pool[slot],face=take(portraits)
    const e={slot,face,joined:d.turn,name:base.name,anchor:-1,branch:-1,kind:'',rank:base.rank,town:base.town}
    if(draw(100)<(big?54:43)){
      const relatives=h.rows.filter(r=>!d.people[r.i].dead&&(r.p.job===4)===(base.job===4)&&(r.p.town>=13)===(base.job===4))
      const sisters=relatives.filter(r=>{
        const gap=ageAt(r.age,birthdayOf(h,d,r.i),d.turn,r.joined)-base.age
        return gap>=1&&gap<=16&&r.p.birth!==2
      })
      let last
      if(base.job!==4&&draw(5)===0){
        e.branch=draw(6)
        const a=d.court.clans[h.rows.length+e.branch]
        e.kind='clan';e.town=a.town;last=surname(a.name)
      }else if(relatives.length){
        const sister=sisters.length&&draw(100)<55
        const pool=sister?sisters:relatives
        const a=pool.some(r=>r.i===h.me)&&draw(100)<25?h.rows[h.me]:pool[draw(pool.length)]
        e.anchor=a.i;e.kind=sister?'sister':'clan';e.town=a.p.town;last=surname(a.name)
        if(sister)e.rank=d.court.clans[a.i].rank
      }
      if(last)e.name=last+base.name.slice(1)
    }
    if(names.has(e.name))continue
    names.add(e.name)
    list.push({e,score:entrant(h,e,h.rows.length).preference})
  }
  return list.sort((a,b)=>b.score-a.score).slice(0,wanted).map(x=>x.e)
}
function assignRoom(h,d,r){
  const rooms=residences(h.order).map(id=>({id,members:d.people.filter(p=>!p.dead&&p.quarters[0]===id)}))
    .filter(x=>x.members.length<4&&!x.members.some(p=>p.quarters[2]))
  const free=rooms.reduce((n,x)=>n+4-x.members.length,0)
  if(free<=1)return false
  const wings=r.level>=3?[0,1,2,3]:[1,2,3,0]
  for(const later of [false,true])for(const wing of wings){
    const room=rooms.find(x=>(x.id>halls.length)===later&&x.members.every(p=>p.quarters[1]!==wing))
    if(room){
      Object.assign(r,{palace:room.id,wing})
      Object.assign(r,residence(null,r))
      return true
    }
  }
  return false
}
function extendCourt(h,d,old){
  const c=d.court,delta=h.rows.length-old
  const shift=i=>i>=old?i+delta:i
  for(const x of [...c.news,c.docket])if(x){x.i=shift(x.i);x.peer=shift(x.peer)}
  for(const x of d.succession.voices)x.clan=shift(x.clan)
  const added=buildClans(h).slice(old,old+delta).map(a=>({...a,merit:Math.round(22+a.ability*.32+a.integrity*.09),
    heat:Math.round(6+(100-a.integrity)*.31+a.ambition*.23+(a.rank?10-a.rank:0)),last:-1,echo:''}))
  c.clans.splice(old,0,...added)
  syncFamily(d)
}
export function intake(h,d,newResident,seedFriend){
  const event=selectionAt(d.turn)
  // The founding great selection was already settled in the palace.
  if(!event||!d.turn||d.admissions.at(-1)?.joined===d.turn)return
  const old=h.rows.length,arrivals=proposals(h,d,event==='大选')
  const names=new Set([...h.rows.map(r=>r.name),...arrivals.map(e=>e.name),...d.staff.homes.flatMap(a=>a.crew.map(m=>m.name))])
  const activeHomes=d.staff.homes.filter((_,i)=>!d.people[i].dead)
  const usedFaces=new Set(activeHomes.flatMap(a=>a.crew.map(m=>m.face)))
  const usedOfficers=[0,1,2].map(k=>new Set(activeHomes.map(a=>a.officers[k].face)))
  for(const e of arrivals){
    const r=append(h,e),i=r.i
    if(!assignRoom(h,d,r)){h.rows.pop();h.family.pop();break}
    e.palace=r.palace;e.wing=r.wing
    d.admissions.push(e);d.ids.push(r.index)
    d.family.push({...h.family[i]})
    d.people.push(newResident(r))
    d.links.push(Array(i+1).fill(0))
    for(let j=0;j<i;j++){
      const gain=kinBond(d,i,j,h.me)
      d.links[j].push(d.links[i][j]=d.people[j].dead?0:Math.min(100,seedFriend(r,h.rows[j])+gain))
    }
    for(const k of d.children){k.visits.push(-1);k.bonds.push(0)}
    d.staff.homes.push(newHome(h,r,names,buildService,usedFaces,usedOfficers))
    d.succession.advice.push(-1)
    d.court.moves.push({last:-1,risk:0})
    d.court.deeds.push([])
    publicDeed(d,i,event+'留牌，初封'+r.rank+'，赐居'+r.place+'。')
  }
  extendCourt(h,d,old)
  const lines=h.rows.slice(old).map(r=>{
    const tie=kinName[relation(d,h.me,r.i)]
    return (tie?'你的'+tie:'')+r.name+'封为'+r.rank
  })
  const empty=availableSeats(d)?'本届无人留牌。':'六宫三十席已满，本届不再迎新。'
  const news=event+'放榜，'+(lines.length?lines.join('，')+'。':empty)
  record(d,news,6)
  report(d,news,'旨意')
}
