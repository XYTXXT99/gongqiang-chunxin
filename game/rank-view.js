import {attributes} from './character.js?v=1000'
import {ranks} from './selection.js?v=1000'
import {fineOf} from './traits.js?v=1000'
import {need,seats,payScale,QUEEN,constraint,taskBlock,tasks,coronation,atDesk,awaiting} from './rank.js?v=1000'
import {calendar} from './life.js?v=1000'
import {highlight} from './journal.js?v=1000'
import {portraitOf} from './palace.js?v=1000'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const tag=(s,n)=>'<span>'+s+' <b>'+n+'</b></span>'
export function progress(p,button=false){
  const cap=need[p.office],num=p.honor,w=Math.max(0,num/cap*100)
  const text='威望 '+num+' / '+cap
  const lead=button?'<button class="rankProgress" aria-label="'+text+'，查看位分和宫务" data-do="rankBook">':'<div class="rankProgress">'
  return lead+'<span><b>威望</b> '+num+'/'+cap+(button?' ›':'')+'</span>'+
    '<i class="rankTrack'+(num===cap?' full':num<0?' low':'')+'"><u style="width:'+w+'%"></u></i>'+(button?'</button>':'</div>')
}

export function rankBook(h,d){
  const r=h.rows[h.me],p=d.people[h.me],level=p.office,top=level===QUEEN,cap=need[level]
  const v=fineOf(r.p,p.gains),block=taskBlock(d,h.me)||(!atDesk(d)||awaiting(d)?'请回寝宫承办宫务。':'')
  const notice=constraint(h,d,h.me)
  const next=top?'中宫之主':ranks[level]+'　→　'+ranks[level+1]
  const yet=p.honor<cap&&!top?'距晋封还差 '+(cap-p.honor)+' 点威望':''
  const headline='<div class="rankRow"><strong>'+next+'</strong>'+tag('月例',payScale[level]+' 两')+'</div>'+
    progress(p)+'<p class="rankNote">'+esc([yet,notice].filter(Boolean).join(' · '))+'</p>'
  const duties=tasks.map((t,i)=>'<button class="answer" data-do="rankDuty" data-v="'+i+'"'+(block?' disabled':'')+'>'+
    t.name+'<small>'+attributes[t.skill]+' '+v[t.skill]+'</small></button>').join('')
  const high=seats.map((n,l)=>{
    if(!n)return ''
    const names=h.rows.filter(x=>!d.people[x.i].dead&&d.people[x.i].office===l).map(x=>esc(x.name))
    return '<p class="rankLine">'+tag(ranks[l],names.length+'/'+n)+'<span>'+(names.join('、')||'虚位')+'</span></p>'
  }).reverse().join('')
  const notes=p.ledger.map(e=>'<p class="rankLine"><small>'+calendar(e.turn).stamp+'</small><span>'+esc(e.why)+'</span>'+
    highlight((e.delta>0?'+':'')+e.delta)+'</p>').join('')
  const chart=ranks.map((name,i)=>'<div class="rankLine">'+tag(name,payScale[i]+' 两')+
    '<span>'+(i===QUEEN?'掌凤印':need[i]+' 威望晋'+ranks[i+1])+'</span></div>').join('')
  return '<div class="rankBook"><div class="rankBalance">'+headline+'</div>'+
    '<section><div class="rankRow"><b>本月宫务</b><small>'+(block||'四选一 · 行动 1 · 精力 8')+'</small></div>'+
    (block?'':'<div class="rankTasks">'+duties+'</div><p class="rankHint">才艺、心计和气质影响差事。办得妥帖可获赏，失察会损威望。</p>')+'</section>'+
    '<section><h3>六宫名位</h3>'+high+'</section>'+
    '<details open><summary>威望收支</summary>'+(notes||'<p class="rankHint">初封时的威望取决于家世与殿选。往后的进退都记在这里。</p>')+'</details>'+
    '<details><summary>晋降与月例</summary><p>每旬清晨议封。威望满后晋一级，重新积累。高位满额先候缺，同旬满额再看两宫心意、家世与资历。禁足时缓议。</p>'+
    '<p>宫务、伴驾、御赐、家世、宫龄、太后嘉许、怀孕与生育均可增益。失仪、谗言、失宠和获罪可能损威望。跌到 −12，次晨议降。重罪可直接降位，若下一级已满，顺降到有空缺的位分。降位后六旬内不议晋封。</p>'+
    '<p>皇贵妃入宫满一年，威望满、皇帝好感至少 180、太后好感至少 30，中宫空缺时需面见两宫。若暂缓，三个月后可再议。</p>'+chart+'</details></div>'
}

export function rankScene(c,h,t){
  const e=c.life.writs[0],ask=e.kind==='ask',delay=e.kind==='delay',r=h.rows[e.i],mine=e.i===h.me
  const q=ask?coronation(h,c.life):null
  const face=ask?'assets/portraits/'+(q.king?'emperors/':'dowagers/')+
    String((q.king?c.selection.king:c.selection.mother).face).padStart(3,'0')+'.png':portraitOf(c,r)
  const title=ask?q.title:e.title
  const body=ask?'<p>'+esc(q.text)+'</p>':'<p class="sealText">'+esc(e.text)+'</p>'
  const bar=ask?'<div class="answers">'+q.choices.map((o,n)=>'<button class="answer" data-do="queenReply" data-v="'+n+'">'+esc(o[0])+'</button>').join('')+'</div>':
    '<div class="storyBar"><button data-do="rankAccept" class="btn main">'+(delay?'谨遵旨意':!mine?'听罢旨意':e.to===QUEEN?'受册掌印':e.to<e.from?'领旨自省':'领旨谢恩')+'</button></div>'
  const desc=ask?(q.king?'皇帝 · '+h.world.kingName:'太后 · '+h.world.motherName):ranks[e.to]+' · '+r.name
  const badge=ask||delay?'':'<div class="sealRibbon"><span>'+ranks[e.from]+'</span><i></i><b>'+ranks[e.to]+'</b></div>'
  return {title:ask?'两宫问话':e.title,layout:'edict',bg:'assets/scenes/S02/'+t.season+'-day.png',
    html:'<div class="cast"><div class="onstage'+(!ask&&mine&&c.custom?' imported':'')+'"><img src="'+esc(face)+'" alt="'+esc(desc)+'"></div>'+
    '<span class="speaker">'+esc(desc)+'</span></div>'+
    '<section class="paper script edictLeaf"><div class="actTitle"><b>'+esc(title)+'</b><span>'+t.stamp+'</span></div>'+
    '<div class="scriptText">'+badge+body+(ask||delay?'':'<div class="sealEnd"><span>钦此</span><i>御<br>玺</i></div>')+'</div>'+bar+'</section>'}
}
