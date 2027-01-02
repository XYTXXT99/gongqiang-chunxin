import {report} from './retinue.js?v=2500'
import {publicDeed} from './records.js?v=2500'
// A pregnancy is public when the physician reports it. For the player this
// follows the night dialogue. Other households finish that scene offstage.
const tidings='有孕 · '
export function pregnancyNews(h,d,record){
  d.important??=d.log.filter(e=>e.kind===6).slice(0,100)
  let backdated=false
  for(const r of h.rows){
    const p=d.people[r.i],turn=p.confirmed
    if(p.dead||p.recoverUntil>d.turn||!Number.isInteger(turn)||turn<0||turn>d.turn||d.turn-turn>=27)continue
    if(r.i===h.me&&turn===d.turn&&d.night?.stage!=='pulse')continue
    // Rank and residence may have changed since the original announcement.
    const who=tidings+r.name+'（'
    const known=e=>e.kind===6&&e.turn===turn&&e.text.startsWith(who)
    if(d.important.some(known)||d.log.some(known))continue
    const text=who+r.rank+'）经太医诊得喜脉。'
    publicDeed(d,r.i,text,'life',turn)
    if(turn===d.turn){
      record(d,text,6)
      if(r.i!==h.me)report(d,r.rank+r.name+'诊出了喜脉。太医院已将脉案送进内廷。','喜脉')
    }
    else{
      // Old saves knew the date of diagnosis but had no public notice. Insert
      // on that date, leaving today's events and the simulation clock intact.
      const page={turn,log:[],important:[]}
      record(page,text,6)
      d.log.push(...page.log)
      d.important.push(...page.important)
      backdated=true
    }
  }
  if(backdated){
    const recent=(a,b)=>b.turn-a.turn
    d.log.sort(recent).splice(400)
    d.important.sort(recent).splice(100)
  }
}

export function latestImportant(d){
  const book=d.important??d.log.filter(e=>e.kind===6)
  for(const turn of [d.turn,d.turn-1]){
    const current=book.filter(e=>e.turn===turn)
    if(current.length)return current.find(e=>e.text.startsWith(tidings))||current[0]
  }
  return null
}
