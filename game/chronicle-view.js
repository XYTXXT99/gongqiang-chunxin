import {promiseLine} from './late-letters.js?v=2500'
import {calendar} from './life.js?v=2500'
import {lifeRetrospect} from './years.js?v=2500'
import {chapter,dueAt,canFinish,nameOfChapter} from './chronicle.js?v=2500'
import {namedChild} from './lineage.js?v=2500'
import {highlight} from './journal.js?v=2500'
import {ranks} from './selection.js?v=2500'

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(a,n,s,cls='answer',disabled=false)=>'<button data-do="'+a+'" data-v="'+n+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+s+'</button>'
const titles=['把这一生写给自己','留给惦念的人','留一页给后来者']
const labels=['卷首','年表','收笔']
const date=t=>calendar(t).stamp
const age=d=>d.turn>=36?'入宫 '+Math.floor(d.turn/36)+' 年'+(d.turn%36?'有余':''):'入宫未满一年'
function tail(h,d,end){
  const i=h.me,p=d.people[i],b=d.chronicle,v=p.serviceBook.voice
  const kids=d.children.filter(k=>k.guardian===i||k.mother===i).sort((a,b)=>b.bonds[i]-a.bonds[i])
  const kin=kids.find(k=>k.bonds[i]>=40),j=b.peer
  const friend=h.rows.filter(r=>r.i!==i&&d.people[r.i].acquainted&&!d.people[r.i].dead&&d.links[i][r.i]>=30)
    .sort((a,b)=>d.links[i][b.i]-d.links[i][a.i])[0]
  const last=b.pages.at(-1)
  const title=end===0?(p.office===9?v.trust<0?'金册背面':'凤印与灯花':v.fallen?'卸印听雨':'自在春秋'):
    end===1?(kin?'小字家书':friend?'故人来坐':d.beloved===i?'不入金册':'一封未寄的信'):
    b.pages.length>=10?'渡口春深':v.decree>0?'朱批留白':'墙外有人读书'
  const lines=[end===0?(p.office===9?'宫人将凤印请走片刻，好腾出半张桌子铺纸。你第一次在纸上只写了自己的名字。':
    v.fallen?'昔日递上凤印的那双手，今天正把雨水从窗台上拭去。':'你没有请人来誊清。趁着庭院无人，自己将墨慢慢磨好。'):
    end===1?(kin?'你要把信给'+namedChild(d,kin)+'。想了许久，第一句还是小时候问过的那句，今儿吃得可好？':
      friend?'信封上写的是'+friend.name+'。你把称谓划掉了两次，最后只落了她的名字。':
      d.beloved===i?'你在开头写了陛下，想了想，还是换成当年初遇的日子。':'你没有写收信人的姓名。把窗推开，风将墨迹吹干。'):
    '你摊开一册空白的簿子，吩咐把前面的事照实抄录，最后一页一定留白。']
  if(last)lines.push(date(last.turn)+'，你在「'+nameOfChapter(b,b.pages.length-1)+'」里定下的那件事，直到今天仍记得。'+last.line.split('　')[0])
  if(j>=0&&b.pages.length){
    const r=h.rows[j],line=d.people[j].dead?'早已不在。纸上没有替她添一句话。':
      d.links[i][j]>=30?'如今还肯坐在你身旁，一页一页地读。':d.links[i][j]<0?'和你有了嫌隙。你决定把她的那一份留白。':'后来与你各有各的日子。'
    lines.push('最早经手旧物的'+r.name+line)
  }
  const files=p.inquest.files.length,owed=p.inquest.pledges?.length||0
  if(files||owed)lines.push([files?'尚有 '+files+' 宗旧案未了':'',owed?'有 '+owed+' 份作保之约待履行':''].filter(Boolean).join('，')+'。你留下原卷，没替明日的人写判词。')
  if(end===2&&v.decree)lines.push('你留下的 '+v.decree+' 份判词，'+(v.trust>=3?'有人愿意照着办。':v.trust<0?'也还有人想翻过来重看。':'总要由下一任自己掂量。'))
  lines.push(['写到这里，天色尚早。剩下的纸，你拿去剪了窗花。','纸要折三折，刚好搁在旧信旁边。','墙外传来翻书声。你听了一会儿，放下笔。'][end])
  return '<article class="lastPage"><small>'+esc(h.era+date(d.turn))+'　·　'+age(d)+'</small><h2>'+title+'</h2>'+
    lines.map(x=>'<p>'+esc(x)+'</p>').join('')+'</article>'
}
function intro(h,d){
  const b=d.chronicle,p=d.people[h.me],q=chapter(h,d)
  const when=dueAt(b)
  const buttons=q?.opts.map(({label,effects:e},n)=>{
    const price=-(e.silver||0),short=p.silver<price
    return btn('writePage',n,esc(label)+'<small>'+(price?price+' 两 · ':'')+(short?'银两不足':'行动 1')+'</small>','answer pageOption',short)
  }).join('')
  const current=q?'<article class="newPage"><small>'+esc(h.era+date(d.turn))+'　·　第 '+(q.n+1)+' 折</small><h2>'+esc(q.title)+'</h2><p>'+esc(q.text)+'</p>'+
    (q.memory?'<div class="paperHint">'+esc(q.memory)+'</div>':'')+'<div class="pageAnswers">'+buttons+'</div><small>可留待下次再答。余 '+p.silver+' 两银，行动 '+d.ap+'。</small></article>':
    '<article class="newPage"><h2>'+(Number.isFinite(when)?'等一封回信':'旧物已有归处')+'</h2><p>'+(Number.isFinite(when)?'下一页约在'+date(when)+'送到，届时寝宫的「流年」会亮起。':'这段往事在此告一段落。以后的每一年，仍可在年表中回看。')+'</p></article>'
  return current+(b.pages.length?'<h3>已经落笔</h3>'+b.pages.map((x,i)=>'<details '+(i===b.pages.length-1?'open':'')+'><summary>'+date(x.turn)+'　'+esc(nameOfChapter(b,i))+'</summary><p>'+highlight(x.line)+'</p></details>').reverse().join(''):'')
}
function timeline(h,d){
  const b=d.chronicle,i=h.me
  const notes=[...b.events,...b.pages.map((x,n)=>({turn:x.turn,line:nameOfChapter(b,n)+' · '+x.line})),
    ...d.people[i].past.papers.map(row=>({turn:row[0],line:'来笺 · '+promiseLine(h,row).replace(/^(元|[0-9]+)年，/,'')})),
    ...d.years.map(x=>({turn:x.turn,line:'岁末 · '+x.text})),
    ...(d.people[i].inquest.book||[]).flatMap(x=>x.lines.map(([turn,text])=>({turn,line:x.title+' · '+text})))]
  notes.push({line:'初封'+ranks[h.rows[i].initialLevel]+'，入宫。',turn:0})
  notes.sort((x,y)=>y.turn-x.turn)
  return '<label class="trailSearch"><span>查找</span><input type="search" placeholder="姓名、年份或卷号" id="findYear" maxlength="40"></label>'+
    '<p class="paperHint">收录位分、亲眷、故人、来笺、旧案和岁记。'+(b.start?'旧档从'+date(b.start)+'起续记，旧岁只收留存的记录。':'')+'</p>'+
    '<div class="trailList">'+notes.map(x=>'<article><small>'+date(x.turn)+'</small><p>'+highlight(x.line)+'</p></article>').join('')+
    '<p id="noMatch" hidden>卷中未找到这段记录。</p></div>'
}
function endMenu(h,d){
  const ok=canFinish(d,h.me)
  return '<div class="newPage"><h2>'+age(d)+'</h2><p>'+(ok?'你想把这卷往事留给谁？收笔后停在今日，可以另存为结局，也可以随时接着过下去。未了的事不会替你作答。':'入宫满十五年、曾交还凤印，或亲生、抚养的孩子成家或入主东宫后，可在此收笔。')+'</p>'+
    (ok?'<div class="pageAnswers">'+titles.map((x,n)=>btn('sealYears',n,x)).join('')+'</div>':'')+'</div>'+lifeRetrospect(h,d)
}
export function bookView(h,d,n){
  const index=d.chronicle.closed>=0?1:[0,1,2].includes(n)?n:0
  return '<section class="timePages">'+(d.chronicle.closed<0?'<nav>'+labels.map((name,j)=>btn('chronicle',j,name,j===index?'tab current':'tab')).join('')+'</nav>':'')+
    [intro,timeline,endMenu][index](h,d)+'</section>'
}
export function closedView(h,d){
  return {title:'岁月成卷',bg:'game/art/room.webp',layout:'closing',html:'<section class="paper closedBook"><div class="endingText scroll">'+tail(h,d,d.chronicle.closed)+lifeRetrospect(h,d)+'</div><div class="closingButtons">'+btn('chronicle',1,'年表','link')+btn('save',0,'另存结局','btn sub')+btn('home',0,'回首页','btn sub')+btn('unseal',0,'续写','btn main')+'</div></section>'}
}
