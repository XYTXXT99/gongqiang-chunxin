import {namedChild} from './lineage.js?v=3100'
import {ranks} from './selection.js?v=3100'
import {response} from './exchanges.js?v=3100'
import {QUEEN,prestige} from './rank.js?v=3100'
import {moveHeart} from './heart.js?v=3100'
import {cold} from './retinue.js?v=3100'
import {record,publicDeed} from './records.js?v=3100'
import {relation} from './kin.js?v=3100'

const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const on=t=>(t+6)%36
const months='正 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ')
export const birthdayLabel=day=>months[Math.floor(day/3)]+'月'+['上','中','下'][day%3]+'旬'

// Independent of roster position, office, the number of subsequent selections
// and the order in which the player opens profiles.
function draw(seed,id){
  let n=seed^Math.imul(id+31,0x9e3779b1)
  n=Math.imul(n^(n>>>16),0x85ebca6b)
  n=Math.imul(n^(n>>>13),0xc2b2ae35)
  return (n^(n>>>16))>>>0
}
export function birthdayOf(h,d,i){
  if(i===-2)return h.rows[h.me]?.p?.royalBirthday??10 // only pre-calendar saves use the old date
  const r=h.rows[i]
  if(i===h.me&&int(r.p.birthday,0,35))return r.p.birthday
  return draw(h.seed,i===-1?-1:r.index)%36
}
const present=(h,d,i)=>i<0||(!d.people[i].dead&&(h.rows[i].joined??0)<=d.turn)
const fixed=(d,i)=>i<0||d.people[i].office===QUEEN
const barred=(d,i)=>i>=0&&(d.people[i].banUntil>d.turn||cold(d,i))
const name=(h,d,i)=>i===-2?'皇帝':i===-1?'太后':i===h.me?'你':ranks[d.people[i].office]+h.rows[i].name
export function birthdayList(h,d){
  return [-2,-1,...h.rows.map(r=>r.i)].filter(i=>present(h,d,i)).map(i=>{
    const day=birthdayOf(h,d,i),wait=(day-on(d.turn)+36)%36
    return {i,name:name(h,d,i),day,wait,date:birthdayLabel(day),royal:fixed(d,i)}
  }).sort((a,b)=>a.wait-b.wait||b.royal-a.royal||(b.i===h.me)-(a.i===h.me))
}

const tier=p=>p.office===QUEEN?3:p.office>=6?2:p.office>=3?1:0
const seats=p=>tier(p)+2
function friends(h,d,i){
  if(barred(d,i))return []
  return h.rows.map(r=>r.i).filter(j=>j!==i&&present(h,d,j)&&!barred(d,j)&&
    (d.links[i][j]>=30||d.links[i][j]>=10&&relation(d,i,j)))
    .sort((a,b)=>d.links[i][b]-d.links[i][a])
}
function event(h,d,i){
  const self=i===h.me,p=d.people[i]
  // A personal invitation is kept until the end of the xun. Access and
  // mandatory court rites are always rechecked against the current office.
  const circle=self||i<0?[]:friends(h,d,i).slice(0,seats(p))
  const hosted=i>=0&&!self&&!barred(d,i)&&(fixed(d,i)||p.silver>=3+tier(p)*2)&&(circle.length>0||
    draw(h.seed^d.turn,h.rows[i].index)%100<[20,50,80,100][tier(p)])
  return {i,hosted,invited:hosted&&circle.includes(h.me),result:''}
}
export function startBirthdays(h,d){
  d.birthdays={turn:d.turn,invites:[],events:birthdayList(h,d).filter(a=>!a.wait).map(a=>event(h,d,a.i)),history:[],closed:false}
}
export function birthdayMorning(h,d){
  if(d.birthdays?.turn===d.turn)return
  const old=d.birthdays?.history
  startBirthdays(h,d)
  if(old)d.birthdays.history=old
}
function attention(d,e){
  const me=d.staff.owner
  return !e.result&&!d.people[me].dead&&(e.i===me||(!barred(d,me)&&
    (e.i<0||!d.people[e.i].dead&&!barred(d,e.i)&&(fixed(d,e.i)||e.invited))))
}
export function hasBirthday(d){
  const b=d.birthdays
  return !!b&&b.turn===d.turn&&!b.closed&&b.events.some(e=>attention(d,e))
}
export function birthdayHint(h,d){
  if(!hasBirthday(d))return ''
  const e=d.birthdays.events.find(a=>a.i===h.me&&attention(d,a))??d.birthdays.events.find(a=>attention(d,a))
  return e.i===-2?'本旬 · 万寿节':e.i===-1?'本旬 · 圣寿宴':fixed(d,e.i)?'本旬 · 千秋宴':
    e.i===h.me?'你的生辰':'生辰 · '+h.rows[e.i].name
}

const option=(label,cost,hint,line,fx)=>({label,cost,hint,line,...fx})
const alternate=d=>Math.floor((d.turn+6)/36)%2
function royal(h,d,i,guest=h.me){
  if(i===-2){
    const p=d.people[guest],k=h.world.king.style
    if((Math.floor((d.turn+6)/36)+h.emperorId)%4===2)return ['万寿节 · 旧衣箱','皇帝从箱底取出一件小小的骑装，袖口补过两次。「朕穿着它，跌下马三回。母后不许扔。」',[
      option('请太后来认针脚',0,'陪他说旧事','皇帝把衣袖翻过来，只见里襟用丝线绣了一个平字。',{heart:4+k[3]}),
      option('添一只护腕',4,'添进旧箱','他试着往上套了套，忽然笑道：「这回可算用得上了。」',{heart:6+k[1]}),
      option('请绣工摹一件小衣',12,'留给宫里的孩子','小骑装摆在一处，新的一件，倒比旧的阔了好几寸。',{heart:7+2*k[4],honor:1})
    ]]
    if((Math.floor((d.turn+6)/36)+h.emperorId)%4===3)return ['万寿节 · 头一笔','皇帝独自在偏殿写字。砚边摆着小时候的描红，墨点落得比字还大。「你说，朕那时写的是什么？」',[
      option('认作一个家字',0,'依着字形猜','他把纸举到灯下，比了一会儿。「是个安字。你也不算猜错。」',{heart:4+k[3]}),
      option('送一支小楷笔',4,'请他重临','新旧两张纸叠在一处，窗外透进来的一线光，恰照出同样的斜钩。',{heart:6+k[0]}),
      option('装成一卷手帖',12,'留在御书房里','他在卷首题了四个字。你凑近一看，是「初学写字」。',{heart:7+2*k[2],honor:1})
    ]]
    if(alternate(d))return ['万寿节 · 内宴','礼官递上一卷万寿长图，末尾还空着寸许。陛下把笔递给你。「这一处总该添些东西。」',[
      option('添一叶舟',0,'点染江景','你添了只乌篷船。陛下看了许久，提笔在船头添了一顶斗笠。',{heart:4+k[1]}),
      option('嵌金箔作月',4,'作一轮明月',p.affection>=500?'他叫你陪他看了一回月升，才肯让人把画挂起来。':
        '画卷轻轻一动，江面好似泛起金光。他让身边的太监把灯调亮一些。',{heart:7+k[4]}),
      option('献一方闲印',12,'以印收尾','他翻过印底，念了一遍「此日得闲」，亲手蘸了印泥。',{heart:8+2*k[0],honor:1})
    ]]
    return ['万寿节 · 内宴','畅音台歇了锣鼓，陛下移驾内殿，让人把贺表先收一收。「你呢，可也备了篇长文？」',[
      option('只说一句',0,'当面贺寿','你答「愿陛下今晚好眠」。他揉了揉眼角，「这一句倒合适。」',{heart:4+k[0]}),
      option('进松子糖',4,'请他尝一颗糖',p.affection>=500?'他剥了糖纸，趁别人低头把第一颗递到你唇边。「就知道你也馋。」':
        '他含了糖，终于肯让那一摞贺表在案上多搁一会儿。',{heart:7+k[3]}),
      option('赠山河图',12,'以丹青贺万寿',k[4]>0?'他在图上点出一处渡口。「这一带朕去过，水涨起来，船能泊到人家门口。」':
        '陛下细看了落款，吩咐内侍将画卷妥善收好。',{heart:8+2*k[4],honor:1})
    ]]
  }
  if(i===-1){
    const frugal=h.world.mother.name==='尚俭'
    if(Math.floor((d.turn+6)/36)%4===2)return ['圣寿宴 · 一枚顶针','太后翻看女红，忽从盒中拣出一枚铜顶针。「这东西旧了，反比新的贴手。」',[
      option('请她教一针',0,'坐到身边','她把手指抵在你的指尖，慢慢推过绣针。',{elder:2}),
      option('缝一只荷包',4,'好收旧物','她装进去又倒出来，笑说：「刚好，不怕寻不着了。」',{elder:frugal?5:3}),
      option('配一套银针',12,'连匣奉上','太后只收了一根细针，叫人把余下的分给绣房。',{elder:frugal?1:4,honor:frugal?0:1})
    ]]
    if(Math.floor((d.turn+6)/36)%4===3)return ['圣寿宴 · 故园井','太后说起旧宅井畔的枣树，宴席上摆着的十几样果品，竟没有一颗枣。',[
      option('请她讲讲那口井',0,'听故园往事','太后说那井沿上有一道小小的凹痕，是她学打水时磕的。',{elder:2}),
      option('叫小厨房蒸枣糕',4,'一屉软糕','她把糕掰成小块，照从前的样子，分了你半块。',{elder:frugal?5:3}),
      option('移一株枣树进园',12,'择时栽种','太后拆开苗圃送来的图样，亲手在向阳处画了个小圈。',{elder:frugal?1:4,honor:frugal?0:1})
    ]]
    if(alternate(d))return ['圣寿宴','宴席上送来一只竹编的小戏台。太后捏着个白头老生，笑道：「小时候家里唱的那出，总也想不起名字。」',[
      option('问起旧事',0,'陪太后说话','太后越说越有兴致，连当年看戏时嗑的什么瓜子都想起来了。',{elder:2}),
      option('添一对彩偶',4,'演一出麻姑献寿','彩偶提着小小一篮桃子。太后摘下一枚揣进袖里，「给我留个念想。」',{elder:3}),
      option('请故园伶人',12,'请一位老师傅清唱',frugal?'太后叫人赏了茶，叮嘱你明年不必破费。':
        '唱到第三句，太后轻轻接上了下半阕。曲终，她终于想起了戏名。',{elder:frugal?1:4,honor:frugal?0:1})
    ]]
    return ['圣寿宴','太后把头一盏茶搁下，招手叫小辈近前说话。「人到了就好，何苦都捧着匣子？」',[
      option('问安奉茶',0,'侍奉太后','你换上温茶。太后捧着杯子，叫你等她喝完再回席。',{elder:2}),
      option('送针线囊',4,'亲手缝的小物','针线囊翻过来有朵小小的萱草。太后摸了摸针脚，「这是谁教你的？」',{elder:frugal?5:3}),
      option('献沉香杖',12,'沉香贵重，太后未必喜欢',frugal?'太后摆手叫你收好。「下次陪哀家走一圈，比这个强。」':
        '太后扶着新杖走了几步，「明早来，陪哀家去看看池里的鱼。」',{elder:frugal?0:4,honor:frugal?0:1})
    ]]
  }
  if(alternate(d))return ['千秋宴','皇后让人把去年的贺帖取出来。众人这才看清，一张张旧帖都裁作了灯上的花样。',[
    option('题一字',0,'在灯下题寿','你写的寿字被裁成一尾红鱼，悬在灯穗底下游来游去。',{tie:2,honor:1}),
    option('赠流苏',5,'为宫灯添彩','皇后取下旧穗，亲自换上你送的这一束。',{tie:5}),
    option('进走马灯',12,'以灯贺寿','灯影一圈圈转，皇后叫你停住，指着灯上一扇小窗说：「像极了我从前的闺房。」',{tie:7,honor:1})
  ]]
  return ['千秋宴','凤仪宫设宴，皇后席前摆着两只银瓶，一只插了花，一只还空着。',[
    option('奉觞祝寿',0,'随众行礼','你举杯道贺。皇后赐下一朵绢花，恰与瓶中那枝同色。',{tie:2,honor:1}),
    option('赠并蒂花',5,'为中宫添花','皇后让人把并蒂花插进那只空瓶。「好，就叫它们作个伴。」',{tie:5}),
    option('献玉花瓶',12,'为凤仪宫添陈设','皇后笑问：「两只还嫌少么？」散席时，却让人把它摆到了自己常坐的窗下。',{tie:7,honor:1})
  ]]
}
function own(d,i){
  const t=tier(d.people[i])
  if(barred(d,i))return [t===3?'千秋宴':cold(d,i)?'长门夜灯':'帘内生辰',
    (t===3?'千秋宴由宫人按惯例代办。':'')+'宫门紧闭，案头却多了一盏小灯，灯座下压着一张手写的寿帖。',[
      option('对灯许愿',0,'静养片刻','灯芯结了花。你又添了一勺油，让它多亮一会儿。',{energy:12}),
      option('分一碗面',0,'同贴身宫女过生辰','一碗面用两双筷子挑开，荷包蛋到了你碗里。',{bond:5})
    ]]
  if(t===3)return ['千秋宴','六宫齐来称贺。礼官报完最后一份贺礼，宫人捧着凤印，等你定下宴席上的赏赐。',[
    option('赐席分桃',0,'按规矩赐宴，另请亲友入内席','你亲手分了第一盘寿桃。几位新入宫的妃嫔这才敢动筷子。',{party:true,honor:3}),
    option('赏宫人',8,'宴后犒劳宫人','散席时，连守夜的小宫人也分到了一包赏钱。长廊里一路都是笑声。',{party:true,bond:6,honor:3}),
    option('添慈席',16,'宴外另备一席孝敬太后','太后见到旧日爱吃的几样点心，笑道：「谁过寿，你倒弄反了。」',{party:true,elder:4,honor:4})
  ]]
  const title=['一碗长寿面','小阁分茶','满庭灯火'][t]
  const scene=['小厨房将面揉好了，来问你要不要多添两副碗筷。','宫人翻出一套薄胎茶杯，数来数去，刚够摆一桌。',
    '内府送来一架百寿灯。宴厅已经布置好，只等你点头就能开席。'][t]
  return [title,scene,[
    option('静过生辰',0,'不设席，和宫人分面','你把面汤喝到见底。宫女这才指着碗心的寿字，笑说总算叫你瞧见了。',{energy:8,bond:3}),
    option(['添碗叙旧','烹茶小叙','廊下听曲'][t],3+t*2,'设小席，邀所选亲友',
      ['寿面端上来，每只碗底都卧着一颗蛋。','你挽起袖子分茶，头一盏的茶沫恰好浮成一只白鹤。','笛声从廊下传来，你用扇柄在桌沿敲着拍子。'][t],
      {party:true,energy:6,honor:t+1}),
    option(['摆桌家宴','开席赏花','燃灯设宴'][t],8+t*5,'摆宴，厚待所选亲友',
      ['你叫小厨房照着家里的做法，蒸了一笼红枣糕。','席上拈花行令，最后一朵恰落在你手中。','百寿灯点亮的那一刻，满院的纱灯也跟着亮了。'][t],
      {party:true,honor:t+3})
  ]]
}
function visit(h,d,i,invited,guest=h.me){
  const t=tier(d.people[i]),kin=relation(d,guest,i),link=d.links[guest][i]
  const title=['寿面添碗','香闺小宴','华堂寿席'][t]
  const invite=['她托人来问你吃不吃葱花，说留了碗寿面。','她递来一封花笺，末尾单写着「来时不必更衣」。',
    '送请帖的人特意多说了一句，花厅上首给你留了位置。'][t]
  const greeting=['小厨房往她住处送了寿面。宫人问你可有东西要一同捎去。','她宫里有人来讨花笺，说要裁成寿签。你的案上还有几张，正好写贺词。',
    '内府往她宫里送去一架百寿灯。贺礼在门口排起了长队。'][t]
  const token=invited?'她展开绣帕，轻声道：「'+response(h.rows[i].nature,link,'gift',{turn:d.turn,person:i,seed:h.seed})+'」':'晚间有人送来一包花茶，说是她的回礼。'
  const warm=kin==='sister'?'她挪开别人的凳子，靠着你说起家里给你们做寿的旧事。':
    link>=60?'她迎到门外来，握着你的手不肯放。「你来，我这生辰才算过了。」':'她把最爱的一样点心分了一半给你。'
  return [invited?title:'遥寄寿帖',invited?invite:greeting,[
    option(invited?'赴席贺寿':'递张寿帖',0,invited?'亲自登门':'托人致意',invited?warm:'红笺送到了，她叫人回了一声多谢。',{tie:invited?4:1}),
    option('赠绣帕',4,invited?'携礼赴席':'托人转赠',link<0?'她收下帕子，只照礼回了张短帖。':token,{tie:invited?7:3}),
    option('送金簪',10,invited?'携礼赴席':'托人转赠',invited?'她把金簪递回你手里，请你替她簪上。':
      '宫人回来说，她让人把簪子单独收进了嫁妆。',{tie:invited?9:5})
  ]]
}

// These come from the household as it stands on the birthday. A child
// can grow up, change households, marry and send greetings from a new home.
function familyGreeting(h,d,i){
  const years=Math.floor((d.turn-h.rows[i].joined)/36)
  const kin=d.children.map((k,j)=>({k,j})).filter(({k})=>k.guardian===i||k.mother===i)
  const from=kin[draw(h.seed^d.turn,h.rows[i].index)%Math.max(1,kin.length)]
  if(from){
    const {k,j}=from,name=namedChild(d,k),age=Math.floor((d.turn-k.born)/36)
    const home=d.weddings[j]
    if(home?.children.length){
      const baby=home.children.at(-1)
      const age=Math.floor((d.turn-baby.born)/36)
      if(age>=7)return baby.name+'也随'+name+'递了贺帖。那孩子临的是你的字，连落款的小花押也学了去。'
      if(age>=3)return name+'送来一盒小酥饼。'+baby.name+'在每块饼上都按了个小指印，说盖了印才算自己的贺礼。'
      return name+'家里送来一对布鞋，鞋样底下还多了个小脚印。信末写着「是'+baby.name+'踩上去的」。'
    }
    if(home)return name+[
      '送来一封家书，末尾并排两个名字，墨色一深一浅。',
      '家里送来一对茶盅。两人各挑了一只，拆开看，倒都挑了梅花。',
      '送来一卷画，两人一人画山一人画水，就等你替他们点一叶小舟。'
    ][Math.floor((d.turn-home.turn)/36)%3]
    if(age>=18)return name+[
      '早早递来贺帖。落款端正，只有小名还像初学写字时那样挤在一处。',
      '背着手进门，像小时候那样叫你猜手里藏了什么。还是一包松子糖。',
      '给你打了个新书匣。掀开盖子，头一本是你从前教孩子认字的旧书。'
    ][age%3]
    if(age>=9)return name+[
      '叫人送来一幅贺寿图。石榴树上偏偏多了只歪嘴的兔子。',
      '把一张描红铺在桌上。满纸的寿字，最端正那个旁边，悄悄画了个小圆圈。',
      '捧来一只新风筝，轴上细细缠着两色线。孩子要你有空陪着去放一回。'
    ][age%3]
    if(age>=3)return name+[
      '捏了一只面桃送来，叶尖上还留着两道指甲印。',
      '踮脚把一朵绢花别在你的袖口，说等明年长高了，再给你簪在头上。',
      '背了半首贺诗，忽然忘了下句，只好结结实实地行了个礼。'
    ][age%3]
    return age<2?'乳母抱着'+name+'来贺寿，才行了半个礼，孩子就伸手去抓盘里的红鸡蛋。':
      name+'捧着个空盘子走到你面前，嘴角还沾着半颗糖霜。'
  }
  const maid=d.staff.homes[i].crew[0]
  if(years>=20&&maid.bond>=60)return maid.name+[
    '把匣子里的旧花簪一件件擦净。你们争了好一会儿，也想不起哪一件戴得最早。',
    '躲在帘子后面换了一身旧衣裳，学起旧日的口吻来给你请安。没说两句，你们一齐笑出了声。',
    '把一块糖塞进你的袖口。她说，今天生辰，就许你像小时候那样偷偷吃一次。'
  ][years%3]
  if(years>=10&&years%5===0)return '旧衣箱底压着进宫那年的针线包。你拆开纸封，里面还有一根穿好了线的针。'
  return ''
}

function design(h,d,e){
  const {i}=e,self=i===h.me,rite=fixed(d,i),invited=!self&&(rite||e.invited)
  let [title,scene,options]=self?own(d,i):rite?royal(h,d,i):visit(h,d,i,invited)
  if(!self&&barred(d,i)){
    title=rite?'千秋宴':'闭门度岁'
    scene=rite?'千秋宴照常举行，但皇后没有露面，不能当面祝寿。':'她正在禁足，宫人不接收礼物和贺帖。'
    options=[]
  }else if(!self&&barred(d,h.me)){
    title=rite?title:'隔墙遥祝'
    scene=(rite?'宫中照例设宴。':'')+'你还在禁足，不能出门或送礼。'
    options=[]
  }
  if(self&&!barred(d,i))scene+=familyGreeting(h,d,i)
  const limit=self&&!barred(d,i)?seats(d.people[i]):0
  const pool=limit?friends(h,d,i):[]
  const selected=d.birthdays.invites.filter(j=>pool.includes(j)).slice(0,limit)
  const guests=pool.map(j=>({i:j,name:name(h,d,j),selected:selected.includes(j)}))
  return {title,scene,options,invited,fixed:rite,guests,limit}
}
export function birthdayCards(h,d){
  const b=d.birthdays
  if(!b||b.turn!==d.turn||b.closed||d.people[h.me].dead)return []
  return birthdayList(h,d).filter(a=>!a.wait).map(a=>{
    const e=b.events.find(x=>x.i===a.i),view=e.result?e:design(h,d,e)
    const choices=e.result?[]:view.options.map(({label,cost,hint},k)=>({
      n:(e.i+2)*10+k,label,cost,hint,block:cost>d.people[h.me].silver?'银两不足':''
    }))
    return {...a,title:view.title,scene:view.scene,fixed:view.fixed,invited:view.invited,
      guests:view.guests||[],limit:view.limit||0,result:e.result,choices}
  })
}

function befriend(d,i,j,n){
  const old=d.links[i][j],next=Math.min(100,old+n)
  d.links[i][j]=d.links[j][i]=next
  return next-old
}
function remember(d,e,line,kind){
  const text=(e.title+' · '+line).slice(0,600)
  d.birthdays.history.unshift({turn:d.turn,text})
  d.birthdays.history.splice(48)
  record(d,text,kind)
}
function applyWish(h,d,i,a,title){
  const p=d.people[i]
  if(!a)throw Error('本旬不便赴宴。')
  if(p.silver<a.cost)throw Error('银两不足。')
  p.silver-=a.cost
  const notes=[]
  function note(label,n){if(n)notes.push(label+(n>0?' +':' ')+n)}
  function give(obj,key,label,n,cap){
    const delta=Math.max(0,Math.min(n,cap-obj[key]))
    obj[key]+=delta
    note(label,delta)
  }
  note('银两',-a.cost)
  if(a.heart)note('皇帝好感',moveHeart(h,d,i,a.heart,'birthday'))
  if(a.elder)give(p,'elder','太后好感',a.elder,100-h.rows[i].initialRegard)
  if(a.energy)give(p,'energy','精力',a.energy,100)
  if(a.honor)note('威望',prestige(d,i,a.honor,title))
  if(a.bond&&d.staff.chosen){
    const maid=d.staff.homes[i].crew[0]
    give(maid,'bond',maid.name+'好感',a.bond,100)
  }

  return notes
}
// Every resident pays out of her own purse. Familiarity and kinship affect
// how much she is willing to spend. No private gift amounts go in public notes.
function guestGift(h,d,i,target,rite){
  const r=h.rows[i],p=d.people[i]
  const [title,,options]=rite?royal(h,d,target,i):visit(h,d,target,true,i)
  const roll=draw(h.seed^d.turn^Math.imul(target+3,911),r.index)%100
  const ties=target<0?55:Math.max(0,d.links[i][target])+(relation(d,i,target)?25:0)
  const willingness=ties+[0,9,6,5,13][r.nature]
  const k=willingness>60&&roll<willingness-35&&p.silver>=options[2].cost+8?2:
    (rite||ties>50)&&roll<willingness&&p.silver>=options[1].cost+4?1:0
  const gift=options[k]
  applyWish(h,d,i,gift,title)
  return gift
}
function respond(h,d,e,view,k){
  const i=h.me,j=e.i,p=d.people[i],a=view.options[k]
  const notes=applyWish(h,d,i,a,view.title)
  const note=(label,n)=>{if(n)notes.push(label+(n>0?' +':' ')+n)}
  let line=a.line
  if(i===j&&!barred(d,i)){
    if(p.affection>=300)line+=p.affection>=700?'御前送来一柄团扇，背面藏着一行小字：「明年还同你过。」':'陛下派人送来一双白玉筷，贺你生辰。'
    if(p.elder+h.rows[i].initialRegard>=60)line+='太后给你留了一盒寿糕，叮嘱趁热吃。'
  }
  if(a.tie){
    note('情谊',befriend(d,i,j,a.tie))
    if(view.invited)d.people[j].acquainted=true
  }
  if(a.party){
    const guests=view.guests.filter(x=>x.selected)
    if(guests.length){
      line+=guests.map(x=>h.rows[x.i].name).join('、')+'应邀而来。'
      const gift=guests[0].i
      line+=h.rows[gift].name+(relation(d,i,gift)==='sister'?'带来一匣家里常吃的糖糕。':'将亲手打的长命结系在你的腕上。')
      for(const x of guests){
        d.people[x.i].acquainted=true
        const present=guestGift(h,d,x.i,i,view.fixed)
        if(present.cost)line+=h.rows[x.i].name+({赠绣帕:'还送了一方绣帕。',送金簪:'又取出一支金簪。',赠并蒂花:'捧来一枝并蒂花。',献玉花瓶:'献上一只玉花瓶。',赠流苏:'送来一束流苏。',进走马灯:'还带了一盏走马灯。'}[present.label]||'另备了一份贺礼。')
        note(h.rows[x.i].name+'情谊',befriend(d,i,x.i,present.tie+(k===2?2:0)))
      }
    }
  }
  Object.assign(e,{title:view.title,scene:view.scene,invited:view.invited,fixed:view.fixed,
    result:line+(notes.length?'　'+notes.join('，'):'')})
  remember(d,e,(j>=0&&j!==i?h.rows[j].name+'生辰，':'')+a.label+'。'+e.result,view.fixed?4:1)
}
export function birthdayAct(h,d,action,n){
  const b=d.birthdays
  if(!b||b.closed||b.turn!==d.turn||d.people[h.me].dead||!Number.isSafeInteger(n)||n<0)
    throw Error('请重新打开生辰簿。')
  if(action==='birthdaySet'){
    if(!d.pickBirthday||n>=36||b.events.some(e=>e.i===h.me&&e.result))throw Error('生辰已录入宫册。')
    b.events=b.events.filter(e=>e.i!==h.me)
    b.invites=[]
    if(n===on(d.turn))b.events.push(event(h,d,h.me))
    delete d.pickBirthday
    return {message:'',paid:false}
  }
  const invite=action==='birthdayInvite',i=invite?h.me:Math.floor(n/10)-2
  const e=b.events.find(x=>x.i===i)
  if(!e||e.result||!present(h,d,i))throw Error('此事已经过去了。')
  const v=design(h,d,e)
  if(invite){
    if(!v.guests.some(x=>x.i===n))throw Error('眼下不便相邀。')
    const chosen=v.guests.filter(x=>x.selected).map(x=>x.i)
    if(!chosen.includes(n)&&chosen.length>=v.limit)throw Error('席位已满。')
    b.invites=chosen.includes(n)?chosen.filter(j=>j!==n):[...chosen,n]
  }else if(action==='birthdayRespond'){
    respond(h,d,e,v,n%10)
    if(i===h.me)delete d.pickBirthday
  }
  else throw Error('请重新选择。')
  return {message:'',paid:false}
}

// A skipped personal visit never consumes a gift, a point of action or silver.
// Rites proceed and the other households can still exchange congratulations.
export function birthdayEnd(h,d){
  birthdayMorning(h,d)
  const b=d.birthdays
  if(b.closed)return
  for(const e of b.events){
    const {i}=e
    if(!present(h,d,i))continue
    if(i===h.me)delete d.pickBirthday
    const rite=fixed(d,i),host=i>=0&&i!==h.me&&!barred(d,i)
    if(i<0){
      for(const r of h.rows)if(r.i!==h.me&&present(h,d,r.i)&&!barred(d,r.i))guestGift(h,d,r.i,i,true)
    }
    if(i===h.me&&rite&&!barred(d,i)){
      // The inner table was settled on confirmation. Other attendants only
      // make the formal court visit and cannot pay for the same gift twice.
      for(const r of h.rows){
        const j=r.i
        if(i===j||!present(h,d,j)||barred(d,j)||e.result&&b.invites.includes(j))continue
        const gift=guestGift(h,d,j,i,true)
        befriend(d,i,j,gift.tie)
      }
    }
    if(host){
      const p=d.people[i],r=h.rows[i],[title,,options]=own(d,i)
      const extra=draw(h.seed^d.turn,r.index+400)%100<[20,55,40,25,65][r.nature]
      const k=!(rite||e.hosted)?0:extra&&p.silver>=options[2].cost+8?2:p.silver>=options[1].cost?1:0
      applyWish(h,d,i,options[k],title)
      if(rite||e.hosted){
        const guests=rite?h.rows.map(r=>r.i):friends(h,d,i).slice(0,seats(p))
        for(const j of guests){
          if(j===i||j===h.me||!present(h,d,j)||barred(d,j))continue
          const gift=guestGift(h,d,j,i,rite)
          befriend(d,i,j,gift.tie+(k===2?2:0))
        }
      }
      if(rite)publicDeed(d,i,'凤仪宫设千秋宴，六宫往贺。')
    }
    if(e.result||d.people[h.me].dead)continue
    const self=i===h.me
    if(!self&&!rite&&!attention(d,e))continue
    if(self||rite){
      e.title=design(h,d,e).title
      remember(d,e,rite?(i===-2?'万寿节内宴散时，御前赐下寿糕。':i===-1?'太后看着众人吃完寿面，才肯散席。':
        '凤仪宫按惯例设宴，六宫恭贺中宫千秋。'):'这一岁生辰，你在自己宫里安静地过了。',rite?4:1)
    }else{
      e.title=h.rows[i].name+'生辰'
      remember(d,e,'你未及赴席，留下了她送来的请帖。',1)
    }
  }
  b.closed=true
}

export function restoreBirthdays(h,d,raw){
  if(raw.v<12){startBirthdays(h,d);return}
  const b=raw.birthdays,n=h.rows.length
  const invalid=()=>{throw Error('生辰簿记录不完整，无法读取。')}
  const short=x=>typeof x==='string'&&x.length<=600
  if(!b||!int(b.turn,0,d.turn)||!Array.isArray(b.history)||b.history.length>48||
    !Array.isArray(b.events)||b.events.length>n+2||typeof b.closed!=='boolean'||
    !Array.isArray(b.invites)||b.invites.length>5||new Set(b.invites).size!==b.invites.length||
    !b.invites.every(i=>int(i,0,n-1)&&i!==h.me))invalid()
  const history=b.history.map((a,k)=>{
    if(!a||!int(a.turn,0,b.turn)||!short(a.text)||k&&a.turn>b.history[k-1].turn)invalid()
    return {turn:a.turn,text:a.text}
  })
  if(b.turn<d.turn){startBirthdays(h,d);d.birthdays.history=history;return}
  const seen=new Set()
  const events=b.events.map(e=>{
    if(!e||!int(e.i,-2,n-1)||birthdayOf(h,d,e.i)!==on(b.turn)||seen.has(e.i)||
      typeof e.hosted!=='boolean'||typeof e.invited!=='boolean'||!short(e.result))invalid()
    seen.add(e.i)
    const {i,hosted,invited,result,title,scene,fixed}=e
    if(!result)return {i,hosted,invited,result}
    if(!short(title)||!short(scene)||typeof fixed!=='boolean')invalid()
    return {i,hosted,invited,result,title,scene,fixed}
  })
  if(birthdayList(h,d).some(a=>!a.wait&&!seen.has(a.i))||b.invites.length&&!seen.has(h.me))invalid()
  d.birthdays={turn:b.turn,invites:b.invites.slice(),events,history,closed:b.closed}
}
