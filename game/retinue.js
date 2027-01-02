import {faceCounts,faceIds} from './face-catalog.js?v=2900'
import {extraTale,readThread} from './maid-tales.js?v=2900'
import {record} from './records.js?v=2900'

export const duties=['贴身宫女','大宫女','小宫女','杂役宫女']
export const natures=['稳重','伶俐','爽直','温厚','谨慎','要强']
export const abilities=['细心','口才','胆识','悟性']
export const skills=['','辨香','巧舌','耳聪','识笔','守口']
export const specialty=['','能察觉饮食里的异样','递话时更易取信于人','能听出离间与谗言','熟悉笔迹，能识破伪造的礼册','办隐秘差事不易露出马脚']
const first='春 夏 秋 冬 云 锦 绿 采 清 佩 绣 望 照 听 沉 沐 沁 怀 丹 白 小 晚 阿 碧'.split(' ')
const second='桃 荷 桐 梅 月 棠 珠 蕙 玉 兰 竹 杏 棋 蝶 柳 霜 鸢 雪 露 萤 眉 绫 雁 苓 燕 茶'.split(' ')
const checks=['喜脉','诞育','案情','旨意','迁居','节令','前朝']
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const limit=n=>Math.max(0,Math.min(100,n))
const invalid=()=>{throw Error('宫人名册或传报不全，无法读取。')}

function random(seed){
  let state=seed>>>0
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
}
function candidates(r,rng,names,usedFaces){
  const roll=n=>Math.floor(rng()*n)
  const faces=faceIds("maids")
  return Array.from({length:4},()=>{
    const unused=faces.filter(n=>!usedFaces.has(n)),pool=unused.length?unused:faces
    const face=pool[roll(pool.length)],age=18+roll(12)
    faces.splice(faces.indexOf(face),1);usedFaces.add(face)
    let name
    do name=first[roll(first.length)]+second[roll(second.length)]
    while(names.has(name))
    names.add(name)
    const temper=roll(6),skill=rng()<.1?1+roll(5):0
    const stats=abilities.map((_,j)=>Math.min(100,28+roll(60)+([0,1,2,1,0,3][temper]===j?12:0)))
    return {name,face,age,temper,skill,stats,bond:8+roll(18),loyalty:28+roll(40)+r.e.attendantLoyalty,last:-1,tale:0}
  })
}
export function newHome(h,r,names,buildService,usedFaces=new Set(),usedOfficers){
  const rng=random(h.seed^Math.imul(197+r.index,0x9e3779b1))
  const crew=candidates(r,rng,names,usedFaces)
  if(r.i!==h.me){
    const rank=m=>m.loyalty+m.stats[0]*.2+(m.skill?9:0)+(r.nature===m.temper?6:0)
    crew.sort((a,b)=>rank(b)-rank(a))
  }
  return {crew,cold:0,shift:-1,work:-1,...buildService(rng,usedOfficers)}
}
export function buildStaff(h,d,buildService){
  // Use the selection seed so pre-upgrade saves and reloaded auditions
  // produce the same people without consuming the campaign's random draws.
  const names=new Set(h.rows.map(r=>r.name))
  const usedFaces=new Set(),usedOfficers=[new Set(),new Set(),new Set()]
  const homes=h.rows.map(r=>newHome(h,r,names,buildService,usedFaces,usedOfficers))
  return {owner:h.me,joined:d.turn,chosen:false,pick:0,page:-1,talking:false,answer:'',
    coldScene:0,homes,unread:0,reports:[]}
}
export function nextTale(m){
  return m.tale<4&&m.bond>=[20,45,72,100][m.tale]||extraTale(m)>=0
}
export function householdStaff(h,d,i){
  const s=d.staff
  return !s||i===h.me&&!s.chosen?[]:s.homes[i]?.crew||[]
}
export function report(d,summary,kind){
  const s=d.staff
  if(!s||d.people[s.owner].dead||!summary)return
  const text=summary.slice(0,600)
  if(s.reports.some(x=>x.turn===d.turn&&x.text===text))return
  const name=s.chosen?s.homes[s.owner].crew[0].name:''
  s.reports.unshift({turn:d.turn,kind,text,name})
  if(s.reports.length>60)s.reports.pop()
  s.unread=Math.min(s.reports.length,s.unread+1)
}
export const cold=(d,i)=>d.staff?.homes[i]?.cold>d.turn
export function exile(h,d,i){
  const p=d.people[i]
  p.banUntil=Math.max(p.banUntil,d.turn+6)
  if(!d.staff)return
  const home=d.staff.homes[i],maid=home.crew[0]
  home.cold=p.banUntil
  home.watch=home.whisper=0
  const vow=maid.bond===100||maid.loyalty===100
  if(i===h.me)d.staff.coldScene=vow?2:1
  else if(vow)answerCold(h,d,i,2,maid.stats[2]>=50?1:0)
  const text=h.rows[i].name+'奉旨迁入长门院。'
  record(d,text,6)
  if(i!==h.me)report(d,text,'迁居')
}
export function coldStory(maid,scene){
  if(scene===2)return {title:'长门灯未灭',line:'你把她的身契塞回她手里。她却将那张纸折了两折，压在摇晃的桌脚下。',words:maid.thread?.answers[3]>=0?(maid.thread.answers[3]%2?'主子既许我自己挑去处，我就挑这里。':'红线还系在腕上呢。您说，今晚我替您点哪一盏灯？'):'主子，今天夜里，就让我在这里守灯吧。',choices:['握住她的手，留她一同守灯。','托她带着旧供词，替你递一封陈情书。']}
  if(maid.loyalty<45)return {title:'隔着一道门',line:'她把你的包裹搁在门边，迟迟没有迈进门槛。',words:'掌事姑姑说，跟您进了这道门，往后便难再调走了。',choices:['替她拎过包裹，许她先去安顿。','冷下脸，叫她进来收拾。']}
  return {title:'长门初夜',line:'窗纸破了，风从缝里灌进来。她捧来一床旧被，灯油只剩浅浅一层。',words:'主子，今晚先将就些，奴婢陪着您。',choices:['把被子分她一半。','让她守在门边，自己先睡。']}
}
function answerCold(h,d,i,scene,n){
  const home=d.staff.homes[i],p=d.people[i],m=home.crew[0]
  const before=p.energy
  let line
  if(scene===2&&n===1){
    home.cold=Math.max(d.turn+1,home.cold-2)
    p.banUntil=home.cold
    line='她在宫门外从天黑等到破晓。回来的时候，袖中多了一道准你早两旬回宫的手谕。'
  }else{
    const close=scene===2,soft=n===0
    p.energy=limit(p.energy+(close?40:soft?10:22))
    m.bond=limit(m.bond+(close?8:soft?9:-6))
    m.loyalty=limit(m.loyalty+(close?15:soft?10:-12))
    line=(close?'她就着残灯补好了窗纸。你们说起初见那天的事，一直说到东方发白。':soft?'她在门内坐了下来，替你拢了拢被角。':'她没再说话，天快亮时，你听见她在门口咳嗽。')+
      '　精力 +'+(p.energy-before)
  }
  if(i===h.me){
    d.staff.coldScene=0
    record(d,'长门院 · '+m.name+'　'+line,1)
  }
  return line
}
export function staffMorning(h,d){
  for(const r of h.rows){
    const home=d.staff.homes[r.i],p=d.people[r.i]
    if(p.dead)continue
    if(home.cold===d.turn){
      const text=r.name+'离开长门院，回到原先的住处。'
      record(d,text,6)
      if(r.i!==h.me)report(d,text,'迁居')
      home.cold=0
    }
    if(d.turn%3===0)for(const m of home.crew){
      if(m.bond>=65)m.loyalty=limit(m.loyalty+1)
      else if(m.bond<20&&d.turn-m.last>9&&m.loyalty>20)m.loyalty--
    }
  }
}
// Called first at an unoccupied desk. A summons, delivery, night or visit
// that was already in progress when the game was upgraded takes precedence.
export function staffStage(d){
  const s=d.staff
  if(!s||d.people[s.owner].dead||d.at!==-1||d.ap<=0||d.writs.length||
    d.night||d.nursery||d.royal||d.trip||d.affair||d.scheme||d.event||d.story)return ''
  return !s.chosen?'pick':s.coldScene?'cold':s.unread?'news':s.page>=0?'desk':''
}
export function staffSceneAction(h,d,stage,action,n){
  const s=d.staff,m=s.homes[h.me].crew
  if(stage==='pick'&&int(n,0,3)){
    if(action==='retinueSelect'){s.pick=n;return}
    if(action==='retinuePick'){
      m.unshift(m.splice(n,1)[0])
      s.chosen=true
      for(const item of s.reports)if(!item.name)item.name=m[0].name
      record(d,m[0].name+'成了你的贴身宫女，'+m[1].name+'负责管理宫务，'+m[2].name+'负责传话，'+m[3].name+'负责清扫。',1)
      return m[0].name+'屈膝行礼。「往后奴婢就跟着您了。」'
    }
  }
  if(stage==='cold'&&action==='retinueAnswer'&&int(n,0,1)){
    const line=answerCold(h,d,h.me,s.coldScene,n)
    if(s.unread)s.answer=line
    return line
  }
  if(stage==='news'&&action==='retinueHear'){s.unread=0;s.answer='';return}
  throw Error('请先听完眼前的事。')
}

export function restoreStaff(h,d,raw,restoreService){
  if(!raw||raw.owner!==h.me||!int(raw.joined,0,d.turn)||typeof raw.chosen!=='boolean'||
     !int(raw.pick,0,3)||!int(raw.page,-1,7)||typeof raw.talking!=='boolean'||
     typeof raw.answer!=='string'||raw.answer.length>600||!int(raw.coldScene,0,2)||
     !Array.isArray(raw.homes)||raw.homes.length!==h.rows.length||!Array.isArray(raw.reports)||
     raw.reports.length>60||!int(raw.unread,0,raw.reports.length))invalid()
  const names=new Set()
  const homes=raw.homes.map((a,i)=>{
    if(!a||!Array.isArray(a.crew)||a.crew.length!==4||!int(a.shift,-1,d.turn)||!int(a.work,-1,d.turn)||
      !int(a.cold,0,d.turn+6)||a.cold>d.turn&&a.cold!==d.people[i].banUntil)invalid()
    const faces=new Set()
    const crew=a.crew.map(m=>{
      if(!m||!int(m.face,1,faceCounts.maids)||faces.has(m.face)||!int(m.age,18,29)||typeof m.name!=='string'||
        m.name.length!==2||names.has(m.name)||!int(m.temper,0,5)||!int(m.loyalty,0,100)||
        !int(m.bond,0,100)||!int(m.skill,0,5)||!int(m.tale,0,4)||!int(m.last,-1,d.turn)||
        !Array.isArray(m.stats)||m.stats.length!==4||!m.stats.every(v=>int(v,1,100)))invalid()
      names.add(m.name);faces.add(m.face)
      const {name,face,age,temper,skill,stats,bond,loyalty,last,tale}=m
      return {name,face,age,temper,skill,stats:stats.slice(),bond,loyalty,last,tale,...readThread(m,invalid)}
    })
    return {...restoreService(a,d.turn),crew,cold:a.cold,shift:a.shift,work:a.work}
  })
  const reports=raw.reports.map(e=>{
    if(!e||!int(e.turn,0,d.turn)||!checks.includes(e.kind)||typeof e.text!=='string'||e.text.length>600||
       typeof e.name!=='string'||e.name.length>2)invalid()
    return {turn:e.turn,kind:e.kind,text:e.text,name:e.name}
  })
  const {owner,joined,chosen,pick,page,talking,answer,coldScene,unread}=raw
  if(coldScene&&homes[owner].cold<=d.turn||talking&&(page<0||page>3||!nextTale(homes[owner].crew[page])||homes[owner].crew[page].last===d.turn)||page>=0&&(!chosen||coldScene||unread||
    d.at!==-1||!d.ap||d.night||d.royal||d.nursery||d.trip||d.event||d.affair||d.scheme||d.story||d.writs.length))invalid()
  return {owner,joined,chosen,pick,page,talking,answer,coldScene,homes,unread,reports}
}
