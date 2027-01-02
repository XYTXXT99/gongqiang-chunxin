import {caseTitle,clue,inquiryBlock,memory,canSettle} from './inquest.js?v=1800'
import {lifeRetrospect} from './years.js?v=1800'
import {portraitOf} from './palace.js?v=1800'
import {condition} from './lantern.js?v=1800'
import {highlight} from './journal.js?v=1800'
import {plots,scenes,drugs,preview,quote,guardReason,errand} from './intrigue.js?v=1800'
import {defenses} from './judgment.js?v=1800'
import {householdStaff,cold} from './retinue.js?v=1800'
import {serviceList} from './service.js?v=1800'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const art=(group,n)=>'assets/portraits/'+group+'/'+String(n).padStart(3,'0')+'.png'
const b=(action,label,cls='btn main',n=0,attr='')=>
  `<button data-do="${action}" data-v="${n}" class="${cls}" ${attr}>${label}</button>`
const pressed=active=>'aria-pressed="'+active+'"'
const bar=html=>`<div class="storyBar">${html}</div>`
const hint=text=>text?`<p class="plotHint">${esc(text)}</p>`:''
const warning=text=>text?`<p class="plotWarning">${esc(text)}</p>`:''
const panel=(top,body,foot='')=>`<section class="paper script schemePaper">
  ${top}<div class="plotBody scroll">${body}</div>${foot}</section>`
const select=(action,title,items,value)=>{
  const choices=items.map(([n,name])=>`<option value="${n}" ${n===value?'selected':''}>${esc(name)}</option>`).join('')
  return `<label class="plotField"><span>${title}</span><select data-do="${action}" ${items.length?'':'disabled'}>
    ${choices||'<option>暂无人选</option>'}</select></label>`
}
const leave=()=>b('schemeClose','返回','btn sub')
const shortNames={rumor:'传谣',slander:'进谗',divide:'离间',frame:'栽赃',poison:'下毒'}
function status(d,i){
  const state=d.people[i]
  const marks=[condition(d,state).pregnant?'有孕':'',cold(d,i)?'冷宫':state.banUntil>d.turn?'禁足':''].filter(Boolean)
  return marks.length?' · '+marks.join('、'):''
}

function plan(h,d,s,p,nav){
  const rivals=h.rows.filter(r=>r.i!==h.me&&!d.people[r.i].dead)
  if(!rivals.length)return panel(nav,'<p class="quiet">宫里眼下没有旁的妃嫔。</p>',bar(leave()))
  const method=plots.find(entry=>entry.id===s.kind)
  const methods=plots.map((entry,i)=>b('schemeKind',shortNames[entry.id],'choice'+(entry===method?' selected':''),i,
    pressed(entry===method)+' aria-label="'+esc(entry.label)+'"')).join('')
  const targets=rivals.map(r=>[r.i,r.name+' · '+r.rank+status(d,r.i)])
  const recipient=select('schemeTarget','对谁',targets,s.target)
  const scene=select('schemeScene','场合',scenes.map((place,i)=>[i,place.label]),s.scene)
  const poison=s.kind==='poison'
  let extra=''
  if(poison){
    const items=drugs.map((drug,i)=>[i,drug.label+' · 余 '+p.stock[i]+' 份'])
    extra=`<div class="plotExtra">${select('schemeDrug','用药',items,s.drug)}${b('schemeTab','去采买','link',1)}</div>`
  }else if(s.kind==='divide'||s.kind==='slander'){
    const listeners=rivals.filter(r=>r.i!==s.target).map(r=>[r.i,r.name+' · '+r.rank+status(d,r.i)])
    if(s.kind==='slander')listeners.unshift([-2,'皇帝 · '+h.world.kingName],[-1,'太后 · '+h.world.motherName])
    extra=select('schemeListener','说给',listeners,s.listener)
  }
  const odds=preview(h,d,s,h.me,true)
  const description=poison?drugs[s.drug].desc:method.desc
  const chance=odds.chance>=65?'较大':odds.chance>=45?'难说':'较小'
  const risk=odds.exposure>=48?'较高':odds.exposure>=30?'寻常':'较低'
  const numbers=odds.chance?`<div class="plotOdds"><span>把握 <b>${chance}</b></span><span>风险 <b>${risk}</b></span></div>`:''
  const body=`<div class="plotFields">${recipient}${scene}</div><div class="plotMethods">${methods}</div>
    ${extra}<p class="plotDetail"><b>${esc(method.label)}</b>${esc(description)}</p>
    ${hint(scenes[s.scene].desc+odds.hint)}
    ${hint('每旬至多动手一回，每月最多两件小事、一宗大案。截驾与当众责难也算小事。')}
    ${hint('暗中得手可积筹码，若被查实，日后议位也会受牵连。')}`
  const confirm=b('schemeCommit',poison?'用药':'出手','btn main',0,odds.reason?'disabled':'')
  const cost=warning(odds.reason)||hint('行动 1 · 精力 6'+(poison?' · 药 1 份':'（余 '+p.energy+'）'))
  return panel(nav,body,`<footer><div class="plotCost">${numbers}${cost}</div>${bar(leave()+confirm)}</footer>`)
}

function market(h,d,p,nav){
  const rows=drugs.map((drug,i)=>{
    const buy=(maid)=>{
      const {price,reason}=quote(h,d,h.me,i,maid)
      const label=maid?'代购':'亲购'
      const attr=reason?'disabled title="'+esc(reason)+'"':''
      return b(maid?'schemeMaid':'schemeBuy',label+' '+price+'两','choice',i,attr)
    }
    return `<div class="plotGoods"><div><b>${esc(drug.label)}</b><small>余 ${p.stock[i]} 份</small>
      <p>${esc(drug.desc)}</p></div><div class="plotBuy">${buy(false)}${buy(true)}</div></div>`
  }).join('')
  const self=p.banUntil>d.turn?'禁足中，不便亲购。':'亲购花 1 行动。'
  const maid=errand(h,d,h.me,3)||'代买占贴身本旬差事，不耗行动，已含跑腿费。'
  const note=cold(d,h.me)?'冷宫门禁森严，不能采买。':self+maid
  return panel(nav,`<div class="plotShelf">${rows}</div>`,`<footer>${hint(note)}${bar(leave()+b('schemeTab','去谋划','btn main',0))}</footer>`)
}

function protect(h,d,p,nav){
  const reason=guardReason(d,h.me)
  const left=p.wardUntil-d.turn
  const [lead]=householdStaff(h,d,h.me)
  const services=d.staff?serviceList(h,d,h.me).filter(x=>x.status).map(x=>x.name+' · '+x.status):[]
  const body=`<div class="plotGuard"><h3>${left>0?'防备中 · 余 '+left+' 旬':'加强防备'}</h3>
    <p>你把${esc(lead?.name||'值夜的宫女')}叫到跟前，叮嘱她这几日多留心院里的动静。</p>
    ${hint('花 1 点行动，防备从本旬起持续三旬。禁足时也能安排。')}
    ${hint('对手更难得手，也更容易败露。')}${services.map(hint).join('')}${left>0?'':warning(reason)}</div>`
  return panel(nav,body,bar(leave()+b('schemeGuard','吩咐下去','btn main',0,reason?'disabled':'')))
}

function archive(h,d,p,nav){
  const book=p.inquest
  const files=book.files.map((f,n)=>{
    const block=inquiryBlock(d,h.me,f)
    return '<article class="plotDossier"><h4>'+esc(caseTitle(h,h.me,f))+'</h4>'+
      '<p>'+esc(clue(f))+'</p>'+hint('还可查 '+(3-f.attempts)+' 回 · 余 '+(108+f.at-d.turn)+' 旬封卷')+
      (canSettle(f)?hint('可选择私下调解。查明后若当事人尚在，免于记过，留下作保的人情。'):'' )+
      warning(block)+'<div class="plotMeasures">'+
      b('schemeInquire','呈报追查','choice',n,block?'disabled':'')+
      (canSettle(f)?b('schemeInquire','查后私了','choice',n+4,block?'disabled':''):'')+
      '<details><summary>不再追究</summary>'+b('schemeLetGo','封卷后不能再查，确认？','choice',n)+'</details></div></article>'
  }).join('')
  const bonds=book.ties.map(([i,at,n,kind])=>{
    const weight=memory(d,h.me,i)
    if(!weight)return ''
    const tale=['先前的风波','代为求情','御前证词','亲眷蒙冤','私下和解'][kind]
    return '<p>'+esc(h.rows[i].name)+' · '+tale+' · '+(weight<0?'芥蒂未消':'尚念旧恩')+'</p>'
  }).join('')
  const top='<p class="plotBalance">手中筹码 <b>'+book.clout+'</b>　积功 '+book.wins+' 次</p>'+
    hint('查访用 1 行动、8 精力和 8 两银。布防时多一分把握。若旧证不齐，满一年或添新证。')
  const body=top+(files||'<p class="quiet">眼下没有可以追查的卷宗。</p>')+
    (bonds?'<article class="plotDossier"><h4>心中记得的人</h4>'+bonds+'</article>':'')+
    hint('查明旧案也能积攒筹码。风声一过，门下的人会陆续散去。')
  return panel(nav,body,bar(leave()))
}
function scheme(h,d,p){
  const page=d.scheme.page
  const tabs=['谋划','采买','自保','旧案'+(p.inquest.files.length?'·'+p.inquest.files.length:'')].map((label,i)=>b('schemeTab',label,'mapTab'+(page===i?' shown':''),i,pressed(page===i))).join('')
  const nav=`<nav class="plotNav" aria-label="宫斗">${tabs}<small>行动 ${d.ap}　银 ${p.silver} 两</small></nav>`
  if(page===1)return market(h,d,p,nav)
  if(page===2)return protect(h,d,p,nav)
  if(page===3)return archive(h,d,p,nav)
  return plan(h,d,d.scheme,p,nav)
}

const pleas=[
  ['替她求情','请陛下从轻发落。'],
  ['据实陈述','只说自己知道的事。'],
  ['请旨严查','求陛下为你做主。']
]
function affair(h,d,t){
  const {title,text,stage,evidence}=d.affair
  const speaking=stage!=='result'
  const info=speaking?(evidence>=85?'人证物证俱在':evidence>=55?'证词相合':'尚有疑点'):t.stamp+' · '+t.phase
  const top=`<div class="actTitle"><b>${esc(title)}</b><span>${info}</span></div>`
  let body=`<p class="plotReport">${highlight(text)}</p>`
  if(!speaking)return panel(top,body,bar(b('schemeFinish','继续')))
  const defend=stage==='defend'
  const options=defend?defenses:pleas.map(([label,desc])=>({label,desc}))
  if(defend&&evidence>=85)body+=hint('证据确凿，仍可争取宽免。')
  body+='<div class="answers plotReplies">'+options.map(({label,desc},i)=>
    b(defend?'schemeDefend':'schemePlead',`<b>${esc(label)}</b><span>${esc(desc)}</span>`,'answer',defend?i:i-1)).join('')+'</div>'
  return panel(top,body)
}

function ending(h,d,t){
  const self=h.rows[h.me]
  const top=`<div class="actTitle"><b>宫墙旧影</b><span>${t.stamp}</span></div>`
  const recent=d.log.slice(0,2).map(e=>`<p class="plotReport">${highlight(e.text)}</p>`).join('')
  const body=`<p class="plotEpitaph">${esc(self.rank+self.name)}薨逝。宫门落锁，旧日往来都留在了这卷近事里。</p>${lifeRetrospect(h,d,h.me)}${recent}`
  return panel(top,body,bar(b('home','回到首页','btn sub')+b('load','读取旧档')))
}

export function intrigueView(c,h,t){
  const d=c.life,p=d.people[h.me],s=d.scheme
  const hearing=d.affair&&d.affair.stage!=='result'
  const attendant=!d.affair&&!p.dead&&s.page!==0
  const target=!d.affair&&!p.dead&&s.page===0?h.rows[s.target]:null
  const row=target||h.rows[h.me]
  let name=row.rank+' · '+row.name,src=portraitOf(c,row),scene=row.scene===11?9:row.scene
  if(hearing){
    name='皇帝 · '+h.world.kingName
    src=art('emperors',c.selection.king.face)
    scene=2
  }else if(attendant){
    const [lead]=householdStaff(h,d,h.me)
    name=lead?'贴身宫女 · '+lead.name:'当值宫女'
    src=art('maids',lead?.face||h.seed%30+1)
  }else if(target){
    name+=status(d,target.i)
    scene=[scene,3,2][s.scene]
  }
  const custom=!hearing&&!attendant&&row.i===h.me&&c.custom
  const figure=`<div class="cast"><div class="onstage${custom?' imported':''}"><img src="${esc(src)}" alt="${esc(name)}" fetchpriority="high"></div>
    <span class="speaker">${esc(name)}</span></div>`
  const content=d.affair?affair(h,d,t):p.dead?ending(h,d,t):scheme(h,d,p)
  const title=d.affair?'宫中风波':p.dead?'此生终章':'宫斗'
  const bg='assets/scenes/S'+String(scene).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png'
  return {title,bg,layout:'intrigue',html:figure+content}
}
