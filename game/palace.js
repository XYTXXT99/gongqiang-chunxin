import {bows, performances, mine, courtOf, artMark, results} from './selection.js?v=2800'
import {family, picture, attributes, townOf} from './character.js?v=2800'
import {encounters} from './exchanges.js?v=2800'
import {effectsOf,fineOf} from './traits.js?v=2800'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const art=(type,n)=>'assets/portraits/'+type+'/'+String(n).padStart(3,'0')+'.png'
export const portraitOf=(c,row)=>row.entry.slot===-1?picture(c):art('consorts',row.entry.face)
const scene=(n,time='day')=>'assets/scenes/S'+String(n).padStart(2,'0')+'/spring-'+time+'.png'
const button=(id,text,style='btn main',v=0)=>`<button class="${style}" data-do="${id}" data-v="${v}">${text}</button>`
const quote=t=>'「'+t+'」'
const artLines=[
  ['按弦的手心出了汗。有个音没按实，你索性收了尾。','你弹了半阕，听见引礼官说了声“好”，便收住了。','最后一声泛音已散，掌拍的乐工还举着手。'],
  ['转身时裙边擦着鞋尖。你少走两步，才赶上鼓点。','你踩着末一记鼓点收袖，退回原处。','鼓声忽停。你趁着这一静回眸，长袖恰在肩头落定。'],
  ['写到最后一句，笔尖顿了顿，纸上洇出一点墨。','你把写诗的纸交给女官。墨还没干，她接得很小心。','女官念到第三句，御案后的笔也跟着停了。'],
  ['绣样翻过去，一截没收好的线头露在外头。','宫人捧起绣样，照着窗边的亮光看了看。','宫人将绣绷转了半圈，那尾小鱼便像游进了荷叶底下。']
]
const waits=[
  ['将掌中的名牌翻了个面。','刚才姑姑说，唱过名再上前。你也听见了吧？'],
  ['正拿扇子遮着嘴。','我数着呢。从咱们出来，里头已经换过两盏茶了。'],
  ['松开了攥皱的袖口。','我在家练了十来遍，临了还是忘了该先迈哪只脚。'],
  ['把廊下的空位让了半个给你。','往里站些，靠着柱子能省些力气。'],
  ['弯下腰，揉了揉脚踝。','赶明儿再叫我来，我可不穿这双鞋了。']
]

function lineOfTalent(c){
  const e=mine(c.selection), mark=artMark(c,e)
  return artLines[e.moves[1]][mark>=6.75?2:mark<3.95?0:1]
}
const impression=v=>v<4.35?0:v>=6.26?2:1
function options(xs,grid=false,action='answer'){
  return `<div class="answers${grid?' fours':''}">${xs.map((x,i)=>
    button(action,`<span>${x.text}</span>${x.hint?`<small>${x.hint}</small>`:''}`,'answer',i)).join('')}</div>`
}
function stageLayout(s,who,src,lead,title,line,controls,custom=false) {
  return `<div class="cast">
    <div class="onstage${custom?' imported':''}"><img src="${esc(src)}" alt="${esc(who)}" fetchpriority="high"></div>
    ${s.step>=4?button("profile",esc(who),"speaker"):`<span class="speaker">${esc(who)}</span>`}</div>
    <section class="script paper" aria-label="${title}">
      <div class="actTitle"><span>${courtOf(s).era}元年</span><b>${title}</b></div>
      <div class="scriptText"><p class="narration">${lead}</p>${line}</div>
      ${controls}
    </section>`
}
const announceBook=()=>button('register','同届名册','btn sub')
const strip=html=>'<div class="storyBar">'+html+'</div>'
const speech=text=>'<p class="lineSpoken">'+quote(text)+'</p>'
function parting(c,a,self,count){
  const s=c.selection,answer=mine(s).moves
  const arts=a.slice(6),best=arts.indexOf(Math.max(...arts))
  const walk=bows.map(x=>a[x.skill]),pose=walk.indexOf(Math.max(...walk))
  if(arts[best]>arts[answer[1]]+50)return '姑姑替你别上绢花。「下次试试'+performances[best].label+'，那才是你的长处。」'
  if(walk[pose]>walk[answer[0]]+50)return '姑姑轻声提点。「见礼时如果能'+bows[pose].label+'，许会更从容。」'
  if(self.response<4.6)return '姑姑陪你走下长阶。「下次听清两宫的问话，拣自己最拿手的答。」'
  if(count===1)return '姑姑替你别上绢花。「只留一人，你也不必怪自己。」'
  return '姑姑握了握你的手。「各人眼缘不同，别拿这一回定了自己。」'
}
export function renderPalace(c){
  const s=c.selection, world=courtOf(s), {king,mother,question}=world
  const emperor=art('emperors',s.king.face), elder=art('dowagers',s.mother.face)
  const a=s.precise?fineOf(c):effectsOf(c).stats
  let html='', title='明衡殿', bg=scene(2)
  const intro=mine(s)
  if(s.step===0){
    const lead=`新帝年方${world.age}，即位后头一回大选。今日入殿 ${s.entrants.length} 人。内侍唱道：「${family(c)}，${esc(c.name)}——」`
    const greeting=c.job>=2&&king.householdGreeting?king.householdGreeting:king.greeting
    html=stageLayout(s,'皇帝 · '+world.kingName,emperor,lead,'入殿见礼',speech(greeting),
      options(bows.map(p=>({text:p.label,hint:attributes[p.skill]+' '+a[p.skill]}))))
  }else if(s.step===1){
    const lead=['你屈膝行过礼，听见上头一声轻轻的咳嗽。','一抬眼，正撞上皇帝的目光。','身别人悄悄冲你点了点头。'][intro.moves[0]]
    const origin=c.job>=2&&king.householdGreeting?'内侍又唱了声「'+townOf(c).name+'人氏」，这才退到一旁。':''
    html=stageLayout(s,'太后 · '+world.motherName,elder,lead+origin+'女官低声问你，可有拿手的才艺。','殿前献艺',
      speech(mother.greeting),options(performances.map(p=>({text:p.label,hint:attributes[p.skill]+' '+a[p.skill]})),true))
  }else if(s.step===2){
    const k=question.speaker==='king'
    const address=c.job===4?'小女':c.job>=2?'民女':'臣女'
    html=stageLayout(s,k?'皇帝 · '+world.kingName:'太后 · '+world.motherName,k?emperor:elder,
      lineOfTalent(c)+' '+question.intro,'御前问答',speech(question.ask),
      options(question.options.map(p=>({text:p.text.replaceAll('臣女',address)}))))
  }else{
    const {self,accepted,list}=results(c)
    const count=accepted.length
    const admitted=!!self.rank
    const text=esc(c.name)
    if(s.step===3){
      const neighbor=list[(self.index+1)%list.length]
      const w=waits[neighbor.entry.nature]
      bg=scene(20);title='鸣玉阶'
      const last=question.speaker==='king'?'皇帝':'太后'
      const reply=last==='皇帝'?king.after[impression(self.royal)]:mother.after[impression(self.senior)]
      let lead=`退到廊下，耳边还响着${last}方才那句${quote(reply)}`
      let line=`<p class="aside">${esc(neighbor.name)}${w[0]}</p>${speech(w[1])}`
      let controls=strip(button('proclaim','上前听旨'))
      if(s.gate){
        const ev=encounters[s.gate.event],choice=ev.options[s.gate.choice]
        line=choice?`<p class="lineSpoken">${esc(choice.after)}</p>`:
          `<p class="lineSpoken">${esc(ev.text.replaceAll('{她}',neighbor.name))}</p>`
        if(choice)lead='你'+esc(choice.text)+'。'
        else controls=options(ev.options,false,'gate')
      }
      html=stageLayout(s,neighbor.name,portraitOf(c,neighbor),lead,'廊下候旨',line,controls)
    }else if(s.step===4){
      bg=scene(admitted?2:19);title=admitted?'宣旨':'承晖门'
      const hint=admitted?(count===1?'长长的一卷名册，内侍只念了一个名字。':
        `内侍展开黄绢。今日留牌 ${count} 人，念到第 ${accepted.indexOf(self)+1} 个时，你听见了自己的名字。`):
        `内侍唱完了最后一个名字。留牌的 ${count} 人往东边去，余下的人随姑姑出了宫门。`
      const edict=admitted?`<p class="award">${text}，封为 <b>${self.rank}</b></p><p class="abode">赐居　${self.place}</p>`:
        `<p class="award">赐花归家</p><p>${esc(parting(c,a,self,count))}</p>`
      html=stageLayout(s,c.name,picture(c),hint,admitted?'留牌初封':'唱名已毕',edict,
        strip(announceBook()+(admitted?button('settle','随旨入宫'):button('retry','再试一局'))),!!c.custom)
    }
  }
  return {title,bg,html}
}

// Only publicly announced entries appear in the register. No disposition,
// examiner score, hidden traits or evaluation of another entrant are displayed.
export function head(c,row){
  return `<img class="portraitThumb" src="${esc(portraitOf(c,row))}" alt="" loading="lazy" decoding="async">`
}
export function registerOf(c){
  const {accepted}=results(c)
  const {era}=courtOf(c.selection)
  return `<div class="listhead">${era}元年　首届大选留牌　${accepted.length} 人</div><div class="ladies">${accepted.map(r=>
    button('lady',`<span class="miniature">${head(c,r)}</span><span class="listedName"><b>${esc(r.name)}</b>　${r.rank}<small>${r.place}</small></span>`,
    'listed'+(r.entry.slot===-1?' personal':''),r.index)).join('')}</div>`
}
export function visitor(c,n){
  const r=results(c).accepted.find(row=>row.index===n)
  if(!r) throw Error('名册上没有此人。')
  return {name:r.name,body:`<img class="visitor" src="${esc(portraitOf(c,r))}" alt="${esc(r.name)}"><p class="visitorLine">${r.rank}　·　${r.place}</p>`,
    footer:strip(button('register','返回名册','btn sub')+(r.entry.slot===-1?button('profile','个人资料') : ''))}
}
