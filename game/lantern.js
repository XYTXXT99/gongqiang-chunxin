import {pickEpisode,startEpisode,finishEpisode,question,branchOf,outcome,isFollow,restoreEpisode,restoreEpisodeBook} from './royal-episodes.js?v=3100'
import {selectedRoyalQuestion,royalDialogueId,takeRoyalQuestion,restoreRoyalQuestions,royalDialogueCount,expandedReply} from './royal-dialogue.js?v=3100'
import {afterOptions} from './romance-night.js?v=3100'
import {canPlot,usePlot} from './inquest.js?v=3100'
import {standing,prestige,grant} from './rank.js?v=3100'
import {fineOf,pregnancyChance} from './traits.js?v=3100'
import {council,evenings,confidences,keepsakes,gladTidings,expecting,remembered,afterhours} from './lantern-lines.js?v=3100'
import {tierOf,moveHeart} from './heart.js?v=3100'
import {ageAt} from './kin.js?v=3100'
import {birthdayOf} from './birthday.js?v=3100'

const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const signed=n=>n>0?'+'+n:String(n)
export const dateOf=d=>d.turn
export const COURT=14

// Every random role has a separate draw for this date. Looking at the map,
// visiting the court, or resuming a saved dialogue never rerolls the evening.
function draw(h,d,key){
  let x=(h.seed^Math.imul(dateOf(d)+31,0x9e3779b1)^Math.imul(key+71,0x6d2b79f5))>>>0
  x=Math.imul(x^(x>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return ((x^(x>>>15))>>>0)/4294967296
}
export const audience=(h,d)=>d.court?.day?.turn===d.turn?d.court.day:council[Math.floor(draw(h,d,1)*council.length)]
const parcelContents=['note','cups','blank']
function subject(h,d,n){
  const i=n.target,p=d.people[i],tenure=d.turn-h.rows[i].joined
  // Resolve the ten-year keepsake once, at the next meeting. Do not reveal
  // the emperor's conversation with anyone else in the player's journal.
  if(p.parcelAt>=0&&p.parcel>=0&&d.turn-p.parcelAt>=360)return parcelContents[p.parcel]
  if(p.caseAt>=0&&d.turn-p.caseAt<8&&draw(h,d,44)<.72)return 'trial'
  if(p.alertAt>=0&&d.turn-p.alertAt<4&&draw(h,d,45)<.68)return 'gossip'
  if(n.bond<2||condition(d,p).pregnant||draw(h,d,46)>.52)return ''
  if(p.parcelAt===-1&&n.bond>=3&&p.nights>=2&&draw(h,d,47)<.45)return 'parcel'
  const pool=[]
  if(tenure>=36&&h.rows.filter(r=>!d.people[r.i].dead&&r.joined>h.rows[i].joined).length>=2)pool.push('crowded')
  if(p.office===9)pool.push('seal')
  if(tenure>=108&&p.lastVisit>=0&&d.turn-p.lastVisit>=27)pool.push('lamp')
  if(tenure>=432)pool.push('silver')
  if(tenure>=720)pool.push('late')
  if(d.turn>=1080)pool.push('orchard')
  d.children.forEach((k,j)=>{
    if(k.mother!==i&&k.guardian!==i)return
    const age=d.turn-k.born
    if(age<36)pool.push('infant')
    if(age>=180&&age<468)pool.push('copybook')
    if(age>=648)pool.push('adult')
    if(d.weddings[j]?.children.length)pool.push('grandchild')
  })
  const choices=[...new Set(pool)]
  return choices[Math.floor(draw(h,d,48)*choices.length)]||''
}
// Pick once on arrival. Saved nights without a topic retain their original
// question, and these private exchanges never affect anyone else's choices.
function rankSubject(h,d,n){
  const p=d.people[n.target]
  if(n.target!==h.me||n.bond<1||condition(d,p).pregnant||n.bond===7&&draw(h,d,14)<.45)return ''
  const recent=key=>d.log.some(e=>e.kind===4&&d.turn-e.turn<36&&e.text.includes('皇帝「'+afterhours[key].ask+'」'))
  const roll=draw(h,d,49)
  if(roll<.72&&d.turn-p.rankTurn<9){
    const change=p.ledger.find(e=>e.turn===p.rankTurn&&(e.why==='降位后重定'||e.why==='晋封所用'))
    const key=change?.why==='降位后重定'?'oldTitle':'newTitle'
    if(change&&!recent(key))return key
  }
  if(roll>=.36)return ''
  const others=d.people.filter(q=>q!==p&&!q.dead&&!(q.serviceBook?.voice?.retired>=0))
  const above=others.some(q=>q.office>p.office),below=others.some(q=>q.office<p.office)
  const pool=[]
  if(p.office<=2&&above)pool.push('backRow')
  if(p.office>=3&&p.office<=5&&above&&below)pool.push('between')
  if(p.office>=6&&p.office<9&&below)pool.push('teaLid')
  if(p.office===9)pool.push('hairpins')
  if(others.some(q=>q.office===p.office))pool.push('sameStep')
  if(others.length<=2)pool.push(others.length?'shortTable':'oneLamp')
  // Additional conversations depend on actual recorded circumstances.
  if(d.turn>=9){
    if(p.lastVisit>=0&&d.turn-p.lastVisit>=9)pool.push('missedVisit')
    if(audience(h,d).mood<0)pool.push('busyCourt')
    if(d.children.some(k=>(k.mother===n.target||k.guardian===n.target)&&d.turn-k.born>=216))pool.push('childChoice')
    if(d.court.clans[n.target]?.heat>=35)pool.push('familyLetter')
    if(p.office===9&&p.serviceBook.notice>=0)pool.push('sealWarning')
    if(h.rows.some(r=>r.i!==n.target&&!d.people[r.i].dead&&d.links[n.target][r.i]>=45))pool.push('trustedFriend')
    pool.push('usualMeal')
    if(d.turn-(h.rows[n.target].joined??0)>=108)pool.push('laterYears')
  }
  const available=pool.filter(key=>!recent(key))
  return available[Math.floor(draw(h,d,50)*available.length)]||''
}
export const questionOf=(h,d)=>{
  if(d.night?.episode)return question(d.night.episode)
  if(d.night?.topic)return afterhours[d.night.topic]
  if(d.night?.dialogue!==undefined){const q=selectedRoyalQuestion(h.emperorId,d.night.dialogue);if(q)return q}
  // Remember the stage as it was on arrival. A reply may itself change it.
  // The -1 sentinel keeps an unfinished pre-0.8 conversation on its old question.
  const stage=d.night?.bond??-1,coin=draw(h,d,14)
  const p=d.people[d.night?.target]
  if(stage>=0&&p&&p.confirmed<d.turn&&condition(d,p).pregnant&&draw(h,d,15)<.34)
    return expecting[stage===7?2:stage>=3?1:0]
  if(stage===7&&coin<.18&&p?.keepsake)return remembered[p.keepsake-1]
  if(stage===7&&coin<.45)return keepsakes[h.emperorId]
  const intimate=stage===0||stage>0&&coin<(stage===7?.85:.60)
  const list=intimate?confidences[Math.min(6,stage)]:evenings[h.emperorId].questions
  return list[Math.floor(draw(h,d,2)*list.length)]
}
export const welcomes=['依礼相迎，亲手奉茶','迎到廊下，笑问陛下可用过晚饭','撤去丝竹，陪他静坐片刻']
export const greetingOf=stage=>stage===7?
  ['替他收好外衣，坐下来分一盏茶','轻敲三下门环，应他的暗号','握住他的手，等他先开口']:
  stage>=4?['接过披风，替他斟上常喝的茶','笑问他今日怎么来得这样迟','把软枕垫在他身后，陪他歇一歇']:welcomes
const manner=[0,4,3]
export const arts=['抚琴','跳舞','吟诗','赏绣','相伴歇息']
export const favoredArt=[1,2,3,0,1,2]
const grade=v=>v<-.55?0:v>.6?2:1
export const initialFavor=r=>({
  honor:r.honor,impression:clamp(Math.round((r.royal-5)*3),-10,10),
  visits:0,visitsMonth:0,lastVisit:-1,confirmed:-1,parcelAt:-1,parcel:-1
})
export function condition(d,p){
  if(!p||p.dead)return {}
  if(p.recoverUntil>d.turn)return {recovering:true}
  if(p.confirmed<0)return {}
  const xun=dateOf(d)-p.confirmed
  if(xun>=0&&xun<27)return {pregnant:true}
  if(xun>=27&&xun<30)return {postpartum:true}
  return {}
}
// The simulation advances in ten-day xun, not real-world calendar days.
// Estimate gestational age from the saved conception turn (+2 standard
// gestational weeks); the original 27-xun delivery transition is unchanged.
export function pregnancyInfo(d,p){
  if(!condition(d,p).pregnant)return null
  const elapsed=dateOf(d)-p.confirmed,days=14+elapsed*10
  const weeks=Math.floor(days/7),remainder=days%7,dueTurn=p.confirmed+27
  return {weeks,days:remainder,elapsed,dueTurn,leftXun:dueTurn-d.turn,
    label:'孕 '+weeks+' 周'+(remainder?remainder+' 天':'')}
}
export function nightProfile(d,r){
  const p=d.people[r.i]
  return {...r.p,gains:p.gains,...condition(d,p)}
}
function preference(h,d,r,mood){
  const s=d.people[r.i],v=fineOf(r.p,s.gains),king=h.world.king
  const state=condition(d,s)
  if(s.dead||s.serviceBook?.voice?.retired>=0||s.banUntil>d.turn||state.postpartum||state.recovering)return 0
  const tone=king.style[r.nature]
  const art=v[6+favoredArt[h.emperorId]]
  const beauty=(v[1]*.72+v[3]*.28-500)/500
  const taste=(tone*.11+beauty*king.taste[0]*.17+(art-500)*king.taste[1]/3200)
  const fit=mood<0?[.24,-.04,-.18,.33,-.22][r.nature]:
    mood>0?[0,.21,.12,.04,.26][r.nature]:0
  const elapsed=s.lastVisit<0?20:dateOf(d)-s.lastVisit
  const interval=elapsed<=1?.62:elapsed<=2?.86:elapsed>=8?1.14:1
  const weight=1+standing(s)*.026+r.level*.13
  const affection=.82+s.affection*(s.affection<0?.005:.0017)
  const attachment=d.beloved===r.i?1.4:1
  return weight*affection*attachment*Math.exp(taste+fit+s.impression*.023)*interval*(state.pregnant?.54:1)
}
function weighted(weights,unit){
  const sum=weights.reduce((a,b)=>a+b,0)
  if(!sum)return -1
  let cursor=unit*sum
  for(const [i,w] of weights.entries())if((cursor-=w)<0)return i
  return weights.findLastIndex(w=>w>0)
}
function choose(h,d){
  const mood=audience(h,d).mood
  const weights=h.rows.map(r=>preference(h,d,r,mood))
  const rest=[.07,.29,.14,.13,.11,.19][h.emperorId]-mood*.055
  // A lone candidate has no rival to weigh her against. Compare her odds
  // to an ordinary night at court, using the same draw as a full palace.
  const eligible=weights.filter(w=>w>0)
  const quiet=eligible.length===1?rest/(rest+(1-rest)*eligible[0]/2):rest
  const first=draw(h,d,3)<quiet?-1:weighted(weights,draw(h,d,4))
  let rival=-1
  // Only one potential interruption per night, however many residents there are.
  if(first>=0&&d.schemeMonth.minor<d.schemeMonth.minorCap){
    const candidates=h.rows.map((r,i)=>{
      const p=d.people[i]
      if(i===first||weights[i]===0||condition(d,p).pregnant||p.energy<6||!canPlot(d,i,'minor'))return 0
      const bond=d.links[first][i]
      if(bond>=30)return 0
      const will=[.54,1,.87,.42,1.18][r.nature]
      const wit=fineOf(r.p,p.gains)[4]
      const nerve=clamp(.64+wit/1400+r.e.response*.12+(r.e.rumorLossRate-1)*.9,.25,1.8)
      const rivalFavor=standing(d.people[first])-standing(p)
      return will*nerve*clamp((30-bond)/34,.02,2.8)*clamp(1+rivalFavor/100,.35,1.75)
    })
    const risk=Math.min(.39,.062*candidates.reduce((a,b)=>a+b,0)/Math.sqrt(eligible.length))
    if(draw(h,d,5)<risk){
      rival=weighted(candidates,draw(h,d,6))
    }
  }
  return {target:first,first,rival}
}
// Hold the opportunity, not the rolled outcome. Both sides use the same
// draw and the same pre-cost stats if the rival steps out of the shadows.
function intercepts(h,d,{first,rival}){
  const skill=i=>fineOf(h.rows[i].p,d.people[i].gains)[4]
  const mood=audience(h,d).mood
  const weight=i=>preference(h,d,h.rows[i],mood)
  const chance=clamp(.32+(skill(rival)-skill(first))/1800+
    .17*Math.log(weight(rival)/weight(first))+[.11,-.08,-.02,.02,0,-.13][h.emperorId],.07,.81)
  return draw(h,d,7)<chance
}
function behavior(h,d,r,welcome,answer){
  const style=questionOf(h,d).options[answer].style
  const king=h.world.king,mood=audience(h,d).mood
  const regular=king.style[style]*.69+king.style[manner[welcome]]*.29
  const feel=mood<0?(welcome===2?.75:welcome===1?-.59:0):mood>0&&welcome===1?.46:0
  const stats=fineOf(r.p,d.people[r.i].gains)
  return regular+feel+(stats[4]+stats[3]-1000)/1600+r.e.response*.14+(draw(h,d,9)-.5)*.5
}
export const replyGrade=(h,d)=>grade(behavior(h,d,h.rows[d.night.target],d.night.welcome,d.night.answer))
export function nightReply(h,d,rank=replyGrade(h,d)){
  const option=questionOf(h,d).options[d.night.answer]
  if(d.night.episode)return option.echo
  if(option.tones)return option.tones[rank]
  if(d.night.dialogue!==undefined&&!d.night.topic)return expandedReply(h.emperorId,option,rank)
  return rank===2&&option.echo?option.echo:evenings[h.emperorId].reply[rank]
}
function perform(h,d,r,art){
  const mood=audience(h,d).mood
  if(art===4)return (mood<0?.5:0)+h.world.king.style[3]*.18
  const s=d.people[r.i],level=fineOf(r.p,s.gains)[6+art]
  const match=favoredArt[h.emperorId]===art?.47:0
  const expectation=h.emperorId===3?555:465
  return (level-expectation)/235+match+r.e.performance*.3+(draw(h,d,10)-.5)*.75+
    (s.energy<15?-.25:0)+(mood<0&&art===1?-.46:0)
}
// pregnancyChance returns F(n), a cumulative probability across this month.
// Condition the next roll on no prior success; never apply F(n) again each night.
function conceives(h,d,r){
  const p={...nightProfile(d,r),age:ageAt(r.age,birthdayOf(h,d,r.i),d.turn,r.joined)}
  const n=d.people[r.i].visitsMonth
  const prior=pregnancyChance(p,h.world.emperor,n-1)
  const now=pregnancyChance(p,h.world.emperor,n)
  return prior<1&&draw(h,d,11)<clamp((now-prior)/(1-prior),0,1)
}
function settle(h,d,record){
  const n=d.night,r=h.rows[n.target],p=d.people[r.i],self=r.i===h.me
  const ep=n.episode?outcome(n.episode,n.answer,n.art):null
  const chat=ep?ep.chat/10:behavior(h,d,r,n.welcome,n.answer)
  const act=ep?ep.act/8:perform(h,d,r,n.art)
  const mood=audience(h,d).mood,variation=(draw(h,d,12)-.5)*.4
  const companion=!!condition(d,p).pregnant
  // Pregnancy companionship is not an examination of talent. A difficult
  // conversation can be neutral, but ordinary performance, mood and luck
  // cannot revoke affection or prestige from a pregnant resident.
  const score=companion?chat*.58+Math.max(0,act)*.18+mood*.08+variation*.35+.1:
    chat*.84+act*(n.art===4?.74:.86)+mood*.19+variation
  const approval=ep?clamp(ep.credit,companion?0:-5,5):(companion?clamp(Math.round(.6+score*1.3),0,3):clamp(Math.round(1.5+score*2.3),-5,5))||0
  n.delta=prestige(d,r.i,approval,companion?'孕中相伴':'御前伴驾')
  p.impression=clamp(p.impression+(companion?Math.max(0,Math.round(score)):Math.round(score*1.5)),-25,25)
  p.lastVisit=dateOf(d)
  n.tone=companion?score>.6?2:1:grade(score);n.show=grade(act)
  n.companion=companion
  if(!n.companion){
    p.visits++;p.visitsMonth++
    if(conceives(h,d,r))p.confirmed=dateOf(d)
  }
  const pregnant=p.confirmed===dateOf(d)
  const fb={base:companion?2:5,chat:Math.round(chat*(companion?3.5:10.2))||0,
    art:Math.round((companion?Math.max(0,act):act)*(companion?1.5:n.art===4?7.4:8.6))||0,
    mood:Math.round(mood*(companion?.8:1.9))||0,luck:Math.round(variation*(companion?2:10))||0,
    pregnancy:pregnant&&!companion?5:0,approval}
  if(ep){fb.base=2;fb.chat=ep.chat;fb.art=ep.act;fb.luck=0;finishEpisode(p,n.episode,n.answer,n.art,d.turn)}
  const subtotal=fb.base+fb.chat+fb.art+fb.mood+fb.luck+fb.pregnancy
  fb.requested=clamp(subtotal,companion?0:-14,32)
  n.feedback=fb
  n.heartDelta=moveHeart(h,d,r.i,fb.requested,'night',nightFeedback(n,false))
  if(!companion&&n.heartDelta<0)n.tone=0
  if(n.topic==='parcel'){
    p.parcel=n.answer
    p.parcelAt=d.turn
  }else if(parcelContents.includes(n.topic))p.parcel=-1
  if(score>1.05&&draw(h,d,29)<.36)grant(h,d,r,'在皇帝面前应对得体')
  if(self){
    n.stage='result'
    const q=questionOf(h,d),choice=q.options[n.answer]
    const reply=nightReply(h,d,grade(chat))
    if(ep){record(d,(n.companion?'灯下相伴':'今夜侍寝')+' · '+q.title+'，威望 '+signed(n.delta)+'，皇帝好感 '+signed(n.heartDelta)+'。\n'+q.ask+'\n'+ep.first+'。'+reply+'\n'+(ep.second?ep.second+'。':'')+ep.text+'\n'+nightFeedback(n),4);return}
    const title=(n.companion?'灯下相伴':'今夜侍寝')+' · '+arts[n.art]
    record(d,title+'，威望 '+signed(n.delta)+'，皇帝好感 '+signed(n.heartDelta)+'。\n皇帝「'+q.ask+
      '」\n你「'+choice.text+'」\n皇帝「'+reply+'」\n'+nightFeedback(n),4)

  }else{
    n.stage='away'
    if(pregnant)prestige(d,r.i,14,'诊得喜脉')
    record(d,'亥时，圣驾去了'+r.place.split(' · ')[0]+'，由'+r.rank+r.name+'伴驾。',2)
  }
}
export function nightReason(n){
  const f=n.feedback
  if(!f)return '这是旧版本已经结算的记录，未保留具体评分缘由。'
  if(n.episode){const o=outcome(n.episode,n.answer,n.art);return '本次选择：'+o.first+(o.second?'；'+o.second:'')+'。'+o.text+(n.companion?' 孕期不扣好感或威望。':'')}
  if(n.companion)return f.chat<0?'这次言谈不太合拍，但孕中探望不因普通表现扣减好感或威望。':'孕期以安心照顾和陪伴为主，不因才艺表现扣减好感或威望。'
  const activity=n.art===4?'相伴方式未合他的心意':'才艺表现没有达到他的期待'
  if(f.chat<0&&f.art<0)return '这次回答未合他的性情，'+activity+'。'
  if(f.chat<0)return '这次迎驾或回答未合他的性情，影响了好感。'
  if(f.art<0)return '言谈尚可，但'+activity+'。'
  if(f.mood<0)return '他原本心情不佳，影响了今夜相伴。'
  if(n.heartDelta>=0)return '这次的相迎、言谈和相伴表现共同影响了评价。'
  return '这回的整体表现没有达到他的期待。'
}
export function nightFeedback(n,includeActual=true){
  const f=n.feedback
  if(!f)return nightReason(n)
  const sign=x=>x>0?'+'+x:String(x)
  const terms=['相伴基础 '+sign(f.base),(n.episode?'第一选择 ':'言谈 ')+sign(f.chat),n.episode?'后续选择 '+sign(f.art):n.companion?'才艺鼓励 '+sign(f.art):(n.art===4?'相伴 ':'才艺 ')+sign(f.art),'帝王当时心情 '+sign(f.mood),'自然波动 '+sign(f.luck)]
  if(f.pregnancy)terms.push('喜脉 '+sign(f.pregnancy))
  const raw=f.base+f.chat+f.art+f.mood+f.luck+f.pregnancy
  const limit=f.requested-raw
  if(limit)terms.push((n.companion?'孕期保护':'单次幅度限制')+' '+sign(limit))
  return nightReason(n)+' '+terms.join('；')+'。'+(includeActual&&n.heartDelta!==f.requested?'达到好感上下限或高好感收益递减，实际变动 '+sign(n.heartDelta)+'。':'')+(includeActual?' 威望按整体表现 '+sign(n.delta)+(f.approval!==n.delta?'（受当前位分威望上限约束）':'')+'。':'')
}
function npcChoices(h,d,r){
  const best=(opts,score)=>opts.map((o,i)=>({i,score:score(o,i)})).sort((a,b)=>b.score-a.score)[0].i
  const s=d.people[r.i],v=fineOf(r.p,s.gains)
  // An observant courtier learns which approaches the emperor receives
  // well. This changes choices, never the scoring function.
  const insight=clamp(v[4]/1200+s.nights*.025,.1,.93)
  const answer=best(questionOf(h,d).options,(o,i)=>(r.nature===o.style?1:0)+
    h.world.king.style[o.style]*insight+draw(h,d,20+i)*2)
  const art=best(arts,(_,i)=>(i===4?450:v[6+i])+(i===favoredArt[h.emperorId]?110*insight:0)+draw(h,d,30+i)*390)
  const mood=audience(h,d).mood
  const welcome=best(manner,(style,i)=>draw(h,d,25+i)+(h.world.king.style[style]*.22+
    (mood<0&&i===2||mood>0&&i===1?.68:0))*insight)
  if(d.night.episode){const x=d.night.episode;return {welcome:0,answer,art:isFollow(x)?4:best(branchOf(x,answer).ends,(o,i)=>o.heart*insight+draw(h,d,35+i)*10)}}
  return {welcome,answer,art}
}
export function beginNight(h,d,record){
  if(d.night||d.ap||d.trip||d.event||d.story||d.affair||d.royal||d.nursery||d.people[h.me].dead)return
  d.at=-1;d.people[h.me].at=-1
  const n=d.night={...choose(h,d),stage:'welcome',welcome:-1,answer:-1,art:-1,
    delta:0,show:1,tone:1,companion:false,bond:-1,heartDelta:0}
  if(n.first<0){
    n.stage='alone'
    record(d,'敬事房传话，今晚不必候驾。',2)
    return
  }
  if(n.rival===h.me){
    n.stage='intercept'
    return
  }
  proceed(h,d,record)
}
function proceed(h,d,record){
  const n=d.night
  n.stage='welcome'
  if(n.rival>=0){
    const win=intercepts(h,d,n)
    if(win)n.target=n.rival
    usePlot(d,n.rival,'minor')
    d.people[n.rival].energy-=6
    d.people[n.rival].plotAt=d.turn
    const bond=d.links[n.first][n.rival]
    d.links[n.first][n.rival]=d.links[n.rival][n.first]=Math.max(-100,bond-(win?10:4))
    if(!win){
      const rival=d.people[n.rival]
      prestige(d,n.rival,-1,'截驾失仪')
      rival.impression=Math.max(-25,rival.impression-2)
    }
    if(n.first===h.me){
      const other=h.rows[n.rival]
      record(d,other.name+'在半途候驾，'+(win?'御辇转了方向。':'圣驾未停。')+
        '　情谊 '+signed(d.links[n.first][n.rival]-bond),3)
    }else if(n.rival===h.me){
      record(d,'你在廊下候驾。'+(win?'陛下让人转了方向，往你宫里来。':'御辇径直过去了。')+
        '与'+h.rows[n.first].name+'情谊 '+signed(d.links[n.first][n.rival]-bond)+'，精力 −6。',3)
    }
  }
  n.bond=tierOf(d,n.target)
  const topic=subject(h,d,n)||rankSubject(h,d,n)
  const ep=pickEpisode(h,d,n.target,n.bond,'night',draw(h,d,63))
  if(ep&&(isFollow(ep)||!topic||draw(h,d,64)<.35)){n.episode=ep;n.welcome=0;n.stage='talk';startEpisode(d.people[n.target],ep)}
  else if(topic)n.topic=topic
  else if(!condition(d,d.people[n.target]).pregnant&&draw(h,d,61)<.78)n.dialogue=takeRoyalQuestion(d.people[n.target],n.bond,draw(h,d,62))
  if(n.target!==h.me){
    Object.assign(n,npcChoices(h,d,h.rows[n.target]))
    settle(h,d,record)
  }
}
export function continueNight(h,d,action,v,record){
  const n=d.night
  if(n.stage==='intercept'&&action==='intercept'&&int(v,0,1)){
    d.news='' // The dusk note was already shown before the choice.
    if(!v)n.rival=-1
    proceed(h,d,record)
  }else if(n.stage==='welcome'&&action==='welcome'&&int(v,0,2)){
    n.welcome=v;n.stage='talk'
  }else if(n.stage==='talk'&&action==='talkNight'&&int(v,0,questionOf(h,d).options.length-1)){
    n.answer=v;if(n.episode&&isFollow(n.episode)){n.art=4;settle(h,d,record)}else n.stage='art'
  }else if(n.stage==='art'&&action==='showArt'&&int(v,0,n.episode?1:4)){
    n.art=v;settle(h,d,record)
  }else if(n.stage==='result'&&action==='nightAfter'&&!n.episode&&n.after===undefined&&int(v,0,2)){
    n.after=v
    const q=afterOptions(h,d)[v]
    record(d,'临别前 · '+q.label+'。'+q.after+' 皇帝：「'+q.speech+'」',4)
  }else if(n.stage==='result'&&action==='pulse'&&d.people[h.me].confirmed===dateOf(d)){
    n.stage='pulse'
    const delta=prestige(d,h.me,14,'诊得喜脉')
    record(d,'太医诊出喜脉。皇帝「'+gladTidings[h.emperorId][tierOf(d,h.me)]+'」'+(delta?'　威望 +'+delta:''),4)
  }else throw Error('请按眼前的情形作答。')
}
export function canRise(h,d){
  const n=d.night
  return ['alone','away','pulse'].includes(n.stage)||
    (n.stage==='result'&&d.people[h.me].confirmed!==dateOf(d))
}

export function restoreFavor(p,turn,v=6){
  const {parcelAt=-1,parcel=-1}=p
  if(!int(p.honor,v>=7?-12:0,v>=7?420:100)||!int(p.impression,-25,25)||!int(p.visits,0,turn+1)||
    !int(parcelAt,-1,turn)||!int(parcel,-1,2)||parcelAt<0&&parcel!==-1||
    !int(p.visitsMonth,0,Math.min(p.visits,turn%3+1))||!int(p.lastVisit,-1,turn)||!int(p.confirmed,-1,turn))
    throw Error('妃嫔起居记录不完整。')
  return {honor:p.honor,impression:p.impression,visits:p.visits,
    visitsMonth:p.visitsMonth,lastVisit:p.lastVisit,confirmed:p.confirmed,parcelAt,parcel,...restoreRoyalQuestions(p),...restoreEpisodeBook(p,turn)}
}
export function restoreNight(d,n,me){
  if(n==null)return null
  const fail=()=>{throw Error('夜间记录不完整。')}
  const max=d.people.length-1
  if(d.ap!==0||d.at!==-1||d.event||d.story||d.trip||
    !int(n.target,-1,max)||!int(n.first,-1,max)||!int(n.rival,-1,max)||
    !int(n.delta,-5,5)||!int(n.show,0,2)||!int(n.tone,0,2)||typeof n.companion!=='boolean')fail()
  const steps={alone:0,away:3,intercept:0,welcome:0,talk:1,art:2,result:3,pulse:3}
  if(!Object.hasOwn(steps,n.stage)||typeof n.stage!=='string')fail()
  if(n.stage==='alone'){
    if(n.first!==-1||n.target!==-1||n.rival!==-1)fail()
  }else if(n.stage==='intercept'){
    const p=d.people[me],other=d.people[n.first],month=d.schemeMonth
    if(!other||n.first===me||n.target!==n.first||n.rival!==me||n.bond!==-1||
      p.energy<6||month.minor>=month.minorCap||!canPlot(d,me,'minor')||d.links[me][n.first]>=30||
      Object.keys(condition(d,p)).length||condition(d,other).postpartum||condition(d,other).recovering)fail()
  }else if(n.first<0||n.target<0||n.rival===n.first||
    (n.target!==n.first&&n.target!==n.rival)||(n.target===me)!==(n.stage!=='away'))fail()
  if(n.rival===me&&n.stage!=='intercept'&&d.schemeMonth.minor<1)fail()
  if(n.episode!==undefined){restoreEpisode(n.episode,'night');if(n.topic||n.dialogue!==undefined||n.after!==undefined||!['talk','art','result','pulse','away'].includes(n.stage)||n.welcome!==0||isFollow(n.episode)&&(n.stage==='art'||n.answer>1||n.art!==-1&&n.art!==4)||!isFollow(n.episode)&&n.art>1)fail()}
  if(n.dialogue!==undefined&&(!int(n.dialogue,0,royalDialogueCount-1)||n.topic||['intercept','alone'].includes(n.stage)))fail()
  if(n.feedback!==undefined){
    const f=n.feedback,keys=['base','chat','art','mood','luck','pregnancy','approval','requested']
    if(!f||!['away','result','pulse'].includes(n.stage)||keys.some(k=>!int(f[k],-100,100))||
      !int(f.requested,n.companion?0:-14,32)||!int(f.approval,n.companion?0:-5,5))fail()
  }
  if(n.after!==undefined&&(!int(n.after,0,2)||!['result','pulse'].includes(n.stage)||n.target!==me))fail()
  if(n.topic!==undefined&&(typeof n.topic!=='string'||!Object.hasOwn(afterhours,n.topic)||
    n.stage==='intercept'||n.stage==='alone'))fail()
  if([n.welcome,n.answer,n.art].some((v,i)=>i<steps[n.stage]?!int(v,0,i===2?4:2):v!==-1))fail()
  if(n.stage==='pulse'&&d.people[me].confirmed!==dateOf(d))fail()
  const {stage,target,first,rival,welcome,answer,art,show,tone,delta,companion,bond=-1,heartDelta=0}=n
  if(!int(bond,-1,7)||!int(heartDelta,-14,32)||steps[stage]<3&&heartDelta!==0)fail()
  return {stage,target,first,rival,welcome,answer,art,show,tone,delta,companion,bond,heartDelta,...(n.episode?{episode:restoreEpisode(n.episode,'night')}:{}),...(n.topic?{topic:n.topic}:{}),...(n.dialogue!==undefined?{dialogue:n.dialogue}:{}),...(n.after!==undefined?{after:n.after}:{}),...(n.feedback?{feedback:Object.fromEntries(['base','chat','art','mood','luck','pregnancy','approval','requested'].map(k=>[k,n.feedback[k]]))}:{})}
}
