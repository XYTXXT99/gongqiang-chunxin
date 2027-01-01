import {ageAt,personDay} from './kin.js?v=1600'
import {birthdayLabel} from './birthday.js?v=1600'
import {feast} from './festival.js?v=1600'
import {staffStage,nextTale,abilities,duties,natures,skills,specialty,coldStory,cold} from './retinue.js?v=1600'
import {tasksFor} from './maid.js?v=1600'
import {storyFor} from './maid-tales.js?v=1600'
import {serviceList} from './service.js?v=1600'
import {calendar} from './life.js?v=1600'
import {highlight} from './journal.js?v=1600'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const art=(dir,n)=>'assets/portraits/'+dir+'/'+String(n).padStart(3,'0')+'.png'
const btn=(key,value,text,cls='answer',extra='')=>'<button class="'+cls+'" data-do="retinue'+key+'" data-v="'+value+'" '+extra+'>'+text+'</button>'
const line=words=>'<p class="maidSpeech">「'+esc(words)+'」</p>'
const scene=(id,t)=>'assets/scenes/S'+String(id).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png'
const buttonBar=html=>'<div class="storyBar">'+html+'</div>'
const introductions=[
  '奴婢当过两年夜值。主子只管安睡，三更换班，也有人照看。',
  '您说一遍各宫的规矩，奴婢就记得住。要不要试试？',
  '奴婢不大会拐弯说话。若您跟前缺个说实话的，就留下我吧。',
  '进宫时带的箱笼可都收妥了？奴婢先替您把床铺好。',
  '从前跟着姑姑管钥匙，来往何人、领过什么，都要记清楚。',
  '奴婢有一样好处，旁人教过的差事，绝不肯再错第二回。'
]
const closeWords=[
  '我替您把灯芯剪短了。今夜若想看书，就唤我一声。',
  '您瞧，我一猜便知道您要问哪桩事。',
  '旁人怎么说我不管。只要您开口，我便去。',
  '茶还温着。我知道您爱用那只白瓷盏，一早便留下了。',
  '该锁的都锁好了，钥匙在我这里。您放心。',
  '上回交我的差，这回我还想办得更好些。'
]
const newsWords=[
  '有几句话，奴婢问清了才来回您。','今儿有新消息，我赶着回来告诉您。','我就照听见的原话说了。',
  '主子先坐，容奴婢慢慢说。','方才人多，奴婢等人都走了才进来。','值房一有动静，奴婢便回来了。'
]
const roleWork=['随侍传报，代买药物','管账查物，防备栽赃和下毒','迎来送往，留意流言与挑拨','巡看院门，留心可疑来客']
const officeNames=['宫女','侍卫','太监','太医','回禀']
function frame(title,bg,face,name,body,cls=''){
  return {title,layout:'retinue',bg,html:'<div class="cast"><div class="onstage"><img fetchpriority="high" alt="'+esc(name)+'" src="'+face+'"></div><span class="speaker">'+esc(name)+'</span></div>'+
    '<section class="paper script staffLeaf '+cls+'">'+body+'</section>'}
}
function heading(name,right){
  return '<div class="actTitle"><b>'+esc(name)+'</b><span>'+esc(right)+'</span></div>'
}
function portraits(crew,k,turn,pick=false){
  return '<div class="attendantStrip">'+crew.map((m,j)=>{
    const label=pick?(skills[m.skill]||natures[m.temper]):['贴身','掌事','传话','洒扫'][j]
    const caption='<b>'+esc(m.name)+'</b><small'+(pick&&m.skill?' class="hasTalent"':'')+'>'+label+'</small>'
    return btn(pick?'Select':'Tab',j,'<span class="miniature"><img src="'+art('maids',m.face)+'" alt=""></span><span>'+caption+'</span>',
      'maidIcon'+(!pick&&nextTale(m)&&m.last!==turn?' hasTale':''),'aria-pressed="'+(j===k)+'"')
  }).join('')+'</div>'
}
function bio(h,d,m){
  const day=personDay(h,m.name),age=ageAt(m.age,day,d.turn,d.staff.joined)
  const basic='<p class="maidBio"><b>'+natures[m.temper]+'</b><span>'+age+' 岁 · '+birthdayLabel(day)+'</span><span>好感 <b>'+m.bond+'</b></span><span>忠诚 <b>'+m.loyalty+'</b></span></p>'
  const vals=abilities.map((name,j)=>'<span>'+name+' <b>'+m.stats[j]+'</b></span>').join('')
  const tag=m.skill?'<p class="specialty"><b>'+skills[m.skill]+'</b>'+specialty[m.skill]+(m.loyalty<45?' · 忠诚未到 45':'')+'</p>':''
  return '<div class="maidVitals">'+basic+'<div class="maidStats">'+vals+'</div></div>'+tag
}
function pageNav(k,officers){
  const tabs=[0,4,5,6,7].map((v,i)=>btn('Tab',v,officeNames[i],
    'tab'+((k<4?0:k)===v?' current':'')+(officers[i-1]?.prompt?' hasTale':''),'aria-pressed="'+((k<4?0:k)===v)+'"')).join('')
  return '<nav class="staffNav">'+tabs+'</nav>'
}
const back=label=>buttonBar(btn('Back',0,label,'btn sub'))
function entries(reports,past){
  return reports.map(x=>'<div class="staffSlip"><small>'+esc(x.kind)+(past?'　'+calendar(x.turn).stamp+' · '+esc(x.name):'')+'</small><p>'+highlight(x.text)+'</p></div>').join('')
}
function actionPairs(actions){
  return '<div class="staffActions">'+actions.map(({name,desc,block},j)=>
    btn('Work',j,'<span><b>'+esc(name)+'</b><small>'+esc(block||desc)+'</small></span>','answer',block?'disabled':'')).join('')+'</div>'
}
function responses(options){
  return '<div class="answers">'+options.map((label,i)=>btn('Answer',i,esc(label))).join('')+'</div>'
}
export function renderStaff(h,d,t){
  const mode=staffStage(d),s=d.staff,home=s.homes[h.me],p=d.people[h.me],crew=home.crew
  const k=mode==='pick'?s.pick:mode==='desk'?s.page:0
  const m=crew[k<4?k:0],face=art('maids',m.face)
  const residence=scene(cold(d,h.me)?49:h.rows[h.me].scene===11?9:h.rows[h.me].scene,t)
  const who='贴身宫女 · '+m.name
  if(mode==='pick'){
    const body=heading('择一人贴身服侍',t.stamp)+portraits(crew,k,d.turn,true)+
      bio(h,d,m)+line(introductions[m.temper])+
      '<p class="attendantNote">其余三人依次掌事、传话、洒扫。日后可调任。</p>'+
      buttonBar(btn('Pick',k,'选定'+esc(m.name),'btn main'))
    return frame('挑选宫女',residence,face,'宫女 · '+m.name,body,'chooseMaid')
  }
  if(mode==='cold'){
    const a=coldStory(m,s.coldScene)
    return frame('长门院',scene(49,t),face,who,heading(a.title,t.stamp)+
      '<div class="scriptText">'+esc(a.line)+line(a.words)+'</div>'+responses(a.choices))
  }
  if(mode==='news'){
    const reports=s.reports.slice(0,s.unread).reverse()
    const text=m.loyalty<35?'值房让奴婢来传个话。':newsWords[m.temper]
    const sign=reports.some(x=>x.kind==='节令')&&feast(d.turn,1)&&!d.festival.stage&&p.banUntil<=d.turn
    const outcome=s.answer?'<div class="staffResult">'+esc(s.answer)+'</div>':''
    const body=heading('帘前回禀',t.stamp)+outcome+line(text)+entries(reports,false)+
      buttonBar(btn('Hear',0,'知道了',sign?'btn sub':'btn main')+
        (sign?'<button class="btn main" data-do="feastVisit">去尚衣局</button>':''))
    return frame('贴身回禀',residence,face,who,body,'hearing')
  }
  const officers=serviceList(h,d,h.me)
  let body=pageNav(k,officers)
  const resources='<div class="staffCost"><span>行动 '+d.ap+'　精力 '+p.energy+'　银 '+p.silver+' 两</span><span>每事用 1 行动</span></div>'
  const answer=s.answer?'<div class="staffResult" role="status">'+highlight(s.answer)+'</div>':''
  if(k===7){
    return frame('宫人',residence,face,who,body+heading('回禀簿','近六十则')+
      (entries(s.reports,true)||'<p class="attendantNote">尚无消息。喜脉、诞育、旨意和宫中案情，奴婢会来回话。</p>')+back('回寝宫'))
  }
  if(k>=4){
    const x=officers[k-4],src=k===6?'game/art/physician.webp':art(k===4?'guards':'eunuchs',x.face)
    body+=heading(x.name,[x.nature,x.age+' 岁',birthdayLabel(personDay(h,x.name)),'好感 '+x.bond].join(' · '))+
      (x.status?'<p class="dutyActive">'+x.status+'</p>':'')+answer+
      (x.prompt||!answer?line(x.line):'')+resources+actionPairs(x.actions)+back('回寝宫')
    return frame('宫人',cold(d,h.me)?residence:scene([34,31,7][k-4],t),src,x.role+' · '+x.name,body,'officerLeaf')
  }
  const name=duties[k]+' · '+m.name
  if(s.talking){
    const a=storyFor(m,k)
    return frame('灯下私话',residence,face,name,heading(a.title,t.stamp)+
      '<div class="scriptText">'+(m.tale===3?esc(a.line):line(a.line))+'</div>'+
      resources+responses(a.options.map(o=>o[0]))+back('稍后再谈'))
  }
  body+=portraits(crew,k,d.turn)+bio(h,d,m)
  body+='<p class="attendantNote">'+roleWork[k]+'。</p>'+answer
  if(nextTale(m)&&m.last!==d.turn){
    body+=btn('Listen',k,'<b>听她说</b><span>'+esc(storyFor(m,k).title)+'</span>','answer privateTalk')
  }else if(!answer){
    body+=line(m.loyalty<30?'奴婢手里还有些活，若是小事……':m.bond>=65?closeWords[m.temper]:
      ['您要问什么，奴婢听着呢。','您想先听哪一件？','您吩咐，我这就去。','您坐，容我替您添盏茶。','门窗都掩好了，您说吧。','不必另叫人，我办得来。'][m.temper])
  }
  body+=resources+(m.last===d.turn?'<p class="attendantNote">本旬已当差，下旬再来。</p>':actionPairs(tasksFor(h,d,h.me,k)))+back('回寝宫')
  return frame('宫人',residence,face,name,body,'maidLeaf')
}
