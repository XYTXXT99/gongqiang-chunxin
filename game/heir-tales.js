// Months are three xun. Keep these slots in age order for saved decisions.
export const milestones=[3,36,108,216,324,432,540,648]
const attributes=['体魄','容貌','才学','武艺','风仪','心智']
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
// The same moment must survive saving, going home, and opening the book again.
function draw(k,stage,key=0){
  let x=k.seed^Math.imul(stage+13,0x9e3779b1)^Math.imul(key+7,0x85ebca6b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
const scene=(title,text,...choices)=>({title,text,choices})
const choice=(label,reply,stat,gain,style,bond=2,mood=3,court=false)=>
  ({label,reply,stat,gain,style,bond,mood,court})
const objects=['一只绣球','一卷小书','一匹木马','一面小鼓']
const firstToy=k=>Math.floor(draw(k,1,9)*objects.length)
const toys=['绣球','小书','木马','小鼓']

function infant(k,v){
  const face=['圆圆的两颊贴着襁褓','一双长眼睛瞧得专注','眉头拧成了一个小结','一弯眉毛倒像是在笑'][k.face]
  if(v===0)return scene('满月留影','画师来留满月像。'+k.name+'刚刚睡醒，'+face+'。乳母问，画里添点什么？',
    choice('把我的手也画上去','画师没画你的戒指，只画了被小手紧紧攥住的一根指头。',4,5,3,5,5),
    choice('留着这副刚睡醒的模样','画刚落笔，小嘴便打了个长长的呵欠。画师笑着又取了张纸。',0,8,0),
    choice('添一枝窗外的花','花影在帐上晃，小脸也跟着转。画上便多了一双望向窗外的眼睛。',5,7,1,3,4))
  return scene('满月的虎头鞋','一双虎头鞋绕着满月酒席传了一圈，回来时只剩一只。你挑起帐子，'+k.name+'正用脚跟蹬另一只呢。',
    choice('索性松开襁褓，陪着动动腿','两只小脚一伸一收，把你的裙面踩出了褶子。',0,9,2,3,5),
    choice('拿着小鞋唱首童谣','唱到老虎去赶集，帐子里轻轻咿呀了一声。',4,6,4,5,6),
    choice('绣一颗小星，记下满月这日','余下的一只送回来了。你将两只鞋并起来，恰是一弯月伴一颗星。',1,5,0,3))
}

function birthday(k){
  const toy=firstToy(k)
  return scene('周岁抓周','周岁席上，'+k.name+'越过一摞描金帖子，抓住了'+objects[toy]+'。众人凑过来，等你讨个口彩。',
    choice('蹲下来，陪孩子玩个尽兴',['球滚到屏风后，孩子扶着你，颤巍巍走了两步。','一页一页翻到书尾，小手又熟门熟路翻回了画鱼的那页。','你扶着木马慢慢颠，孩子笑得露出两颗小牙。','小鼓咚咚响了两声，你在桌上也轻轻回了两下。'][toy],[0,2,3,4][toy],10,[4,0,2,1][toy],5,6),
    choice('将这趣事写给父皇','内侍取走了小笺。席散后，御前派人照着原样又做了一件。',4,6,1,1,3,true),
    choice('请众人猜猜，下一件会抓什么','小手在案上扫过一圈，最后新抓到手的，竟是你一截衣袖。',5,8,3,5,4))
}

function toddler(k,v){
  if(v===0)return scene('小小掌柜',k.name+'把几颗圆石排在榻上，开起了糕饼铺。「母妃，要买几个？这个算你便宜些。」',
    choice('付一朵花，买三块糕','孩子数到三，偷偷又塞给你一块。「这个不收钱。」',5,12,1,4),
    choice('请小掌柜给门口的宫人送一份','小掌柜捧着石子一一分过，自己只剩一颗，倒也舍不得吃。',4,10,3,3),
    choice('同孩子唱两句叫卖的小调','隔天廊外一声清亮的「桂花糕」，把正经的点心师傅也招来了。',4,9,4,5,8))
  return scene('枕边小客','三岁的'+k.name+'怕黑，非说帐上住着只怪鸟。你凑近一瞧，原是窗棂与烛光拼成的影子。',
    choice('手指比一只小兔，与鸟作伴','一只小手也悄悄伸到墙前，比出了只胖乎乎的鸟。',5,9,4,5,7),
    choice('抱着孩子看影子从哪里来','「原来它也怕黑呀。」孩子指着灯灭后空空的墙，终于肯睡下了。',5,13,1,4),
    choice('留下来讲个守夜的故事','你讲到一半，孩子已经睡熟了，小手还轻轻拉着你的衣带。',2,7,3,6,9))
}

function lesson(k,v){
  const wish=['自己坐在窗边读完这卷书','先看看先生会不会解连环扣','第一个上前描红','等一等落在后头的伴读','带只小铃铛，散学时好摇一摇'][k.nature]
  if(v===0)return scene('开蒙那日','束脩备妥，'+k.name+'却拉着你小声商量。「母妃，孩儿想'+wish+'。」',
    choice('让孩子自己去同先生商量','先生俯下身，听得很认真。回来的路上，孩子连脚步都轻快了。',5,11,k.nature,5,9),
    choice('先在掌心练习写下自己的名字','小小的手指在你手心描了三回，末了一笔勾得你发痒。',2,16,0,4),
    choice('先把拜师的礼数再走一遍','先生还没站稳，就接了端端正正的一礼。',4,14,2,1,0))
  return scene('第一张功课','先生要学生画一条从寝殿到书房的路。'+k.name+'画了三处假山、两只狸奴，却忘了画门。',
    choice('牵着手再走一回，数清宫门','从寝殿走到书房，孩子认准了转弯的石鼓，还替你记住一条近路。',0,14,2,4,6),
    choice('让孩子在画上添出方向','两只狸奴旁边，多了日出和日落的记号。这一回谁也走不错了。',5,14,1,3),
    choice('把画装订成小册，教着题字','书房门口工工整整添了三个字。两只狸奴也各得了个名字。',2,15,0,3,5))
}

function nine(d,k,v){
  if(k.guardian!==k.mother&&k.guardian>=0){
    if(d.people[k.mother].dead)return scene('匣底的花样',k.name+'翻出一方旧绣样，问你生母从前可也喜欢这样的花。',
      choice('一起去问曾经服侍她的宫人','从前的事一件一件讲到掌灯。孩子把最喜欢的那件记在了纸上。',2,12,3,6,6),
      choice('陪孩子描一遍，留作纪念','绣样压在窗下，底下又铺了一张纸。两朵花并排开了。',4,14,0,5),
      choice('取个小匣，留给孩子自己保管','小匣放在床头。从此遇到珍惜的东西，孩子就知道该收在哪里。',5,13,2,4))
    return scene('两封家书','先生要学生写家书。'+k.name+'拿来两张信纸，小心地问：「母妃，我也能给生母写一封吗？」',
      choice('替孩子磨墨，让两封信一起寄出','你傍晚也收到了自己的那封。末尾是歪歪的一行小字，「多谢母妃替我磨墨。」',2,13,3,7,8),
      choice('将两套信封题好，余下的交给孩子','孩子把信仔细封好。你们各收了一页纸，没人拆看另一页。',5,16,0,4,5),
      choice('这一回只写给我吧','孩子点点头。去书房时，那张没写过的纸仍好好夹在书里。',2,14,2,-4,-8))
  }
  if(v===0)return scene('围场边的约定','第一次试骑，'+k.name+'只肯在场边看。散场后才开口说：「我想学。可他们都看着我。」',
    choice('请师傅明早单独带一程','第二天天刚亮，马蹄印便沿着围场走了完整一圈。',3,17,0,5,6),
    choice('今天先学怎样与小马相处','孩子摊平手心，小马轻轻拱了拱。那只手就不再抖了。',0,13,3,5,8),
    choice('同伴读约好，轮着给对方牵马','后来马儿走到场心，两个孩子谁也没往旁边看。',3,15,2,3,4))
  return scene('破了一角的灯','宫宴前，孩子们踢毽子碰破了一盏灯。'+k.name+'把毽子藏在背后。「若我说了，他们往后不带我玩了怎么办？」',
    choice('一起去说明来龙去脉，商量怎么赔','说到第三句，门外又挤进几颗小脑袋，七嘴八舌地认下各自的错。',5,15,2,5),
    choice('教孩子糊一朵绢花，亲自补好','傍晚点灯时，宫人把补过的花灯挂在最前头。',4,14,1,4,6),
    choice('让孩子自己召齐伙伴，议出办法','花灯补好了。孩子们又在地上画了两条线，约好往后只在圈内玩。',5,16,4,3))
}

function twelve(k,v){
  if(v===0)return scene('御前一问','父皇出了一道题，殿上没人说话。'+k.name+'昨天正好看过这段旧事，轻声问你：「要说是先生教过的么？」',
    choice('先答，再把书名与先生一同提起','孩子答得有头有尾，还让皇帝让人取了原书来看。',2,18,0,3,4,true),
    choice('照实说，再讲一讲自己的看法','话刚说完，皇帝搁下茶杯。「这一句，倒是书上没有的。」',5,16,2,4,6,true),
    choice('听完别人的答话，再作补充','孩子听出了两处小小的出入，说话却格外得体。',4,18,3,3,3,true))
  const wish=['','沿着宫墙晨跑','誊清一册旧游记','学会在马上挽弓','把一支旧曲谱完'][k.interest||2]
  return scene('半日闲','宫学放了半天假。'+k.name+'将课本合上。「母妃，你能不能也歇半天？我想带你去看我怎样'+wish+'。」',
    choice('爽快答应，做孩子的头一位看客','你看得出这上头花过多少心思。孩子等你说完，悄悄笑了。',[5,0,2,3,4][k.interest||2],17,k.nature,6,9),
    choice('请师傅来指点难处','师傅一句话就指出难在哪儿。孩子回去试了三回，终于成了。',[5,0,2,3,4][k.interest||2],23,1,1,-2),
    choice('商量明天再去，先把欠的功课补齐','那一页功课写得比平时工整，只是墨迹未干就收进了匣子。',2,19,0,-2,-6))
}

function fifteen(k,v){
  if(v===0)return scene('重开旧匣','整理以前的东西时，你取出了周岁抓到的那件'+toys[firstToy(k)]+'。'+k.name+'在手里翻了又翻。「原来这么小。那时母妃盼我长成什么样的人？」',
    choice('能照自己的心意活一回','孩子把以前的东西揣进怀里。「那我便敢同母妃说我的打算了。」',5,18,2,7,8),
    choice('一身本事，能护好身边的人','第二天天还没亮，院里已传来练武的脚步声。',3,20,3,3,5),
    choice('见过天地，心里仍装得下一个家','夜里你收到一封长信，第一行写着将来想同你一起去的地方。',2,19,0,5,5))
  return scene('一席之地','万寿宴要添一场少年献艺。'+k.name+'把节目单摊给你看。「只剩一个空位。母妃，填哪一项好？」',
    choice('演一套剑舞','孩子收剑站好，满殿烛火还在摇晃。',3,17,2,2,4,true),
    choice('诵一篇自己写的赋','最后两句念完，捧着稿纸的手总算松了。',2,17,0,2,4,true),
    choice('约上同窗合奏一曲','琴筝的声音渐渐轻下去，笛声正好接上。',4,17,4,3,5,true))
}

// Both sons and daughters can follow any of these five paths. An imperial
// recommendation helps, but cannot by itself secure the highest assignment.
const routes=[
  {name:'赈济',stat:0,aux:5,style:3,goal:'沿州县看看，怎样把粮送到最难走的村子',
    son:['随使巡仓','督办义仓','总理赈务'],daughter:['随使访民','开办粥坊','主持常平仓'],
    proof:'出发前一日，行囊里多了一升陈米，用来同各地的仓粮比对。'},
  {name:'修史',stat:2,aux:5,style:0,goal:'进书楼，把那些快要失传的旧书重新校一遍',
    son:['入馆校书','纂修国史','监修国史'],daughter:['校勘古籍','撰修宫史','主持修典'],
    proof:'入馆第一天，送回家的便笺上，写着一行新辨认出的古字。'},
  {name:'骑射',stat:3,aux:0,style:2,goal:'去北边的马场，学着带一队自己的骑手',
    son:['赴营习武','领骑巡边','统领骁骑'],daughter:['入苑试骑','掌教骑射','统领羽骑'],
    proof:'宫门外马蹄声渐远。那道红缨一直转过最后一个弯，才看不见了。'},
  {name:'礼乐',stat:4,aux:2,style:4,goal:'把各地的歌都记下来，编一卷人人能唱的谱子',
    son:['入署习乐','编定雅乐','主持礼乐'],daughter:['随师采风','编定乐谱','主理乐府'],
    proof:'第一首新收来的歌谣，曲调像极了宫里哄孩子睡觉的那一支。'},
  {name:'水利',stat:5,aux:2,style:1,goal:'带着图纸到河边去，看看纸上画的堤到底管不管用',
    son:['随工测绘','督修渠堰','总理河工'],daughter:['随行绘图','勘测河道','主持治水'],
    proof:'临行前，孩子亲手把书案上那幅河图卷好，挂在了马鞍边。'}
]
const imperialTaste=[3,4,0,3,2,1]
const ability=(k,id)=>{
  const r=routes[id]
  return (k.stats[r.stat]*3+k.stats[r.aux])/4
}
function future(h,k){
  const trained=id=>k.focus===id+1?65:0
  const desire=id=>ability(k,id)*.48+(k.nature===routes[id].style?86:0)+(k.interest===id+1?108:0)+trained(id)*.5
  const royal=id=>ability(k,id)*.35+(imperialTaste[h.emperorId]===id?160:0)
  const strongest=id=>ability(k,id)+trained(id)
  const pool=routes.map((_,i)=>i)
  return [desire,royal,strongest].map(score=>{
    pool.sort((a,b)=>score(b)-score(a))
    return pool.shift()
  })
}
function destiny(h,k,id){
  const value=ability(k,id)+k.favor*.105+(imperialTaste[h.emperorId]===id?44:0)+
    (k.nature===routes[id].style?26:0)+(k.focus===id+1?22:0)+(k.mood-50)*.42
  return routes[id][k.boy?'son':'daughter'][value>=840?2:value>=610?1:0]
}
export function grownDestiny(h,k){
  return destiny(h,k,future(h,k)[0])
}
function adult(h,k){
  const paths=future(h,k),wish=routes[paths[0]],royal=routes[paths[1]]
  const opening=k.boy?'加冠礼毕，':'笄礼已过，'
  const line=k.favor>=500?'父皇特地留了半天，等孩子亲自去回话。':'回报的折子，明天便要递上去了。'
  const text=opening+k.name+'来向你辞行。「母妃，孩儿想'+wish.goal+'。」\n御前列的差事里，另有一项'+royal.name+'。'+line
  return scene('自择前程',text,...paths.map((id,n)=>{
    const r=routes[id]
    const o=choice(['依孩子的志愿，选','请父皇安排','从所长入手，试试'][n]+r.name,
      ['「这回，孩儿自己去试。」','「等我办好了，头一封家书寄给您。」','孩子点了点头，回去连夜整理旧日的笔记。'][n],
      r.stat,12,r.style,[6,2,3][n],[9,1,4][n])
    return {...o,route:id}
  }))
}

export function childTale(h,d,k,stage){
  const v=draw(k,stage)<.5?0:1
  switch(stage){
    case 0:return infant(k,v)
    case 1:return birthday(k)
    case 2:return toddler(k,v)
    case 3:return lesson(k,v)
    case 4:return nine(d,k,v)
    case 5:return twelve(k,v)
    case 6:return fifteen(k,v)
    case 7:return adult(h,k)
    default:throw Error('没有这段成长旧事。')
  }
}
export function taleChoice(h,d,k,stage){
  const options=childTale(h,d,k,stage).choices
  const guardian=h.rows[k.guardian]
  const weight=(o,n)=>draw(k,stage,n+1)*13+(o.style===guardian?.nature?5:0)+
    (o.style===k.nature?4:0)+(k.mood<40?o.mood*.8:0)+(o.stat===[5,0,2,3,4][k.focus]?4:0)+
    (o.bond>0?1:-4)+(o.court&&k.favor<150?2:0)
  return options.reduce((best,o,n)=>weight(o,n)>weight(options[best],best)?n:best,0)
}

const praise=['再来一遍，朕还想看看。','记下了。功夫没白费。','过来些，让朕好好看看你。','这一笔神采，倒很难得。','好，果然有几分胆色。','行事有章法。明天还来。']
export function applyTale(h,d,k,stage,n){
  const o=childTale(h,d,k,stage).choices[n]
  if(!Number.isInteger(n)||!o)throw Error('请重新选择。')
  const notes=[]
  const change=(obj,key,by,name,cap)=>{
    const prev=obj[key]
    obj[key]=clamp(prev+by,0,cap)
    const delta=obj[key]-prev
    if(delta)notes.push(name+(delta>0?' +':' −')+Math.abs(delta))
  }
  const rapport=o.style===k.nature&&o.bond>=0
  change(k.stats,o.stat,o.gain+(rapport?2:0),attributes[o.stat],999)
  change(k,'mood',o.mood+(rapport?2:0),'心绪',100)
  if(k.guardian>=0)change(k.bonds,k.guardian,o.bond+(rapport?1:0),'亲近',100)
  if(k.temper)k.temper[o.style]=Math.min(200,k.temper[o.style]+16)
  let text=o.reply,ending=''
  if(o.court){
    const grade=h.world.king.style[o.style]*4+Math.floor((k.stats[o.stat]-400)/80)+
      (k.nature===o.style?3:0)+Math.floor(draw(k,stage,6)*8)
    k.favor=clamp(k.favor+8+grade,-100,1000)
    if(stage>1)text+='\n'+(grade>=7?'父皇颔首道「'+praise[h.emperorId]+'」':
      grade>=0?'父皇朝孩子点了点头，叫人送来一碟点心。':'父皇只吩咐回去好好练习，便转过了身。')
  }
  if(stage===7){
    ending=destiny(h,k,o.route)
    text+='\n'+k.name+'领了差事，'+ending+'。'+routes[o.route].proof
  }
  if(notes.length)text+='\n'+notes.join('，')
  return {text,destiny:ending}
}
