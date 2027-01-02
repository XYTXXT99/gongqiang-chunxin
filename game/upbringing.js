import {fineOf} from './traits.js?v=3100'

export const statNames=['体魄','容貌','才学','武艺','风仪','心智']
export const natures=['沉静','伶俐','果敢','温厚','活泼']
export const subjects=['均衡','强身','经史','骑射','礼乐']
const features=['杏眼圆颊','眉目清长','浓眉英气','眉弯含笑']
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const vector=(xs,n,max)=>Array.isArray(xs)&&xs.length===n&&xs.every(x=>int(x,0,max))
const skillFor=[5,0,2,3,4]
const bent=[4,2,3,5,0] // 性情 → 日常自发练习的本领
const disposition=[4,0,3,1,2,0] // 皇帝性情 → 孩子较易承袭的脾性
const teaching=[3,4,1,2,0] // 教养方向 → 易养成的脾性

// Birth, ordinary development and individual interactions have separate streams.
// Neither reloading a pre-nursery save nor looking at another child rerolls them.
function stream(seed,turn,salt){
  let state=seed^Math.imul(turn+1,0x9e3779b1)^Math.imul(salt+1,0x85ebca6b)
  return ()=>{
    state=(state+0x6D2B79F5)|0
    let n=Math.imul(state^(state>>>15),1|state)
    n^=n+Math.imul(n^(n>>>7),61|n)
    return ((n^(n>>>14))>>>0)/4294967296
  }
}
const pick=(random,xs)=>xs[Math.floor(random()*xs.length)]
const familySeed=(h,k)=>(h.seed^Math.imul(k.born+1,0x9e3779b1)^Math.imul(k.mother+1,0x27d4eb2d)^Math.imul(k.birthOrder??0,0x85ebca6b))>>>0
function familyFace(h,k){
  const r=h.rows[k.mother]
  const maternal=((r.entry.face||r.p.face)-1)%4,paternal=(h.world.emperor.face-1)%4
  // Preserve the original face of singletons and the first child of a
  // multiple birth. The next siblings have distinct face slots and seeds.
  const used=new Set()
  let face
  for(let order=0;order<=(k.birthOrder??0);order++){
    const rand=stream(familySeed(h,{...k,birthOrder:order}),0,1),side=rand()
    face=side<.41?maternal:side<.82?paternal:Math.floor(rand()*4)
    while(used.has(face))face=(face+1)%4
    used.add(face)
  }
  return {face,maternal,paternal}
}
export function likeness(h,k){
  const {maternal,paternal}=familyFace(h,k)
  const side=k.face===maternal?k.face===paternal?'兼有双亲神韵':'神似生母':
    k.face===paternal?'神似父皇':'自有一番模样'
  return features[k.face]+'，'+side
}

// A parent's original attributes include traits, but no later injuries,
// lessons, rank changes or change of guardian. The emperor has a constitution,
// a disposition and a fixed set of aptitudes shared by all his children.
export function inherited(h,k){
  const seed=familySeed(h,k),rand=stream(seed,0,2)
  const mom=h.rows[k.mother],v=fineOf(mom.p),dad=h.world.emperor
  const sire=stream(h.seed,dad.face,3),king=h.emperorId
  const father=[dad.stats[0]*100+sire()*80,...Array.from({length:5},()=>350+sire()*300)]
  father[[1,5,0,2,3,4][king]]+=115
  const mother=[v[0],v[1],v[8]*.7+v[4]*.3,v[0]*.6+v[7]*.4,
    v[2]*.5+v[3]*.25+v[6]*.25,v[4]*.7+v[8]*.3]
  const gifts=mother.map((s,j)=>{
    const share=.28+rand()*.44
    return clamp(s*share+father[j]*(1-share)+(rand()-.5)*235,50,950)
  })
  const stats=gifts.map((value,j)=>Math.round([70,55,0,0,28,36][j]+value*[.48,.76,.15,.14,.24,.23][j]))
  const nature=pick(rand,[mom.nature,mom.nature,disposition[king],disposition[king],Math.floor(rand()*5)])
  const temper=natures.map(()=>24+Math.floor(rand()*15))
  temper[mom.nature]+=11
  temper[disposition[king]]+=11
  temper[nature]+=43
  const talents=[1,2,3,4].map(n=>({n,score:gifts[skillFor[n]]+rand()*420}))
  const interest=talents.sort((a,b)=>b.score-a.score)[0].n
  const {face,paternal}=familyFace(h,k)
  const favor=56+Math.floor(rand()*49)+h.world.king.style[nature]*8+(face===paternal?13:0)
  const bonds=h.rows.map(r=>r.i===k.mother?32:0)
  return {guardian:k.mother,seed,face,stats,nature,focus:0,favor,mood:64+Math.floor(rand()*18),bonds,interest,temper}
}

export function restoreGrowth(h,k,turn){
  const {guardian,seed,face,stats,nature,focus,favor,mood,bonds,interest,temper}=k
  if(!int(k.mother,0,h.rows.length-1)||!int(k.born,0,turn)||!int(guardian,-1,h.rows.length-1)||
    seed!==familySeed(h,k)||face!==familyFace(h,k).face||!vector(stats,6,999)||!int(nature,0,4)||
    !int(focus,0,4)||!int(favor,-100,1000)||!int(mood,0,100)||!vector(bonds,h.rows.length,100)||
    !int(interest,1,4)||!vector(temper,5,200))throw Error('皇嗣成长记录不完整，无法读取。')
  return {guardian,seed,face,stats:stats.slice(),nature,focus,favor,mood,bonds:bonds.slice(),interest,temper:temper.slice()}
}

const ageGroup=months=>months<12?0:months<36?1:months<84?2:months<168?3:4
const trainingAge=(d,k)=>Math.floor((d.turn-k.born)/3)
function teacher(h,d,i){
  const r=h.rows[i]
  if(!r||d.people[i].dead)return [435,440,460,420,460,440]
  const v=fineOf(r.p,d.people[i].gains)
  return [v[0],v[2],v[8],(v[0]+v[7])/2,(v[2]+v[6]+v[9])/3+r.e.etiquette*40,v[4]+r.e.response*40]
}
function gain(k,j,amount,rand,months){
  const old=k.stats[j]
  // Study and riding normally start as play. Their ceiling rises with age.
  const top=Math.min(999,[580,825,175,175,300,325][j]+months*[3,2,5,5,4,4][j])
  const pace=old<700 ? 1 : old<850 ? .6 : .25
  const extra=Math.max(0,Math.min(top-old,Math.floor(amount*pace+rand())))
  k.stats[j]+=extra
  return extra
}
export function shapeNature(k,t,n){
  k.temper[t]=clamp(k.temper[t]+n,0,200)
}
function shift(k){
  // A transient mood or one lesson cannot immediately undo years of habit.
  const next=k.temper.indexOf(Math.max(...k.temper))
  if(k.temper[next]<k.temper[k.nature]+12)return ''
  k.nature=next
  return ['近来越发沉静，能在窗边一坐好一会儿。','近来越发伶俐，听见前半句就能接下后半句。',
    '近来越发果敢，别人还在犹豫，自己已站了出来。','近来越发温厚，连挨了责的小太监也记得安慰。',
    '近来越发活泼，隔着院门就听见笑声。'][next]
}

const interests=['','在院里玩得脸颊通红','请先生多留一册书','缠着师傅再走一圈马','把新学的曲子悄悄哼给窗外的鸟听']
const setbacks=['夜里睡得不安稳，第二天直到日上三竿才肯起。','天公不作美，盼了几日的游园又没能成行。','与同窗闹了别扭，下学时独自走在后头。']
export function growMonth(h,d,k){
  const months=trainingAge(d,k)
  if(months<1||months>216||(d.turn-k.born)%3)return ''
  const rand=stream(k.seed,d.turn,4),i=k.guardian,adult=h.rows[i]
  const home=adult&&!d.people[i].dead
  const v=teacher(h,d,i),affinity=k.bonds[i]??0
  const match=k.focus===k.interest
  const comfortable=k.focus===0||match
  // Ordinary care is automatic. Parents can improve it with their own time,
  // but children without manual lessons can also excel at a favourite subject.
  const target=54+(comfortable?8:-6)+affinity*.18+(home?adult.e.attendantLoyalty:0)
  const accident=rand()<.032
  const lucky=!accident&&rand()<.04
  k.mood=clamp(Math.round(k.mood+(target-k.mood)*.14+rand()*8-4+(accident?-13:lucky?10:0)),0,100)
  if(home&&rand()<.17)k.bonds[i]=Math.min(100,affinity+1)
  const ease=.78+k.mood*.0025+k.stats[0]/6600
  const support=home?clamp(adult.e.practiceRate,.8,1.2):1
  const rates=[1.08,.39,1.88,1.79,1.59,1.60]
  for(let j=0;j<6;j++){
    const school=j===2||j===3
    const age=school?(months<36?.47:months<72?.86:1.17):1
    const interest=j===skillFor[k.interest] ? .43 : 0
    const habit=j===bent[k.nature] ? .16 : 0
    const focus=k.focus===0?.14:j===skillFor[k.focus]?1.22:0
    const lead=clamp(1+(v[j]-460)/1950,.79,1.25)
    const study=school||j===4?support:1
    const basic=rates[j]*(j===1?.84+k.stats[0]/3000:ease)
    gain(k,j,(basic+interest+habit+focus)*age*study*lead,rand,months)
  }
  // Slight drift toward the people and routines the child actually lives with.
  k.temper=k.temper.map(t=>t-(rand()<t/55?1:0))
  if(home&&rand()<.63)shapeNature(k,adult.nature,1)
  if(rand()<(k.focus ? .68 : .25))shapeNature(k,teaching[k.focus],1)
  if(rand()<.36)shapeNature(k,teaching[k.interest],1)
  if(lucky)gain(k,skillFor[k.interest],7,rand,months)
  const lines=[]
  const habit=months>=48&&months%6===0?shift(k):''
  if(habit)lines.push(habit)
  else if(accident)lines.push(setbacks[months<24?0:months<84?1:2]+' 心绪欠佳。')
  else if(lucky&&months>=84)lines.push(interests[k.interest]+'。'+statNames[skillFor[k.interest]]+'有所长进。')
  if(rand()<.18&&Math.floor(k.lastCourt/3)!==Math.floor(d.turn/3)){
    if(Number.isInteger(k.lastCourt))k.lastCourt=d.turn
    lines.push(audience(h,d,k,rand,true))
  }
  return lines.join(' ')
}

const company=[
  ['你轻轻摇着拨浪鼓，等那双小手来抓。','你把孩子抱到帘边，看斑驳的树影在墙上游。','你抱着孩子，轻声哼起了故乡的小调。'],
  ['你在廊下张开双手，等孩子一步一步走过来。','你捏了只面兔子，孩子偏要再捏一条尾巴。','你把三只布老虎藏起来，一同在被褥里翻找。'],
  ['你俩把花瓣盛在掌心，约好数到三再一齐吹散。','你替孩子举着风筝，沿着长廊小跑了两回。','你俩在廊柱上量身高，鞋底下藏的石子也叫你发现了。'],
  ['你把针线搁在一边，陪孩子用落叶粘了一幅小景。','你俩躲在廊下猜灯谜，猜错的人剥栗子。','你带着孩子扎纸鸢，一人画了半边翅膀。'],
  ['你把从前的旧信取出来，一同认纸上那些已经淡了的字。','你们避开随从沿着宫墙散步，谈起将来想过什么样的日子。','你们同坐屋檐下，耐心地将旧琴上的弦一根根换妥。']
]
const closeness=[
  ['听到你出声，孩子便转过脸来。','孩子认得你的声音，手指轻轻勾住了你的衣袖。'],
  ['起初还躲在乳母身后，过了会儿就拉住了你的衣摆。','临走了还伸着手，说再抱一下。'],
  ['临别时，孩子停下脚步，朝你挥了挥手。','「下次还只咱们两个，好不好？」'],
  ['临走前，孩子总算肯说几件学里的趣事。','「今天这事，咱们谁也不说出去。」'],
  ['起初只说功课，后来竟也谈了两句心事。','「有些话，我只能跟您说。」']
]
const lessons=[
  ['你扶着孩子的小手，去碰屋檐下的彩绦。','你在孩子耳边念起短短的童谣。','你让布马在指间打着转，引着孩子的目光。','你拨了两根琴弦，等孩子循声回头。'],
  ['你牵着孩子走过石板上的格子。','你翻开画册，一样一样讲给孩子听。','你把布马藏在身后，教孩子分左右。','你与孩子一下一下拍起了手。'],
  ['你俩沿着树影，一步一个脚印地往前跳。','你用指尖蘸了水，在案上教孩子写自己的乳名。','你让孩子在木马上坐直了背。','你教孩子听鼓点，把一支花传来传去。'],
  ['你在园子里排下竹竿，教孩子轻巧地绕过去。','你读了一段旧史，留了结尾让孩子猜。','你请师傅牵来一匹矮马，在一旁看孩子试着收缰。','你在帘子后面拨弦，叫孩子辨认错了哪一个音。'],
  ['你陪孩子沿西山石阶缓缓而上，说起调息的讲究。','你们展开旧地图，试着替遭了水灾的州县另寻运粮的路。','你陪孩子去校场，请师傅指点了几回迎风放箭的姿势。','你取出旧日的宴仪簿，同孩子商量如何安排远客的座次。']
]
const otherLessons=[
  ['你托住孩子的脚丫，等那两条小腿使力蹬一蹬。','你翻开一册花鸟图，指着纸上的鸟儿念它们的名字。','你把布球从榻的这头滚到那头，逗孩子伸手。','你用指尖在鼓面叩出两声轻响。'],
  ['你扶着孩子跨过地上摆的几条绸带。','你挑了一则小兔子的故事，学着兔子说起话来。','你牵着布马，教孩子听到铜铃响就停步。','你同孩子面对面坐着，互相拱手作揖。'],
  ['你折了根柳枝横在身前，让孩子弯着腰钻过去。','你捡来几片落叶，在地上拼了一个「人」字。','你拿来一只竹篮，教孩子瞄准了再投布球。','你在案上摆起小木碗，教孩子学着奉茶。'],
  ['你找来一根长绳，教孩子跟着节拍起跳。','你把一首诗拆成了字牌，叫孩子排出原句。','你同孩子一道，把三支短矢投进几步外的铜壶。','你给了上半句曲调，要孩子试着接下去。'],
  ['你请来武师，与孩子一道练了一套舒展筋骨的拳法。','你一人扮作两位争执不下的旧臣，请孩子来断个是非。','你请师傅在校场挂起两面彩旗，教孩子骑马绕行。','你们照着一册残谱，试着补上失传的一段。']
]
const replies=[
  ['孩子听得安静，手指却一直随着你动。','你停下时，孩子眨了眨眼。','孩子打了个呵欠。你把声音放轻了。'],
  ['孩子咿呀几声，还想再来一回。','孩子学着你的样子比划。','孩子揉着眼睛，没一会儿就困了。'],
  ['「再来一遍，这回我自己来！」','孩子看了看你，点点头。','孩子一会儿摸摸袖子，一会儿又去数地上的砖。'],
  ['刚才还有些生疏，末了竟自己琢磨出个新法子。','孩子有样学样，没教你多费口舌。','只练了片刻，孩子的心思便飘到窗外去了。'],
  ['孩子换了个角度来问，倒把你问住了。','一处小小的疏漏，孩子自己察了出来。','孩子虽一一应了，眉间却有些倦意。']
]
// A question that suits a scholar may not suit a keen rider. The favourite
// subject and the language of praise both vary with the reigning emperor.
const exams=[
  ['皇帝叫人取来一串彩穗，俯身逗孩子。','皇帝放轻了脚步，到摇篮边看了一会儿。'],
  ['皇帝蹲下身，将自己的玉佩递给孩子看。','皇帝伸出两根手指，孩子也学着比了个数。'],
  ['皇帝取出一只九连环，问孩子见过没有。','皇帝让孩子挑一幅画，讲讲画里的人在做什么。'],
  ['皇帝问起学里的趣事。','皇帝摆下半局残棋，叫孩子看看下一步该怎么走。','皇帝见孩子额角有汗，笑问今天跑了几圈。','皇帝听孩子背了一篇新学的文章。','皇帝叫孩子在校场试了回投壶。','皇帝看孩子按顺序向诸位长辈行礼。'],
  ['皇帝与孩子谈起昨日宫宴，问起几桩得体的应答。','皇帝出了道难题，让孩子独自想个法子。','皇帝问孩子有没有用心学着照料自己的起居。','皇帝让孩子替案上那幅画题几句诗。','皇帝叫孩子指点舆图，布一阵骑兵。','皇帝翻开礼册，问孩子大典上几处旧规矩。']
]
const otherExams=[
  ['皇帝拿出只上了锁的匣子，问孩子猜不猜得出里面的物件。','皇帝摊开宫城图，问哪条路去御花园最快。','皇帝让内侍取来毽子，坐在屋檐下看孩子踢。','皇帝指着题在扇面上的一句诗，问孩子下一句是什么。','皇帝领孩子看新来的小马，叫孩子挑一匹试骑。','皇帝要孩子把刚学过的奉茶礼演一遍。'],
  ['皇帝笑问，若把上元夜的灯会交给孩子，预备怎样办。','皇帝把一摞账册摆在案上，让孩子瞧瞧哪两笔对不上。','皇帝带着孩子登上高台，回身看了看孩子的气色。','皇帝让人取来两篇游记，让孩子挑出最喜欢的一句。','皇帝亲临校场，看孩子连发三矢。','皇帝指着礼单，问孩子该怎样答谢远道而来的宾客。']
]
const judgment=[
  ['又是这一套，没点新鲜的么？','还行，朕听明白了。','哈哈，有趣！这份机灵劲儿，倒像朕。'],
  ['再想想。','嗯。','不错。下回还来。'],
  ['今天可是累了？先回去歇歇吧。','慢慢来，不必着急。','这样便很好，往后也记得体谅别人。'],
  ['只学了个样子。','有几分意思。','这一句，愈品愈有滋味。'],
  ['心里没底，手上就容易乱。','还算稳当。','好！拿得定主意，才有这份胆气。'],
  ['还须用心。','今日的礼数齐全了。','进退得宜，朕心甚慰。']
]
function audience(h,d,k,rand,invited){
  const months=trainingAge(d,k),stage=ageGroup(months),id=h.emperorId
  const primary=[4,5,0,2,3,4][id]
  const merit=stage<2?k.stats[0]:k.stats[primary]*.64+k.stats[5]*.24+k.stats[1]*.12
  const expected=stage<2?340:[335,470,135,135,180,180][primary]+months*(primary===0?1.1:1.95)
  const match=h.world.king.style[k.nature]
  const score=clamp((merit-expected)/260,-1.25,1.25)+(k.mood-65)/58+match*.19+rand()*2-1
  const grade=score>.62?2:score<-.5?0:1
  const old=k.favor
  const reward=stage<2?[2,6,11][grade]:[-5,6,16][grade]
  const extra=old>=800 ? .42 : old>=600 ? .67 : 1
  k.favor=clamp(old+Math.round(reward>0?reward*extra:reward),-100,1000)
  k.mood=clamp(k.mood+(stage<2?3:[-5,2,6][grade]),0,100)
  const start=invited?(stage<2?'圣驾来探。':'御前传召。'):''
  const scene=stage<3?pick(rand,exams[stage]):pick(rand,[exams[stage][id],otherExams[stage-3][id]])
  const end=old>=650?'他又单独留了一会儿，才让人送回去。':
    old>=300?'临走还吩咐内侍送来一匣点心。':''
  let result
  if(stage<2)result=['皇帝替孩子拢了拢衣角。','皇帝伸手摸了摸孩子的脸。','孩子一笑，皇帝竟也跟着笑个不停。'][grade]
  else if(stage===2)result=['孩子一时答不上来，皇帝便把东西收了。','皇帝耐心听完，叫人拿了果子来。','皇帝听得入了神，竟忘了时辰。'][grade]
  else result='「'+judgment[id][grade]+'」'
  const response=k.favor>old?'父皇愈发喜欢。':k.favor<old?'父皇略有失望。':''
  return start+scene+result+(grade===2&&stage>=3?end:'')+response
}

export function interact(h,d,k,i,n){
  if(!int(i,0,h.rows.length-1)||!int(n,0,2))throw Error('请重新选择。')
  const months=trainingAge(d,k),stage=ageGroup(months)
  const rand=stream(k.seed,d.turn,10+i*3+n)
  if(n===2)return audience(h,d,k,rand,false)
  const closenessBefore=k.bonds[i]
  if(n===0){
    const story=pick(rand,company[stage])+closeness[stage][closenessBefore>=62?1:0]
    k.bonds[i]=Math.min(100,closenessBefore+6+Math.floor(rand()*4))
    k.mood=Math.min(100,k.mood+12+Math.floor(rand()*7))
    shapeNature(k,h.rows[i].nature,3)
    return story
  }
  const subject=k.focus||pick(rand,[1,2,3,4,k.interest])
  const skill=skillFor[subject],parent=teacher(h,d,i)
  const keen=subject===k.interest,restless=k.mood<37||(!keen&&k.focus!==0&&rand()<.19)
  const affinity=closenessBefore*.012+h.rows[i].e.response*.38
  const amount=(3.5+parent[skill]/200+affinity+(keen?2:0))*(restless?.49:1)
  const add=gain(k,skill,amount,rand,months)
  k.bonds[i]=clamp(closenessBefore+(restless?-1:keen?4:2),0,100)
  k.mood=clamp(k.mood+(restless?-7:keen?4:-3),0,100)
  shapeNature(k,teaching[subject],2)
  const note=add?'　'+statNames[skill]+' +'+add:'　这门功课现在已学得很熟。'
  return pick(rand,[lessons,otherLessons])[stage][subject-1]+replies[stage][restless?2:keen?0:1]+note
}

// A pair sharing a home can teach each other a favourite pastime. This uses
// the same age limits as ordinary study and never consumes the mother's action.
export function siblingVisit(d,group){
  const rand=stream(group[0].seed,d.turn,23)
  if(rand()>.52)return null
  const a=pick(rand,group),b=pick(rand,group.filter(k=>k!==a))
  const teacher=a.born<b.born?a:b,learner=teacher===a?b:a
  const pair=[teacher,learner],subject=teacher.interest
  const together=subject===learner.interest
  const activity=['','沿着花径数着步子赛跑','躲在书架后，拿画册编故事','用小竹圈套起了木马','拿竹筷敲出一支新曲'][subject]
  const eager=learner.nature===4||learner.nature===2
  const answer=together?'两个人越玩越投契，连掌灯都没有发觉。':
    eager?'才学了一遍，年幼的那个便喊着要自己来。':'起初还有些拘束，到晚间却问起明天还玩不玩。'
  for(const k of pair){
    gain(k,skillFor[subject],together?4:2,rand,trainingAge(d,k))
    k.mood=Math.min(100,k.mood+(together?7:4))
  }
  shapeNature(learner,teacher.nature,2)
  return {pair,text:teacher.name+'领着'+learner.name+activity+'。'+answer}
}
