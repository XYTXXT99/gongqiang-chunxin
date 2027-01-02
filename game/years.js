import {faithOf} from './promises.js?v=1800'
import {lifeMorning,readLife,newLife} from './lives.js?v=1800'
import {otherLetters,laterLetters,replies} from './late-letters.js?v=1800'
export {lifeRetrospect} from './lives.js?v=1800'
import {prestige} from './rank.js?v=1800'
import {relation} from './kin.js?v=1800'
import {record,publicDeed,familyEcho} from './records.js?v=1800'

// The original chapter ids (0–35) must not change on restoring a sealed letter.
const letters=[
 [
  ['陌生的乡音','夜里想家，能借你一处小灶，照乡里的法子做碗汤么？','腾出小灶','抄下食单','煮了两碗汤，偏说自己只想尝一口。','寄回来的食单上，添了几笔你家乡的做法。'],
  ['错认','昨日有人把我认成了你，我听了好一阵才敢说破。','邀她同去解释','各送一张名帖','两人并肩一站，那位嬷嬷再也没叫错过。','收帖的人还了一对香囊，绣的花倒没认错。'],
  ['雨夜的灯','我那儿的宫人怕黑。能不能把两处值夜的路并作一条？','合用一盏风灯','各守一段路','夜里传来两人对诗的声音，打更的听了也笑。','路口多了一对交接用的铜铃。'],
  ['旧妆盒','我带进来的镜子碎了，你肯陪我把碎片埋在树下吗？','一起埋了','请工匠磨成小镜','新栽的树旁多了一根系着红线的竹竿。','她把两枚小镜中圆的那一枚送给了你。'],
  ['新人的错','小丫头把贺礼送错了宫。能不能先别叫管事知道？','陪她去讨回','先向管事说明','失主肯换，两个丫头从此结伴送礼。','管事重写了签条，给每个送礼的人留了一份。'],
  ['墙边的字','你入宫那日，有没有在回廊背面写名字？我瞧见一笔像你的。','同去找找','拓纸留念','墙角只剩半个字，你们给它各续了一笔。','一张纸上叠了两个人的字迹，像封没有下款的信。']
 ],[
  ['借一张席签','旧友与我闹了别扭。下回入席，能否让我挨着你？','替她留座','劝她亲自去谈','宴席散后，三盏茶在你桌上放到凉透。','那二人挽着手走出殿门，各给你留了一个果子。'],
  ['替谁落款','她们让我独领制衣的功劳，可那双手原是两个人的。','联名递册','写清各人差事','两份赏赐一同到了，那位绣娘却先向你道谢。','下回派差的时候，名册上多了一行绣娘的名字。'],
  ['小库的锁','钥匙在我这儿，账本却在别人手里。可愿陪我点过一遍？','同去核账','请人封存复查','点到天亮，只少了一把算盘，原来就在你手边。','复查时新旧账数都对得上，钥匙终于交了出去。'],
  ['回门的礼','宫人要出宫成婚，按旧例只给一匹绢，你说可够？','添一对枕套','替她办妥归籍','回礼里有两个针脚歪歪的小荷包。','出了宫门，她第一次在文契上写下自己的本名。'],
  ['争春','今年花宴，两宫都想推我领舞。陪我练一回好么？','同她排演','另荐一位新人','谢幕时她把花枝分作两半，隔着台阶递给你。','新人跳错了两步，她走上去替人接住了扇子。'],
  ['家门来信','父亲教我多亲近有权势的人。若我是为这个来，你还见不见？','留她吃饭','回一封直白的信','谁也没提权势。她洗了手，亲自替你剥一只橘子。','回帖只写了四字，往后直说。']
 ],[
  ['十年前的花','当年新栽的小树，如今枝条要越过墙去了。可还留它？','留着遮阴','移枝分种','老树下添了几条矮凳，来歇脚的人记住了这份好。','移出去的三枝活了两枝，各有一处人家照看。'],
  ['换防','常替你我传话的人要调走了。能不能送他最后一程？','相约送别','替他写荐书','送到第二道门，你们听见一声极轻的道谢。','新差事定下来，来信的头一行就写“平安”。'],
  ['旧案的证人','当年的问案册上少了一个名字。我想补上，你看呢？','陪她作证','请当事人自行陈情','补录的供词替一个老人讨回了积欠的银钱。','重开口那日，她已不必再借别人的名义。'],
  ['再学一回','当年没学成的曲子，我现在还想学。你可笑我？','一同从头练','借她珍藏的谱子','屋里响起两道生生涩涩的弦声，错了便从头再来。','归还的曲谱上，难处都被一一圈了出来。'],
  ['她们叫我姑姑','新来的姑娘向我行了晚辈的礼，我竟愣了半晌。','带新人走一走','写一册宫中旧例','新人记得你指的近路，晚间替人送到一封急信。','小册传回时，每页背面都添了新人的疑问。'],
  ['旧账新算','经年的赏银都放着，倒不如给年长宫人留一笔归乡钱。','合捐一份盘缠','拟一份公账','归乡的人在码头寄回了第一封信。','公账挂出来，原先不肯出面的人也来署名了。']
 ],[
  ['过期的家书','一封十五年前的家书夹在旧衣里，送信人早已不在。','陪她读完','替她寻亲','信的最后一页竟是幅团圆图，你们一人认出了一半。','门房辗转送来回音，那家人已迁往南边。'],
  ['后生问路','有个小辈想知道，怎样在这宫里一直受人喜欢。','讲一桩自己的错','教她辨明是非','她悄悄来认错，说听了你的话才敢开口。','小辈头一回拒绝替人传闲话，特意捎了信来。'],
  ['老匠人的徒弟','先前管灯的师傅眼睛花了，还要不要让她来当差？','给她配个徒弟','替她争一份月钱','一个教，一个学。你们过门时，满廊的灯一起亮了。','月钱照发，她总算肯把梯子交给年轻人。'],
  ['藏在折扇里','我找到一首没有落款的旧诗。我们给它续个尾好不好？','合写两句','送去寻原作者','扇面已挤不下第三行，你们把日子写在扇骨上。','当年题诗的姑娘送来下阕，字迹已比从前稳了许多。'],
  ['谁坐上席','小辈们给我让座，我倒想坐回从前那个角落。','陪坐旧席','请她主持开席','两人在席尾偷吃刚上的糕点，像极了初入宫时。','她把第一盏酒敬给了掌勺多年的厨娘。'],
  ['第二本账','前后两任管事各记了一本账，两边都说自己没错。','陪她查旧人','按年重排','老宫人想起那年多发过炭，缺的账终于齐了。','两本账摊开，一笔旧欠竟被还了两回。']
 ],[
  ['二十年的门牌','宫门要重漆了，旧牌上还有当年量过身高的刀痕。','留一小块旧木','摹下那些刻痕','木片磨成镇纸，光照下去，还看得出一道道凹纹。','纸上最高的一道，比你们伸手还高。'],
  ['宴后散步','昔日一同赴宴的人已各有去处。今晚能陪我走一程吗？','携灯同行','约她回去煮茶','一人提灯一人照路，不知不觉走到天快亮。','说起当年那场雪，才发现你们记的是同一件事。'],
  ['后辈的亲事','两个年轻人不愿听长辈安排。你可愿替他们说句话？','替他们传话','留一日自行陈情','人前谁也没有哭。两封谢帖送来时，纸上却洇着水。','他们各写了一封信，约好谁也不替谁选。'],
  ['旧友的席位','年长的宫人想给故人留双筷子，又怕坏了规矩。','另设小席','在桌上摆一枝花','席间多叙了一段往事，连最年轻的孩子也听得入神。','后来每年这日，桌上都有人记得换新花。'],
  ['请你教一课','要择人给小辈讲宫中旧事，你肯讲自己那一段吗？','挑一段讲给她听','让她自己去问','她只记下你最后一句，说这就足够了。','几个人讲了三种版本，她把三种都收进册子。'],
  ['改旧章','当年最叫人难受的一条旧例，眼下终于轮到我们来议。','联名请改','请后辈先试行','改过的章程下发那天，她叫人送来两碗长寿面。','新规试了一阵子，殿里少了两摞无用的文书。']
 ],[
  ['重绘宫苑','新图上少了许多小路，都是早年我们走过的。','并肩走一遍','请老宫人指认','只走到半途就有人迎上来，原来那条路还通着。','画师给小路题了旧名，问起时便有人接得上话。'],
  ['收起旧钗','几匣旧首饰压得人头疼，想不起哪件是自己真喜欢的。','挑一件留作纪念','取旧珠赠晚辈','选来选去，留下的是一支素簪，簪脚都已经磨光。','旧珠换了新样子，小辈来请安时特地戴给你看。'],
  ['一座空院','空院里还有一丛竹子，听说要改成库房。','留院给旧人歇脚','移竹去学舍','院门开了，头一个来坐的是当年看门的老人。','书声响起来，窗纸上头映着从前那片竹影。'],
  ['无名的卷尾','宫史将要收笔，主事的说小人物的名字照例不必记。','把名字一一念给她','收在另册','最后一行挤得极紧，幸好一个名字也没落下。','另册比正册还厚，题签只两个字，故人。'],
  ['回一封迟信','旧日欠下的一声谢谢，隔了这么多年，还说得出口么？','陪她亲口去说','替她送去旧物','等到门开，两个人抢着先说了那句谢谢。','匣子又送了回来，里头已换成一张年轻时的画像。'],
  ['下一场春雨','我想再听一次初入宫时那场雨。等雨来，你肯赴约么？','同约檐下','留一把伞给她','雨来时两人都未失约。檐下滴水，打在同一块青砖上。','伞撑开来，内里绣着两只一前一后的燕子。']
 ]
]

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const turnOf=(h,year,r)=>r.i===h.me?year*36+3+((h.seed>>>year%24)+year*7)%15:
  year*36+1+((h.seed>>>r.index%19)+r.index*11+year*7)%23
const plots=[...letters.flat(),...otherLetters,...laterLetters]
const all=plots.concat(replies.map(e=>e[2]))
const thread=n=>all[n]
const learned=(past,i)=>past.debts.find(a=>a[0]===i)
function subject(h,d,r,j){
  const m=d.people[r.i].past,age=Math.floor((d.turn-r.joined)/36)
  const era=Math.min(5,Math.floor(age/5)),year=Math.floor(d.turn/36)
  const taken=new Set(d.people.filter(p=>p.past.year===year).map(p=>p.past.read.at(-1)))
  const old=learned(d.people[j].past,r.i)
  const sequel=old&&d.turn-old[4]>=36?replies.findIndex(a=>a[0]===old[2]&&a[1]===old[3]):-1
  if(sequel>=0&&!m.read.includes(plots.length+sequel)&&!taken.has(plots.length+sequel))return plots.length+sequel
  // Reserve the later themes for residents with a shared history. Use the
  // recipient's own tenure. A newcomer in year 38 still has her first day.
  const candidates=[]
  for(let id=0;id<plots.length;id++){
    const chapter=id<36?Math.floor(id/6):-1
    if(chapter>era||id>=36+otherLetters.length&&age<30)continue
    const offset=m.read.indexOf(id)
    const weight=chapter===era&&age<30?12:chapter===-1&&id>=36+otherLetters.length?14:chapter===-1?5:1
    const score=(offset>=0?-1000-offset*2:0)-(taken.has(id)?200:0)+weight+Math.random()*10
    candidates.push({id,score})
  }
  const id=candidates.sort((a,b)=>b.score-a.score)[0].id
  if(taken.has(id)){
    // Large fresh cohorts can exhaust all 22 current themes. Draw another
    // situation that doesn't require years together rather than duplicate it.
    const spare=[6,7,8,9,10,11,13,15,17,20,21,23,26,29].find(n=>!taken.has(n)&&!m.read.includes(n))
    if(spare!=null)return spare
  }
  return id
}
export function blankPast(){return {letter:null,friend:-1,faith:0,year:-1,read:[],debts:[],...newLife()}}
export function restorePast(p,i,n,t){
  if(p==null)return blankPast()
  const {friend,faith,letter,year,read=[],debts=[]}=p
  const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
  const person=v=>integer(v,0,n-1)&&v!==i
  if((friend!==-1&&!person(friend))||!integer(faith,-12,24)||!integer(year,-1,Math.floor(t/36)))bad()
  if(!Array.isArray(read)||read.length>all.length||!read.every(id=>integer(id,0,all.length-1))||new Set(read).size!==read.length)bad()
  if(!Array.isArray(debts)||debts.length>=n||debts.some(a=>!Array.isArray(a)||a.length!==5||!person(a[0])||
    !integer(a[1],-12,24)||!integer(a[2],-1,all.length-1)||!integer(a[3],-1,1)||!integer(a[4],0,t))||
    new Set(debts.map(a=>a[0])).size!==debts.length)bad()
  const m={letter:null,friend,faith,year,read:read.slice(),debts:debts.map(a=>a.slice()),...readLife(p,i,n,t,bad)}
  if(friend>=0&&!learned(m,friend))m.debts.unshift([friend,faith,-1,-1,0])
  if(m.debts.length&&(m.debts[0][0]!==friend||m.debts[0][1]!==faith))bad()
  if(!letter)return m
  const {peer,id,choice,due}=letter
  if(!person(peer)||!integer(id,0,all.length-1)||!integer(choice,-1,1)||!integer(due,t+1,t+9))bad()
  m.letter={peer,id,choice,due}
  return m
}
function bad(){throw Error('故人来笺记录有误。')}
function tie(d,i,j,n){
  d.links[i][j]=d.links[j][i]=clamp(d.links[i][j]+n,-100,100)
}
function price(d,i){return 4+3*d.people[i].office}
export function request(h,d,i=h.me){
  const l=d.people[i].past?.letter
  if(!l||l.choice>=0||d.people[l.peer].dead)return null
  const [title,text,a,b]=thread(l.id),peer=h.rows[l.peer]
  return {title,text,a,b,days:l.due-d.turn,name:peer.rank+peer.name,price:price(d,i)}
}
export function answer(h,d,i,choice){
  const q=request(h,d,i),p=d.people[i]
  if(!q||![0,1,2].includes(choice)||p.dead)bad()
  const past=p.past,l=past.letter
  if(choice===0&&p.silver<q.price)throw Error('张罗此事的银两不足。')
  if(choice===2){
    past.letter=null
    if(i===h.me)record(d,q.name+'的来信，已婉言回绝。',1)
    return '你把信纸叠好，回了一封婉辞。'
  }
  if(!choice)p.silver-=q.price
  l.choice=choice
  l.due=d.turn+3+(h.seed+l.id+i)%6
  const line=q.title+' · '+q.name+'来信。你决定'+(choice?q.b:q.a)+'。'+(choice?'':'用银 '+q.price+' 两。')
  if(i===h.me)record(d,line,1)
  return line+'过些日子听回音。'
}
function resolve(h,d,i,l){
  const p=d.people[i],peer=d.people[l.peer],j=l.peer
  p.past.letter=null
  if(l.choice<0||peer.dead)return
  const item=thread(l.id),close=d.links[i][j],shelter=l.choice===0
  // Promise history belongs to a pair. A later kindness to someone else
  // does not erase the earlier one, even if the two no longer get along.
  const broken=close< -10||p.banUntil>d.turn||peer.banUntil>d.turn
  const trust=peer.past
  if(!broken){
    trust.faith=clamp(faithOf(trust,i)+(shelter?9:4),0,24)
    trust.friend=i
    trust.debts=trust.debts.filter(a=>a[0]!==i)
    trust.debts.unshift([i,trust.faith,l.id,l.choice,d.turn])
    p.past.kept++
  }
  const favor=broken?-2:shelter?6:2
  tie(d,i,j,favor)
  const line=broken?'约定未能兑现。她遣人来取回了旧笺。':item[4+l.choice]
  const gain=prestige(d,i,broken?-1:shelter?1:3,broken?'失约':'旧约有信')
  if(!broken&&l.choice===1)familyEcho(d,i,2,1,'两宫协办旧事')
  if(i===h.me||j===h.me){
    const who=h.rows[i===h.me?j:i].name
    const news=item[0]+' · '+who+'。'+line+(i===h.me&&gain?'　威望 '+(gain>0?'+':'')+gain:'')
    record(d,news,1)
    if(i===h.me)d.echo={turn:d.turn,text:news}
  }else if(!broken&&l.choice===1){
    publicDeed(d,i,'与'+h.rows[j].name+'合办「'+item[0]+'」。')
  }
}
function penPal(h,d,i){
  let best=-Infinity,id=-1
  for(const r of h.rows){
    const j=r.i,q=d.people[j]
    if(i===j||q.dead||q.banUntil>d.turn||d.links[i][j]<-6)continue
    // Never volunteer the player to write a request or agree on her behalf.
    if(j===h.me)continue
    const past=learned(q.past,i)
    const returnVisit=past&&d.turn-past[4]>=36&&replies.some(([id,choice])=>id===past[2]&&choice===past[3])
    const wish=q.past.aim?.peer===i
    const w=(relation(d,i,j)?12:0)+Math.min(24,d.links[i][j]/2)+Math.random()*45+
      (returnVisit?26:0)+(wish?12:0)+Math.min(8,faithOf(q.past,i))
    if(w>best){id=j;best=w}
  }
  return id
}
export function yearMorning(h,d){
  const year=Math.floor(d.turn/36)
  if(d.echo&&d.turn-d.echo.turn>1)delete d.echo
  for(const r of h.rows){
    const i=r.i,p=d.people[i],m=p.past
    if(p.dead){m.letter=null;continue}
    if(m.letter){
      if(d.people[m.letter.peer].dead)m.letter=null
      else if(m.letter.due<=d.turn)resolve(h,d,i,m.letter)
    }
    lifeMorning(h,d,r)
    if(d.turn!==turnOf(h,year,r)||m.letter||m.year===year||p.banUntil>d.turn)continue
    m.year=year
    if(i!==h.me&&Math.random()>.46)continue
    const j=penPal(h,d,i)
    if(j<0)continue
    if(i===h.me)d.people[j].acquainted=true
    const id=subject(h,d,r,j)
    m.read=m.read.filter(a=>a!==id)
    m.read.push(id)
    m.letter={peer:j,id,choice:-1,due:d.turn+9}
    if(i===h.me)record(d,h.rows[j].name+'递来一封信。九旬内可在寝宫回信。',1)
    else answer(h,d,i,p.silver>=price(d,i)&&Math.random()<[.4,.48,.36,.74,.6][r.nature]?0:1)
  }
}
// Changes in a resident's circumstances alter her next choice. These are
// motives, not public labels. No free actions are granted for following them.
export function intention(h,d,r){
  const p=d.people[r.i],m=p.past
  if(p.alertAt>=0&&d.turn-p.alertAt<6)return 'guard'
  if(p.serviceBook.notice>=0&&d.turn-p.serviceBook.notice<9)return 'office'
  if(m.debts.some(([j,f])=>f>0&&!d.people[j].dead&&
      (d.people[j].honor<0||d.people[j].alertAt>=0&&d.turn-d.people[j].alertAt<6)))return 'friend'
  if(m.aim&&((d.turn+r.index)%4)!==0)return m.aim.kind
  const season=Math.floor((d.turn-r.joined)/9)
  const roll=((h.seed>>>r.index%18)+r.index*7+season*13)%23
  if(roll<4&&d.children.some(k=>k.guardian===r.i&&!k.destiny))return 'child'
  if(roll<9&&d.court.clans[r.i].heat>55)return 'family'
  if(roll<10&&p.lastVisit<d.turn-9)return 'favor'
  return ['office','friend','favor','friend','office'][(roll+r.nature)%5]
}

// Only a letter this player actually exchanged can be recalled verbatim.
export function sharedLetter(h,d,i){
  const peer=d.people[i]
  if(!peer?.acquainted||peer.dead||d.links[i][h.me]<10)return ''
  const memory=peer.past?.debts?.find(([j,,id,n])=>j===h.me&&id>=0&&n>=0)
  if(!memory)return ''
  const [,,id,n,turn]=memory,item=thread(id),year=Math.floor((turn+6)/36)+1
  return (year===1?'元':year)+'年 · 「'+item[0]+'」那回，你替她拿过主意。'+item[4+n]
}
