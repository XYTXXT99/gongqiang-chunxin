import {ranks} from './selection.js?v=1600'
import {response} from './exchanges.js?v=1600'
import {QUEEN,prestige} from './rank.js?v=1600'
import {moveHeart} from './heart.js?v=1600'
import {cold} from './retinue.js?v=1600'
import {record,publicDeed} from './records.js?v=1600'
import {relation} from './kin.js?v=1600'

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
  if(i===-2)return 10 // 四月中旬，沿用万寿节当日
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
  const hosted=i>=0&&!self&&!barred(d,i)&&(circle.length>0||
    draw(h.seed^d.turn,h.rows[i].index)%100<[20,50,80,100][tier(p)])
  return {i,hosted,invited:circle.includes(h.me),result:''}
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
function royal(h,d,i){
  if(i===-2){
    const p=d.people[h.me],k=h.world.king.style
    if(alternate(d))return ['万寿节 · 内宴','礼官呈上一卷万寿长图，末尾还空着寸许。陛下把笔递给你。「这一处总该添些东西。」',[
      option('添一叶舟',0,'点染江景','你添了只乌篷船。陛下看了许久，提笔在船头添了一顶斗笠。',{heart:4+k[1]}),
      option('嵌金箔作月',4,'作一轮明月',p.affection>=500?'他叫你陪他看了一回月升，才肯让人把画挂起来。':
        '画幅一动，江上便起金波。他叫近侍将灯挑得更亮些。',{heart:7+k[4]}),
      option('献一方闲印',12,'以印收尾','他翻过印底，念了一遍「此日得闲」，亲手蘸了印泥。',{heart:8+2*k[0],honor:1})
    ]]
    return ['万寿节 · 内宴','畅音台歇了锣鼓，陛下移驾内殿，命人把贺表先收一收。「你呢，可也备了篇长文？」',[
      option('只说一句',0,'当面贺寿','你答「愿陛下今夜好眠」。他揉了揉眼角，「这一句倒合适。」',{heart:4+k[0]}),
      option('进松子糖',4,'请他尝一颗糖',p.affection>=500?'他剥了糖纸，趁旁人低头把第一颗递到你唇边。「就知道你也馋。」':
        '他含了糖，终于肯让那一摞贺表在案上多搁一会儿。',{heart:7+k[3]}),
      option('赠山河图',12,'以丹青贺万寿',k[4]>0?'他在图上点出一处渡口。「这一带朕去过，水涨起来，船能泊到人家门口。」':
        '陛下细看了落款，吩咐内侍将画卷妥善收好。',{heart:8+2*k[4],honor:1})
    ]]
  }
  if(i===-1){
    const frugal=h.world.mother.name==='尚俭'
    if(alternate(d))return ['圣寿宴','席间送来一只竹编的小戏台。太后捏着个白头老生，笑道：「小时候家里唱的那出，总也想不起名字。」',[
      option('问起旧事',0,'陪太后说话','太后越说越有兴致，连当年看戏时嗑的什么瓜子都想起来了。',{elder:2}),
      option('添一对彩偶',4,'演一出麻姑献寿','彩偶提着小小一篮桃子。太后摘下一枚揣进袖里，「给我留个念想。」',{elder:3}),
      option('请故园伶人',12,'请一位老师傅清唱',frugal?'太后叫人赏了茶，叮嘱你来年不必破费。':
        '唱到第三句，太后轻轻接上了下半阕。曲终，她终于想起了戏名。',{elder:frugal?1:4,honor:frugal?0:1})
    ]]
    return ['圣寿宴','太后把头一盏茶搁下，招手叫小辈近前说话。「人到了就好，何苦都捧着匣子？」',[
      option('问安奉茶',0,'侍奉太后','你换上温茶。太后捧着杯子，叫你等她喝完再回席。',{elder:2}),
      option('送针线囊',4,'亲手缝的小物','针线囊翻过来有朵小小的萱草。太后摸了摸针脚，「这是谁教你的？」',{elder:frugal?5:3}),
      option('献沉香杖',12,'沉香贵重，太后未必喜欢',frugal?'太后摆手叫你收好。「下回陪哀家走一圈，比这个强。」':
        '太后扶着新杖走了几步，「明早来，陪哀家去看看池里的鱼。」',{elder:frugal?0:4,honor:frugal?0:1})
    ]]
  }
  if(alternate(d))return ['千秋宴','皇后命人把去年的贺帖取出来。众人这才看清，一张张旧帖都裁作了灯上的花样。',[
    option('题一字',0,'在灯下题寿','你写的寿字被裁成一尾红鱼，悬在灯穗底下游来游去。',{tie:2,honor:1}),
    option('赠流苏',5,'为宫灯添彩','皇后取下旧穗，亲自换上你送的这一束。',{tie:5}),
    option('进走马灯',12,'以灯贺寿','灯影一圈圈转，皇后叫你停住，指着灯上一扇小窗说：「像极了我从前的闺房。」',{tie:7,honor:1})
  ]]
  return ['千秋宴','凤仪宫设宴，皇后席前摆着两只银瓶，一只插了花，一只还空着。',[
    option('奉觞祝寿',0,'随众行礼','你举杯道贺。皇后赐下一朵绢花，恰与瓶中那枝同色。',{tie:2,honor:1}),
    option('赠并蒂花',5,'为中宫添花','皇后命人把并蒂花插进那只空瓶。「好，就叫它们作个伴。」',{tie:5}),
    option('献玉花瓶',12,'为凤仪宫添陈设','皇后笑问：「两只还嫌少么？」散席时，却让人把它摆到了自己常坐的窗下。',{tie:7,honor:1})
  ]]
}
function own(d,i){
  const t=tier(d.people[i])
  if(barred(d,i))return [t===3?'千秋宴':cold(d,i)?'长门夜灯':'帘内生辰',
    (t===3?'千秋宴由宫人照例代办。':'')+'宫门紧闭，案头却多了一盏小灯，灯座下压着一张手写的寿帖。',[
      option('对灯许愿',0,'静养片刻','灯芯结了花。你又添了一勺油，让它多亮一会儿。',{energy:12}),
      option('分一碗面',0,'同贴身宫女过生辰','一碗面用两双筷子挑开，荷包蛋到了你碗里。',{bond:5})
    ]]
  if(t===3)return ['千秋宴','六宫齐来称贺。礼官报完最后一份贺礼，宫人捧着凤印，等你定下席间的赏赐。',[
    option('赐席分桃',0,'按例赐宴，另请亲友入内席','你亲手分了第一盘寿桃。几位新入宫的妃嫔这才敢动筷子。',{party:true,honor:3}),
    option('赏宫人',8,'宴后犒劳宫人','散席时，连守夜的小宫人也分到了一包赏银。长廊里一路都是笑声。',{party:true,bond:6,honor:3}),
    option('添慈席',16,'宴外另备一席孝敬太后','太后见到旧日爱吃的几样点心，笑道：「谁过寿，你倒弄反了。」',{party:true,elder:4,honor:4})
  ]]
  const title=['一碗长寿面','小阁分茶','满庭灯火'][t]
  const scene=['小厨房将面揉好了，来问你要不要多添两副碗筷。','宫人翻出一套薄胎茶盏，数来数去，刚够摆一桌。',
    '内府送来一架百寿灯。厅上已搭好了彩棚，只等你一句话便开席。'][t]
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
function visit(h,d,i,invited){
  const t=tier(d.people[i]),kin=relation(d,h.me,i),link=d.links[h.me][i]
  const title=['寿面添碗','香闺小宴','华堂寿席'][t]
  const invite=['她托人来问你吃不吃葱花，说留了碗寿面。','她递来一封花笺，末尾单写着「来时不必更衣」。',
    '送请帖的人特意多说了一句，花厅上首给你留了位置。'][t]
  const greeting=['小厨房往她住处送了寿面。宫人问你可有东西要一同捎去。','她宫里有人来讨花笺，说要裁成寿签。你的案上还有几张，正好写贺词。',
    '内府往她宫里送去一架百寿灯。贺礼在门口排起了长队。'][t]
  const token=invited?'她展开绣帕，轻声道：「'+response(h.rows[i].nature,link,'gift')+'」':'晚间有人送来一包花茶，说是她的回礼。'
  const warm=kin==='sister'?'她挪开旁人的凳子，靠着你说起家里给你们做寿的旧事。':
    link>=60?'她迎到门外来，握着你的手不肯放。「你来，我这生辰才算过了。」':'她把最爱的一样点心分了一半给你。'
  return [invited?title:'遥寄寿帖',invited?invite:greeting,[
    option(invited?'赴席贺寿':'递张寿帖',0,invited?'亲自登门':'托人致意',invited?warm:'红笺送到了，她叫人回了一声多谢。',{tie:invited?4:1}),
    option('赠绣帕',4,invited?'携礼赴席':'托人转赠',link<0?'她收下帕子，只照礼回了张短帖。':token,{tie:invited?7:3}),
    option('送金簪',10,invited?'携礼赴席':'托人转赠',invited?'她把金簪递回你手里，请你替她簪上。':
      '宫人回来说，她让人把簪子单独收进了妆奁。',{tie:invited?9:5})
  ]]
}

function design(h,d,e){
  const {i}=e,self=i===h.me,rite=fixed(d,i),invited=!self&&(rite||e.invited)
  let [title,scene,options]=self?own(d,i):rite?royal(h,d,i):visit(h,d,i,invited)
  if(!self&&barred(d,i)){
    title=rite?'千秋宴':'闭门度岁'
    scene=rite?'千秋宴仍照例开席，皇后未露面，不便当面贺寿。':'她闭门禁足，宫人不收礼帖。'
    options=[]
  }else if(!self&&barred(d,h.me)){
    title=rite?title:'隔墙遥祝'
    scene=(rite?'宫中照例设宴。':'')+'你尚在禁足，不能出门或传递礼物。'
    options=[]
  }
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
function respond(h,d,e,view,k){
  const i=h.me,j=e.i,p=d.people[i],a=view.options[k]
  if(!a)throw Error('本旬不便赴宴。')
  if(p.silver<a.cost)throw Error('银两不足。')
  p.silver-=a.cost
  let line=a.line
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
  if(a.honor)note('威望',prestige(d,i,a.honor,view.title))
  if(a.bond&&d.staff.chosen){
    const maid=d.staff.homes[i].crew[0]
    give(maid,'bond',maid.name+'好感',a.bond,100)
  }
  if(i===j&&!barred(d,i)){
    if(p.affection>=300)line+=p.affection>=700?'御前送来一柄团扇，背面藏着一行小字：「来年还同你过。」':'陛下遣人送来一双白玉筷，贺你生辰。'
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
        note(h.rows[x.i].name+'情谊',befriend(d,i,x.i,k===2?6:4))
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
    const rite=fixed(d,i),host=i>=0&&i!==h.me&&!barred(d,i)
    if(host&&(rite||e.hosted)){
      for(const j of friends(h,d,i).slice(0,seats(d.people[i])))if(j!==h.me)befriend(d,i,j,2)
      if(rite)publicDeed(d,i,'凤仪宫设千秋宴，六宫往贺。')
    }
    if(e.result||d.people[h.me].dead)continue
    const self=i===h.me
    if(!self&&!rite&&!attention(d,e))continue
    if(self||rite){
      e.title=design(h,d,e).title
      remember(d,e,rite?(i===-2?'万寿节内宴散时，御前赐下寿糕。':i===-1?'太后看着众人吃完寿面，才肯散席。':
        '凤仪宫照例设宴，六宫恭贺中宫千秋。'):'这一岁生辰，你在自己宫里安静地过了。',rite?4:1)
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
