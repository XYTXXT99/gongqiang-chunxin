import {familyHead} from './kin.js?v=3100'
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

// Medical outcomes are public facts attached to the affected household ID.
// They never disclose a method, culprit, or suspicions by themselves.
const injuryText=[
  name=>name+'身子不适，经太医院诊治后休养。',
  name=>name+'脸上留下伤痕，经太医院诊治。',
  name=>name+'没能保住这一胎（小产），太医院嘱咐休养三旬。',
  name=>name+'离世。'
]
export function publicInjury(h,d,i,drug,turn=d.turn){
  if(!Number.isInteger(i)||!h.rows[i]||!injuryText[drug]||!Number.isInteger(turn)||turn<0||turn>d.turn)return
  publicDeed(d,i,injuryText[drug](h.rows[i].name),'life',turn)
}

// Existing saves preserve the actual latest miscarriage recovery deadline
// (and thus its date). For older visible injuries, accept only exact dated
// consequence sentences formerly emitted by the simulation, and only when
// the name is unambiguous. Never infer perpetrators or injury from rumors.
export function restorePublicInjuries(h,d){
  const names=new Map()
  for(const row of h.rows)names.set(row.name,(names.get(row.name)||0)+1)
  for(const row of h.rows){
    const p=d.people[row.i],name=row.name
    if(Number.isInteger(p?.recoverUntil)&&p.recoverUntil>=3&&p.recoverUntil-3<=d.turn)
      publicInjury(h,d,row.i,2,p.recoverUntil-3)
    if(row.i===h.me||names.get(name)!==1)continue
    const exact=[
      name+'称病，连晚膳也没动。',
      name+'的脸落了疤，现在出来总戴着面纱。',
      name+'没能保住这一胎，需要休养三旬。'
    ]
    for(const e of d.log||[]){
      if(e.kind!==3||!Number.isInteger(e.turn)||e.turn<0||e.turn>d.turn)continue
      // Require the full unambiguous outcome sentence (not a name substring
      // found in a different passage). These three sentences come only from
      // the actual consequence path, including the original "听说，" prefix.
      for(let k=0;k<exact.length;k++){
        let at=e.text.indexOf(exact[k])
        while(at>=0){
          const before=at===0?'':e.text[at-1]
          if(at===0||[ '\n','，','。','！','：','；',' '].includes(before)){
            const actual=k===2&&p?.recoverUntil>=3&&Math.abs(e.turn-(p.recoverUntil-3))<=3?p.recoverUntil-3:e.turn
            // A delayed verdict may repeat a known symptom; keep the original date.
            if(!d.court?.deeds[row.i]?.some(x=>x.text===injuryText[k](name)&&Math.abs(x.turn-actual)<=1))publicInjury(h,d,row.i,k,actual)
            break
          }
          at=e.text.indexOf(exact[k],at+1)
        }
      }
    }
  }
}
