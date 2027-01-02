import {official} from './elders.js?v=3100'
import {namedChild} from './lineage.js?v=3100'
import {birthdayLabel} from './birthday.js?v=3100'
import {calendar} from './life.js?v=3100'
import {ageLabel,familyOf} from './heirs.js?v=3100'
import {heirPortrait} from './heir-art.js?v=3100'
import {postTitle} from './clans.js?v=3100'
import {adviceBlock,strategies,wish,familyWord,crownWork,service} from './succession.js?v=3100'
import {candidates,harmonyLabel,visitBlock,wedBlock,matters} from './weddings.js?v=3100'

const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const stamp=t=>calendar(t).stamp
const hint=text=>'<p class="hHint">'+esc(text)+'</p>'
const seal=text=>'<em class="hSeal">'+text+'</em>'
function choice(act,n,body,block='',cls='hPetition'){
  return '<button class="'+cls+'" data-do="heir'+act+'" data-v="'+n+'"'+(block?' disabled title="'+esc(block)+'"':'')+'>'+body+'</button>'
}
function backers(d,i){
  return d.succession.voices.filter(x=>x.i===i).map(x=>{
    const a=d.court.clans[x.clan]
    return esc(a.successor?.since>d.succession.last?'前任所荐':official(a))
  }).join('、')
}
function project(d){
  const w=crownWork(d)
  if(!w)return ''
  return '<div class="hCouncil hMandate"><div class="hSummary"><b>监国 · '+esc(w.title)+'</b><small>'+stamp(w.due)+' 回禀</small></div><p>'+esc(w.brief)+'</p>'+
    (w.warning?'<p class="hDispute">两宫已听取改立'+esc(w.warning)+'的奏议。若再失察，太子恐有变。</p>':'')+'</div>'
}
export function debate(h,d){
  const s=d.succession
  const children=d.children.map((k,i)=>({k,i})).filter(x=>x.k.boy&&x.k.destiny)
  if(!children.length)return '<p class="journalBlank">东宫尚虚。<br>皇子年满十八，行过冠礼，方可入议。</p>'
  const next=stamp(d.turn+9-(d.turn+6)%9)
  const lead=s.crown>=0?'皇太子 · '+esc(namedChild(d,d.children[s.crown])):'东宫待定'
  const line=s.news[0]?.text||'皇子已经领差。礼部会在每季之初，将政绩与朝臣的荐疏一起递上。'
  const intro='<div class="hCouncil"><div class="hSummary"><b>'+lead+'</b><small>'+
    (s.crown>=0?stamp(s.appointed)+' 册立':'下次朝议 · '+next)+'</small></div><p>'+esc(line)+'</p></div>'
  const order=x=>s.crown===x.i?3:s.council?.warning===x.i?2:familyOf(x.k,h.me)?1:0
  const cards=children.sort((a,b)=>order(b)-order(a)).map(({k,i})=>{
    const mine=familyOf(k,h.me),names=backers(d,i),mother=h.rows[k.mother]
    const body=heirPortrait(k,d.turn)+'<span class="hIntro"><strong>'+esc(namedChild(d,k))+'</strong>'+
      (s.crown===i?'<em>太子</em>':mine?'<em>膝下</em>':'')+
      '<small>'+ageLabel(d,k)+' · '+esc(k.destiny)+'</small><span>生母　'+esc(mother.rank+mother.name)+'</span>'+
      '<span>'+(names?'具疏　'+names:'尚无公开荐疏')+'</span></span>'
    const advise=mine
    return choice(advise?'Contest':'Select',i,body+'<span class="hPeek">'+(advise?'商议':'小传')+' ›</span>','','hCard hPrince')
  }).join('')
  const history=s.news.slice(1).map(x=>'<article><small>'+stamp(x.turn)+'</small><p>'+esc(x.text)+'</p></article>').join('')
  const rules=s.crown>=0?'每年考校一次。可与膝下皇子商议协办、查册或调停。太子若接连落后，储位会复议。':
    '帝心、才干、家门与荐疏都影响储位。还有年幼皇子时会多留几季度考核察，皇子也可辞让。'
  return intro+project(d)+hint(rules)+'<div class="hGrid">'+cards+'</div>'+
    (history?'<details class="hDebates"><summary>历次朝议</summary>'+history+'</details>':'')
}
export function consultation(h,d,k){
  const i=d.children.indexOf(k),s=d.succession
  if(s.crown>=0){
    const current=s.council?.orders[i]
    const options=service.map(([key,desc],n)=>{
      const reason=adviceBlock(d,i,h.me,n+3)
      return choice('Counsel',n+3,'<b>'+key+'</b><span>'+esc(reason||desc)+'</span>',reason)
    }).join('')
    const message=s.crown===i?'「既然父皇把事交给我，我总要给他一个交代。」':wish(k)
    return project(d)+'<p class="hProse">'+message+'</p>'+
      (current?hint('已选「'+service[current-3][0]+'」，回来听消息吧。'):
        hint('每季可商议一次，每人一案只定一次。用 1 行动、6 精力。')+'<div class="hTerms">'+options+'</div>')
  }
  const relation=familyWord(d,i)
  const word='<div class="hCouncil"><h3>母子私语</h3><p>'+wish(k)+'</p>'+
    (relation?'<p>'+esc(relation)+'</p>':'')+'</div>'
  const limits=strategies.map((o,n)=>adviceBlock(d,i,h.me,n))
  const options=strategies.map(([label,desc],n)=>choice('Counsel',n,'<b>'+label+'</b><span>'+
    esc(!limits[0]&&limits[n]||desc)+'</span>',limits[n])).join('')
  return word+hint(limits[0]||'每季可为一位皇子筹谋一次，用 1 行动、6 精力。')+
    '<div class="hTerms">'+options+'</div>'
}
export function marriage(h,d,k){
  const i=d.children.indexOf(k),w=d.weddings[i],family=familyOf(k,h.me)
  const list=candidates(h,d,k)
  if(!w){
    if(!family)return ''
    const crush=list.find(x=>x.liked),why=wedBlock(h,d,k)
    const line=crush?'说到'+crush.name+'，孩子藏不住笑意。「母妃，那一张，您再瞧瞧。」':
      '「母妃，我还没有放在心上的人。您替我看看吧。」'
    return '<p class="hCouncil">'+esc(line)+'</p><div class="hTerms hNames">'+list.map((p,n)=>
      choice('Wed',n,'<b>'+esc(p.name)+(p.liked?seal('意中人'):'')+'</b>'+
        '<span>'+p.age+' 岁 · '+esc(p.trait)+'<small>'+esc(p.house)+'</small></span>',why)).join('')+
      '</div><div class="hRow">'+choice('Choose',0,'由孩子自择',why,'hBtn')+'</div>'+
      hint(why||'点名帖可指定人选。成婚用 1 行动，今天也可暂不定下。')
  }
  const mate=list[w.choice],clan=d.court.clans[mate.clan]
  const vows='<div class="hCouncil"><div class="hSummary"><b>'+esc(namedChild(d,k))+'　与　'+esc(mate.name)+'</b>'+
    (family?seal(harmonyLabel(w)):'')+'</div><p>'+stamp(w.turn)+' 成婚</p>'+
    '<p>'+esc(mate.house)+(clan?'（'+(clan.successor?'族中 · '+esc(official(clan))+' · ':'族叔 · ')+esc(postTitle(clan))+'）':'')+'</p>'+
    (family?'<p>'+mate.age+' 岁 · '+birthdayLabel(mate.day)+' · '+esc(mate.trait)+'</p>':'')+'</div>'
  const duplicates=b=>Object.values(d.weddings).some(v=>v!==w&&v.children.some(x=>x.name===b.name))
  const babies=w.children.map(b=>'<div class="hJunior"><b>'+esc(b.name)+(duplicates(b)?'（'+esc(namedChild(d,k))+'家）':'')+'</b><span>'+
    (family?(k.boy?b.boy?'孙儿':'孙女':b.boy?'外孙':'外孙女'):b.boy?'子':'女')+' · '+ageLabel(d,b)+'</span><small>'+stamp(b.born)+'生</small></div>')
  const home=babies.length?babies.join(''):hint('府中尚未添丁。')
  if(!family)return vows+home
  const why=visitBlock(h,d,k)
  const letter=k.notes.find(x=>x.turn>=w.turn&&/^(家书|家宴|府中添)/.test(x.text))
  const item=matters(h,d,k)
  const panel=item?'<div class="hCouncil hMandate"><b>席间家话</b><p>'+esc(item.text)+'</p>'+
    '<div class="hTerms">'+item.options.map(o=>choice('Visit',o.n,'<b>'+esc(o.label)+'</b><span>'+esc(o.block||o.hint)+'</span>',o.block)).join('')+'</div>'+
    (item.options.length?hint('与家宴共用本季一次机会，耗 1 行动，三旬后有回信。'):'')+'</div>':''
  return vows+home+panel+(letter?'<p class="hLatest">'+esc(letter.text)+'</p>':'')+
    '<div class="hRow">'+choice('Visit',0,'邀入宫家宴',why,'hBtn')+'</div>'+hint(why||'每季可聚一次，用 1 行动。')
}
