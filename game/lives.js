import {familyHead} from './kin.js?v=3000'
import {ranks} from './selection.js?v=3000'
import {namedChild} from './lineage.js?v=3000'
import {promiseLine,threads} from './late-letters.js?v=3000'
import {record,publicDeed} from './records.js?v=3000'
import {faithOf} from './promises.js?v=3000'

const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const year=t=>Math.floor((t+6)/36)+1
const clamp=n=>Math.max(-100,Math.min(100,n))
const kinds=['friend','child','family','office','favor','guard']
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))

// An intention lasts a few seasons. No experience, prestige or family
// promotions are awarded for picking it. We observe the ordinary simulation.
export function newLife(){
  return {aim:null,chapters:[],origins:[],returned:-1,peak:-1,crowned:-1,fell:-1,hand:-1,kept:0}
}
export function readLife(m,i,n,t,bad,children=1000000){
  const {aim,chapters,origins,returned,peak,crowned,fell,hand,kept}={...newLife(),...m}
  const peer=j=>j!==i&&int(j,0,n-1)
  const valid=(kind,j)=>kinds.includes(kind)&&(kind==='friend'?peer(j):j===-1)
  if(!int(peak,-1,9)||!int(crowned,-1,t)||!int(fell,-1,t)||!(hand===-1||peer(hand))||!int(kept,0,1000000))bad()
  if(aim!==null&&(!aim||!valid(aim.kind,aim.peer)||!int(aim.since,0,t)||!int(aim.until,aim.since+1,aim.since+144)||!int(aim.start,-100,1000000)))bad()
  const check=row=>Array.isArray(row)&&(row.length===4||row.length===5&&row[1]==='child'&&int(row[4],0,children-1))&&
    int(row[0],0,t)&&valid(row[1],row[2])&&int(row[3],0,row[1]==='friend'?2:1)
  if(!Array.isArray(chapters)||chapters.length>5||!chapters.every(check)||
    !Array.isArray(origins)||origins.length>kinds.length||!origins.every(check)||
    new Set(origins.map(a=>a[1])).size!==origins.length||!int(returned,-1,t))bad()
  const goal=aim&&{kind:aim.kind,peer:aim.peer,since:aim.since,until:aim.until,start:aim.start}
  if(aim&&aim.child!==undefined){
    if(aim.kind!=='child'||!int(aim.child,-1,children-1)||!int(aim.visits,0,144)||
       !int(aim.last,-1,t)||!int(aim.start,0,100))bad()
    Object.assign(goal,{child:aim.child,visits:aim.visits,last:aim.last})
  }
  return {aim:goal,chapters:chapters.map(a=>a.slice()),origins:origins.map(a=>a.slice()),returned,peak,crowned,fell,hand,kept}
}

// Before 0.20 the only clue was the lowest bond among minor wards. On
// first advancement bind such an aim once. Never adopt a new ward or a
// now-adult sibling as evidence of progress for that old wish.
function childFor(d,i,a){
  if(a.child!==undefined)return d.children[a.child]
  const eligible=d.children.filter(k=>k.guardian===i&&!k.destiny&&k.born<=a.since&&
    (k.changed<0||k.changed<=a.since))
  return eligible.sort((x,y)=>Math.abs(x.bonds[i]-a.start)-Math.abs(y.bonds[i]-a.start))[0]
}
function attend(d,i,a){
  const k=childFor(d,i,a)
  if(a.child===undefined)Object.assign(a,{child:k?d.children.indexOf(k):-1,last:-1,visits:0})
  if(!k||k.guardian!==i)return false
  if(k.visits[i]>=a.since&&k.visits[i]>a.last){
    a.last=k.visits[i]
    a.visits++
  }
  return !k.destiny
}

// Keep this separate from the action RNG. A person revisits an old wish
// only after trying a different one. Adult children can leave the nursery.
function choose(h,d,r,last){
  const i=r.i,p=d.people[i],clan=d.court.clans[familyHead(d,i)]
  let x=h.seed^Math.imul(r.index+31,0x45d9f3b)^Math.imul(d.turn+9,0x165667b1)
  const roll=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
  const young=d.children.filter(k=>k.guardian===i&&!k.destiny)
  const old=d.turn-r.joined>=720
  const retired=p.serviceBook.voice.retired>=0
  const first=p.past.origins.find(e=>e[1]==='friend')
  let peer=-1,top=-Infinity
  d.people.forEach((q,j)=>{
    if(j===i||q.dead||d.links[i][j]<-35||d.links[i][j]>=85)return
    const oldest=first?.[2]===j&&d.turn-first[0]>108
    const familiar=oldest?(first[3]===1?12:r.nature===3?9:-6):0
    const score=roll()*36+familiar+faithOf(p.past,j)+(h.rows[j].p.town===r.p.town?6:0)+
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
  // A lost office can drive one person to make another attempt later,
  // another to turn towards the family. These are tendencies, not scripts.
  const lastChapter=p.past.chapters[0]
  if(lastChapter&&lastChapter[3]===0){
    const next={office:r.nature===2?'favor':'family',family:'office',favor:young.length?'child':'friend',
      guard:'friend',friend:'guard',child:'family'}[lastChapter[1]]
    const k=kinds.indexOf(next)
    if(weights[k])weights[k]+=4
  }
  const earlier=p.past.chapters[1]
  if(earlier?.[3]===0&&weights[kinds.indexOf(earlier[1])])weights[kinds.indexOf(earlier[1])]+=2
  if(retired){weights[3]=weights[4]=0;weights[0]*=2;weights[1]*=2}
  if(last)weights[kinds.indexOf(last)]=0
  let ticket=roll()*weights.reduce((a,b)=>a+b,0)
  const kind=kinds[weights.findIndex(w=>(ticket-=w)<0)]||'office'
  const start={friend:d.links[i][peer],child:young.length?Math.min(...young.map(k=>k.bonds[i])):0,
    family:clan.merit-clan.heat,office:p.office,favor:p.nights,guard:p.alertAt}[kind]
  const a={kind,peer:kind==='friend'?peer:-1,since:d.turn,until:d.turn+36+Math.floor(roll()*5)*9,start}
  if(kind==='child'){
    const k=young.find(k=>k.bonds[i]===start)
    Object.assign(a,{child:d.children.indexOf(k),last:k.visits[i],visits:0})
  }
  return a
}

function outcome(d,i,a){
  const p=d.people[i],clan=d.court.clans[familyHead(d,i)]
  if(a.kind==='friend'&&d.people[a.peer].dead)return 2
  if(a.kind==='friend')return Number(d.links[i][a.peer]>=Math.min(90,Math.max(0,a.start+12)))
  if(a.kind==='child'){
    const k=d.children[a.child]
    // A bond already near the ceiling becomes a promise of three visits.
    // For an estranged child, closeness must improve through actual care.
    return Number(!!k&&k.guardian===i&&(a.start>=90?
      a.visits>=3&&k.bonds[i]>=90:a.visits>0&&k.bonds[i]>=a.start+10))
  }
  if(a.kind==='office')return Number(p.office>a.start||p.office>=a.start&&
    new Set(p.serviceBook.jobs.filter(([t,,v])=>t>=a.since&&v>0).map(j=>j[1])).size>=3)
  if(a.kind==='guard')return Number(p.alertAt<=a.start&&p.banUntil<=d.turn)
  if(a.kind==='family')return Number(a.start>=92?
    clan.merit-clan.heat>=a.start&&clan.last>=a.since:clan.merit-clan.heat>=a.start+8)
  return Number(p.nights>a.start)
}

const spoken={
  child:['「孩子那双小鞋还留着。我怕一眨眼，连今年穿的也小了。」','「我年轻时没敢问出口的事，想让孩子放心问我。」'],
  guard:['「同我一起熬夜的那几个，我盼她们这回能睡个好觉。」','「有人说我胆小。我只想进了门能把背放心交给别人。」'],
  favor:['「有句话我写了删，删了又写。还是想当面说给陛下听。」','「我要是现在再见他，他还记不记得第一回说过的话？」'],
  office:['「值班记录上这一栏，总有一天我想凭自己填满。」','「说我靠任职时间的多。我想留一件人人记得是我办的事。」'],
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
    const k=childFor(d,r.i,a)
    if(!k||k.guardian!==r.i)return '她把从前记着孩子个头的长纸条折了又折。'
    const who=namedChild(d,k)
    if(a.start>=90)return '「我同'+who+'约了三回。手上再多的事，也不该叫孩子白等。」'
    if(d.turn-k.born>=12*36)return '「'+who+'长大了。再过些年，有些事我想听这孩子自己拿主意。」'
    return d.turn-k.born<36?'「'+who+'一哭我总是最后一个知道。我想多抱抱这孩子。」':
      '「'+who+'有了心事总是先去找别人。我也想听听。」'
  }
  if(a.kind==='office'&&d.people[r.i].serviceBook.voice.loss>=0&&d.people[r.i].office<d.people[r.i].serviceBook.voice.from)
    return '「从前那一摞值班记录还在。我想叫她们看看，卸了差，我也还有本事。」'
  if(a.kind==='guard'&&d.people[r.i].past.chapters[0]?.[1]==='friend')
    return '她把桌边多出来的那把椅子挪了回去。「这几年，我想清静一点。」'
  if(a.kind==='office'&&d.people[r.i].office===9)return '「各处都肯把好消息报给我。我还想知道，有多少难处压根没到我案头。」'
  if(a.kind==='family'&&d.court.clans[familyHead(d,r.i)].successor)return '「家里交了印，新接手的那位第一次当差，我想替他多留心些。」'
  if(a.kind==='guard'&&d.people[r.i].banUntil>d.turn)return '她隔着门叫人送话，说等解了禁，还有几句话想当面问清。'
  if(a.kind==='favor'&&d.people[r.i].lastVisit>=0&&d.turn-d.people[r.i].lastVisit<=6)return '「上回匆匆一面，我到今天才想好该怎样回他。你说，写在信里好不好？」'
  return spoken[a.kind][Number(d.turn-r.joined>=540)]
}
const endings={
  child:['留给孩子的信写了厚厚一沓。最想说的几句话，还是搁在了箱底。','孩子有了心事，也肯在她跟前慢慢说了。'],
  guard:['她叫人多备了一把钥匙，从此每晚都亲自落锁。','那些日子门前清静，值夜的人终于能轮着回去休息。'],
  favor:['她把预备说给陛下的话折进纸笺，收进了盒底。','盼来的那夜，备好的开场白竟一句也没用上。'],
  office:['值班记录换了新纸，她把没做完的事又写在第一行。','她把写着自己名字的差帖收好，终于肯给家里写封长信。'],
  family:['家里来信只报平安，她知道还有许多难处没有说出口。','案上家书渐渐多了几行闲话，她再不用先找落款看谁来报急。']
}
function remembrance(h,d,c){
  const [turn,kind,peer,result]=c
  const who=peer===h.me?'你':h.rows[peer]?.name
  const k=kind==='child'&&d.children[c[4]]
  const note=k?(result?'那段日子她腾出空陪'+namedChild(d,k)+'，后来再忙，孩子来时也记得放下手里的事。':
    '想多陪陪'+namedChild(d,k)+'，约好的事却没能全做成。'):kind==='friend'?[('留给'+who+'的一双竹箸，直到撤席也没动过。'),
    ('她又往桌边添了一把椅子，说是往后留给'+who+'坐的。'),('寄给'+who+'的信已无处可送，她把信折进了衣襟。')][result]:endings[kind][result]
  // The event date, rather than the current viewing date, fixes this scene.
  return (year(turn)===1?'元':year(turn))+'年 · '+note
}

function repay(h,d,r){
  const i=r.i,p=d.people[i],m=p.past
  if(m.fell<0||d.turn-m.fell>15||m.hand>=0||p.banUntil>d.turn||p.silver>19999994)return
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
  const debt=d.people[j].past.debts.find(a=>a[0]===i)
  const piece=threads[debt?.[2]]?.[0]
  if(i===h.me)record(d,'失位后，'+helper.name+'悄悄捎来六两银子。「'+(piece?'当年那封《'+piece+'》':'你替我办妥的那件事')+'，我一直记着。」　银两 +6，情谊 +4。',1)
}

// A first close friendship may resurface much later, even if the five
// recent chapters are about other people. Only the NPC chooses to give.
function rememberFriend(h,d,r){
  const i=r.i,p=d.people[i],m=p.past
  const first=m.origins.find(c=>c[1]==='friend')
  if(!first||first[3]!==1||d.turn-first[0]<4*36||m.returned>=0||p.silver<20||p.banUntil>d.turn)return
  const j=first[2],peer=d.people[j],v=peer.serviceBook.voice
  if(peer.dead||peer.banUntil>d.turn||d.links[i][j]<15||peer.silver>19999995)return
  if(!(v.loss>=0&&d.turn-v.loss<9||peer.alertAt>=0&&d.turn-peer.alertAt<6))return
  if((r.nature===2||r.nature===1)&&d.links[i][j]<30&&faithOf(p.past,j)<4)return
  p.silver-=5;peer.silver+=5
  const before=d.links[i][j]
  d.links[i][j]=d.links[j][i]=clamp(before+3)
  m.returned=d.turn
  if(j===h.me)record(d,r.name+'遣人送来一包碎银。「'+(year(first[0])===1?'元':year(first[0]))+
    '年我请你坐的那把椅子，还给你留着。」　银两 +5'+(before===100?'':'，情谊 +'+(d.links[i][j]-before))+'。',1)
}

// Record a visible trace, never the private wish or hidden reason. The
// player's diary only gets a few seen or relayed details each year.
function trace(h,d,r,a,result){
  const i=r.i,p=d.people[i],peer=a.peer,k=d.children[a.child]
  const variation=(r.index+Math.floor(d.turn/9))%3
  let line=''
  if(a.kind==='child'&&k&&a.visits>0){
    const name=namedChild(d,k)
    line=['这阵子常见她亲自去看'+name+'。','最近几回她去看'+name+'，连传话的人也得等等。','门上记了好几笔，都是她去看'+name+'的日子。'][variation]
    if(a.visits===1)line='回廊里有人遇见她，那天她正要去看'+name+'。'
  }else if(a.kind==='office'&&p.serviceBook.jobs.some(([t,,v])=>t>=a.since&&v>0)){
    line=result?'交清当值班记录，又回身替值房的新人指了几处。':'交还了一册值班记录，恳请把没办好的那几页留给她。'
  }else if(a.kind==='friend'&&peer!==h.me&&result===1){
    line='托人往'+h.rows[peer].name+'住处添了一把椅子。'
  }else if(a.kind==='family'&&result===1)line=['往家里送去一封厚信，连着封了两道火漆。','这回寄出的家书没用急封，随信还带了两包点心。','家里来送信的人，临走捧了厚厚一叠回帖。'][variation]
  else if(a.kind==='guard'&&result===0)line=['请值夜的宫人重新点过一遍门上的钥匙。','门上换了班次，最熟悉的两个宫人一同守夜。','前门多挂了一盏灯，天还没黑就点着了。'][variation]
  if(!line)return
  publicDeed(d,i,line)
  if(p.acquainted&&d.links[h.me][i]<10&&
    !d.log.some(e=>e.turn>d.turn-9&&e.kind===2&&e.text.startsWith('宫人说，')))
    record(d,'宫人说，'+r.name+'宫里传来消息。'+line,2)
}

export function lifeMorning(h,d,r){
  const i=r.i,p=d.people[i],m=p.past
  m.peak=Math.max(m.peak,r.initialLevel,p.office)
  if(p.office===9&&m.crowned<0)m.crowned=p.rankTurn
  if(m.crowned>=0&&p.office<9&&m.fell<0&&!(p.serviceBook.voice.retired>=0))m.fell=d.turn
  if(m.fell>=0&&m.hand<0&&!(p.serviceBook.voice.retired>=0))repay(h,d,r)
  if(i===h.me)return
  rememberFriend(h,d,r)
  const a=m.aim
  const ongoing=a&&(a.kind!=='child'||attend(d,i,a))&&
    !(a.kind==='friend'&&d.people[a.peer].dead)&&!(p.serviceBook.voice.retired>=0&&['office','favor'].includes(a.kind))
  if(ongoing&&d.turn<a.until)return
  if(a){
    const chapter=[d.turn,a.kind,a.peer,outcome(d,i,a)]
    if(a.child>=0)chapter.push(a.child)
    const origin=m.origins.findIndex(c=>c[1]===a.kind)
    if(origin<0)m.origins.push(chapter.slice())
    else if(a.kind==='friend'&&chapter[3]===1&&m.origins[origin][3]!==1)m.origins[origin]=chapter.slice()
    trace(h,d,r,a,chapter[3])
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
    if(p.serviceBook.voice.retired>=0)lines.push('「从前见了我，人家总要先想一想该怎么回话。现在倒有人肯同我吵几句了。」')
    if(m.hand>=0)lines.push('交出凤印后，'+h.rows[m.hand].name+'还肯接济她。')
    if(m.returned>=0){
      const stem=m.origins.find(a=>a[1]==='friend')
      if(stem)lines.push('后来'+(stem[2]===h.me?'你':h.rows[stem[2]].name)+'有难时，她送去的那五两银子，是从自己的月例里省下的。')
    }
    const kindsSeen=new Set()
    for(const c of m.chapters){
      if(kindsSeen.has(c[1]))continue
      kindsSeen.add(c[1])
      lines.push(remembrance(h,d,c))
      if(kindsSeen.size>=(closeness>=60?3:1))break
    }
    if(closeness>=60){
      const first=m.origins.find(c=>d.turn-c[0]>=180&&!m.chapters.some(k=>k[0]===c[0]))
      if(first)lines.push('更早的事 · '+remembrance(h,d,first))
    }
  }
  return lines
}

// The old pair-debt already records the item and choice, but no price.
// It is still useful if a player opens a 0.18 save after a long absence.
function letterToKeep(h,d,i,m,who){
  const old=d.people.flatMap((other,j)=>{
    const a=other.past?.debts.find(a=>a[0]===i&&a[2]>=0&&a[3]>=0)
    return a?[[a[4],j,a[2],a[3],a[3]===0?-1:0,1]]:[]
  })
  const papers=m.papers.concat(old)
  const rank=([turn,j,id,n,paid,status])=>
    (j===m.hand?1000:j===who?60:0)+(id>=68?50:0)+(status===4?22:status===0?18:0)+
    (paid>=0?14:0)+Math.min(15,Math.floor((d.turn-turn)/36))
  const piece=papers.sort((a,b)=>rank(b)-rank(a))[0]
  if(!piece)return ''
  const peer=piece[1],name=h.rows[peer].name
  let story=promiseLine(h,piece)
  if(piece[5]>0&&piece[5]<4){
    if(d.people[peer].dead)story+='如今再翻到'+name+'的名字，已无处寄回信。'
    else if(d.links[i][peer]<0)story+='后来两人有了矛盾，旧纸上的字却还清楚。'
    else if(peer===m.hand&&piece[0]<=m.fell)story+='后来你交还凤印，她仍肯叩门。'
  }
  return story
}
function afterOffice(h,voice){
  const {branch:n,decided,result,target}=voice
  if(!(n>=3&&decided>=0))return ''
  const peer=h.rows[target]?.name
  const decision=['把旧部荐给掌事','同旧部核了一遍旧差簿','支了十八两银子送旧部返乡',
    '上疏请核'+peer+'的宫务，愿代掌凤印','替'+peer+'分理积案'][n-3]
  const outcome=result<0?'这件事还在等回音。':result?
    ['她终于能留下教新人誊簿。','差簿上补记了旧功。','家书里夹着一片绣好的新叶。','两宫答允复议。','积案清了大半。'][n-3]:
    ['她没能留下，临走向你行了礼。','那一页签押始终没找到。','','这份请托没有办成。','这份请托没有办成。'][n-3]
  return (year(decided)===1?'元':year(decided))+'年，你'+decision+'。'+outcome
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
  const near=children.filter(k=>k.bonds[i]>=70)
  const companion=friends[0]??trust[0]
  const keepsake=letterToKeep(h,d,i,m,companion?.i)
  const relief=afterOffice(h,voice)
  const title=p.office===9?(fallen?'凤印重回':voice.trust<=-3?'凤座孤寒':voice.trust>=3?'六宫所托':'凤仪宫中'):
    fallen?(close?'卸印情犹在':'金册之外'):chosen?'东宫来处':
    close&&loved?'相伴灯下':close?'只此一心':voice.branch===5&&voice.result===1?'归舟一叶':
    loved?.guardian===i&&loved.mother!==i?'养恩长在':near.length>=3?'满庭春意':
    loved?.destiny?'长成之后':loved?'膝下灯火':p.offenses>=2?'朱笔旧案':wins>=3?'暗潮留痕':
    keepsake&&m.kept>=10?'一匣春信':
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
    high>r.initialLevel?'从前站在你前面的人，也记得你领旨的模样。':'刚入宫时的名签，还珍藏在你的册子里。'))
  if(voice.decree>0){
    lines[0]+='掌印时亲裁了'+voice.decree+'件宫务。'+(p.office!==9?'':voice.trust<=-3?'判词归了档，底下的人却还心有不平。':
      voice.trust>=3?'再有难处，她们也肯到你这里说了。':'')
  }else if(voice.omens>=0)lines[0]+=year(voice.omens)+'年那道特旨，把你的名字留在了赐封册里。'
  else if(voice.grace>=0){
    const reason=['宗室替你提起教养之功','长宁宫为你留过话','御笔替你添过一行字','你曾凭旧案的线索接下管事的钥匙',
      '内务府核准了你亲自办过的差事','故交曾联名荐你','朝堂上也有人提起你家门的清誉'][voice.route]
    lines[0]+=(year(voice.grace)===1?'元':year(voice.grace))+'年，'+reason+'。'
  }
  if(voice.appointment>=0){
    const route=['宗室问过孩子的起居','长宁宫替你开了口','御笔在你的名字旁落了一笔','旧局既破，后宫重议权柄',
      '办过的差事一一列在册中','诸宫递来联名的荐帖','朝中有人提起家门清誉','恰逢恩典，赐封册上有你'][voice.appointment]
    const reply=['稳妥守礼','机敏','直率','温厚','有主见'][voice.reply]
    lines.push('册立那回，'+route+'。'+(reply?'那天问答，别人都说你答得'+reply+'。':''))
  }
  if(relief)lines.push(relief)
  if(voice.turned>=0)lines.push(year(voice.turned)+'年，你把一年协理的功劳让了出去。'+['孩子从御前带回的那页批注，你一直留着。','那年家里终于没再催你争位。','故人捧着赏单来谢。你说，这一年没有白等。'][voice.benefit])
  if(close)lines.push('陛下与你许下了只此一人的诺言。那一日的话，金册上没有写。')
  else if(p.declined)lines.push('那一日你没有答应下来御前的诺言。往后怎样过，是你自己的主意。')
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
  if(loved&&loved.destiny){
    const grown=name(loved)+'已长大，'+loved.destiny+'。'
    lines.push(grown+(loved.guardian===i&&loved.mother!==i?'当初接到身边的情形，现在还记得。':loved.guardian!==i?'虽没有一直相守，亲近却没有断。':''))
  }else if(loved&&loved.guardian===i&&loved.mother!==i){
    lines.push(name(loved)+'并不是你所出，日子久了，许多小习惯倒随了你。')
  }
  if(m.hand>=0)lines.push('你失去后位那年，'+h.rows[m.hand].name+'送来的六两银子，连同旧情都记在这里。')
  else if(wins>=3||p.offenses>=2){
    const debts=p.offenses?'问责的朱笔也落在过你的名字上。':''
    lines.push((wins?'设局与查案中，有'+wins+'次为你赢得筹码。':'')+debts+'那些牵涉其中的人，各自记着一段往事。')
  }else if(friends.length||trust.length){
    if(friends.length||!keepsake)lines.push((friends.length?'交情最深的是':'曾受你相助的有')+companion.name+'。')
  }else if(p.offenses)lines.push('案册上有'+p.offenses+'次问责。门前曾经的脚步声，你一直都记得。')
  else if(m.kept>0&&!keepsake)lines.push('你赴过'+m.kept+'次旧约。许多旧笺已经褪色，上面还有当年的笔迹。')
  else if(art>150)lines.push('这些年最舍不得丢的，是'+best+'。')
  else if(home?.successor)lines.push('家书的落款从'+home.name+'换成了'+home.successor.name+'。宫里一转眼，家里也换了当家人。')
  else if(!kin.length&&years>=5){
    const companions=h.rows.filter(a=>a.i!==i&&a.joined===r.joined&&!d.people[a.i].dead)
    const longest=companions.sort((a,b)=>d.links[i][b.i]-d.links[i][a.i])[0]
    if(longest)lines.push('当初一同入宫的，除你之外还有'+companions.length+'人在这里。'+longest.name+'也走过那日的长阶。')
    else lines.push('当年那一批名签里，最后只剩下了你。现在也有人问起当年的路。')
  }
  if(keepsake)lines.push(keepsake)
  return '<section class="lifeMemo"><h3>'+esc(title)+'</h3>'+lines.map(text=>'<p>'+esc(text)+'</p>').join('')+'</section>'
}
