import {surname} from './clans.js?v=2300'

export const familyHead=(d,i)=>d.family?.[i]?.father??i
export const kinName={sister:'同父姊妹',clan:'同宗',marriage:'姻亲'}
// External offices move in the array when a cohort enters. Keep the branch
// relative to the six permanent houses, never the current array index.
export function relation(d,i,j){
  const n=d.people?.length??0
  if(i===j||![i,j].every(x=>Number.isInteger(x)&&x>=0&&x<n+6))return ''
  const a=d.family?.[i],b=d.family?.[j]
  if(a&&b&&a.father===b.father)return 'sister'
  const blood=x=>x>=n?x:d.family?.[x]?.branch>=0?n+d.family[x].branch:d.family?.[x]?.root??x
  const l=blood(i),r=blood(j)
  if(l===r)return 'clan'
  const left=new Set(),right=new Set()
  for(const key in d.weddings){
    const w=d.weddings[key],k=d.children[key]
    if(!k||!(w.branch>=0))continue
    for(const x of [k.mother,k.guardian]){
      if(!(x>=0))continue
      const root=blood(x)
      if(root===l)left.add(n+w.branch)
      if(root===r)right.add(n+w.branch)
    }
  }
  return left.has(r)||right.has(l)||[...left].some(x=>right.has(x))?'marriage':''
}

export function syncFamily(d){
  d.family?.forEach(({father},i)=>{
    if(father===i)return
    const {rank,merit,heat,last,echo}=d.court.clans[father]
    Object.assign(d.court.clans[i],{rank,merit,heat,last,echo})
  })
}
export function kinBond(d,i,j,me){
  const kind=relation(d,i,j)
  if(!kind)return 0
  if(i===me||j===me)d.people[i===me?j:i].acquainted=true
  return {sister:32,clan:17,marriage:10}[kind]
}

// Establish ties before the first interview. Do not change any marks or
// introduce a relative retroactively into a saved selection.
export function linkEntrants(c,s){
  const es=s.entrants,profile=e=>e.slot<0?c:c.court[e.slot]
  const used=new Set(es.map(e=>e.name??c.name.trim())),taken=new Set()
  for(const a of [...es].sort((x,y)=>(x.slot<0?-1:x.dice[7])-(y.slot<0?-1:y.dice[7]))){
    if(taken.size>=4||taken.has(a)||a.dice[6]>(a.slot<0?.36:.15))continue
    const p=profile(a),last=surname((a.name??c.name).trim())
    if(!last)continue
    const sister=b=>{
      const q=profile(b)
      return p.job===q.job&&p.rank===q.rank&&p.birth!==2&&q.birth!==2&&p.age!==q.age&&Math.abs(p.age-q.age)<=15
    }
    const b=es.filter(b=>b!==a&&b.slot>=0&&!taken.has(b)&&(profile(b).job===4)===(p.job===4))
      .sort((u,v)=>Number(sister(v))-Number(sister(u))||v.dice[0]-u.dice[0])[0]
    if(!b)continue
    const name=last+b.name.slice(1)
    if(name!==b.name&&used.has(name))continue
    used.add(name);taken.add(a);taken.add(b)
    Object.assign(b,{name,relative:es.indexOf(a),sister:sister(b)})
    profile(b).town=p.town
  }
}
export function openingFamily(rows){
  const f=rows.map((_,i)=>({root:i,father:i,branch:-1}))
  rows.forEach((r,i)=>{
    if(r.entry.relative==null)return
    const j=rows.findIndex(a=>a.index===r.entry.relative)
    if(j<0)return
    const head=Math.min(i,j),other=Math.max(i,j)
    f[other].root=head
    if(r.entry.sister)f[other].father=head
  })
  return f
}

export const ageAt=(age,day,turn,joined=0)=>age+Math.floor((turn+6-day)/36)-Math.floor((joined+6-day)/36)

// Offices are permanent per household, maid faces are unique within a
// household even after reordering, and a wedding prospect keeps her/his id.
// Older campaigns retain their previously displayed namesake dates.
export function personDay(h,name,id=name){
  let mix=h.seed
  const key=h.rows?.[h.me]?.p?.royalBirthday==null?name:id
  for(const c of key)mix=Math.imul(mix^c.codePointAt(0),16777619)
  if(key!==name){
    mix=Math.imul(mix^(mix>>>16),0x7feb352d)
    mix=Math.imul(mix^(mix>>>15),0x846ca68b)
    mix^=mix>>>16
  }
  return (mix>>>0)%36
}
export const maidDay=(h,m,i=h.me)=>personDay(h,m.name,'maid/'+h.rows[i].index+'/'+m.face)
export function parentDay(h,d,i,name,role='father'){
  const father=familyHead(d,i)
  const head=role==='mother'&&d.court?.clans[father]?.mother!==d.court?.clans[i]?.mother?i:father
  const family=head<h.rows.length?'home/'+h.rows[head].index:'branch/'+(head-h.rows.length)
  return personDay(h,name,role+'/'+family)
}
