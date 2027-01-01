import {fineOf,pregnancyChance} from './traits.js?v=700'
import {council,evenings} from './lantern-lines.js?v=700'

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
export const audience=(h,d)=>council[Math.floor(draw(h,d,1)*council.length)]
export const questionOf=(h,d)=>{
  const list=evenings[h.emperorId].questions
  return list[Math.floor(draw(h,d,2)*list.length)]
}
export const welcomes=['依礼相迎，亲手奉茶','迎到廊下，笑问陛下可用过晚膳','撤去丝竹，陪他静坐片刻']
const manner=[0,4,3]
export const arts=['抚琴','起舞','吟诗','呈绣','添茶闲叙']
const favoredArt=[1,2,3,0,1,2]
const grade=v=>v<-.55?0:v>.6?2:1
export const initialFavor=r=>({
  honor:r.honor,impression:clamp(Math.round((r.royal-5)*3),-10,10),
  visits:0,visitsMonth:0,lastVisit:-1,confirmed:-1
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
export function nightProfile(d,r){
  const p=d.people[r.i]
  return {...r.p,gains:p.gains,...condition(d,p)}
}
function preference(h,d,r,mood){
  const s=d.people[r.i],v=fineOf(r.p,s.gains),king=h.world.king
  const state=condition(d,s)
  if(s.dead||s.banUntil>d.turn||state.postpartum||state.recovering)return 0
  const tone=king.style[r.nature]
  const art=v[6+favoredArt[h.emperorId]]
  const beauty=(v[1]*.72+v[3]*.28-500)/500
  const taste=(tone*.11+beauty*king.taste[0]*.17+(art-500)*king.taste[1]/3200)
  const fit=mood<0?[.24,-.04,-.18,.33,-.22][r.nature]:
    mood>0?[0,.21,.12,.04,.26][r.nature]:0
  const elapsed=s.lastVisit<0?20:dateOf(d)-s.lastVisit
  const interval=elapsed<=1?.62:elapsed<=2?.86:elapsed>=8?1.14:1
  const affection=1+s.honor*.026+r.level*.13
  return affection*Math.exp(taste+fit+s.impression*.023)*interval*(state.pregnant?.54:1)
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
  let rival=-1,target=first
  // Only one potential interruption per night, however many residents there are.
  if(first>=0){
    const candidates=h.rows.map((r,i)=>{
      if(i===first||i===h.me||weights[i]===0||condition(d,d.people[i]).pregnant)return 0
      const bond=d.links[first][i]
      if(bond>=30)return 0
      const will=[.42,1,.8,.25,1.18][r.nature]
      return will*clamp((30-bond)/34,.02,2.8)*(1+d.people[first].honor/130)
    })
    const risk=Math.min(.39,.05*candidates.reduce((a,b)=>a+b,0)/Math.sqrt(h.rows.length))
    if(draw(h,d,5)<risk){
      rival=weighted(candidates,draw(h,d,6))
      if(rival>=0){
        const skill=i=>fineOf(h.rows[i].p,d.people[i].gains)[4]
        const chance=clamp(.32+(skill(rival)-skill(first))/1800+
          .17*Math.log(weights[rival]/weights[first])+[.11,-.08,-.02,.02,0,-.13][h.emperorId],.07,.81)
        if(draw(h,d,7)<chance)target=rival
      }
    }
  }
  return {target,first,rival}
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
  const p=nightProfile(d,r),n=d.people[r.i].visitsMonth
  const prior=pregnancyChance(p,h.world.emperor,n-1)
  const now=pregnancyChance(p,h.world.emperor,n)
  return prior<1&&draw(h,d,11)<clamp((now-prior)/(1-prior),0,1)
}
function settle(h,d,record){
  const n=d.night,r=h.rows[n.target],p=d.people[r.i],self=r.i===h.me
  const chat=behavior(h,d,r,n.welcome,n.answer)
  const act=perform(h,d,r,n.art)
  const score=chat*.84+act*(n.art===4?.74:.86)+audience(h,d).mood*.19+(draw(h,d,12)-.5)*.4
  const old=p.honor
  p.honor=clamp(p.honor+clamp(Math.round(score*1.8),-5,5),0,100)
  p.impression=clamp(p.impression+Math.round(score*1.5),-25,25)
  p.lastVisit=dateOf(d)
  n.delta=p.honor-old;n.tone=grade(score);n.show=grade(act)
  n.companion=!!condition(d,p).pregnant
  if(!n.companion){
    p.visits++;p.visitsMonth++
    if(conceives(h,d,r))p.confirmed=dateOf(d)
  }
  if(self){
    n.stage='result'
    record(d,(n.companion?'圣驾来坐了片刻。':'今夜侍寝。')+arts[n.art]+'，荣宠 '+signed(n.delta)+'。',1)
    if(p.confirmed===dateOf(d))record(d,'太医请过脉，向你道了喜。身怀有孕。',1)
  }else{
    n.stage='away'
    record(d,'亥时，圣驾去了'+r.place.split(' · ')[0]+'，由'+r.rank+r.name+'伴驾。',2)
  }
}
function npcChoices(h,d,r){
  const best=(opts,score)=>opts.map((o,i)=>({i,score:score(o,i)})).sort((a,b)=>b.score-a.score)[0].i
  const s=d.people[r.i],v=fineOf(r.p,s.gains)
  const answer=best(questionOf(h,d).options,(o,i)=>(r.nature===o.style?1:0)+
    h.world.king.style[o.style]*v[4]/1300+draw(h,d,20+i)*2)
  const art=best(arts,(_,i)=>(i===4?450:v[6+i])+draw(h,d,30+i)*390)
  return {welcome:Math.floor(draw(h,d,25)*3),answer,art}
}
export function beginNight(h,d,record){
  if(d.night||d.ap||d.trip||d.event||d.story||d.affair||d.people[h.me].dead)return
  d.at=-1;d.people[h.me].at=-1
  const n=d.night={...choose(h,d),stage:'welcome',welcome:-1,answer:-1,art:-1,
    delta:0,show:1,tone:1,companion:false}
  if(n.first<0){
    n.stage='alone'
    record(d,'敬事房传话，今夜不必候驾。',2)
    return
  }
  if(n.rival>=0){
    const win=n.target===n.rival
    const bond=d.links[n.first][n.rival]
    d.links[n.first][n.rival]=d.links[n.rival][n.first]=Math.max(-100,bond-(win?10:4))
    if(!win){
      const rival=d.people[n.rival]
      rival.honor=Math.max(0,rival.honor-1)
      rival.impression=Math.max(-25,rival.impression-2)
    }
    if(n.first===h.me){
      const other=h.rows[n.rival]
      record(d,other.name+'在半途候驾，'+(win?'御辇转了方向。':'圣驾未停。')+
        '　情谊 '+signed(d.links[n.first][n.rival]-bond),1)
    }
  }
  if(n.target!==h.me){
    Object.assign(n,npcChoices(h,d,h.rows[n.target]))
    settle(h,d,record)
  }
}
export function continueNight(h,d,action,v,record){
  const n=d.night
  if(n.stage==='welcome'&&action==='welcome'&&int(v,0,2)){
    n.welcome=v;n.stage='talk'
  }else if(n.stage==='talk'&&action==='talkNight'&&int(v,0,2)){
    n.answer=v;n.stage='art'
  }else if(n.stage==='art'&&action==='showArt'&&int(v,0,4)){
    n.art=v;settle(h,d,record)
  }else if(n.stage==='result'&&action==='pulse'&&d.people[h.me].confirmed===dateOf(d)){
    n.stage='pulse'
  }else throw Error('请按眼前的情形作答。')
}
export function canRise(h,d){
  const n=d.night
  return ['alone','away','pulse'].includes(n.stage)||
    (n.stage==='result'&&d.people[h.me].confirmed!==dateOf(d))
}

export function restoreFavor(p,turn){
  if(!int(p.honor,0,100)||!int(p.impression,-25,25)||!int(p.visits,0,turn+1)||
    !int(p.visitsMonth,0,Math.min(p.visits,turn%3+1))||!int(p.lastVisit,-1,turn)||!int(p.confirmed,-1,turn))
    throw Error('妃嫔起居记录不完整。')
  return {honor:p.honor,impression:p.impression,visits:p.visits,
    visitsMonth:p.visitsMonth,lastVisit:p.lastVisit,confirmed:p.confirmed}
}
export function restoreNight(d,n,me){
  if(n==null)return null
  const fail=()=>{throw Error('夜间记录不完整。')}
  const max=d.people.length-1
  if(d.ap!==0||d.at!==-1||d.event||d.story||d.trip||
    !int(n.target,-1,max)||!int(n.first,-1,max)||!int(n.rival,-1,max)||
    !int(n.delta,-5,5)||!int(n.show,0,2)||!int(n.tone,0,2)||typeof n.companion!=='boolean')fail()
  const steps={alone:0,away:3,welcome:0,talk:1,art:2,result:3,pulse:3}
  if(!Object.hasOwn(steps,n.stage)||typeof n.stage!=='string')fail()
  if(n.stage==='alone'){
    if(n.first!==-1||n.target!==-1||n.rival!==-1)fail()
  }else if(n.first<0||n.target<0||n.rival===me||n.rival===n.first||
    (n.target!==n.first&&n.target!==n.rival)||(n.target===me)!==(n.stage!=='away'))fail()
  if([n.welcome,n.answer,n.art].some((v,i)=>i<steps[n.stage]?!int(v,0,i===2?4:2):v!==-1))fail()
  if(n.stage==='pulse'&&d.people[me].confirmed!==dateOf(d))fail()
  const {stage,target,first,rival,welcome,answer,art,show,tone,delta,companion}=n
  return {stage,target,first,rival,welcome,answer,art,show,tone,delta,companion}
}
