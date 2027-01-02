import {fineOf,effectsOf} from './traits.js?v=3100'

// Fictional game balance only. All residents use the same rules. A real
// delivery/confirmed loss is the sole start point, not opening a page.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
function draw(h,r,turn,k){
  let x=(h.seed^Math.imul(r.index+1,0x9e3779b1)^Math.imul(turn+1,0x85ebca6b)^Math.imul(k+1,0xc2b2ae35))>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)>>>0
  x=Math.imul(x^(x>>>15),0x846ca68b)>>>0
  return ((x^(x>>>16))>>>0)/4294967296
}
export function beginMaternal(h,d,r,kind,count=1){
  const p=d.people[r.i]
  if(p.dead||p.maternal?.at===d.turn)return 0
  const health=fineOf(r.p,p.gains)[0]
  const gestation=clamp(d.turn-p.confirmed,0,27)
  const stress=(999-health)/999
  const requested=kind==='birth'?
    Math.round(14+20*stress+20*draw(h,r,d.turn,0)+18*(count-1)):
    Math.round(8+gestation*.9+12*stress+16*draw(h,r,d.turn,1))
  const {stats,offsets}=effectsOf(r.p)
  const raw=stats[0]*100+(r.p.tails?.[0]??0)+offsets[0]+p.gains[0]
  p.gains[0]=Math.max(-999,p.gains[0]-Math.max(0,Math.floor(raw)-Math.max(0,health-requested)))
  const loss=health-fineOf(r.p,p.gains)[0]
  p.energy=Math.max(0,p.energy-(kind==='birth'?20+8*(count-1):14+Math.floor(gestation/3)))
  // Stronger bodies generally recover more naturally, with individual
  // variation. Rest and a doctor's visit can restore additional points.
  const fraction=clamp(.28+health/1400+draw(h,r,d.turn,2)*.32,.28,1)
  const natural=Math.min(loss,Math.round(loss*fraction))
  p.maternal={at:d.turn,kind,loss,remaining:loss,natural}
  return loss
}
export function maternalMorning(d,r){
  const p=d.people[r.i],m=p.maternal
  if(!m||p.dead)return 0
  const elapsed=d.turn-m.at
  if(elapsed<1||elapsed>6)return 0
  const natural=Math.min(m.natural,Math.ceil(m.loss/6))
  const extra=(p.doctor?4:0)+(p.energy>=75?2:0)
  const before=fineOf(r.p,p.gains)[0]
  const add=Math.max(0,Math.min(m.remaining,natural+extra,999-before,999-p.gains[0]))
  p.gains[0]+=add
  m.natural=Math.min(m.remaining-add,Math.max(0,m.natural-Math.min(natural,add)))
  m.remaining-=add
  if(elapsed===6||!m.remaining)delete p.maternal
  return add
}
export function restoreMaternal(p,turn){
  const m=p.maternal
  if(m===undefined)return {}
  if(!m||!integer(m.at,Math.max(0,turn-5),turn)||!['birth','loss'].includes(m.kind)||
    !integer(m.loss,0,100)||!integer(m.remaining,0,m.loss)||!integer(m.natural,0,m.remaining))
    throw Error('产后调养记录不完整，无法读取。')
  return {maternal:{at:m.at,kind:m.kind,loss:m.loss,remaining:m.remaining,natural:m.natural}}
}
export function maternalLabel(d,p){
  const m=p?.maternal
  if(!m||p.dead||d.turn-m.at>=6||!m.remaining)return ''
  return (m.kind==='birth'?'产后调养':'小产调养')+' · 尚未恢复 '+m.remaining+' 点体质，调养期余 '+(6-d.turn+m.at)+' 旬'
}
