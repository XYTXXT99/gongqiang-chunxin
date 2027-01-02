import {attributes} from './character.js?v=2600'
import {ranks} from './selection.js?v=2600'
import {fineOf} from './traits.js?v=2600'
import {officeRequest,courtOptions,favors,waitingList,standingCase,need,seats,payScale,QUEEN,constraint,taskBlock,tasks,coronation,atDesk,awaiting,serviceHint,sealCase,commission} from './rank.js?v=2600'
import {paths} from './mandates.js?v=2600'
import {calendar} from './life.js?v=2600'
import {highlight} from './journal.js?v=2600'
import {portraitOf} from './palace.js?v=2600'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const tag=(s,n)=>'<span>'+s+' <b>'+n+'</b></span>'
export function progress(p,button=false,home=false,t=0,urgent=''){
  const cap=need[p.office],num=p.honor,w=Math.max(0,num/cap*100)
  const text='威望 '+num+' / '+cap
  const lead=button?'<button class="rankProgress" aria-label="'+text+'，查看位分和宫务" data-do="rankBook">':'<div class="rankProgress">'
  const warn=p.serviceBook?.notice>=0&&t-p.serviceBook.notice<9
  const v=p.serviceBook?.voice
  const former=v&&v.loss>=0&&v.decided<v.loss&&t-v.loss<18
  if(home)return lead+'<strong class="rankEntry'+(warn?' warn':'')+'">'+(urgent|| (warn?'复议将至':former?'旧部候问':p.office===QUEEN?'中宫亲裁':p.serviceBook?.voice?.pending?'荐帖待复':num===cap&&p.serviceBook?.acting?'协理 · 候缺':'宫务 · 晋封'))+' ›</strong><small>威望 '+num+'/'+cap+'</small><i class="rankTrack'+(num===cap?' full':'')+'"><u style="width:'+w+'%"></u></i></button>'
  return lead+'<span><b>威望</b> '+num+'/'+cap+(button?' ›':'')+'</span>'+
    '<i class="rankTrack'+(num===cap?' full':num<0?' low':'')+'"><u style="width:'+w+'%"></u></i>'+(button?'</button>':'</div>')
}

export function rankBook(h,d){
  const r=h.rows[h.me],p=d.people[h.me],level=p.office,top=level===QUEEN,cap=need[level]
  const v=fineOf(r.p,p.gains),block=taskBlock(d,h.me)||(!atDesk(d)||awaiting(d)?'请回寝宫承办宫务。':'')
  const notice=constraint(h,d,h.me)
  const focus=commission(h,d),order=sealCase(h,d,r)
  const next=top?'中宫之主':ranks[level]+'　→　'+ranks[level+1]
  const yet=p.honor<cap&&!top?'距晋封还差 '+(cap-p.honor)+' 点威望':''
  const headline='<div class="rankRow"><strong>'+next+'</strong>'+tag('月例',payScale[level]+' 两')+'</div>'+
    progress(p)+'<p class="rankNote">'+esc([yet,notice].filter(Boolean).join(' · '))+'</p>'
  const path=standingCase(h,d)
  const ready=atDesk(d)&&!awaiting(d)&&!p.dead
  const wait=waitingList(h,d),gate=path.gate&&path.gate!==notice?path.gate:''
  const book=p.serviceBook,voice=book.voice
  const deadline=book.notice>=0?book.notice+9-d.turn:0
  const warned=deadline>0&&deadline<=9
  const warning=warned?'离复审还剩 '+deadline+' 旬（'+calendar(book.notice+9).stamp+'）。'+(top?
    book.rescue>=book.notice?'已有亲裁获准，复核时仍须不在禁足。':'办妥本季要务与另一类差事，或妥善亲裁一案。':
    '可凭当季要务与另一件差事、突出专长或新荐言争取留任。'):''
  const cue=warning||wait||gate
  const season=top?'<div class="mandate"><b>六宫公信 '+voice.trust+'</b> · 亲裁 '+voice.decree+' 件'+
    (voice.appointment>=0?' · 凭「'+paths[voice.appointment]+'」受册':'')+'</div>':
    '<div class="mandate"><b>两宫风向</b> '+esc(path.climate)+'<div>'+esc(path.line+path.notice)+'</div></div>'
  const open=path.offers.filter(o=>!o.why).length
  const req=officeRequest(h,d)
  const call=req?'<section class="officeCall"><b>托付待答 · '+esc(req.title)+'</b><p>'+esc(req.issuer)+'请你协办，'+calendar(req.due).stamp+'回禀。未答由内务府接手。接下若办妥可得威望，若失察会失威望与交情。</p>'+
    '<div class="rankTasks ordinary"><button class="answer" data-do="rankShare" data-v="8"'+(!ready||req.why?' disabled':'')+'>接过簿子<small>'+esc(!ready?'请回寝宫':req.why||'行动 1 · 精力 8')+'</small></button>'+
    '<button class="answer" data-do="rankShare" data-v="9"'+(!ready?' disabled':'')+'>回帖婉拒<small>行动 1</small></button></div></section>':''
  const arranged=ready?courtOptions(h,d,r):[]
  const prior=voice.loss>=0&&voice.decided<voice.loss&&d.turn-voice.loss<18
  const office=arranged.length?'<details class="appeals"'+(prior?' open':'')+'><summary>'+
    (prior?'旧部候问 · 余 '+(voice.loss+18-d.turn)+' 旬':'后位有主 · 代掌或分忧')+'</summary><p>'+
    (prior?'原差房的一名女史奉还旧簿，等你一句话。可择一事，三旬后回信。':
      '每年可递一次名帖。请核获准后，仍须等两宫正式复审。')+'行动 1、精力 8。</p>'+
    '<div class="rankTasks">'+arranged.map(o=>'<button class="answer" data-do="rankShare" data-v="'+o.n+'"'+(o.blocked?' disabled':'')+'>'+esc(o.title)+'<small>'+esc(o.desc)+'</small></button>').join('')+'</div></details>':
    prior?'<p class="rankHint">旧部候问，余 '+(voice.loss+18-d.turn)+' 旬。回寝宫，解禁后留精力 8 安置。</p>':
    voice.branch>=3&&voice.result===-1?'<p class="rankHint">'+(voice.branch===6?'代掌疏待季考。':'请托待复，余 '+(voice.decided+3-d.turn)+' 旬。')+'</p>':''
  const plea=top?'':`<details class="appeals"><summary>递荐帖 · ${voice.pending?'待回音':path.offers.every(o=>o.why==='本季已呈荐帖')?'本季已递':open?open+' 种可递':'查看门槛'}</summary>
    <p>每季可择一途，耗行动 1、精力 9。两旬后见分晓。同一路实绩足，连获荐言可累积声望。空口重提易被驳回，失荐折损威望。</p>
    <div class="rankTasks">${path.offers.slice().sort((a,b)=>Number(!!a.why)-Number(!!b.why)).map(o=>{
      const hint=(!o.allowed?o.hint:!ready?'请回寝宫':o.why||((o.repeat?'再请 · ':'')+(o.chance>.62?'有望':o.chance>.36?'未定':'难成')+(o.price?' · '+o.price+' 两':o.k===3?' · 筹码 8':'')))
      return '<button data-do="rankPlea" data-v="'+o.k+'" class="answer"'+(o.why||!ready?' disabled':'')+'>'+esc(o.title)+'<small>'+esc(hint)+'</small></button>'
    }).join('')}</div>
    <p>皇嗣看诞育也看抚养。近半年照看过、亲近达到 50 的孩子，可在季考时为你添威望。常去长宁宫依礼请安，太后会记得。查明旧案或暗中设局能攒筹码，败露也会失势。偶逢恩诏，不递帖也可能入选。</p></details>`
  const gifts=ready?favors(h,d,r):[]
  const share=gifts.length?`<details class="appeals"><summary>转恩 · 把协理之功让给牵挂的人</summary>
    <p>可继续候缺。若转恩，耗行动 1、精力 8、威望 96 与四季协理资历。须重新积满威望，一年内不能再转恩。</p>
    <div class="rankTasks">${gifts.map(o=>'<button class="answer" data-do="rankShare" data-v="'+o.n+'">'+esc(o.title)+'<small>'+esc(o.desc)+'</small></button>').join('')}</div></details>`:''
  const duties=tasks.map((t,i)=>'<button class="answer" data-do="rankDuty" data-v="'+i+'"'+(block?' disabled':'')+'>'+
    t.name+'<small>'+(i===focus?'本季 · ':'')+attributes[t.skill]+' '+v[t.skill]+'</small></button>').join('')
  const casebook=order?'<p class="rankLine"><b>'+(order.trial>=0?'试理':'亲裁')+' · '+order.title+'</b></p><p>'+order.text+'</p>'+
    '<p class="caseWord">'+esc(order.reason)+'</p><p class="rankHint">占本月宫务，三旬后（'+calendar(d.turn+3).stamp+'）回禀。'+
    (warned&&top?(deadline<3?'<b class="tooLate">来不及赶上本次复审。</b>':deadline===3?'<b>今日是赶上复审的最后机会。</b>':'复审前三旬须定案。'):'')+'</p><div class="rankTasks">'+order.choices.map(([choice,hint],n)=>
      '<button class="answer" data-do="rankDuty" data-v="'+(n+4)+'"'+(block||n===0&&p.silver<order.cost?' disabled':'')+'>'+
      choice+'<small>'+esc(hint)+(n===0&&p.silver<order.cost?' · 不足':'')+'</small></button>').join('')+'</div>':''
  const high=seats.map((n,l)=>{
    if(!n)return ''
    const names=h.rows.filter(x=>!d.people[x.i].dead&&d.people[x.i].office===l).map(x=>esc(x.name))
    return '<p class="rankLine">'+tag(ranks[l],names.length+'/'+n)+'<span>'+(names.join('、')||'虚位')+'</span></p>'
  }).reverse().join('')
  const notes=p.ledger.map(e=>'<p class="rankLine"><small>'+calendar(e.turn).stamp+'</small><span>'+esc(e.why)+'</span>'+
    highlight((e.delta>0?'+':'')+e.delta)+'</p>').join('')
  const chart=ranks.map((name,i)=>'<div class="rankLine">'+tag(name,payScale[i]+' 两')+
    '<span>'+(i===QUEEN?'掌凤印':need[i]+' 威望晋'+ranks[i+1])+'</span></div>').join('')
  const usual='<div class="rankTasks ordinary">'+duties+'</div>'
  return '<div class="rankBook"><div class="rankBalance">'+headline+(cue?'<p class="rankCue">'+esc(cue)+'</p>':'') +call+season+office+plea+share+'</div>'+
    '<section><div class="rankRow"><b>本月宫务</b><small>'+(block||'择一 · 行动 1 · 精力 8')+'</small></div>'+
    (order&&!block?casebook:'')+
    (order&&block?'<p class="rankHint">本季尚有「'+order.title+'」待裁。'+(warned&&top&&deadline<3?'复审在即，亲裁已来不及回禀。':'')+'</p>':'')+
    '<p class="rankHint">'+esc(serviceHint(h,d,r))+'</p>'+
    (block?'':order?'<details><summary>改办例行宫务</summary>'+usual+'</details>':usual)+'</section>'+
    '<details'+(wait?' open':'')+'><summary>六宫名位</summary>'+high+'</details>'+
    '<details><summary>威望收支</summary>'+(notes||'<p class="rankHint">初封时的威望取决于家世与殿选。往后的进退都记在这里。</p>')+'</details>'+
    '<details><summary>晋降与月例</summary><p>每旬清晨议封。低位有缺先看满望早晚。高位还看本朝风向、各自凭据与候缺时日。旧日声名不能替代近期实绩；恩诏余荫会随时间淡去。禁足时缓议。满望候妃至皇贵妃三旬后，每季可协理，领取津贴。晋封时，近半年办妥的不同差事每类可抵十五点威望，总计不超过协理季数的六倍。</p>'+
    '<p>候妃者众时，兼顾协理年资与当季实绩。每季校考近半年宫务、人缘、养育、家门与旧过。在位者若接连两季落后，可能与协理者易位。接到复审消息后，办好当季要务和另一类差事，或有强有力的荐言，都有助于保位。</p>'+
    '<p>宫务、伴驾、御赐、家世、宫龄、太后嘉许、怀孕与生育均可增益。失仪、谗言、失宠和获罪可能损威望。跌到 −12，次晨议降。重罪可直接降位，若下一级已满，顺降到有空缺的位分。降位后六旬内不议晋封。</p>'+
    '<p>皇贵妃入宫满一年，威望满且中宫空缺，可凭帝心 180、太后好感 30 请议。某一途足够突出且两宫无深怨，或逢恩诏，也能破格。两宫看长处，也会听取别处的证言，无须把每一项都做到极致。还要看同侪声望与两宫对答。议后有时另有疑虑，循提示化解，或在皇贵妃任上自初议起历满一年消解旧议。部分朝局还须试理宫务，三旬后有回音。可依两宫所请行事，也可自初议起留任一年半免试。若暂缓，三个月后再议。</p>'+
    '<p>掌印满一年，若连番失察、禁足、失信或半年不理事，又有贤名在外的高位妃嫔，两宫可能问责。亲裁占当月差事，三旬回禀。私银垫付另有后效，半年内再付会加支。皇贵妃可请核中宫。接到预警后，限一季自陈补救，复审仍有失才会收印。两宫每三年大计，久任者也可能受询。高龄皇后可自请荣养，主控不会被强制归印。</p>'+chart+'</details></div>'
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
  const dest=e.title==='归印荣养'?'荣养':ranks[e.to]
  const desc=ask?(q.king?'皇帝 · '+h.world.kingName:'太后 · '+h.world.motherName):dest+' · '+r.name
  const badge=ask||delay?'':'<div class="sealRibbon"><span>'+ranks[e.from]+'</span><i></i><b>'+dest+'</b></div>'
  return {title:ask?'两宫问话':e.title,layout:'edict',bg:'assets/scenes/S02/'+t.season+'-day.png',
    html:'<div class="cast"><div class="onstage'+(!ask&&mine&&c.custom?' imported':'')+'"><img src="'+esc(face)+'" alt="'+esc(desc)+'"></div>'+
    '<span class="speaker">'+esc(desc)+'</span></div>'+
    '<section class="paper script edictLeaf"><div class="actTitle"><b>'+esc(title)+'</b><span>'+t.stamp+'</span></div>'+
    '<div class="scriptText">'+badge+body+(ask||delay?'':'<div class="sealEnd"><span>钦此</span><i>御<br>玺</i></div>')+'</div>'+bar+'</section>'}
}
