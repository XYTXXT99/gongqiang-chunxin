import {familyHead} from './kin.js?v=2600'
export function record(d,text,kind=0,heirs=false){
  const entry={turn:d.turn,text:text.slice(0,600),kind}
  if(kind===6&&heirs===true)entry.heirs=true
  d.log.unshift(entry)
  if(d.log.length>400)d.log.length=400
  if(kind===6){
    d.important.unshift({...entry})
    if(d.important.length>100)d.important.length=100
  }
}

// Only attested public events enter another woman's folio. Never infer
// attribution from a substring of a journal entry or a private audience.
export function publicDeed(d,i,text,kind='life',turn=d.turn){
  const lines=d.court?.deeds[i]
  if(!lines||lines.some(x=>x.turn===turn&&x.text===text))return
  lines.unshift({turn,text,kind})
  lines.sort((a,b)=>b.turn-a.turn).splice(24)
}

// The outer court hears of public fortune and disgrace, not a private pardon.
export function familyEcho(d,i,merit,heat,why){
  const a=d.court?.clans[familyHead(d,i)]
  if(!a)return
  a.merit=Math.max(0,Math.min(100,a.merit+merit))
  a.heat=Math.max(0,Math.min(100,a.heat+heat))
  a.echo=why
}
