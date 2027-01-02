import {serviceList} from './service.js?v=2600'
import {portraitOf} from './palace.js?v=2600'
import {fineOf} from './traits.js?v=2600'
import {highlight} from './journal.js?v=2600'
import {evenings,waiting,waitingWords,partingNotes,gladTidings,besideYou} from './lantern-lines.js?v=2600'
import {greetingOf,arts,condition,dateOf,audience,questionOf,nightReply} from './lantern.js?v=2600'
import {tierOf} from './heart.js?v=2600'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const three=n=>String(n).padStart(3,'0')
const art=(folder,i)=>'assets/portraits/'+folder+'/'+three(i)+'.png'
const scene=(num,season,day=false)=>'assets/scenes/S'+String(num).padStart(2,'0')+'/'+season+'-'+(day?'day':'night')+'.png'
const btn=(action,text,v=0,cls='btn main')=>`<button class="${cls}" data-do="${action}" data-v="${v}">${text}</button>`
const bar=content=>`<div class="storyBar">${content}</div>`
const choices=(key,items)=>`<div class="answers">${items.map((item,i)=>btn(key,'<span>'+item+'</span>',i,'answer')).join('')}</div>`
const narration=text=>`<p class="narration">${text}</p>`
const speech=text=>`<p class="lineSpoken">「${text}」</p>`
const figure=(who,src,custom=false)=>`<div class="cast"><div class="onstage${custom?' imported':''}"><img alt="${esc(who)}" src="${esc(src)}" fetchpriority="high"></div><span class="speaker">${esc(who)}</span></div>`
const panel=(date,title,text,controls)=>`<section class="paper script lamplight">
  <div class="actTitle"><span>${date}</span><b>${title}</b></div>
  <div class="scriptText">${text}</div>${controls}</section>`

export function courtView(c,h,t){
  const open=c.life.ap===5
  const today=audience(h,c.life)
  const listened=c.life.court.heard===c.life.turn
  const words=listened?`<p>${esc(today.text)}</p>`+narration(esc(today.hint||'你在殿外听罢，朝臣已陆续下阶。')):
    open?narration('晨钟方歇，文武百官按班入殿。你停在丹陛下，远远听见内侍唱名。')+speech('陛下正临朝，您若想听，且在这廊下站一会儿。'):
    narration('殿前的宫门落了闩。值守的侍卫躬身行礼。')+speech('本旬的朝会已散，下一旬辰时才开门。')
  const contact=serviceList(h,c.life,h.me)[listened?1:0]
  const cast=open?figure('皇帝 · '+h.world.kingName,art('emperors',c.selection.king.face)):
    figure((listened?'引班内侍':'当值侍卫')+' · '+contact.name,art(listened?'eunuchs':'guards',contact.face))
  const controls=(open?btn('observe','廊下听朝　·　行动 1',0,'answer listen'):'')+
    bar(btn('courtOpen','前朝',0,'btn sub')+btn('go','回宫城图',-2,'btn sub')+btn('go','回寝宫',-1))
  return {title:'宣政殿',layout:'court',bg:scene(open?2:20,t.season,t.time==='day'),
    html:cast+panel(t.stamp+' · '+t.phase,open?'百官入朝':'朝会已散',words,controls)}
}

function interruption(h,n){
  if(n.rival===h.me){
    const name=esc(h.rows[n.first].name)
    return narration(n.target===h.me?
      '你在廊下福身。陛下叫住了引路的内侍。「就到这儿吧。」'+name+'宫里的灯还亮着。':
      '你方才行完礼，最后一盏宫灯已转过了回廊。今晚还是由'+name+'伴驾。')
  }
  if(n.rival<0||n.first!==h.me)return ''
  const r=h.rows[n.rival],self=h.rows[h.me],where=r.place.split(' · ')[0]
  const changed=r.palace===self.palace?'御辇在宫门口停了，内侍改往'+r.place.split(' · ')[1]+'传话去了。':
    '内侍都到门口了，又折了回去。御辇转往'+where+'。'
  const lure=['在廊下候着，手里捧了卷诗稿','拦在半道，说有桩急事要回禀','径直迎上去，请陛下到她宫里坐坐','托宫人送来一盅温汤','特意让人在水榭点亮了灯，隔着水唱曲'][r.nature]
  const change=n.target===h.me?'皇帝只略停了停，仍往你这里来。':changed
  return narration(esc(r.name)+lure+'。'+change)
}
const artNotes=[
  ['指下有个音按虚了。','一曲弹罢，你抬手止住余音。','你把末一句放得极轻。皇帝听了半晌，才松开打拍子的手。'],
  ['回身慢了半拍，只好早些收袖。','你踏着末一声鼓点站定。','长袖掠过灯影。舞毕，皇帝亲手替你把歪了的簪子扶正。'],
  ['念到第三句，你忽然想不起下半句了。','你从袖中取出一张诗笺，慢慢念完。','你念完最后一句，皇帝把诗笺要了去，又从头看了一遍。'],
  ['灯下一照，绣面有一小片起了皱。','你把绣好的扇面递了过去。','他将扇子翻过来。两面的花色竟不相同。']
]
const arrivals=[
  ['你奉上茶盏，在他对面坐下。','你出门相迎，他在廊下停了一停。','你屏退乐工，屋里渐渐静了下来。'],
  ['那盏茶只斟了七分满，他一看便笑了。','他笑着让你猜，自己先一步跨进了门。','他靠着软枕闭了会儿眼，忽然开口。'],
  ['你们隔案分茶，一盏茶，两个人喝。','门里门外的暗号对上了，他推门一笑。','他回握住你的手，拇指轻轻拂过指节。']
]
const familiar=[
  '可算见着你了。朕备了一肚子的话。',
  '别起身。朕坐你边上。',
  '今日过得好不好？且慢些说，朕听着呢。',
  '见了你，朕那半阕词倒有了下文。',
  '今儿朕特地把晚膳用得快了些，好来见你。',
  '今日的事都交代完了。这一会儿，朕只陪你。'
]
const negative=[
  '朕今日没心思听人逗趣。','朕只停一盏茶的工夫。','有句话，朕还是想问清楚。',
  '且把琴收一收，朕想问你件事。','有话直说，朕听着。','咱们照规矩来。'
]
const nightNames=['隔案相对','初说家常','灯下夜话','共剪灯花','夜深同坐','枕边私语','掌心密语','门环轻叩']
const mark=n=>(n>=0?'+':'')+n
export function nightView(c,h,t){
  const d=c.life,n=d.night,p=d.people[h.me],self=h.rows[h.me],words=evenings[h.emperorId]
  const mood=audience(h,d),place=self.place.split(' · ')[0]
  const room=self.scene===11?9:self.scene
  let bg=scene(room,t.season),title=place,act='',text='',controls=''
  let who='皇帝 · '+h.world.kingName,src=art('emperors',c.selection.king.face),custom=false
  const caught=n.first===h.me&&n.rival>=0,stamp=t.stamp+' · 亥时'
  const level=n.bond<0?tierOf(d,h.me):n.bond
  const contacts=serviceList(h,d,h.me)
  const messenger=()=>{who='内侍 · '+contacts[1].name;src=art('eunuchs',contacts[1].face)}
  const next=bar(btn('rise',['转入中旬','转入下旬','下月上旬'][d.turn%3]))
  if(n.stage==='intercept'){
    const first=h.rows[n.first]
    title='宫道';act='辇过回廊';bg=scene(42,t.season)
    messenger()
    text=narration('一列宫灯沿着墙根过来。引路的内侍认出你，压低了声音。')+
      speech('陛下今夜要去见'+esc(first.rank+first.name)+'，就从这儿过。您可要上前请安？')+
      narration('上前截驾耗精力 6，恐伤情谊。若御辇不停，还会失仪。')
    controls=choices('intercept',['退到廊下，等御辇过去','迎上前去，请陛下留步'])
  }else if(n.stage==='alone'||n.stage==='away'){
    title='敬事房'
    messenger()
    if(n.stage==='alone'){
      bg=scene(6,t.season)
      act='今夜免候'
      text=narration(esc(mood.echo))+speech('陛下今晚独歇，吩咐各宫早些安置。')
    }else{
      const r=h.rows[n.target]
      bg=scene(caught?42:30,t.season)
      act=caught?'半途改驾':'灯下听报'
      if(caught){
        who=r.rank+' · '+r.name;src=portraitOf(c,r)
        text=interruption(h,n)+narration('桌上的茶还没有凉。你让人收了多备的那只茶盅。')
      }else if(n.rival===h.me){
        act='御辇未停'
        text=interruption(h,n)+narration('内侍把你送回宫门，叮嘱你这几日少走那条道。')
      }else{
        text=narration(esc(mood.echo))+speech('圣驾已往'+r.place.split(' · ')[0]+'去了，今夜由'+esc(r.name)+'伴驾。')
      }
    }
    controls=next
  }else if(n.stage==='welcome'){
    act=condition(d,p).pregnant?'圣驾来探':'圣驾将至'
    if(level<4)messenger()
    text=(caught||n.rival===h.me?interruption(h,n):narration(esc(mood.echo)))+narration(waiting[level])+speech(waitingWords[level])
    controls=choices('welcome',greetingOf(level))
  }else if(n.stage==='talk'){
    act=nightNames[level]
    const q=questionOf(h,d)
    const greeting=level===0?negative[h.emperorId]:level>=4?familiar[h.emperorId]:words.open[mood.mood+1]
    text=narration(arrivals[level===7?2:level>=4?1:0][n.welcome])+speech(greeting)+speech(q.ask)
    controls=choices('talkNight',q.options.map(o=>o.text))
  }else if(n.stage==='art'){
    act='夜还未深'
    const v=fineOf(c,p.gains)
    text=speech(nightReply(h,d))+
      narration(level===7?'他把灯芯剪短了些，屋里只剩下你们两个人。':level>=4?'他挪过灯盏，坐到你身旁，似乎还舍不得走。':'烛芯结了花。剪过灯芯，你想陪他做些什么？')
    controls=`<div class="answers fours nightArts">${arts.map((a,i)=>btn('showArt',`<span>${a}</span>${i<4?'<small>'+v[i+6]+'</small>':''}`,i,'answer')).join('')}</div>`
  }else if(n.stage==='result'){
    act=n.companion?'灯下相伴':'侍寝已毕'
    text=n.art===4?narration('你替他续了半盏茶。两人闲说着话，竟听见窗外打了更。'):
      narration(artNotes[n.art][n.show])+speech(words.art[n.show])
    const leave=n.tone===0?'帘外来人问时辰，他看了一眼更漏。':partingNotes[level]
    const end=level===7&&n.tone>0?besideYou[h.emperorId]:words.parting[n.tone]
    text+=narration(leave)+speech(end)+
      `<div class="nightScore"><span>${highlight('威望 '+mark(n.delta))} · ${p.honor}</span>
      <span>${highlight('皇帝好感 '+mark(n.heartDelta))} · ${p.affection}</span></div>`
    const gift=d.log.find(e=>e.turn===d.turn&&e.kind===4&&e.text.startsWith('御前应对得宜，御赐'))
    if(gift)text+=narration(highlight(gift.text))
    controls=bar(btn(p.confirmed===dateOf(d)?'pulse':'rise',n.companion?'送驾':'继续'))
  }else if(n.stage==='pulse'){
    act='太医请脉'
    who='太医 · '+contacts[2].name;src=contacts[2].face===1?'game/art/physician.webp':'assets/portraits/physicians/'+String(contacts[2].face).padStart(3,'0')+'.png'
    bg=scene(7,t.season,true)
    const stage=tierOf(d,h.me)
    text=narration('过了些日子，太医来请平安脉。他换过一只手，又细细诊了片刻，起身向你道喜。')+
      '<p class="pregnantMark">身怀有孕</p>'+
      narration(stage===7?'不多时，他已经坐在你身旁，悄声同你说话。':'传话的内侍赶回来，把皇帝得信时说的第一句话学给你听。')+
      speech(gladTidings[h.emperorId][stage])
    controls=next
  }
  if(d.news&&['intercept','alone','away','welcome'].includes(n.stage)){
    text='<div class="duskNote"><b>酉时</b><div>'+highlight(d.news)+'</div></div>'+text
  }
  return {title,bg,layout:'lantern',html:figure(who,src,custom)+panel(n.stage==='pulse'?'数日后':stamp,act,text,controls)}
}
