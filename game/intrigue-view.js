import {faceCounts,faceIds} from './face-catalog.js?v=3000'
import {caseKey,caseDate,echoScene,openEchoes,docket} from './casebook.js?v=3000'
import {caseTitle,clue,inquiryBlock,memory,canSettle,remaining,offers,guarantees,caseSignal} from './inquest.js?v=3000'
import {lifeRetrospect} from './years.js?v=3000'
import {portraitOf} from './palace.js?v=3000'
import {condition,pregnancyInfo} from './lantern.js?v=3000'
import {highlight} from './journal.js?v=3000'
import {plots,scenes,drugs,preview,quote,guardReason,errand,dangerActive,lethalRiskCeiling} from './intrigue.js?v=3000'
import {defenses} from './judgment.js?v=3000'
import {householdStaff,cold} from './retinue.js?v=3000'
import {serviceList} from './service.js?v=3000'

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
  const marks=[pregnancyInfo(d,state)?.label||'',cold(d,i)?'冷宫':state.banUntil>d.turn?'禁足':''].filter(Boolean)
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
    ${hint('本人每旬最多出手一次，每月小事2件、大案1件；全宫本月剩余小事 '+(d.schemeMonth.minorCap-d.schemeMonth.minor)+'、大案 '+(d.schemeMonth.majorCap-d.schemeMonth.major)+'。')}
    ${poison&&s.drug===3?warning(odds.prep?'致命谋划须先筹备，下一旬起三旬内才能执行；对方会收到警讯。':'筹备已完成。致命成功上限42%，有防备时最高15%，叠加巡夜或复验最高7%。实际防备不可知。'):''}
    ${hint('暗中得手可积筹码，若被查实，日后议位也会受牵连。')}`
  const confirm=b('schemeCommit',odds.prep?'先作准备':poison?'用药':'出手','btn main',0,odds.reason?'disabled':'')
  const cost=warning(odds.reason)||hint('行动 1 · 精力 6'+(poison?(odds.prep?' · 暂不消耗药物':' · 药 1 份'):'（余 '+p.energy+'）'))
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
    ${dangerActive(d,h.me)?warning('近期收到危险警讯，尚不知出自谁手。请主动设防，并逐旬留意。'):''}
    ${hint('本宫目前致命风波的最高成功概率为 '+lethalRiskCeiling(d,h.me)+'%。布防可降至15%，再请侍卫巡夜或太医复验可降至7%。实际风险还受双方能力影响。')}${services.map(hint).join('')}${left>0?'':warning(reason)}</div>`
  return panel(nav,body,bar(leave()+b('schemeGuard','吩咐下去','btn main',0,reason?'disabled':'')))
}

const group=html=>'<div class="plotMeasures">'+html+'</div>'
const card=(title,html,marked=false)=>'<article class="plotDossier'+(marked?' caseCall':'')+'"><h4>'+esc(title)+'</h4>'+html+'</article>'
const confirm=(label,button)=>'<details class="caseConfirm"><summary>'+esc(label)+'</summary>'+button+'</details>'

function caseArchive(h,d,p,nav){
  const book=p.inquest,i=h.me
  const personal=offers(d,i).map(({i:j,f})=>{
    const id=caseKey(j,f)*2
    return card('待你答复 · '+caseTitle(h,j,f),
      '<p>'+esc(h.rows[j].name)+'已查到你头上。她愿免去记过，条件是你认下过失，三年内替她作保一次。</p>'+
      hint('若答应，仍须亲自在此备好担保书，才会递呈。')+
      warning('余 '+(f.until-d.turn)+' 旬。拒绝或不回话，她会呈证，后宫将记过并追责。')+
      group(b('schemeReply','认过，立下约定','choice',id)+
        confirm('不愿立约',b('schemeReply','让她呈报','choice',id+1))),true)
  }).join('')
  const letters=openEchoes(d,i).map(x=>{
    const {story,options,age,remain}=echoScene(h,d,x)
    const silver=x.arc.type===1&&x.arc.choice===1
    return card(age+' · '+x.title,'<p>'+esc(story)+'</p>'+hint('余 '+remain+' 旬，逾期无人代答。')+
      group(options.map((v,n)=>b('schemeReturn',esc(v)+(n&&silver?' · 12 两':''),'choice',x.key*2+n,n&&silver&&p.silver<12?'disabled':'')).join('')),true)
  }).join('')
  const files=book.files.map(f=>{
    const title=caseTitle(h,i,f)
    const close=confirm('不再追究',b('schemeLetGo','确认封卷，不能再查','choice',-f.id))
    if(f.wait==='proof')return card(title,
      '<p>查明是'+esc(h.rows[f.actor].name)+'所为。'+(d.people[f.actor].dead?'她已离世，无法私下调解。':'她不愿为你作保，私了未成。')+'旧证还在你手中。</p>'+
      warning('余 '+(f.until-d.turn)+' 旬，逾期封存，不会自动公开。呈证无需再付费。')+
      group(confirm('呈证给内廷',b('schemePublish','确认公开重审','choice',f.id))+close),true)
    const block=inquiryBlock(d,i,f),count=remaining(d,i,f)
    const left=f.at+108-d.turn
    const message=count===0?'已赶不及再访。':count===1?'仅余一次机会，查访落空后不能再查。':''
    const code=10+2*f.id
    return card(title,'<p>'+esc(clue(f))+'</p>'+
      hint('限期内至多查 '+count+' 回 · 余 '+left+' 旬封卷')+
      warning(message)+
      (canSettle(f)?hint('私了可换三年内一次作保之约。若对方已故或因旧怨拒绝，由你决定是否公开。'):'')+
      warning(count?block:'')+group(
        b('schemeInquire','呈报追查','choice',code,block?'disabled':'')+
        (canSettle(f)?b('schemeInquire','查后私了','choice',code+1,block?'disabled':''):'')+close),left<=3)
  }).join('')
  const oaths=guarantees(d,i).map(({a,oath:t})=>{
    const debtor=a===i,id=caseKey(t.owner,t)*3
    const title=docket(t.owner,t)+' · '+(debtor?'你答应为'+h.rows[t.owner].name+'作保':h.rows[a].name+'答应为你作保')
    const left=t.sworn+108-d.turn
    const state='尚未履约 · 余 '+left+' 旬。'
    if(!debtor)return card(title,hint(state+'御前问话时选「请人作保」可请她出面，若她涉案、被禁足或临阵反悔，则无法相助。'))
    return card(title,hint(state+(t.ready?'保状已写好，尚未递呈。':'你还没有签下保状。')+
        '备好后，她下次请人作保时会自动递出一次，即使案由不明。你若涉案或被禁足则不递。作保可能得罪对方。')+
      group(b('schemePledge',t.ready?'先收回保状':'备好保状','choice',id+(t.ready?1:0))+
        confirm('不再作保',b('schemePledge','确认失约 · 情谊 −8','choice',id+2))))
  }).join('')
  const bonds=book.ties.map(([j,at,n,kind])=>{
    const weight=memory(d,i,j)
    if(!weight)return ''
    const tale=['先前的风波','代为求情','御前证词','亲眷蒙冤','私下和解','如约作保','失约未助'][kind]
    return '<p>'+esc(h.rows[j].name)+' · '+tale+' · '+(weight<0?'芥蒂未消':'尚念旧恩')+'</p>'
  }).join('')
  const ledger=book.book.map(x=>'<details><summary>'+esc(x.title)+'</summary>'+
    x.lines.map(([at,line])=>'<p><small>'+caseDate(at)+'</small>'+highlight(line)+'</p>').join('')+'</details>').join('')
  const top='<p class="plotBalance">手中筹码 <b>'+book.clout+'</b>　积功 '+book.wins+' 次</p>'
  const body=top+personal+letters+
    (files?(book.files.some(f=>!f.wait)?hint('每查一次用 1 行动、8 精力、8 两银。'):'')+files:
      personal||letters||oaths?'':'<p class="quiet">眼下没有可以追查的卷宗。</p>')+oaths+
    (bonds?card('心中记得的人',bonds):'')+
    (ledger?'<details class="caseLedger"><summary>卷宗回看 · '+book.book.length+' 宗</summary>'+ledger+'</details>':'')+
    hint('布防后更易查实。满一年或添新证，满三年封卷。查明旧案也能积攒筹码。')
  return panel(nav,body,bar(leave()))
}

function scheme(h,d,p){
  const page=d.scheme.page
  const sign=caseSignal(d,h.me)
  const tabs=['谋划','采买','自保','旧案'+(sign?'·'+sign:p.inquest.files.length?'·'+p.inquest.files.length:'')].map((label,i)=>b('schemeTab',label,'mapTab'+(page===i?' shown':''),i,pressed(page===i))).join('')
  const nav=`<nav class="plotNav" aria-label="宫斗">${tabs}<small>行动 ${d.ap}　银 ${p.silver} 两</small></nav>`
  if(page===1)return market(h,d,p,nav)
  if(page===2)return protect(h,d,p,nav)
  if(page===3)return caseArchive(h,d,p,nav)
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
  if(defend){
    const sworn=guarantees(d,h.me).find(({a,oath})=>oath.owner===h.me&&a!==d.affair.target&&d.people[a].banUntil<=d.turn)
    if(sworn)body+=hint(h.rows[sworn.a].name+'曾答应作保，选「请人作保」可唤她践约。她也可能反悔。')
  }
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
    src=art('maids',lead?.face||h.seed%faceCounts.maids+1)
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
