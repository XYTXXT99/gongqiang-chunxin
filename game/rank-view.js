import {attributes} from './character.js?v=3000'
import {ranks} from './selection.js?v=3000'
import {fineOf} from './traits.js?v=3000'
import {officeRequest,courtOptions,favors,waitingList,promotionChecklist,standingCase,need,seats,payScale,QUEEN,constraint,taskBlock,tasks,coronation,atDesk,awaiting,serviceHint,sealCase,commission} from './rank.js?v=3000'
import {paths} from './mandates.js?v=3000'
import {calendar} from './life.js?v=3000'
import {highlight} from './journal.js?v=3000'
import {portraitOf} from './palace.js?v=3000'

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
  const publicGates=promotionChecklist(h,d)
  const checklist=publicGates.length?'<div class="promotionChecklist"><h3>晋封条件</h3>'+publicGates.map(x=>'<div class="promotionGate"><span class="'+(x.ok?'pass':'wait')+'">'+(x.ok?'已满足':'待处理')+'</span><b>'+esc(x.label)+'</b><small>'+esc(x.detail)+'</small></div>').join('')+'<p>条件齐全不代表一定晋升，高位仍与其他妃嫔共同评议。</p></div>':''
  const path=standingCase(h,d)
  const ready=atDesk(d)&&!awaiting(d)&&!p.dead
  const wait=waitingList(h,d),gate=path.gate&&path.gate!==notice?path.gate:''
  const book=p.serviceBook,voice=book.voice
  const deadline=book.notice>=0?book.notice+9-d.turn:0
  const warned=deadline>0&&deadline<=9
  const warning=warned?'离复审还剩 '+deadline+' 旬（'+calendar(book.notice+9).stamp+'）。'+(top?
    book.rescue>=book.notice?'亲自处理的案件已经获准，复查时不能处于禁足状态。':'完成本季重点宫务和另一类差事，或亲自妥善处理一桩案件。':
    '完成本季重点宫务和另一件差事，或发挥专长、获得新的举荐，争取保住位分。'):''
  const cue=warning||wait||gate
  const season=top?'<div class="mandate"><b>六宫公信 '+voice.trust+'</b> · 亲裁 '+voice.decree+' 件'+
    (voice.appointment>=0?' · 凭「'+paths[voice.appointment]+'」受册':'')+'</div>':
    '<div class="mandate"><b>两宫风向</b> '+esc(path.climate)+'<div>'+esc(path.line+path.notice)+'</div></div>'
  const open=path.offers.filter(o=>!o.why).length
  const req=officeRequest(h,d)
  const call=req?'<section class="officeCall"><b>托付待答 · '+esc(req.title)+'</b><p>'+esc(req.issuer)+'请你协办，'+calendar(req.due).stamp+'回禀。如果不接，内务府会接手。办得好能增加威望，出了差错会降低威望和好感。</p>'+
    '<div class="rankTasks ordinary"><button class="answer" data-do="rankShare" data-v="8"'+(!ready||req.why?' disabled':'')+'>接过簿子<small>'+esc(!ready?'请回寝宫':req.why||'行动 1 · 精力 8')+'</small></button>'+
    '<button class="answer" data-do="rankShare" data-v="9"'+(!ready?' disabled':'')+'>回帖婉拒<small>行动 1</small></button></div></section>':''
  const arranged=ready?courtOptions(h,d,r):[]
  const prior=voice.loss>=0&&voice.decided<voice.loss&&d.turn-voice.loss<18
  const office=arranged.length?'<details class="appeals"'+(prior?' open':'')+'><summary>'+
    (prior?'旧部候问 · 余 '+(voice.loss+18-d.turn)+' 旬':'后位有主 · 代掌或分忧')+'</summary><p>'+
    (prior?'一名旧下属拿着从前的账册来找你，等你安排。可以选一件事，三旬后收到回复。':
      '每年可递一次申请。获准后，还需要等皇帝和太后正式复查。')+'行动 1、精力 8。</p>'+
    '<div class="rankTasks">'+arranged.map(o=>'<button class="answer" data-do="rankShare" data-v="'+o.n+'"'+(o.blocked?' disabled':'')+'>'+esc(o.title)+'<small>'+esc(o.desc)+'</small></button>').join('')+'</div></details>':
    prior?'<p class="rankHint">旧部候问，余 '+(voice.loss+18-d.turn)+' 旬。回寝宫，解禁后留精力 8 安置。</p>':
    voice.branch>=3&&voice.result===-1?'<p class="rankHint">'+(voice.branch===6?'代掌疏待季考。':'请托待复，余 '+(voice.decided+3-d.turn)+' 旬。')+'</p>':''
  const plea=top?'':`<details class="appeals"><summary>递荐帖 · ${voice.pending?'待回音':path.offers.every(o=>o.why==='本季已呈荐帖')?'本季已递':open?open+' 种可递':'查看门槛'}</summary>
    <p>每季可选择一种举荐方式，消耗 1 次行动、9 点精力。两旬后出结果。同一方式下，近期表现出色并连续获得举荐，可积累声望。没有实际成绩还反复请求，容易被驳回并损失威望。</p>
    <div class="rankTasks">${path.offers.slice().sort((a,b)=>Number(!!a.why)-Number(!!b.why)).map(o=>{
      const hint=(!o.allowed?o.hint:!ready?'请回寝宫':o.why||((o.repeat?'再请 · ':'')+(o.chance>.62?'有望':o.chance>.36?'未定':'难成')+(o.price?' · '+o.price+' 两':o.k===3?' · 筹码 8':'')))
      return '<button data-do="rankPlea" data-v="'+o.k+'" class="answer"'+(o.why||!ready?' disabled':'')+'>'+esc(o.title)+'<small>'+esc(hint)+'</small></button>'
    }).join('')}</div>
    <p>皇子公主不仅看生育，也看实际抚养情况。近半年照看过、亲近达到 50 的孩子，可在季考时为你添威望。常去长宁宫依礼请安，太后会记得。查明旧案或成功设局可以积累筹码，但被发现也可能失去势力。偶尔有皇帝特别下旨，不申请也可能获得册封机会。</p></details>`
  const gifts=ready?favors(h,d,r):[]
  const share=gifts.length?`<details class="appeals"><summary>转赠功劳 · 帮助在意的人</summary>
    <p>可继续候缺。若转恩，耗行动 1、精力 8、威望 96 与四季协理资历。需要重新攒满威望，一年内不能再次转赠功劳。</p>
    <div class="rankTasks">${gifts.map(o=>'<button class="answer" data-do="rankShare" data-v="'+o.n+'">'+esc(o.title)+'<small>'+esc(o.desc)+'</small></button>').join('')}</div></details>`:''
  const duties=tasks.map((t,i)=>'<button class="answer" data-do="rankDuty" data-v="'+i+'"'+(block?' disabled':'')+'>'+
    t.name+'<small>'+(i===focus?'本季 · ':'')+attributes[t.skill]+' '+v[t.skill]+'</small></button>').join('')
  const casebook=order?'<p class="rankLine"><b>'+(order.trial>=0?'试理':'亲裁')+' · '+order.title+'</b></p><p>'+order.text+'</p>'+
    '<p class="caseWord">'+esc(order.reason)+'</p><p class="rankHint">占用本月的宫务机会，三旬后（'+calendar(d.turn+3).stamp+'）回禀。'+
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
  return '<div class="rankBook"><div class="rankBalance">'+headline+checklist+(cue?'<p class="rankCue">'+esc(cue)+'</p>':'') +call+season+office+plea+share+'</div>'+
    '<section><div class="rankRow"><b>本月宫务</b><small>'+(block||'择一 · 行动 1 · 精力 8')+'</small></div>'+
    (order&&!block?casebook:'')+
    (order&&block?'<p class="rankHint">本季尚有「'+order.title+'」待裁。'+(warned&&top&&deadline<3?'马上就要复查，现在处理已经来不及提交结果。':'')+'</p>':'')+
    '<p class="rankHint">'+esc(serviceHint(h,d,r))+'</p>'+
    (block?'':order?'<details><summary>改办例行宫务</summary>'+usual+'</details>':usual)+'</section>'+
    '<details'+(wait?' open':'')+'><summary>六宫名位</summary>'+high+'</details>'+
    '<details><summary>威望收支</summary>'+(notes||'<p class="rankHint">刚入宫的威望取决于家世和选秀表现。以后的晋升和降位都记在这里。</p>')+'</details>'+
    '<details><summary>晋降与月例</summary><p><b>何时晋升：</b>每旬清晨评定。低位有空缺时，先看谁更早攒满威望。高位还看皇帝和太后的态度、近期表现、等待时间。过去的成绩和特别恩旨不能一直有效。禁足时暂不晋升。威望满且等待晋升为妃至皇贵妃三旬后，每季可协管宫务并领取津贴。晋升时，近半年每完成一种宫务可抵15点威望，上限为协管季度数×6。</p>'+
    '<p><b>怎样保住位分：</b>多人竞争妃位时，每季考核近半年宫务、人缘、抚养孩子、家世和过错。连续两季表现落后，可能被其他妃嫔替代。收到复查消息后，完成本季重点宫务和另一类差事，或获得有力举荐，都有助于保位。</p>'+
    '<p><b>威望与降位：</b>宫务、侍寝、赏赐、家世、入宫时间、太后赞许、怀孕和生育都可能增加威望。失礼、流言、失宠或受罚会降低威望。降至 −12 后，下旬清晨商议降位。严重过错可直接降位；若下一位分已满，会继续降到有空缺的位分。降位后六旬内不能晋升。</p>'+
    '<p><b>成为皇后：</b>入宫满一年的皇贵妃，威望已满且皇后空缺时，皇帝好感达到180、太后好感达到30可参与商议。特别出色的表现或皇帝额外下旨也可能破例。还取决于其他妃嫔的竞争、皇帝和太后的问话。若有疑虑，可按提示解决，也可自首次商议起担任皇贵妃满一年。部分情况下要试着管理宫务，三旬后出结果；自首次商议起留任一年半可免试。若暂时未获准，三个月后再议。</p>'+
    '<p><b>皇后的责任：</b>掌管凤印满一年后，若频繁犯错、禁足、失信或半年不处理宫务，且有名声出色的高位妃嫔，皇帝与太后可能追究责任。亲自处理案件占用本月宫务机会，三旬后有结果；若用自己的银两垫付，半年内再次垫付会花更多钱。皇贵妃可申请复查皇后。收到预警后有一季时间补救，复查仍不合格才会收回凤印。每三年还会有一次考核。年长皇后可主动退休，玩家不会被强制退休。</p>'+chart+'</details></div>'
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
