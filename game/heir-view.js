import {pregnancyInfo} from './lantern.js?v=3100'
import {title} from './lineage.js?v=3100'
import {calendar} from './life.js?v=3100'
import {highlight} from './journal.js?v=3100'
import {ageLabel,identity,familyOf,offerOpen,moveBlock,careBlock,costsOfCare} from './heirs.js?v=3100'
import {statNames,natures,subjects,likeness} from './upbringing.js?v=3100'
import {childTale} from './heir-tales.js?v=3100'
import {heirPortrait} from './heir-art.js?v=3100'
import {debate,consultation,marriage} from './dynasty-view.js?v=3100'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const btn=(a,label,n=0,cls='hBtn',reason='')=>'<button class="'+cls+'" data-do="heir'+a+'" data-v="'+n+'"'+
  (reason?' disabled title="'+esc(reason)+'"':'')+'>'+label+'</button>'
const small=s=>'<small>'+esc(s)+'</small>'
const hint=s=>'<p class="hHint">'+esc(s)+'</p>'
const room=(h,i)=>i===h.me?'你':esc(identity(h,i))
const keep=(h,k)=>k.destiny?esc(k.destiny):k.guardian===-1?'暂居尚宫局':k.guardian===k.mother?'生母亲养':'养母　'+room(h,k.guardian)
const favor=k=>k.favor<0?'疏远':k.favor<150?'留意':k.favor<350?'疼爱':k.favor<600?'看重':k.favor<800?'偏爱':'珍爱'
const named=k=>esc(k.name||'待赐名')
const empty=text=>'<p class="journalBlank">'+text+'</p>'

function roster(h,d){
  const filter=d.nursery.filter
  const all=d.children.map((k,i)=>({k,i,invited:offerOpen(d,k)})).reverse()
  const mine=all.filter(r=>r.invited||familyOf(r.k,h.me)).sort((a,b)=>Number(b.invited)-Number(a.invited))
  const nav='<nav class="hTabs">'+['膝下 '+mine.length,'宫中皇嗣 '+all.length,'夺嫡'].map((s,n)=>
    '<button aria-pressed="'+(filter===n)+'" data-do="heirTab" data-v="'+n+'">'+s+'</button>').join('')+'</nav>'
  if(filter===2)return nav+'<div class="hScroll">'+debate(h,d)+'</div>'
  const pregnant=(filter?h.rows.filter(r=>pregnancyInfo(d,d.people[r.i])):h.rows.filter(r=>r.i===h.me&&pregnancyInfo(d,d.people[r.i]))).map(r=>{
    const info=pregnancyInfo(d,d.people[r.i])
    return '<article class="pregnancyCard"><b>'+esc(r.i===h.me?'你的身孕':r.rank+r.name)+'</b><span>'+esc(info.label)+'</span><small>预计 '+esc(calendar(info.dueTurn).stamp)+' 分娩 · 余 '+info.leftXun+' 旬（游戏内估算）</small><div class="pregTrack"><i style="width:'+((info.elapsed+1)/27*100)+'%"></i></div></article>'
  }).join('')
  const cards=(filter?all:mine).map(({k,i,invited})=>{
    const family=familyOf(k,h.me)
    const tag=invited?'托养来信':d.succession.crown===i?'太子':d.weddings[i]?'已婚':k.destiny?family?'可议亲':'已成年':family?natures[k.nature]:''
    const line=invited?'请你代为抚养':keep(h,k)
    return btn('Select',heirPortrait(k,d.turn)+'<span class="hIntro"><strong>'+named(k)+'</strong>'+
      (tag?'<em>'+tag+'</em>':'')+small(title(d,k)+' · '+ageLabel(d,k)+(k.litter>1?' · '+(k.litter===2?'双胞胎':'三胞胎')+' '+(k.birthOrder+1)+'/'+k.litter:''))+
      '<span>生母　'+room(h,k.mother)+'</span><span>'+line+'</span></span>',i,'hCard'+(invited?' red':''))
  })
  return nav+'<div class="hScroll">'+pregnant+(cards.length?'<div class="hGrid">'+cards.join('')+'</div>':
    empty(pregnant?'孩子尚未降生，分娩后可在这里查看。':all.length?'膝下尚无孩子。<br>可在「宫中皇嗣」与相熟的妃嫔商议抚养。':'宫中尚未传来报喜声。<br>待皇嗣降生，便在这里记下生辰与小名。'))+'</div>'
}
function front(h,d,k){
  return '<aside class="hPortrait">'+heirPortrait(k,d.turn)+'<div class="hIntro">'+
    small(title(d,k)+' · '+ageLabel(d,k)+(k.litter>1?' · '+(k.litter===2?'双胞胎':'三胞胎')+' '+(k.birthOrder+1)+'/'+k.litter:''))+'<strong>'+named(k)+'</strong>'+
    '<span>生母　'+room(h,k.mother)+'</span><span>'+keep(h,k)+'</span>'+
    (familyOf(k,h.me)?small(likeness(h,k)):'')+'</div></aside>'
}
function stats(h,k){
  const bars=k.stats.map((value,j)=>'<span>'+statNames[j]+'<b>'+value+'</b>'+
    '<i><u style="width:'+value/9.99+'%"></u></i></span>').join('')
  return '<div class="hSummary"><b>'+natures[k.nature]+'</b><span>喜好 · '+subjects[k.interest]+
    '</span>'+(k.destiny?'':'<span>教养 · '+subjects[k.focus]+'</span>')+'</div>'+
    '<div class="hMeasures">'+bars+'</div><div class="hSummary"><span>心绪 <b>'+k.mood+
    '</b></span><span>与你亲近 <b>'+k.bonds[h.me]+'</b></span><span>父皇'+favor(k)+' <b>'+k.favor+'</b></span></div>'
}
function file(h,d,k){
  const me=h.me,own=k.mother===me,raising=k.guardian===me,invited=offerOpen(d,k)
  const family=own||raising,young=!k.destiny
  let html=family?stats(h,k):hint('生于'+calendar(k.born).stamp+'。')
  if(invited)html+='<p class="hLetter">'+room(h,k.mother)+'捎来一封信，想将'+named(k)+'托付给你。还有 '+(k.offer+3-d.turn)+' 旬可回话。</p>'
  const tools=[],tips=[]
  if(family){
    const labels=raising&&young?['陪伴','亲自教导','向父皇请安']:[raising?'叙家常':'探望']
    html+='<div class="hRow">'+labels.map((s,n)=>{
      const reason=careBlock(d,k,me,n)
      if(reason)tips.push(reason)
      return btn('Care',s+small('精力 '+costsOfCare[n]),n,'hBtn hCare',reason)
    }).join('')+'</div>'
    if(tips.length)html+=hint([...new Set(tips)].join(''))
    if(raising&&young)tools.push(btn('Study','定教养'))
    tools.push(btn('Notes','成长记'))
  }
  if(!young){
    const index=d.children.indexOf(k),w=d.weddings[index]
    if(w||family)tools.push(btn('Marriage',w?'婚后家眷':'议亲'))
    if(d.succession.crown===index)html+='<p class="hLetter">'+calendar(d.succession.appointed).stamp+'，册立为皇太子。</p>'
    if(k.boy&&family)tools.push(btn('Contest',d.succession.crown<0?'商议储位':'东宫事务',index))
  }else{
    if(own&&raising)tools.push(btn('Foster','托人抚养'))
    else if(!raising||!d.people[k.mother].dead){
      const to=raising?k.mother:me
      const why=moveBlock(d,k,me,to)
      const verb=own?'接回亲养':raising?'送还生母':invited?'应下托付':k.guardian<0?'接到身边':'商议抚养'
      tools.push(btn('Move',verb,to,'hBtn',why))
      if(invited)tools.push(btn('Decline','婉辞'))
      if(why)html+=hint(why)
    }
  }
  if(tools.length)html+='<div class="hRow hTools">'+tools.join('')+'</div>'
  if(family&&!tips.length)html+=hint('每位孩子每月可陪一次，用 1 点行动。')
  if(family&&k.notes.length)html+='<p class="hLatest">'+highlight(k.notes[0].text)+'</p>'
  return html
}
function study(d,k){
  const locked=Math.floor(d.turn/3)===Math.floor(k.planned/3)
  const tips=['各有所习，循序渐进','舒筋健体，增益体魄','读史明理，精进才学','习弓练马，磨砺武艺','闻弦知礼，涵养风仪']
  return hint(locked?'本月已定，下月可改。':'每月可改一次，往后逐月照此教养。顺其所好，更易开怀。')+
    '<div class="answers">'+subjects.map((s,n)=>btn('Plan','<b>'+s+'</b>'+tips[n]+small(n===k.focus?'现行':n===k.interest?'喜好':''),
      n,'answer'+(n===k.focus?' current':''),locked||n===k.focus?'本月按此安排':'')).join('')+'</div>'
}
function homes(h,d,k){
  const others=h.rows.filter(r=>r.i!==h.me&&!d.people[r.i].dead)
  if(!others.length)return empty('眼下无人可以托付。')
  return hint('养母安排日常功课和成长大事。你仍可探望，三旬后可接回。')+
    '<div class="answers">'+others.map(r=>{
      const reason=moveBlock(d,k,h.me,r.i)
      return btn('Move',room(h,r.i)+small(reason||'托付 ›'),r.i,'answer',reason)
    }).join('')+'</div>'
}
function content(h,d,k,page,scene){
  if(page==='marriage')return marriage(h,d,k)
  if(page==='contest')return consultation(h,d,k)
  if(page==='notes'){
    const keeps=k.notes.filter(e=>e.kept)
    const diary=k.notes.filter(e=>!e.kept)
    const album=keeps.map(e=>'<article>'+heirPortrait(k,e.turn)+'<div><h3>'+ageLabel({turn:e.turn},k)+' · '+calendar(e.turn).stamp+'</h3>'+highlight(e.text)+'</div></article>').join('')
    return '<details class="hAlbum" open><summary>岁岁留影</summary>'+album+
      '<article>'+heirPortrait(k,k.born)+'<div><h3>'+calendar(k.born).stamp+'</h3>'+named(k)+'降生，生母为'+esc(identity(h,k.mother))+'。</div></article></details>'+
      (diary.length?'<h3 class="hDiary">日常点滴</h3>':'')+
      diary.map(e=>'<article><h3>'+calendar(e.turn).stamp+'</h3>'+highlight(e.text)+'</article>').join('')
  }
  if(page==='study')return study(d,k)
  if(page==='move')return homes(h,d,k)
  if(page==='story')return '<p class="hProse">'+esc(scene.text)+'</p><div class="answers">'+scene.choices.map((q,n)=>
    btn('Answer',esc(q.label),n,'answer')).join('')+'</div>'
  if(page==='result')return '<p class="hProse">'+highlight(d.nursery.text)+'</p>'
  return file(h,d,k)
}
export function nurseryView(h,d,t){
  const a=d.nursery,page=a.page,k=d.children[a.index],list=page==='list'
  const scene=page==='story'?childTale(h,d,k,k.stage):null
  const name=scene?.title||({list:'皇嗣名册',file:'生辰小传',move:'择人托养',study:'教养安排',notes:'成长记',result:'儿女近事',
    marriage:d.weddings[a.index]?'婚后家眷':'婚配名帖',contest:'东宫议事'})[page]
  const label=list?'回寝宫':page==='file'?'回名册':page==='result'?'继续':'返回'
  const head='<header><b>'+esc(name)+'</b><span>'+t.stamp+' · '+t.phase+'</span></header>'
  const foot=scene?'':'<footer>'+btn('Back',label,0,page==='result'?'btn main':'link')+
    (list?btn('Journal','皇嗣近事',0,'link')+btn('Season','静度一季',0,'hBtn'):
      page==='result'?'':small('行动 '+d.ap+'　精力 '+d.people[h.me].energy)+btn('Home','回寝宫',0,'link'))+'</footer>'
  const body=list?roster(h,d):'<div class="hScroll"><div class="hSplit">'+front(h,d,k)+
    '<div class="hBody">'+content(h,d,k,page,scene)+'</div></div></div>'
  return {title:'皇嗣',layout:'heirs',bg:'assets/scenes/S25/'+t.season+'-'+t.time+'.png',
    html:'<section class="paper heirBook" data-page="'+page+'">'+head+body+foot+'</section>'}
}
