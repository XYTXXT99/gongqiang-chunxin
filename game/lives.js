import {familyHead} from './kin.js?v=1800'
import {ranks} from './selection.js?v=1800'
import {namedChild} from './lineage.js?v=1800'
import {record} from './records.js?v=1800'
import {faithOf} from './promises.js?v=1800'

const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const year=t=>Math.floor((t+6)/36)+1
const clamp=n=>Math.max(-100,Math.min(100,n))
const kinds=['friend','child','family','office','favor','guard']
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))

// An intention lasts a few seasons. No experience, prestige or family
// promotions are awarded for picking it. We observe the ordinary simulation.
export function newLife(){
  return {aim:null,chapters:[],peak:-1,crowned:-1,fell:-1,hand:-1,kept:0}
}
export function readLife(m,i,n,t,bad){
  const {aim,chapters,peak,crowned,fell,hand,kept}={...newLife(),...m}
  const peer=j=>j!==i&&int(j,0,n-1)
  const valid=(kind,j)=>kinds.includes(kind)&&(kind==='friend'?peer(j):j===-1)
  if(!int(peak,-1,9)||!int(crowned,-1,t)||!int(fell,-1,t)||!(hand===-1||peer(hand))||!int(kept,0,1000000))bad()
  if(aim!==null&&(!aim||!valid(aim.kind,aim.peer)||!int(aim.since,0,t)||!int(aim.until,aim.since+1,aim.since+144)||!int(aim.start,-100,1000000)))bad()
  if(!Array.isArray(chapters)||chapters.length>5||chapters.some(a=>!Array.isArray(a)||a.length!==4||
    !int(a[0],0,t)||!valid(a[1],a[2])||!int(a[3],0,a[1]==='friend'?2:1)))bad()
  return {aim:aim&&{kind:aim.kind,peer:aim.peer,since:aim.since,until:aim.until,start:aim.start},
    chapters:chapters.map(a=>a.slice()),peak,crowned,fell,hand,kept}
}

// Keep this separate from the action RNG. A person revisits an old wish
// only after trying a different one. Adult children can leave the nursery.
function choose(h,d,r,last){
  const i=r.i,p=d.people[i],clan=d.court.clans[familyHead(d,i)]
  let x=h.seed^Math.imul(r.index+31,0x45d9f3b)^Math.imul(d.turn+9,0x165667b1)
  const roll=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
  const young=d.children.filter(k=>k.guardian===i&&!k.destiny)
  const old=d.turn-r.joined>=720
  let peer=-1,top=-Infinity
  d.people.forEach((q,j)=>{
    if(j===i||q.dead||d.links[i][j]<-35||d.links[i][j]>=85)return
    const score=roll()*36+faithOf(p.past,j)+(h.rows[j].p.town===r.p.town?6:0)+
      (old&&d.turn-h.rows[j].joined<72?11:0)+(d.links[i][j]<0&&r.nature===3?12:0)
    if(score>top){peer=j;top=score}
  })
  const weights=[
    peer<0?0:([3,2,2,4,2][r.nature]+Number(old)),
    young.length?([4,3,3,5,2][r.nature]+Number(old)):0,
    (clan.heat>=50?6:1)+Number(old),
    [2,4,5,2,3][r.nature]+(p.office>=5?2:0),
    [2,3,2,2,5][r.nature]+(p.lastVisit<d.turn-18?2:0),
    ((p.alertAt>=0&&p.alertAt>=d.turn-18)||p.banUntil>d.turn)?6:1
  ]
  if(last)weights[kinds.indexOf(last)]=0
  let ticket=roll()*weights.reduce((a,b)=>a+b,0)
  const kind=kinds[weights.findIndex(w=>(ticket-=w)<0)]||'office'
  const start={friend:d.links[i][peer],child:young.length?Math.min(...young.map(k=>k.bonds[i])):0,
    family:clan.merit-clan.heat,office:p.office,favor:p.nights,guard:p.alertAt}[kind]
  return {kind,peer:kind==='friend'?peer:-1,since:d.turn,until:d.turn+36+Math.floor(roll()*5)*9,start}
}

function outcome(d,i,a){
  const p=d.people[i],clan=d.court.clans[familyHead(d,i)]
  if(a.kind==='friend'&&d.people[a.peer].dead)return 2
  if(a.kind==='friend')return Number(d.links[i][a.peer]>=Math.min(90,Math.max(0,a.start+12)))
  if(a.kind==='child')return Number(d.children.some(k=>k.guardian===i&&k.bonds[i]>=Math.min(90,a.start+10)))
  if(a.kind==='office')return Number(p.office>a.start||p.office>=a.start&&
    new Set(p.serviceBook.jobs.filter(([t,,v])=>t>=a.since&&v>0).map(j=>j[1])).size>=3)
  if(a.kind==='guard')return Number(p.alertAt<=a.start&&p.banUntil<=d.turn)
  if(a.kind==='family')return Number(clan.merit-clan.heat>=Math.min(35,a.start+8))
  return Number(p.nights>a.start)
}

const spoken={
  child:['「孩子那双小鞋还留着。我怕一眨眼，连今年穿的也小了。」','「我年轻时没敢问出口的事，想让孩子放心问我。」'],
  guard:['「同我一起熬夜的那几个，我盼她们这回能睡个好觉。」','「有人说我胆小。我只想进了门能把背放心交给别人。」'],
  favor:['「有句话我写了删，删了又写。还是想当面说给陛下听。」','「我要是如今再见他，他还记不记得第一回说过的话？」'],
  office:['「差簿上这一栏，总有一天我想凭自己填满。」','「说我靠年资的多。我想留一件人人记得是我办的事。」'],
  family:['「家里来的信越来越薄，我想叫他们少操点心。」','「我若只管自己清静，家里那几个小辈谁顾得上呢？」']
}
function wish(h,d,r,a){
  if(a.kind==='friend'){
    if(d.people[a.peer].dead)return '她展平一张写了一半的邀帖，迟迟不肯落款。'
    const whom=a.peer===h.me?'你':h.rows[a.peer].name
    return a.start<0?'「我想同'+whom+'把旧话说开，总得有个人先开口。」':
      '「若有一日不再同住宫中，我还想收到'+whom+'的信。」'
  }
  if(a.kind==='child'){
    const k=d.children.find(k=>k.guardian===r.i&&!k.destiny)
    if(k&&d.turn-k.born>=12*36)return '「'+namedChild(d,k)+'长大了。再过些年，有些事我想听这孩子自己拿主意。」'
    if(!k)return '她把从前记着孩子个头的长纸条折了又折。'
  }
  if(a.kind==='office'&&d.people[r.i].office===9)return '「各处都肯把好消息报给我。我还想知道，有多少难处压根没到我案头。」'
  if(a.kind==='family'&&d.court.clans[familyHead(d,r.i)].successor)return '「家中交了印，新接手的那位头一回当差，我想替他多留心些。」'
  if(a.kind==='guard'&&d.people[r.i].banUntil>d.turn)return '她隔着门叫人送话，说等解了禁，还有几句话想当面问清。'
  if(a.kind==='favor'&&d.people[r.i].lastVisit>=0&&d.turn-d.people[r.i].lastVisit<=6)return '「上回匆匆一面，我到今天才想好该怎样回他。你说，写在信里好不好？」'
  return spoken[a.kind][Number(d.turn-r.joined>=540)]
}
const endings={
  child:['留给孩子的信写了厚厚一沓。最想说的几句话，还是搁在了箱底。','孩子有了心事，也肯在她跟前慢慢说了。'],
  guard:['她叫人多备了一把钥匙，从此每晚都亲自落锁。','那些日子门前清静，值夜的人终于能轮着回去歇息。'],
  favor:['她把预备说给陛下的话折进纸笺，收进了匣底。','盼来的那夜，备好的开场白竟一句也没用上。'],
  office:['差簿换了新纸，她把没做完的事又写在第一行。','她把写着自己名字的差帖收好，终于肯给家里写封长信。'],
  family:['家中来信只报平安，她知道还有许多难处没有说出口。','案上家书渐渐多了几行闲话，她再不用先找落款看谁来报急。']
}
function remembrance(h,c){
  const [turn,kind,peer,result]=c
  const who=peer===h.me?'你':h.rows[peer]?.name
  const note=kind==='friend'?[('留给'+who+'的一双竹箸，直到撤席也未曾动过。'),
    ('她又往桌边添了一把椅子，说是往后留给'+who+'坐的。'),('寄给'+who+'的信已无处可送，她把信折进了衣襟。')][result]:endings[kind][result]
  // The event date, rather than the current viewing date, fixes this scene.
  return (year(turn)===1?'元':year(turn))+'年 · '+note
}

function repay(h,d,r){
  const i=r.i,p=d.people[i],m=p.past
  if(m.fell<0||d.turn-m.fell>15||m.hand>=0||p.banUntil>d.turn)return
  const helper=h.rows.filter(a=>{
    const q=d.people[a.i]
    // Never spend a player's money or write a reply on her behalf.
    return a.i!==i&&a.i!==h.me&&!q.dead&&q.silver>=18&&q.banUntil<=d.turn&&
      d.links[i][a.i]>-30&&faithOf(q.past,i)>=4
  }).sort((a,b)=>faithOf(d.people[b.i].past,i)-faithOf(d.people[a.i].past,i))[0]
  if(!helper)return
  const j=helper.i
  d.people[j].silver-=6
  p.silver=Math.min(20000000,p.silver+6)
  d.links[i][j]=d.links[j][i]=clamp(d.links[i][j]+4)
  m.hand=j
  if(i===h.me)record(d,'失位后，'+helper.name+'悄悄捎来六两银子。「你替我办妥的那件事，我一直记着。」　银两 +6，情谊 +4。',1)
}

export function lifeMorning(h,d,r){
  const i=r.i,p=d.people[i],m=p.past
  m.peak=Math.max(m.peak,r.initialLevel,p.office)
  if(p.office===9&&m.crowned<0)m.crowned=p.rankTurn
  if(m.crowned>=0&&p.office<9&&m.fell<0)m.fell=d.turn
  if(m.fell>=0&&m.hand<0)repay(h,d,r)
  if(i===h.me)return
  const a=m.aim
  if(a&&d.turn<a.until&&!(a.kind==='friend'&&d.people[a.peer].dead))return
  if(a){
    const chapter=[d.turn,a.kind,a.peer,outcome(d,i,a)]
    m.chapters.unshift(chapter)
    m.chapters.splice(5)
    if(a.peer===h.me&&p.acquainted&&d.links[i][h.me]>=30&&chapter[3]===1){
      record(d,r.name+'让人来传话。「我这里留了一把椅子给你。哪天得空便来坐坐。」',1)
    }
  }
  m.aim=choose(h,d,r,a?.kind)
}

// A player's relationship controls what she can hear of another household.
// Never show hidden ranks, the emperor's secret preference or an attacker.
export function confidences(h,d,r){
  const i=r.i,p=d.people[i],m=p.past,closeness=d.links[i][h.me]
  if(!m||!p.acquainted||closeness<10)return []
  const lines=[]
  if(!p.dead&&m.aim)lines.push(wish(h,d,r,m.aim))
  if(closeness>=30){
    if(m.hand>=0)lines.push('交出凤印后，'+h.rows[m.hand].name+'还肯接济她。')
    const kindsSeen=new Set()
    for(const c of m.chapters){
      if(kindsSeen.has(c[1]))continue
      kindsSeen.add(c[1])
      lines.push(remembrance(h,c))
      if(kindsSeen.size>=(closeness>=60?3:1))break
    }
  }
  return lines
}

// This is a retrospective on the protagonist, not a happiness score.
export function lifeRetrospect(h,d,i=h.me){
  if(i!==h.me)return ''
  const p=d.people[i],m=p?.past,r=h.rows[i]
  if(!m||!r)return ''
  const years=Math.floor((d.turn-r.joined)/36)
  const home=d.court?.clans[familyHead(d,i)]
  const voice=p.serviceBook?.voice??{},wins=p.inquest?.wins??0
  const heir=d.children[d.succession?.crown]
  const children=d.children.filter(k=>k.mother===i||k.guardian===i||k.bonds[i]>=55)
  const own=children.filter(k=>k.mother===i).length
  const loved=children.filter(k=>k.bonds[i]>=55).sort((a,b)=>b.bonds[i]-a.bonds[i])[0]
  const trust=h.rows.filter(a=>a.i!==i&&!d.people[a.i].dead&&faithOf(d.people[a.i].past,i)>=4)
  const friends=h.rows.filter(a=>!d.people[a.i].dead&&d.links[i][a.i]>=60).sort((a,b)=>d.links[i][b.i]-d.links[i][a.i])
  const chosen=heir&&(heir.mother===i||heir.guardian===i||heir.bonds[i]>=55)
  const close=d.beloved===i&&p.milestone===3
  const fallen=m.fell>=0||m.crowned>=0&&p.office<9||voice.fallen>0
  const elder=r.initialRegard+p.elder>=80
  const art=Math.max(...p.gains.slice(6))
  const name=k=>namedChild(d,k)
  const best=['那一叠琴谱','那双舞鞋','那几本读书札记','那一箱绣样'][p.gains.slice(6).indexOf(art)]
  const title=p.office===9?(fallen?'凤印重回':voice.trust<=-3?'凤座孤寒':voice.trust>=3?'六宫所托':'凤仪宫中'):
    fallen?(close?'卸印情犹在':'金册之外'):chosen?'东宫来处':
    loved?'膝下灯火':close?'只此一心':p.offenses>=2?'朱笔旧案':wins>=3?'暗潮留痕':
    m.hand>=0||friends.length||trust.length?'故交在侧':elder?'慈帷春暖':voice.omens>=0?'名在恩册':
    art>150?'一艺长留':p.dead?'宫门落锁':years>=15?'深院岁长':years>=3?'宫中岁月':'初见宫墙'
  const lines=[]
  const high=Math.max(p.office,m.peak,r.initialLevel,voice.peak??0)
  const seat=high>p.office?'，曾至'+ranks[high]:p.office>r.initialLevel?'，后晋'+ranks[p.office]:''
  const since=d.turn-r.joined
  const time=years?'入宫'+years+(since%36?'年有余':'年'):since?'入宫未满一年':'初入宫门'
  lines.push(time+'，初封'+ranks[r.initialLevel]+seat+'。'+
    (p.office===9?(fallen?'失而复得的凤印又回到你案头。':'六宫的急信，都送到了你的案前。'):
    fallen?'交还凤印以后，人们又改口唤你'+ranks[p.office]+'。':
    high>r.initialLevel?'从前站在你前面的人，也记得你领旨的模样。':'初来那日的名签，还夹在册子里。'))
  if(voice.decree>0){
    lines[0]+='掌印时亲裁了'+voice.decree+'件宫务。'+(p.office!==9?'':voice.trust<=-3?'判词归了档，底下的人却还心有不平。':
      voice.trust>=3?'再有难处，她们也肯到你这里说了。':'')
  }else if(voice.omens>=0)lines[0]+=year(voice.omens)+'年那道特旨，把你的名字留在了赐封册里。'
  else if(voice.grace>=0){
    const reason=['宗室替你提起教养之功','长宁宫为你留过话','御笔替你添过一行字','你曾凭旧案的线索接下管事的钥匙',
      '内务府核准了你亲自办过的差事','故交曾联名荐你','朝堂上也有人提起你家门的清誉'][voice.route]
    lines[0]+=(year(voice.grace)===1?'元':year(voice.grace))+'年，'+reason+'。'
  }
  if(voice.turned>=0)lines.push(year(voice.turned)+'年，你把一年协理的功劳让了出去。'+['孩子从御前带回的那页批注，你一直留着。','那年家里终于没再催你争位。','故人捧着赏单来谢。你说，这一年没有白等。'][voice.benefit])
  if(close)lines.push('陛下与你许下了只此一人的诺言。那一日的话，金册上没有写。')
  else if(p.declined)lines.push('那一日你没有应下御前的诺言。往后怎样过，是你自己的主意。')
  else if(p.office===9)lines.push('金册上有你的名字。至于一生只许一人的话，你们还未说定。')
  else if(elder)lines.push('太后跟前也有你的一席之地。请安的小径，闭上眼都认得。')
  const kin=[]
  if(own)kin.push('你生下了'+own+'个孩子')
  const entrusted=children.filter(k=>k.mother!==i&&k.guardian===i)
  if(entrusted.length)kin.push((own?'另':'')+'有'+entrusted.length+'个孩子托付给你')
  const babies=d.children.reduce((n,k,j)=>n+((k.mother===i||k.guardian===i)?d.weddings?.[j]?.children.length??0:0),0)
  if(babies)kin.push('还有'+babies+'个孙辈')
  if(chosen)kin.push((heir.mother===i?'亲生的':heir.guardian===i?'亲手抚养的':'曾与你亲近的')+name(heir)+'已入东宫')
  if(loved&&(!chosen||loved!==heir))kin.push('与你最亲的，是'+name(loved))
  if(kin.length)lines.push(kin.join('，')+'。')
  if(m.hand>=0)lines.push('你失去后位那年，'+h.rows[m.hand].name+'送来的六两银子，连同旧情都记在这里。')
  else if(wins>=3||p.offenses>=2){
    const debts=p.offenses?'问责的朱笔也落在过你的名字上。':''
    lines.push((wins?'设局与查案中，有'+wins+'次为你赢得筹码。':'')+debts+'那些牵涉其中的人，各自记着一段往事。')
  }else if(friends.length||trust.length){
    const a=friends[0]??trust[0]
    lines.push((friends.length?'交情最深的是':'曾受你相助的有')+a.name+'。'+(faithOf(d.people[a.i].past,i)>0?'她曾托你办的事，你没有失信。':''))
  }else if(p.offenses)lines.push('案册上有'+p.offenses+'次问责。门前曾经的脚步声，你一直都记得。')
  else if(m.kept>0)lines.push('你赴过'+m.kept+'次旧约。许多旧笺已经褪色，上面还有当年的笔迹。')
  else if(art>150)lines.push('这些年最舍不得丢的，是'+best+'。')
  else if(home?.successor)lines.push('家书的落款从'+home.name+'换成了'+home.successor.name+'。宫里一转眼，家中也换了当家人。')
  else if(!kin.length&&years>=5){
    const companions=h.rows.filter(a=>a.i!==i&&a.joined===r.joined&&!d.people[a.i].dead)
    const longest=companions.sort((a,b)=>d.links[i][b.i]-d.links[i][a.i])[0]
    if(longest)lines.push('当初一同入宫的，除你之外还有'+companions.length+'人在这里。'+longest.name+'也走过那日的长阶。')
    else lines.push('当年那一批名签里，最后只剩下了你。如今也有人问起当年的路。')
  }
  return '<section class="lifeMemo"><h3>'+esc(title)+'</h3>'+lines.map(text=>'<p>'+esc(text)+'</p>').join('')+'</section>'
}
