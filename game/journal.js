import {calendar} from './life.js?v=3100'
import {latestImportant} from './bulletins.js?v=3100'

const labels=['全部','日常','往来','耳闻','宫斗','御前','皇嗣','岁记','重要']
const tabOrder=[0,8,1,2,3,4,5,6,7]
const empty=['还没有记下什么。','这段日子尚无日常记录。','近来还没人走动。','这几日倒没听到什么新鲜事。','宫中尚无风波。','御前还没有捎来消息。','皇嗣簿中尚无新记。','新年到来时，会记下过去一年的进益与故交。','册封、降位、有孕和皇嗣降生等大事，都会记在这里。']
const study={音律:'练琴',舞艺:'习舞',才学:'读书',刺绣:'刺绣'}
const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const change=/((?:体质|体魄|武艺|风仪|心智|心情|容貌|气质|魅力|心计|福缘|音律|舞艺|才学|刺绣|精力|银两|父皇好感|皇帝好感|情谊|好感|威望|声望|心绪|亲近|好感度|情谊值|太后好感)\s*)?([+＋−－-])\s*(\d+(?:\.\d+)?[%％]?)/g

// A backup may contain arbitrary text. Escape it before decorating the signed values.
export function highlight(text){
  return escape(text).replace(change,(_,label,sign,number)=>{
    const positive=sign==='+'||sign==='＋'
    const tone=parseFloat(number)===0?'same':positive?'gain':'loss'
    return `<b class="journalChange ${tone}">${label||''}${positive?'+':'−'}${number}</b>`
  })
}

// Fold adjacent practice notes for display only. The original entries remain available.
function grouped(log){
  const rows=[]
  for(const entry of log){
    const match=entry.kind===0 && entry.text.match(/\s(音律|舞艺|才学|刺绣)\s*[+＋]\s*(\d{1,3})$/)
    const prev=rows[rows.length-1]
    if(match && prev?.turn===entry.turn && prev.skill===match[1]){
      prev.lines.push(entry.text)
      prev.total+=Number(match[2])
    }else{
      rows.push({turn:entry.turn,kind:entry.kind,lines:[entry.text],
        skill:match?match[1]:null,total:match?Number(match[2]):0})
    }
  }
  return rows
}

function story({skill,total,lines}){
  if(lines.length===1)return highlight(lines[0])
  return `<details><summary>${study[skill]} ${lines.length} 次　${highlight(skill+' +'+total)}</summary>
    ${lines.map(text=>`<p>${highlight(text)}</p>`).join('')}</details>`
}

export function journal(d,filter=0){
  if(!Number.isInteger(filter)||filter<0||filter>=labels.length)filter=0
  const recent=latestImportant(d)
  const nav=tabOrder.map(i=>`<button data-do="journal" data-v="${i}" aria-pressed="${i===filter}"${i===8&&recent?' class="recentNotice"':''}>${labels[i]}</button>`).join('')
  // 0.18 marked evidence and retrials as important without a topic flag.
  // Match only established docket headings, never names in unrelated prose.
  const caseEntry=e=>e.kind===6&&/^(?:旧案(?:重审|和解|待答|回信|作保)? · |(?:.{1,8} · )?(?:无名闲话|私语流传|一封口信|错位的礼册|药膳疑云)　\d+年\d+月。)/u.test(e.text)
  const book=filter===7?d.years:filter===8?d.important??d.log.filter(e=>e.kind===6):
    d.log.filter(row=>!filter||row.kind===filter-1||filter===4&&caseEntry(row)||filter===6&&row.heirs)
  if(filter===4&&d.important){
    // Important notices can outlive the daily journal. Preserve their place
    // in the case history without printing a second copy of recent entries.
    const seen=new Set(book.filter(caseEntry).map(row=>row.turn+'|'+row.text))
    book.push(...d.important.filter(row=>caseEntry(row)&&!seen.has(row.turn+'|'+row.text)))
    book.sort((a,b)=>b.turn-a.turn)
  }
  const entries=grouped(book)
  let lastTurn=-1
  const notes=entries.map(row=>{
    const date=row.turn
    const title=date===lastTurn?'':`<h3>${filter===7?calendar(row.turn).stamp.split("12月")[0]+" · 岁末":calendar(row.turn).stamp}</h3>`
    lastTurn=date
    const tag=filter?'':`<small class="journalKind">${labels[row.kind===6?8:row.kind+1]}</small>`
    return title+`<div class="journalEntry" data-category="${row.kind}">${tag}<div>${story(row)}</div></div>`
  }).join('')
  return `<section class="journal"><nav aria-label="近事分类">${nav}</nav>
    ${notes||`<p class="journalBlank">${empty[filter]}</p>`}</section>`
}
