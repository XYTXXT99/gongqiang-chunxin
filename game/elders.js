import {parentDay} from './kin.js?v=3100'
import {surname,postTitle} from './clans.js?v=3100'
import {record,publicDeed} from './records.js?v=3100'

// The original person remains the father, relative or matchmaker. The office
// and cases now belong to a younger member of the same house. The branch key
// survives new admissions, which shift all six external families in the array.
export const official=a=>a.successor?.name??a.name
const first='继之知景茂启见江行时予书庭临长彦安明承希思元向云廷怀定修允文子守'
const last='岳朝初瑾桥泽春洲衡松晖钧平川帆深言竹章新余舒夏秋白远昭砚朔朗礼安'
const cycle=(h,i)=>i<h.rows.length?i:512+i-h.rows.length
function draw(h,i,g,n){
  let x=h.seed^Math.imul(cycle(h,i)+91,0x85ebca6b)^Math.imul(g+31,0x27d4eb2d)^n
  x=Math.imul(x^(x>>>16),0x7feb352d)
  return (x^(x>>>15))>>>0
}
function successor(h,i,origin,g,since){
  const id=(cycle(h,i)*137+g*17+h.seed)%1024
  const name=surname(origin.name)+first[id%32]+last[Math.floor(id/32)]
  const roll=n=>draw(h,i,g,n)
  return {name,age:26+roll(4)%14,day:roll(9)%36,g,since}
}
function handover(age,day,joined,threshold){
  const next=joined+((day-6-joined)%36+36)%36
  const first=next>joined?next:next+36
  return Math.ceil((first+(threshold-age-1)*36)/3)*3
}
function generation(h,d,i,a){
  let age=a.age,day=parentDay(h,d,i,a.name),since=h.rows[i]?.joined??0,current
  for(let g=1;;g++){
    const end=handover(age,day,since,65+draw(h,i,g,1)%8)
    if(end>d.turn)return current
    current=successor(h,i,a,g,end)
    age=current.age;day=current.day;since=current.since
  }
}
function install(h,i,a,next){
  const roll=n=>draw(h,i,next.g,n)
  a.successor=next
  a.ability=25+roll(11)%76
  a.integrity=roll(18)%101
  a.ambition=roll(21)%101
}
export function restoreOfficial(h,d,i,a,raw){
  if(raw==null)return
  if(!Number.isInteger(raw.since)||raw.since<0||raw.since>d.turn)throw Error('家门传承有误。')
  const next=generation(h,d,i,a)
  // Before a monthly audience old saves have no rotation metadata. A direct
  // test-clock jump can also land exactly at the next official's first day.
  if(!next||!Number.isInteger(raw.g)||raw.g<1||raw.g>next.g)throw Error('家门传承有误。')
  const q=raw.g===next.g?next:generation(h,{...d,turn:raw.since},i,a)
  if(!q||q.g!==raw.g||Object.keys(q).some(k=>q[k]!==raw[k]))throw Error('家门传承有误。')
  install(h,i,a,q)
}
export function handDown(h,d,i){
  const a=d.court.clans[i],next=generation(h,d,i,a)
  if(!next||next.g===a.successor?.g)return
  const prior=official(a),old=a.rank,ranked=a.rank>0
  install(h,i,a,next)
  // A prestigious family can introduce a junior but not pass on a first-rank post.
  a.rank=ranked?Math.min(9,Math.max(5,old+2)+(a.ability<45?1:0)):a.job<2?9:0
  a.merit=Math.round(18+a.ability*.26+a.merit*.14)
  a.heat=Math.round(6+(100-a.integrity)*.18+a.heat*.18)
  a.last=d.turn
  const heir=next.name
  const text=prior+(ranked?'致仕，旧印缴还。':'将家中事务交给晚辈。')+'族中'+heir+
    (a.rank?'经考授为'+postTitle(a)+'。':'接手家业。')
  a.echo=text
  if(i===d.family?.[h.me]?.father)record(d,'家书 · '+text,5)
  d.family?.forEach(({father},ix)=>{
    if(father===i&&!d.people[ix].dead)publicDeed(d,ix,text)
  })
}
