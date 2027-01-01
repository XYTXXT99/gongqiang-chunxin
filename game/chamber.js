import {attributes,family,picture,grades,townOf} from './character.js?v=400'
import {fineOf,traitsOf} from './traits.js?v=400'
import {halls,results} from './selection.js?v=400'
import {head,portraitOf} from './palace.js?v=400'
import {household,calendar,acts,costs,calls,giftPrice,points} from './life.js?v=400'
import {natures,tiers,tier,greet,encounters} from './exchanges.js?v=400'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const b=(doIt,label,cls,v=0,more='')=>`<button data-do="${doIt}" class="${cls}" data-v="${v}" ${more}>${label}</button>`
const icon=name=>`<i class="roomIcon" style="--symbol:var(--img-${name})"></i>`
const scene=(id,t)=>'assets/scenes/S'+String(id).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png'
const personImg=(src,name)=>`<img src="${esc(src)}" alt="${esc(name)}" fetchpriority="high">`
const kin=(p,q)=>p.town===q.town?'同乡':''
const relation=x=>tiers[tier(x)]+' '+(x>0?'+'+x:x)
const traces=['案上的琴还没收，弦上搭着一方帕子。','她刚练过舞，鬓边还有些细汗。','案上摊着书，书页间夹了支簪子。','她搁下绣绷，指尖还绕着根线。','她才睡醒，发髻还没挽好。','太医前脚刚走，案上留着脉案。','她刚从园子回来，裙摆上沾了些草屑。','才从别处串门回来，茶都没来得及喝。']
const skillNames=['音律','舞艺','才学','刺绣']
const grade=(n,i)=>n>=900?'绝伦':n<100?'生疏':grades[i][Math.floor(n/100)-1]
const address=r=>r.place
const match=(r,me)=>[kin(r.p,me.p),r.palace===me.palace?'同宫':''].filter(Boolean).join(' · ')
function cast(src,name,canClick,custom=false){
  return `<div class="cast">
    <div class="onstage${custom?' imported':''}">${personImg(src,name)}</div>
    ${canClick?b('profile',esc(name)+'　›','speaker',0,'aria-label="查看个人资料"'):`<span class="speaker">${esc(name)}</span>`}
  </div>`
}
function eventScreen(c,rows,t){
  const {peer,id}=c.life.event,r=rows[peer],e=encounters[id]
  const garden=e.when==='garden',title=garden?'御花园':'寝宫来客'
  return {title,bg:scene(garden?3:11,t),html:cast(portraitOf(c,r),r.name+' · '+r.rank,false)+
    `<section class="paper script">
      <div class="actTitle"><span>${t.stamp} · ${t.phase}</span><b>${garden?'园中偶遇':'有人来访'}</b></div>
      <div class="scriptText"><p class="lineSpoken">${esc(e.text.replaceAll('{她}',r.name))}</p></div>
      <div class="answers">${e.options.map((o,i)=>b('resolve',esc(o.text),'answer',i)).join('')}</div></section>`}
}
export function renderChamber(c){
  const {rows,me,era}=household(c),d=c.life,self=rows[me],p=d.people[me]
  const t=calendar(d.turn,d.ap)
  if(d.event)return eventScreen(c,rows,t)
  const stamps=Array.from({length:points},(_,i)=>icon(i<d.ap?'filled':'empty')).join('')
  const last=d.log[0]?.text||'帘外传来几声鸟鸣。'
  const art=fineOf(c,p.gains)
  const tools=acts.map((label,i)=>{
    const hint=i<4?skillNames[i]+' '+art[i+6]:i===4?'恢复精力':i===5?(p.doctor?'已请过脉':'请平安脉'):i===6?'御花园':'各宫走动'
    return b(i===7?'visits':'activity',`<b>${label}</b><small>${hint}</small>`,'routine',i,
      (i!==7&&(d.ap===0||i===5&&p.doctor)?'disabled ':'')+`title="${label} · 行动 1${costs[i]?' · 精力 '+costs[i]:''}"`)
  }).join('')
  const short=(key,text,img,n=0)=>b(key,icon(img)+text,'quick',n)
  const title=halls[self.palace]
  const html=cast(picture(c),self.rank+' · '+c.name,true,!!c.custom)+
  `<section class="paper chamber">
    <div class="roomDate"><strong>${era}${t.stamp}</strong><span>${t.phase}</span>
      <div class="seals" aria-label="剩余行动 ${d.ap} 点"><small>行动 ${d.ap}</small>${stamps}</div>
    </div>
    <div class="roomNumbers"><span>精力 <b>${p.energy}</b></span><span>银两 <b>${p.silver}</b></span><span>荣宠 <b>${self.honor}</b></span></div>
    <div class="routines">${tools}</div>
    ${b('profile','<span>近事</span><em>'+esc(last)+'</em> ›','snippet',4)}
    <div class="roomFoot">
      ${short('profile','个人','person')+short('profile','人际','fan',1)+short('roster','诸宫','hall')}
      ${b('nextTurn','结束本旬','btn main')}
    </div>
  </section>`
  return {title,bg:scene(self.scene===11?9:self.scene,t),html}
}

function stats(c,self,state){
  const values=fineOf(c,state?.gains),home=townOf(c),gifts=traitsOf(c)
  const years=c.life?calendar(c.life.turn).years:0
  const stat=(i)=>`<div class="traitValue"><span>${attributes[i]}</span><b>${grade(values[i],i)}</b> <em>${values[i]}</em></div>`
  const known=self.rank?self.place:'赐花归家'
  const spirit=state?state.energy<25?'疲乏':state.energy<55?'微倦':'安好':'安好'
  return `<div class="particulars">
    <div class="biotop"><span>年岁 <b>${c.age+years}</b></span><span>状态 <b>${spirit}</b></span><span>荣宠 <b>${self.rank?self.honor:'—'}</b></span></div>
    <div class="lineDetail"><small>家世</small>${family(c)}</div>
    <div class="lineDetail"><small>家乡</small>${home.name} · ${home.region}</div>
    <div class="lineDetail"><small>住所</small>${known}</div>
    <div class="measure">${[0,1,2,3,4,5].map(stat).join('')}</div>
    <div class="lineDetail"><small>特质</small><span>${gifts.map(g=>g.name).join('　')||'无'}</span></div>
  </div>`
}
function talents(c,state){
  const values=fineOf(c,state?.gains)
  return `<div class="learning">${skillNames.map((name,i)=>{
    const val=values[i+6],gain=state?.gains[i+6]||0
    return `<div class="skillRow"><div><b>${name}</b><span>${grade(val,i+6)}　${val}</span></div>
      <div class="inkBar"><span style="width:${val/9.99}%"></span></div>
      <small>入宫以来　+${gain}</small></div>`
  }).join('')}</div>`
}
function giftsPage(c){
  const gifts=traitsOf(c)
  return `<div class="giftsPage"><small>常规特质　${gifts.filter(g=>!g.special).length} / 6</small>
    ${gifts.map(t=>`<div class="giftRow"><span><b>${t.name}</b> <small>${t.group}</small></span><small>${t.detail}</small></div>`).join('')||'<p>尚无特质</p>'}</div>`
}
function daybook(d,all){
  const items=d.log.filter(l=>all||l.kind!==2)
  let turn=-1
  return `<div class="daybook">${items.map(l=>{
    const h=turn!==l.turn?'<h3>'+calendar(l.turn).stamp+'</h3>':''
    turn=l.turn
    return h+`<p class="record"><span>${['日常','往来','耳闻'][l.kind]}</span>${esc(l.text)}</p>`
  }).join('')}</div>`
}
function rollCall(c,h,listOnly=false){
  const {rows,me}=h,d=c.life
  const ordered=listOnly?rows:rows.filter(r=>r.i!==me).sort((a,b)=>d.links[me][b.i]-d.links[me][a.i])
  if(!ordered.length)return '<div class="quiet">这回只留了你一人。<br>宫里还没有旁的妃嫔。</div>'
  return `<div class="residents">${ordered.map(r=>{
    const self=r.i===me,f=d.links[me][r.i]
    const tag=self?'自己':listOnly?match(r,rows[me]):relation(f)
    const sub=listOnly?address(r):[r.place.split(' · ')[0],match(r,rows[me])].filter(Boolean).join(' · ')
    return b(self?'profile':'neighbor',
      `<span class="miniature">${head(c,r)}</span><span class="neighborInfo">
        <b>${esc(r.name)}　${r.rank}</b><small>${sub}</small></span><span class="bond${f<0?' cold':''}">${tag}</span> ›`,
      'listed',self?0:r.i)
  }).join('')}</div>`
}
export function roster(c){
  const h=household(c)
  return rollCall(c,h,true)
}
export function profileView(c,page=0){
  const h=c.life?household(c):null
  const self=h?h.rows[h.me]:results(c).self,state=h&&c.life.people[h.me]
  const pages=['属性','人际','才艺','特质','近事']
  if(!h&&[1,4].includes(page))page=0
  const section=[()=>stats(c,self,state),()=>rollCall(c,h),()=>talents(c,state),()=>giftsPage(c),()=>daybook(c.life,true)][page]()
  const full=page===4||page===1
  const navigation=pages.map((label,i)=>!h&&[1,4].includes(i)?'':b('profile',label,'tab'+(i===page?' current':''),i,'aria-pressed="'+(i===page)+'"')).join('')
  const body=`<div class="folio${full?' wideFolio':''}">
    <nav class="chapters">${navigation}</nav>
    <div class="leaf scroll">${section}</div>
    ${full?'':`<div class="silhouette">${personImg(picture(c),c.name)}</div>`}
  </div>`
  return {title:(self.rank||'秀女')+'　'+c.name,body}
}
export function neighborView(c,i,answer=null){
  const {rows,me}=household(c),r=rows[i],p=rows[me],d=c.life,state=d.people[me]
  const f=d.links[me][i],home=townOf(r.p)
  const trace=traces[d.people[i].last]||'她叫人搬了把椅子来。'
  const text=answer?answer.quote:greet(r.nature,f)
  const canVisit=!d.event&&d.ap>0&&!state.seen.includes(i)&&state.energy>=8
  const caption=d.event?'眼前还有事未了。':d.ap===0?'本旬行动已用尽。':state.seen.includes(i)?'本旬已拜访过。':state.energy<8?'精力不足，先歇一歇。':'拜访一次用 1 点行动'
  const menu=calls.map((label,j)=>j===4&&f>=0?'':b('interact',label+(j===1?' · '+giftPrice(p)+'两':''),'choice',i*10+j)).join('')
  return {title:r.rank+'　'+r.name,body:`<div class="visitPage">
      <div class="visitBody scroll"><div class="meetingNote">${r.place}　${match(r,p)}</div>
      <p>${home.name}人　·　${natures[r.nature]}　·　<b>${relation(f)}</b></p>
      <p class="spoken">${answer?'':`<small>${trace}</small>`}「${esc(text)}」</p>
      ${answer?`<p class="meetingNote">${esc(answer.message)}</p>`:canVisit?`<div class="visitChoices">${menu}</div>`:''}
      <small>${answer?'':caption}</small></div>
      <div class="silhouette">${personImg(portraitOf(c,r),r.name)}</div>
    </div>`,foot:`<div class="storyBar">${b('profile','人际','btn sub',1)+b('close','回寝宫','btn main')}</div>`}
}
