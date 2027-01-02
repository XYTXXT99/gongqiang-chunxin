import {artNames,giftName,proposal,dateOf,entryFor,episode,feast,feasts,annualFeasts,prepBlock,signupBlock} from './festival.js?v=3000'
import {styles,taste,gradeOf} from './tribute.js?v=3000'
import {fineOf} from './traits.js?v=3000'
import {calendar} from './life.js?v=3000'
import {highlight} from './journal.js?v=3000'
import {portraitOf} from './palace.js?v=3000'

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(key,text,cls='answer',n=0,disabled=false)=>'<button class="'+cls+'" data-do="'+key+'" data-v="'+n+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
const bar=s=>'<div class="storyBar">'+s+'</div>'
const tag=s=>'<b class="feastSeal">'+s+'</b>'
const pair=(s,b)=>'<div class="feastLine"><b>'+s+'</b><span>'+b+'</span></div>'
const heading=(name,sub)=>'<div class="actTitle"><b>'+name+'</b><span>'+sub+'</span></div>'
const nextText=['本月可报名','月底封帖','本旬封帖']
const room=(event,t)=>{
  const time=[1,7,8,12].includes(event.month)?'night':'day'
  return 'assets/scenes/S'+String(event.scene).padStart(2,'0')+'/'+t.season+'-'+time+'.png'
}
export function festivalBook(h,d){
  const current=feasts(d).filter(e=>e.turn>d.turn),next=feasts(d,1)
  const active=e=>entryFor(d,h.me,e.turn,e)
  const booked=[...current,...next].filter(active)
  const note=booked.map(e=>{
    const x=active(e)
    return pair(e.name+' · '+giftName(e,x),'已报名　筹备 '+x.prep+'/2')
  }).join('')
  const last=d.festival.history
  const tiles=annualFeasts(d.festival.day).map(e=>{
    const active=[...current,...next].some(x=>x.id===e.id)
    const flag=booked.some(x=>x.id===e.id)?'已报名':next.some(x=>x.id===e.id)?'可报名':active?'待赴宴':''
    return '<div class="feastTile'+(active?' near':'')+'"><div><b>'+e.name+'</b><span>'+dateOf(e)+'</span></div>'+
      '<small>'+e.venue+' · '+e.theme+'</small>'+(flag?'<em>'+flag+'</em>':'')+'</div>'
  }).join('')
  const timeline=last.length?'<details class="feastHistory"><summary>旧宴留笺 · 近 '+last.length+' 席</summary>'+
    last.map(x=>'<p><small>'+calendar(x.turn).stamp+'</small>'+highlight(x.text)+'</p>').join('')+'</details>':''
  const sign=next.filter(e=>!active(e)).map(e=>pair(e.name+' · '+e.theme,nextText[d.turn%3])).join('')
  const barred=d.people[h.me].banUntil>d.turn
  const foot=bar(btn('feastVisit',barred?'禁足中':'去尚衣局','btn main',0,barred))
  return {body:'<div class="feastBook">'+(note||sign?'<div class="feastRibbon">'+note+sign+'</div>':'')+
    '<div class="feastTiles">'+tiles+'</div>'+
    '<p class="feastNote">节前一月递帖，宴前可筹备两次。未递帖也能赴宴。</p>'+timeline+'</div>',foot}
}
function ticket(d,i,e,ahead){
  const x=entryFor(d,i,e.turn,e),block=prepBlock(d,i,x)
  const status=tag('已录')+'<div><b>'+e.name+' · '+giftName(e,x)+'</b><small>'+dateOf(e)+'赴宴　筹备 '+x.prep+'/2</small></div>'
  return '<div class="feastTicket">'+status+btn('feastPrep',block||'筹备一次','choice',ahead,!!block)+'</div>'
}
export function registry(h,d){
  const p=d.people[h.me],arts=fineOf(h.rows[h.me].p,p.gains)
  const tickets=[0,1].map(ahead=>feasts(d,ahead).map((e,slot)=>
    e.turn>d.turn&&entryFor(d,h.me,e.turn,e)?ticket(d,h.me,e,ahead+2*slot):'').join('')).join('')
  const gifts=feasts(d,1).map((next,slot)=>signupBlock(d,h.me,next)?'':
    '<section class="feastEnroll">'+pair(next.name+' · '+next.theme,dateOf(next)+' · '+next.venue)+
    '<p class="feastTaste">'+taste(h)+'</p><div class="feastGifts">'+artNames.map((_,j)=>
      btn('feastSign',tag(['琴','舞','诗','绣'][j])+'<span><b>'+giftName(next,proposal(d,next,j))+'</b><small>'+artNames[j]+' '+arts[j+6]+'</small></span>','answer',j+4*slot)).join('')+
    '</div><p class="feastNote">每席择一献礼 · 报名用 1 行动，递帖后不可改选。</p></section>').join('')
  const info=tickets?'<div class="feastIssued">'+tickets+'<p class="feastNote">每份礼每旬可备一次，最多两次。每次用 1 行动、6 精力。</p></div>':''
  const empty=!gifts&&!info?'<p class="feastQuiet">女官收起名册。「下月没有宴帖要收，您先瞧瞧节历吧。」</p>':''
  return {body:'<div class="feastBook">'+pair(calendar(d.turn).stamp,'行动 '+d.ap+'　精力 '+p.energy)+info+gifts+empty+'</div>',
    foot:bar(btn('feastCalendar','岁时节历','btn sub')+btn('go','回寝宫','btn main',-1))}
}
function cast(src,name,custom=false){
  return '<div class="cast"><div class="onstage'+(custom?' imported':'')+'"><img fetchpriority="high" src="'+esc(src)+'" alt="'+esc(name)+'"></div><span class="speaker">'+esc(name)+'</span></div>'
}
const show=[
  ['一声泛音没能按住，余下半阕也弹得急了。','弦音按顺序落下，掌乐女官收了拍板。','帘子外面一声鸟鸣，你顺手和进了曲尾。','弦已收住，举杯的人却还在等下一声。'],
  ['转身迟了半拍，水袖绊住了脚尖。','你稳稳收袖，按礼数向座上行了一礼。','长袖挑起一瓣落花，恰在鼓声歇处落地。','最后一折腰如月沉水底，满座隔了一息才喝彩。'],
  ['临到最后一句忽然忘了韵脚，你只得低头重念。','一篇读罢，侍从将写诗的纸收入盒子里。','最后一句借了宴席上的一件趣事，满座会心。','你吟完最后一句，宴席上已有好几人取笔传抄。'],
  ['绣面展开，斜光照出了一截没藏好的线头。','女官将绣面展平，请两宫过目。','你将绣面微微一转，丝线竟换了一层颜色。','近看针脚细如发丝，翻到背面，竟还藏着一幅小景。']
]
export function guestRoll(h,d){
  const event=feast(d),a=d.festival.review
  const note=a.guest<0?'散席前可敬一人一盏茶，不耗行动。':highlight(a.reply)
  const rows=a.roll.map(x=>{
    const r=h.rows[x.i],name=r.rank+' · '+r.name
    const cup=x.i===h.me?tag('你'):a.guest===x.i?tag('茶'):a.guest<0?btn('feastTea','敬茶','choice',x.i):''
    return '<div class="guestCup"><b>'+esc(name)+'</b><span>'+giftName(event,x)+'</span>'+cup+'</div>'
  }).join('')
  return '<div class="feastBook"><p class="feastRibbon">'+note+'</p>'+rows+'</div>'
}
export function festivalView(c,h,t){
  const d=c.life,f=d.festival,e=feast(d),tale=episode(h,e,d),x=entryFor(d,h.me,d.turn)
  const p=d.people[h.me],m=d.staff.homes[h.me].crew[0]
  const reaction=f.choice>=0?'<p class="feastEcho">'+esc(tale.options[f.choice].line)+' <b>'+highlight(f.gain)+'</b></p>':''
  const face=(group,n)=>'assets/portraits/'+group+'/'+String(n).padStart(3,'0')+'.png'
  let body,portrait,bg='game/art/feast.webp'
  if(f.stage==='invite'){
    const invitation=x?'您的《'+giftName(e,x)+'》已记在礼单上，女官等着引您入席呢。':'咱们没递名帖，正好轻轻松松去玩一回。'
    portrait=cast(face('maids',m.face),'贴身宫女 · '+m.name)
    body='<div class="feastInvitation"><small>'+dateOf(e)+'　·　'+e.venue+'</small><h2>'+e.name+'</h2><b>'+e.theme+'</b></div>'+
      '<p class="feastSpeech">「主子，'+e.venue+'的席面摆好了。'+invitation+'」</p>'+
      '<p class="feastNote">赴宴不耗行动'+(x?' · 辞宴一并撤下节礼':'')+'</p>'+
      bar(btn('feastSkip','辞宴','btn sub')+btn('feastAttend','赴宴','btn main'))
  }else if(f.stage==='play'){
    portrait=cast(portraitOf(c,h.rows[h.me]),h.rows[h.me].rank+' · '+c.name,!!c.custom)
    bg=room(e,t)
    body=heading(tale.title,e.venue+' · '+e.theme)+'<div class="scriptText">'+esc(tale.text)+'</div>'+
      '<div class="answers">'+tale.options.map((o,j)=>btn('feastPlay',esc(o.label),'answer',j)).join('')+'</div>'
  }else if(f.stage==='offer'){
    portrait=cast(portraitOf(c,h.rows[h.me]),h.rows[h.me].rank+' · '+c.name,!!c.custom)
    const value=fineOf(c,p.gains)[x.art+6]
    body=heading('献礼 · '+giftName(e,x),artNames[x.art]+' '+value+'　筹备 '+x.prep+'/2')+reaction+
      '<p class="feastTaste">轮到你了。'+taste(h)+'</p><div class="answers">'+styles.map((s,j)=>
        btn('feastOffer','<b>'+s.name+'</b><small>'+s.hint+'</small>','answer',j)).join('')+'</div>'
  }else{
    const review=f.review,offered=review.art>=0
    portrait=offered?cast(face('emperors',c.selection.king.face),'皇帝 · '+h.world.kingName):cast(face('maids',m.face),'贴身宫女 · '+m.name)
    const appraisal=offered?'<p class="feastSpeech">'+show[review.art][gradeOf(review.score)]+'</p>'+
      '<p class="feastRoyal">「'+esc(review.line)+'」</p><p class="feastStats">'+highlight(review.changes)+'</p>':reaction
    const guests=review.roll.some(r=>r.i!==h.me)?btn('feastGuests','同席礼单','btn sub'):''
    const another=feasts(d).some(x=>x.turn===d.turn&&x.id>e.id)
    body=heading(offered?'献礼 · '+giftName(e,review.roll.find(x=>x.i===h.me)):tale.title,offered?esc(review.title)+' · '+review.score+' 分':e.theme)+
      appraisal+'<p class="feastWinner">'+highlight(review.news)+'</p>'+bar(guests+btn('feastDone',another?'下一席':'散席回宫','btn main'))
  }
  return {title:e.name,layout:'festival',bg,html:portrait+'<section class="paper script feastLeaf">'+body+'</section>'}
}
