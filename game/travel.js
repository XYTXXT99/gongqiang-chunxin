import {callCost,usedCall,callUsed,salutation,decline,titles,rebukeCost} from './visits.js?v=3000'
import {question,visitCost} from './visit-tales.js?v=3000'
import {canPlot} from './inquest.js?v=3000'
import {COURT} from './lantern.js?v=3000'
import {courtView} from './night-view.js?v=3000'
import {places} from './outings.js?v=3000'
import {household,sceneDate,region,HOME,CITY,LAKE,HILL,points,calls,giftPrice,teaPrice,activityCost} from './life.js?v=3000'
import {greet,tiers,tier} from './exchanges.js?v=3000'
import {portraitOf} from './palace.js?v=3000'
import {highlight} from './journal.js?v=3000'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const b=(key,label,cls='link',n=0,extra='')=>`<button data-do="${key}" data-v="${n}" class="${cls}" ${extra}>${label}</button>`
const scene=(id,t)=>'assets/scenes/S'+String(id).padStart(2,'0')+'/'+t.season+'-'+t.time+'.png'
const landscapes={
  [CITY]:{name:'宫城',map:'M01',art:'city',pins:[
    [LAKE,17,19],[7,50,12],[HILL,83,19],[8,17,49],[COURT,50,37],[11,83,49],[12,17,79],[13,50,62],[HOME,50,87],[10,83,79]]},
  [LAKE]:{name:'水苑',map:'M02',art:'lake-hd',pins:[[5,24,20],[4,80,22],[0,62,45],[1,17,72],[CITY,80,77]]},
  [HILL]:{name:'西山',map:'M03',art:'hill-hd',pins:[[2,32,28],[9,82,17],[3,74,65],[CITY,42,83]]}
}
const nameOf=i=>i===COURT?'宣政殿':i===HOME?'寝宫':i===13?'诸宫':i===LAKE?'江南水苑':i===HILL?'西山离宫':landscapes[i]?.name||places[i].name
const status=(d,t,s)=>`<div class="journeyState"><span>${t.stamp}<i>${t.phase}</i></span><span>行动 <b>${d.ap}</b></span><span>精力 ${s.energy}</span><span>银两 ${s.silver}</span></div>`
export function parentOf(at){return at===6?11:at===CITY?HOME:region(at)}
function atlas(d,t,s){
  const area=landscapes[d.at],url='game/art/'+area.art+'.webp'
  const original='assets/maps/'+area.map+'/'+t.season+'-'+t.time+'.png'
  const nav=[CITY,LAKE,HILL].map(v=>b('go',landscapes[v].name,'mapTab'+(d.at===v?' shown':''),v,'aria-pressed="'+(d.at===v)+'"')).join('')
  const placesHere=area.pins.filter(([v])=>v>=0)
  const code=v=>'一二三四五六七八九十'[placesHere.findIndex(k=>k[0]===v)]
  const mark=([v,x,y])=>b('go',v<0?nameOf(v):'<span>'+nameOf(v)+'</span><i aria-hidden="true">'+code(v)+'</i>','pin'+(v<0?' routePin':''),v,`aria-label="${nameOf(v)}" style="left:${x}%;top:${y}%"`)
  const links=placesHere.map(([v])=>{
    const activity=v===COURT?(d.ap===points?'廊下听朝':'朝会已散'):v===13?'登门拜访':v===8?'药匣采买':
      v===11?'节礼 · 绣春堂':places[v].actions[0].label
    return b('go','<i aria-hidden="true">'+code(v)+'</i>'+nameOf(v)+'<small>'+activity+'</small>','gazetteItem',v)
  }).join('')
  // Both controls affect only the current illustration. They never consume an
  // action or touch the saved location. The pins share the painting's canvas.
  const html=`<section class="atlas">
    <input type="checkbox" id="atlasSeason" class="atlasToggle" aria-label="查看原版时令图">
    <input type="checkbox" id="atlasZoom" class="atlasToggle" aria-label="放大地图，可滑动查看">
    <div class="mapPaper">${status(d,t,s)}
      <div class="mapTools">
        <label for="atlasSeason"><span>时令图</span><span>高清图</span></label>
        <label for="atlasZoom"><span>放大</span><span>全图</span></label>
      </div>
    </div>
    <div class="mapFrame" tabindex="0" role="region" aria-label="${area.name}地图">
      <div class="paintedMap ${t.time} ${t.season}">
        <div class="atlasInk" style="background-image:url('${url}')" aria-hidden="true"></div>
        <div class="atlasOriginal" style="background-image:url('${original}')" aria-hidden="true"></div>
        ${area.pins.map(mark).join('')}
      </div>
    </div>
    <div class="gazette paper"><strong>可去之处</strong><div>${links}</div></div>
    <nav class="mapNav">${nav}${b('go','回寝宫','btn main',HOME)}</nav>
  </section>`
  return {title:area.name+'图',bg:url,html,layout:'atlas'}
}
function premises(d,t,s){
  const at=d.at,p=places[at],ev=d.story&&p.events[d.story.id]
  const choices=ev?ev.options:p.actions,poor=s.energy<activityCost||!d.ap
  const opts=choices.map((a,k)=>{
    const fee=a.effect?.silver<0?'　'+(-a.effect.silver)+' 两':''
    const blocked=s.silver+(a.effect?.silver||0)<0||(!ev&&poor)
    return b(ev?'story':'explore',`<span>${a.label}</span><small>${fee}</small>`,'answer',k,blocked?'disabled':'')
  }).join('')
  const inner=at===11?'<div class="silkDoors">'+b('feastBook','节礼报名 ›','answer innerDoor')+b('go','绣春堂 ›','answer innerDoor',6)+'</div>':
    at===8?b('schemeShop','药匣 · 私下采买 ›','answer innerDoor'):at===13?b('roster','前往各宫拜访 ›','answer innerDoor'):''
  const due=s.walksBook.pending.find(e=>e[0]===at&&e[2]<=d.turn)
  const budget=s.walksBook.today.includes(at)?'本旬再访仍耗行动与精力，不再得益。':due?'旧事有了回音，游历时或可听见。':poor?d.ap?'精力不足，可回宫休息。':'本旬的行动已经用完。':'每次用 1 点行动、'+activityCost+' 点精力'
  const summary=d.news?`<p class="travelReport">${highlight(d.news)}</p>`:`<p class="description">${p.intro}</p>`
  return {title:p.name,bg:scene(p.scene,t),layout:'site',html:
    `<div class="vista"><span class="hanging">${p.name}</span></div>
    <section class="paper script sitePaper">${status(d,t,s)}
      <div class="scriptText">${ev?(d.news?summary:'')+`<p class="description">${ev.text}</p>`:summary}</div>
      <div class="answers">${ev?'':inner}${opts}</div>
      ${ev?'<small class="walkPrice">顺手处置，不另耗行动</small>':
        `<small class="walkPrice">${budget}</small>
        <div class="storyBar">${b('go',at===6?'回尚衣局':'回'+landscapes[region(at)].name+'图','btn sub',parentOf(at))+b('go','回寝宫','btn main',HOME)}</div>`}
    </section>`}
}
function visit(c,h,t){
  const d=c.life,tr=d.trip,{peer:i,phase,invite}=tr
  const r=h.rows[i],own=h.rows[h.me],me=d.people[h.me],peer=d.people[i]
  const rel=d.links[h.me][i],name=esc(r.name)
  const spot=invite?own:r,chapel=spot.place.split(' · ')[0]
  const heading=invite?'下帖相邀':'登门拜访'
  const home=phase==='gate'||phase==='out'||phase==='no'
  const room=phase==='met'||phase==='done'?spot.scene:invite?own.scene:11
  const alternate=d.ap&&!usedCall(me,i,!invite)&&me.energy>=callCost(!invite)?
    b('switchCall',invite?(phase==='done'?'再去拜访':'改去拜访'):'另递请帖','btn sub'):''
  let words='',actions=''
  if(phase==='gate'){
    const cost=callCost(invite)
    const detail=invite?(me.office<peer.office?'她位分在你之上，未必肯亲自过来。':'宫人已备好请帖。'):
      me.office<peer.office?'你整了整衣袖，候她传见。':me.office===peer.office?'宫人接了名帖，等你示意。':'宫人迎上前来，等着入内通报。'
    const block=d.ap===0?'本旬的行动已用完。':usedCall(me,i,invite)?callUsed(invite):me.energy<cost?'精力不足。':''
    words='<p class="description">'+(block||detail)+'</p>'+(block?'':'<p class="narration">行动 1 · 精力 '+cost+'，未见也花费</p>')
    actions=b('dismiss','返回','btn sub')+(block?alternate:b('knock',invite?'送出请帖':'请她通传','btn main'))
  }else if(home){
    const where=places[tr.spot]?.name
    const out=where?'听说是去'+where+'了。':'去别宫串门了。'
    words='<p class="description">'+(phase==='out'?'「真不巧，才刚出了门。'+out+'」':decline(d,h.me,i,invite))+'</p>'
    actions=alternate+b('dismiss','回寝宫','btn main')
  }else if(phase==='met'){
    const [seat,greeting]=salutation(d,h.me,i,r.nature,invite,greet(r.nature,rel,{turn:d.turn,person:i,seed:h.seed}))
    const q=question(h,d,i),labels=titles(me,peer)||calls
    words='<p class="narration">'+seat+'</p><p class="spoken">「'+esc(greeting)+'」</p>'+
      (q?'<p class="visitorTale">'+esc(q.line)+'</p>':'')
    const special=q?'<div class="visitOptions">'+q.options.map((o,k)=>b('storyVisit',esc(o[0])+(visitCost(o)?' · '+visitCost(o)+'两':''),'choice',k,me.silver<visitCost(o)?'disabled':'')).join('')+'</div>':''
    const ordinary='<div class="conversation">'+labels.map((label,j)=>{
      if(j===4&&rel>=0)return ''
      if(j===6&&!canPlot(d,h.me,'minor'))return b('talk','风声已紧','choice reproach',j,'disabled')
      const price=j===1?giftPrice(own):j===5?teaPrice(own):0
      const fee=j===6?'<small>威望−'+rebukeCost(me,peer)+'</small>':price?' · '+price+'两':''
      return b('talk',label+fee,'choice'+(j===6?' reproach':''),j,me.silver<price?'disabled':'')
    }).join('')+'</div>'
    actions=special+ordinary+b('dismiss',invite?'送客':'告辞','link')
  }else{
    words=(tr.quote?'<p class="spoken">「'+esc(tr.quote)+'」</p>':'')+'<p>'+highlight(tr.result)+'</p>'
    actions=alternate+b('dismiss',invite?'送客':'回寝宫','btn main')
  }
  const portrait=home?'':'<div class="onstage"><img src="'+esc(portraitOf(c,r))+'" alt="'+name+'" fetchpriority="high"></div>'
  return {title:chapel,bg:scene(room===11&&(!home||invite)?9:room,t),layout:'call',html:
    `<div class="cast">${portrait}<span class="speaker">${r.rank} · ${name}</span></div>
    <section class="paper script audiencePaper">
      <div class="actTitle"><span>${tiers[tier(rel)]}　${rel}</span><b>${heading}</b></div>
      <div class="scriptText">${home?'<p class="caller">'+esc(r.place)+'　'+name+'</p>':''}${words}</div>
      <div class="${phase==='met'?'talking':'storyBar'}">${actions}</div>
    </section>`}
}
export function renderTravel(c){
  const h=household(c),d=c.life,t=sceneDate(d)
  if(d.trip)return visit(c,h,t)
  if(d.at===COURT)return courtView(c,h,t)
  return (d.at<=CITY?atlas:premises)(d,t,d.people[h.me])
}
