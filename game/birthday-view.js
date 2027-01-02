import {namedChild} from './lineage.js?v=3000'
import {title} from './lineage.js?v=3000'
import {maidDay,parentDay} from './kin.js?v=3000'
import {duties} from './retinue.js?v=3000'
import {serviceList} from './service.js?v=3000'
import {candidates} from './weddings.js?v=3000'
import {birthdayCards,birthdayList,birthdayLabel} from './birthday.js?v=3000'
import {calendar} from './life.js?v=3000'
import {highlight} from './journal.js?v=3000'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const button=(action,n,body,attrs='')=>'<button data-do="birthday'+action+'" data-v="'+esc(n)+'" '+attrs+'>'+body+'</button>'
const ribbon=(title,sub)=>'<header class="birthRibbon"><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></header>'

function invitations(card){
  if(!card.limit)return ''
  if(!card.guests.length)return '<div class="birthInvite"><small>眼下没有相熟又方便赴席的姐妹。</small></div>'
  const count=card.guests.filter(x=>x.selected).length
  const guests=card.guests.map(x=>button('Invite',x.i,(x.selected?'✓ ':'')+esc(x.name),
    'aria-pressed="'+x.selected+'"'+(!x.selected&&count>=card.limit?' disabled':''))).join('')
  return '<div class="birthInvite"><b>拟邀入席</b><small>已选 '+count+' / '+card.limit+' 人</small>'+
    '<div>'+guests+'</div><small>选好相熟的姐妹，设宴时再发请帖。</small></div>'
}

function celebration(h,card){
  const host=card.i===h.me?'你的生辰':card.name
  const status=card.result?'已记入往事':card.fixed?'宫宴':card.invited?'已收请帖':''
  const scene=ribbon(card.title,host+(status?' · '+status:''))+'<p>'+esc(card.scene)+'</p>'
  const actions=card.choices.map(x=>button('Respond',x.n,'<b>'+esc(x.label)+'</b>'+
    '<span>'+(x.cost?esc(x.cost)+' 两':'')+'</span><small>'+esc(x.block||x.hint)+'</small>',x.block?'disabled':'')).join('')
  const body=actions?'<div class="birthPlan"><div>'+scene+invitations(card)+'</div><div class="birthOptions">'+actions+'</div></div>':
    scene+(card.result?'<p class="birthResult">'+highlight(card.result)+'</p>':'')
  return '<article class="birthEvent" data-bday="'+esc(card.i)+'">'+body+'</article>'
}

function dates(h,d){
  const children=d.children.map(k=>{
    const wait=(k.born%36-d.turn%36+36)%36
    return {name:title(d,k)+' '+(k.name||'待赐名'),date:birthdayLabel((k.born+6)%36),wait}
  })
  return birthdayList(h,d).concat(children).sort((a,b)=>a.wait-b.wait)
}

function roster(rows){
  return '<div class="birthDates">'+rows.map(x=>'<div'+(x.wait?'':' class="now"')+'>'+
    '<b>'+esc(x.date)+'</b><span>'+esc(x.name)+'</span><small>'+(x.wait?x.wait+' 旬后':'本旬')+'</small></div>').join('')+'</div>'
}

function today(h,d){
  const cards=birthdayCards(h,d)
  const total=cards.length>1?' · '+cards.length+' 位寿星':''
  const summary='<div class="birthDateLine"><b>'+calendar(d.turn).stamp+total+'</b><span>银 '+d.people[h.me].silver+' 两</span></div>'
  if(cards.length)return summary+cards.map(x=>celebration(h,x)).join('')+
    (cards.some(x=>x.choices.length)?'<p class="birthNote">贺寿不耗行动。过了本旬，便不能再补礼了。</p>':'')
  const rows=dates(h,d)
  const near=rows.filter(x=>x.wait<=(rows[3]?.wait??35))
  return summary+ribbon('近日生辰','本旬没有待办的寿礼。')+roster(near)+
    button('Page',1,'翻看全年岁历 ›','class="link"')
}

function householdDates(h,d){
  const family=d.court?.clans[h.me],home=d.staff?.homes[h.me]
  if(!family||!home)return ''
  const list=[]
  function add(who,name,day){
    list.push({name:who+' '+name,date:birthdayLabel(day),wait:(day+66-d.turn%36)%36})
  }
  add(family.birth===2?'养父':'父亲',family.name,parentDay(h,d,h.me,family.name))
  const [title,mother]=family.mother.split(' ')
  add(title,mother,parentDay(h,d,h.me,mother,'mother'))
  for(const [n,w] of Object.entries(d.weddings)){
    const k=d.children[n]
    if(k.mother!==h.me&&k.guardian!==h.me)continue
    const mate=candidates(h,d,k)[w.choice]
    add(k.boy?'儿媳':'女婿',mate.name,mate.day)
    for(const b of w.children)add((k.boy?'孙':'外孙')+(b.boy?'儿':'女'),b.name+'（'+namedChild(d,k)+'家）',(b.born+6)%36)
  }
  home.crew.forEach((m,i)=>add(duties[i],m.name,maidDay(h,m)))
  for(const p of serviceList(h,d,h.me))add(p.role,p.name,p.day)
  return '<details class="birthKin"><summary>家人与宫人 · 生辰帖</summary>'+roster(list.sort((a,b)=>a.wait-b.wait))+'</details>'
}
function year(h,d){
  const rows=dates(h,d)
  const self=rows.find(x=>x.i===h.me)
  return (self?ribbon('你的生辰 · '+self.date,'太后、皇上与皇后的生辰，宫里按惯例设宴。'):'')+householdDates(h,d)+roster(rows)
}

function history(h,d){
  const entries=d.birthdays.history
  if(!entries.length)return ribbon('尚无旧事','待有贺寿往来，便记在这里。')
  return entries.map(x=>'<article class="birthEntry"><h3>'+calendar(x.turn).stamp+'</h3><p>'+
    highlight(x.text)+'</p></article>').join('')
}

export function birthdayView(h,d,page=0){
  const tabs=['本旬','岁历','往事'].map((label,n)=>button('Page',n,label,
    'class="tab'+(n===page?' current':'')+'" aria-pressed="'+(n===page)+'"')).join('')
  const select=d.pickBirthday&&page===0?'<div class="birthConfirm"><label for="oldBirthday">补录生辰</label>'+
    '<select id="oldBirthday">'+Array.from({length:36},(_,i)=>'<option value="'+i+'"'+
      (i===h.rows[h.me].p.birthday?' selected':'')+'>'+birthdayLabel(i)+'</option>').join('')+'</select>'+
    button('Choose',0,'记入宫册','class="link"')+'<small>可补录一次。若先过了自己的生辰，便沿用原日子。</small></div>':''
  const content=select+[today,year,history][page](h,d)
  const body='<section class="folio wideFolio birthBook"><nav class="chapters">'+tabs+
    '</nav><div class="leaf scroll">'+content+'</div></section>'
  return {title:'生辰簿',body,foot:''}
}
