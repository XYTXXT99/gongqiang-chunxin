import {question,branchOf,outcome,isFollow} from './royal-episodes.js?v=3100'
import {calendar} from './life.js?v=3100'
import {namedChild,title as childNumber} from './lineage.js?v=3100'
import {progress} from './rank-view.js?v=3100'
import {stages,tierOf,royalScene,mailBlock,audienceBlock} from './heart.js?v=3100'
import {childTitle} from './private-scenes.js?v=3100'
import {places} from './outings.js?v=3100'
import {highlight} from './journal.js?v=3100'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const button=(action,label,cls,n=0)=>'<button class="'+cls+'" data-do="'+action+'" data-v="'+n+'">'+esc(label)+'</button>'
const para=text=>text.split('\n').map(t=>'<p class="'+(t.startsWith('「')?'lineSpoken':'')+'">'+esc(t)+'</p>').join('')
const close=label=>'<div class="storyBar">'+button('royalClose',label,'btn main')+'</div>'
const signed=n=>n>0?'+'+n:String(n)

export function royalInfo(d,i){
  const p=d.people[i],tier=tierOf(d,i)
  return '<span>皇帝好感 <b>'+p.affection+'</b> · '+stages[tier]+'</span>'
}
export function heartHistory(d,i){
  const list=d.people[i].heartLedger||[]
  return '<details class="heartHistory"><summary>皇帝好感变动记录'+(list.length?' · '+list.length+' 条':'')+'</summary>'+
    (list.length?list.map(x=>'<article><small>'+calendar(x.turn).stamp+'</small><b>'+highlight('皇帝好感 '+signed(x.delta))+' · '+x.after+'</b><p>'+esc(x.reason)+'</p></article>').join(''):'<p>旧档没有保存逐次变动原因；新版开始记录。</p>')+'</details>'
}
export function childrenBook(d,me){
  const list=d.children.filter(k=>(k.mother===me||k.guardian===me)&&k.name)
  if(!list.length)return ''
  return '<details class="childrenBook"><summary>膝下皇嗣 · '+list.length+' 人</summary>'+
    list.map(k=>{
      const age=Math.floor((d.turn-k.born)/3)
      return '<div>'+(k.mother===me?'':'寄养 · ')+childTitle(k)+'　'+esc(namedChild(d,k))+'　'+(age>=12?Math.floor(age/12)+' 岁':age?age+' 个月':'未满月')+'</div>'
    }).join('')+'</details>'
}
// The player's profile shows her own/ward children. The emperor's review
// page must use the complete birth registry, including all NPC children.
export function imperialChildrenBook(h,d){
  const list=d.children.filter(k=>k.name)
  if(!list.length)return '<details class="childrenBook"><summary>皇帝膝下皇嗣 · 0 人</summary><p>宫中尚无已出生皇嗣。</p></details>'
  const sons=list.filter(k=>k.boy).length
  return '<details class="childrenBook imperialChildren" open><summary>皇帝膝下皇嗣 · '+list.length+' 人（'+sons+'位皇子、'+(list.length-sons)+'位公主）</summary>'+
    list.map(k=>{
      const age=Math.floor((d.turn-k.born)/3),mother=h.rows[k.mother]
      return '<div class="imperialChild"><span>'+esc(childNumber(d,k)+' · '+namedChild(d,k))+'</span><small>'+
        (age>=12?Math.floor(age/12)+' 岁'+(age%12?' '+age%12+' 个月':''):age?age+' 个月':'未满月')+
        ' · 生母 '+esc(mother.rank+mother.name)+(d.people[k.mother].dead?'（故）':'')+
        (k.litter>1?' · '+(k.litter===2?'双胞胎':'三胞胎'):'')+'</small></div>'
    }).join('')+'</details>'
}
function letters(h,d,i,scene){
  const p=d.people[i],reason=mailBlock(d,i)
  const memory=p.declined?'画已归还。':p.keepsake?
    (p.keepsake===1?'画中孤灯':'柳窗双雀')+' · '+['','他添过一笔','那夜的私语','两个人的落款'][p.milestone]:''
  return '<div class="royalStats">'+royalInfo(d,i)+progress(p)+'</div>'+
    (memory?'<p class="royalToken">'+esc(memory)+'</p>':'')+
    (reason?'<p class="narration">'+reason+'</p>':para(scene.text)+'<p class="narration">每月一封，落笔用 1 点行动、4 点精力。</p>')+
    (audienceBlock(d,i)?'<p class="paperHint">'+esc(audienceBlock(d,i))+'</p>':button('royalVisit','求见陛下 · 1行动、5精力','btn main')+'<p class="paperHint">每月可求见一次。是否能相见，取决于位分、关系与皇帝当日安排。</p>')+heartHistory(d,i)+imperialChildrenBook(h,d)
}
export function royalView(c,h,t){
  const d=c.life,e=d.royal,i=h.me,king=h.world
  const scene=royalScene(h,d,i,e)
  const mail=e.kind==='letter',garden=e.kind==='garden'
  const episode=e.kind==='audience',miss=e.kind==='audienceMiss'
  const answered=e.answer>=0&&(!episode||isFollow(e.episode)||e.second>=0)
  const castle=h.rows[i].scene
  const bg=garden?places[e.at].scene:castle===11?9:castle
  const face=String(c.selection.king.face).padStart(3,'0')
  const title=garden?places[e.at].name+' · 偶遇':e.kind==='birth'?'皇嗣降生':mail||episode||miss?'御前':'私语'
  const player=answered?scene.choices[e.answer]:null
  if(episode||miss){
    let body=para(scene.text),controls=''
    if(miss)controls=close('回寝宫')
    else if(answered){
      const o=outcome(e.episode,e.answer,e.second)
      body=para(o.text)+'<div class="royalStats">'+highlight('皇帝好感 '+signed(e.delta))+'　'+highlight('威望 '+signed(e.credit))+'</div><p class="paperHint">本次选择：'+esc(o.first+(o.second?'；'+o.second:''))+'。</p>'
      controls=close('回寝宫')
    }else if(e.answer>=0){
      const b=branchOf(e.episode,e.answer);body=para(b.reply+'\n'+b.next)
      controls='<div class="answers">'+b.ends.map((o,n)=>button('royalEpisodeEnd',o.label,'answer',n)).join('')+'</div>'
    }else controls='<div class="answers">'+scene.choices.map((o,n)=>button('royalReply',o.label,'answer',n)).join('')+'</div>'
    return {title,layout:'royal',bg:'assets/scenes/S02/'+t.season+'-day.png',html:`<div class="cast"><div class="onstage"><img src="assets/portraits/emperors/${face}.png" alt="${esc(king.kingName)}"></div><span class="speaker">皇帝 · ${esc(king.kingName)}</span></div><section class="paper script royalLeaf"><div class="actTitle"><b>${esc(scene.title)}</b><span>${t.stamp} · ${t.phase}</span></div><div class="scriptText">${body}</div>${controls}</section>`}
  }
  const body=answered?'<p class="royalToken">'+esc(player.label)+'</p>'+para(player.reply)+
    '<div class="royalStats">'+highlight('皇帝好感 '+signed(e.delta))+royalInfo(d,i)+'</div>'+
    '<p class="paperHint">本次选择反馈：'+(player.delta<0?'这次应对没有合他的心意。':player.delta===0?'这次往来没有明显改变感情。':'这次选择拉近了彼此关系。')+
    ' 原始好感 '+signed(player.delta)+'；实际 '+signed(e.delta)+(player.delta!==e.delta?'（高好感收益递减或总值上限）':'')+'。</p>':
    mail?letters(h,d,i,scene):(garden&&d.news?'<p class="narration">'+highlight(d.news)+'</p>':'')+para(scene.text)
  const answers=answered||mail&&mailBlock(d,i)?'':'<div class="answers">'+scene.choices.map((q,n)=>
    button('royalReply',q.label,'answer',n)).join('')+'</div>'
  const more=e.kind==='birth'&&e.batch&&e.batch.indexOf(e.child)<e.batch.length-1
  const end=answered?close(more?'为下一位孩子取名':'继续'):mail?'<div class="royalBar">'+button('royalClose','回寝宫','link')+
    button('royalJournal','御前往事 ›','link')+'</div>':''
  return {title,layout:'royal',bg:'assets/scenes/S'+String(bg).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png',
    html:`<div class="cast"><div class="onstage"><img src="assets/portraits/emperors/${face}.png" alt="${esc(king.kingName)}" fetchpriority="high"></div>
      <span class="speaker">皇帝 · ${esc(king.kingName)}</span></div>
    <section class="paper script royalLeaf">
      <div class="actTitle"><b>${esc(scene.title)}</b><span>${t.stamp} · ${t.phase}</span></div>
      <div class="scriptText">${body}${answered&&e.kind==='birth'?(more?'<p class="narration">还有同胎孩子等待取名。</p>':'<p class="narration">回寝宫点「皇嗣」，可亲自教养或托付他人。</p>'):''}</div>
      ${answers}${end}
    </section>`}
}
