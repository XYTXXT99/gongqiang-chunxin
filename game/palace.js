import {bows, performances, mine, courtOf, artMark, results, halls} from './selection.js?v=300'
import {family, picture, attributes} from './character.js?v=300'
import {effectsOf,traitsOf} from './traits.js?v=300'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const art=(type,n)=>'assets/portraits/'+type+'/'+String(n).padStart(3,'0')+'.png'
const portraitOf=(c,row)=>row.entry.slot===-1?picture(c):art('consorts',row.entry.face)
const scene=(n,time='day')=>'assets/scenes/S'+String(n).padStart(2,'0')+'/spring-'+time+'.png'
const button=(id,text,style='btn main',v=0)=>`<button class="${style}" data-do="${id}" data-v="${v}">${text}</button>`
const quote=t=>'「'+t+'」'
const artLines=[
  ['按弦的手心出了汗。有个音没按实，你索性收了尾。','你弹了半阕，听见引礼官说了声“好”，便收住了。','最后一声泛音已散，掌拍的乐工还举着手。'],
  ['转身时裙边擦着鞋尖。你少走两步，才赶上鼓点。','你踩着末一记鼓点收袖，退回原处。','鼓声忽停。你趁着这一静回眸，长袖恰在肩头落定。'],
  ['写到末句，笔尖顿了顿，纸上洇出一点墨。','你把诗笺交给女官。墨还没干，她接得很小心。','女官念到第三句，御案后的笔也跟着停了。'],
  ['绣样翻过去，一截没收好的线头露在外头。','宫人捧起绣样，照着窗边的亮光看了看。','宫人将绣绷转了半圈，那尾小鱼便像游进了荷叶底下。']
]
const waits=[
  ['将掌中的名牌翻了个面。','方才姑姑说，唱过名再上前。你也听见了吧？'],
  ['正拿扇子遮着嘴。','我数着呢。从咱们出来，里头已经换过两盏茶了。'],
  ['松开了攥皱的袖口。','我在家练了十来遍，临了还是忘了该先迈哪只脚。'],
  ['把廊下的空位让了半个给你。','往里站些。日头晒到你脸上了。'],
  ['弯下腰，揉了揉脚踝。','赶明儿再叫我来，我可不穿这双鞋了。']
]
const rooms=[
  '窗边搁着两盆才发芽的兰草。领路的宫人取下腰间的钥匙，双手交到你跟前。',
  '东窗正对一架藤萝。窗闩有些涩，宫人替你推了两回，才把窗支起来。',
  '西窗底下堆着刚送来的箱笼，你一眼便认出了家里那只掉漆的小匣子。',
  '绕过廊下的水缸，才见后殿的门。屋子不大，桌上那壶茶倒还温着。'
]

function lineOfTalent(c){
  const e=mine(c.selection), mark=artMark(c,e)
  return artLines[e.moves[1]][mark>=6.75?2:mark<3.95?0:1]
}
const impression=v=>v<4.35?0:v>=6.26?2:1
function options(xs,grid=false){
  return `<div class="answers${grid?' fours':''}">${xs.map((x,i)=>
    button('answer',`<span>${x.text}</span>${x.hint?`<small>${x.hint}</small>`:''}`,'answer',i)).join('')}</div>`
}
function stageLayout(s,who,src,lead,title,line,controls,custom=false) {
  return `<div class="cast">
    <div class="onstage${custom?' imported':''}"><img src="${esc(src)}" alt="${esc(who)}" fetchpriority="high"></div>
    ${s.step>=4?button("profile",esc(who)+"　›","speaker"):`<span class="speaker">${esc(who)}</span>`}</div>
    <section class="script paper" aria-label="${title}">
      <div class="actTitle"><span>${courtOf(s).era}元年</span><b>${title}</b></div>
      <div class="scriptText"><p class="narration">${lead}</p>${line}</div>
      ${controls}
    </section>`
}
const announceBook=()=>button('register','同届名册','btn sub')
const strip=html=>'<div class="storyBar">'+html+'</div>'
const speech=text=>'<p class="lineSpoken">'+quote(text)+'</p>'
export function renderPalace(c){
  const s=c.selection, world=courtOf(s), {king,mother,question}=world
  const emperor=art('emperors',s.king.face), elder=art('dowagers',s.mother.face)
  const a=effectsOf(c).stats
  let html='', title='明衡殿', bg=scene(2)
  const intro=mine(s)
  if(s.step===0){
    const lead=`新帝年方${world.age}，即位后头一回选秀。今日入殿的共 ${s.entrants.length} 人。内侍唱道：「${family(c)}，${esc(c.name)}——」`
    html=stageLayout(s,'皇帝 · '+world.kingName,emperor,lead,'入殿见礼',speech(king.greeting),
      options(bows.map(p=>({text:p.label,hint:attributes[p.skill]+' '+a[p.skill]}))))
  }else if(s.step===1){
    const lead=['你屈膝行过礼，听见上头一声轻轻的咳嗽。','一抬眼，正撞上皇帝的目光。','身旁人悄悄冲你点了点头。'][intro.moves[0]]
    html=stageLayout(s,'太后 · '+world.motherName,elder,lead+' 女官捧了笔砚来，问你可有拿手的。','殿前献艺',
      speech(mother.greeting),options(performances.map(p=>({text:p.label,hint:attributes[p.skill]+' '+a[p.skill]})),true))
  }else if(s.step===2){
    const k=question.speaker==='king'
    html=stageLayout(s,k?'皇帝 · '+world.kingName:'太后 · '+world.motherName,k?emperor:elder,
      lineOfTalent(c)+' '+question.intro,'御前问答',speech(question.ask),
      options(question.options.map(p=>({text:p.text}))))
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
      const lead=`退到廊下，耳边还响着${last}方才那句${quote(reply)}`
      const line=`<p class="aside">${esc(neighbor.name)}${w[0]}</p>${speech(w[1])}`
      html=stageLayout(s,neighbor.name,portraitOf(c,neighbor),lead,'廊下候旨',line,strip(button('proclaim','上前听旨')))
    }else if(s.step===4){
      bg=scene(admitted?2:19);title=admitted?'宣旨':'承晖门'
      const hint=admitted?(count===1?'长长的一卷名册，内侍只念了一个名字。':
        `内侍展开黄绢。今日留牌 ${count} 人，念到第 ${accepted.indexOf(self)+1} 个时，你听见了自己的名字。`):
        `内侍唱完了最后一个名字。留牌的 ${count} 人往东边去，余下的人随姑姑出了宫门。`
      const edict=admitted?`<p class="award">${text}，封为 <b>${self.rank}</b></p><p class="abode">赐居　${self.place}</p>`:
        `<p class="award">赐花归家</p><p>姑姑将绢花别在你襟前，替你把花瓣理了理。「回去吧，家里该等急了。」</p>`
      html=stageLayout(s,c.name,picture(c),hint,admitted?'留牌初封':'唱名已毕',edict,
        strip(announceBook()+(admitted?button('settle','随旨入宫'):button('retry','再试一局'))),!!c.custom)
    }else{
      bg=scene(self.scene);title=halls[self.palace]
      const peers=accepted.filter(r=>r!==self&&r.palace===self.palace)
      const pair=peers.length?`同宫还有${peers.map(r=>esc(r.name)).join('、')}。`:
        self.alone?'整座宫只住你一位。':'其余几处还空着。'
      const impressionLines=['太后那边只照例问了姓名，再没捎话来。','太后让人照例送来了两匹宫绸。','太后记着你，特地添了一柄白玉梳。']
      html=stageLayout(s,c.name+' · '+self.rank,picture(c),rooms[self.wing]+' '+pair,'初入宫门',
        `<p class="abode">${self.place}</p><p class="favor">初始荣宠 <b>${self.honor}</b></p><p class="narration">${impressionLines[impression(self.senior)]}</p>`,
        strip(announceBook()+button('save','保存进度'))+`<small class="nextSeason">轻点名牌可看自己的名笺</small>`,!!c.custom)
    }
  }
  return {title,bg,html}
}

// Only publicly announced entries appear in the register. No disposition,
// examiner score, hidden traits or evaluation of another entrant are displayed.
function head(c,row){
  if(row.entry.slot===-1)return `<img src="${esc(picture(c,true))}" alt="">`
  const n=row.entry.face-1
  return `<i style="--col:${n%10};--row:${Math.floor(n/10)}"></i>`
}
export function registerOf(c){
  const {accepted}=results(c)
  const {era}=courtOf(c.selection)
  return `<div class="listhead">${era}元年　首届留牌　${accepted.length} 人</div><div class="ladies">${accepted.map(r=>
    button('lady',`<span class="miniature">${head(c,r)}</span><span class="listedName"><b>${esc(r.name)}</b>　${r.rank}<small>${r.place}</small></span>`,
    'listed'+(r.entry.slot===-1?' personal':''),r.index)).join('')}</div>`
}
export function visitor(c,n){
  const r=results(c).accepted.find(row=>row.index===n)
  if(!r) throw Error('名册上没有此人。')
  return {name:r.name,body:`<img class="visitor" src="${esc(portraitOf(c,r))}" alt="${esc(r.name)}"><p class="visitorLine">${r.rank}　·　${r.place}</p>`,
    footer:strip(button('register','返回名册','btn sub')+(r.entry.slot===-1?button('profile','我的名笺') : ''))}
}

export function ownProfile(c){
  const e=effectsOf(c), me=results(c).self
  const gifts=traitsOf(c)
  return `<div class="dossier">
    <p>${esc(c.name)}　${c.age} 岁　·　${family(c)}</p>
    <p>${me.rank?me.rank+'　'+me.place+'　荣宠 '+me.honor:'赐花归家'}</p>
    <div class="summaryStats">${attributes.map((a,i)=>`<span>${a} <b>${e.stats[i]}</b></span>`).join('')}</div>
    <h3>人物特质</h3>${gifts.map(g=>`<div class="giftRow"><b>${g.name}</b><small>${g.detail}</small></div>`).join('')||'<p>暂无特质</p>'}</div>`
}
