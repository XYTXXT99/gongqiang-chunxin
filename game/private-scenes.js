// These are short, private conversations. The caller decides who hears them.
// Choices contain only the change for this exchange, never the total score.
const option=(label,reply,delta=0)=>({label,reply,delta})
const seasons=[
  ['新柳','廊下那窝雏燕今早会飞了','春雨歇时，来听一听阶前的水声'],
  ['荷叶','小厨房切的瓜，最甜的一瓤被猫舔了','日头落了，同去看池边的流萤'],
  ['丹桂','昨夜风大，把月亮吹进了妾的茶杯里','桂花落满石桌，等陛下来猜一局棋'],
  ['红梅','宫女堆的雪狮子，睡过一夜便没了鼻子','有一炉新炭，够我们把旧话慢慢说完']
]
const acknowledgements=[
  '送笺的内侍把原封退了回来。','御前只传回一句「知道了」。',
  '笺角多了一点朱砂。他在你署名的地方画了个圈。','他把你的字条裁作了书签，露在书外的，恰是你的名字。',
  '笺封才送去，御前的人已捧着回信来寻你。','他在回笺上叮嘱你，往后写给他的话，不许别人代笔。',
  '你在笺尾空了半行。他恰好把自己的名字并在你的名字旁。','你收到一封折得歪歪扭扭的信。封上只一句，「亲手拆，别人不许看。」'
]
const warmLetters=[
  '朕猜得到你写这几个字时，眼睛弯成了什么样。','再写一张。刚才那张，朕收下了。',
  '别只惦记朕，夜里也叫人替你添盏灯。','字里有画意。纸还剩半幅，留给朕来画。',
  '明儿当面说给朕听，别人学不像你的口气。','今晚批完最后一份折子，才好静下心读你的信。'
]
const closeLetters=[
  '这回没猜着吧？今天这张纸，是朕先给你写的。','今天案头清静。清静得很想听你说话。',
  '看完了，也没舍得搁下。你那边的灯，还要不要亮着？','你在纸的这一头，朕在那一头。折起来，就挨着了。',
  '等朕从校场回来。什么也别备，你在就好。','今天召见了十七个人。想说的几句话，仍是只写给了你。'
]
export function letterScene(h,d,i,tier){
  const k=h.emperorId,king=h.world.king,p=d.people[i],r=h.rows[i]
  const [sprig,small,invite]=seasons[Math.floor((d.turn+6)/9)%4]
  const text=['案上铺着一张花笺。窗外的'+sprig+'在纸上落下一片影子。','纸短，反正只容两三句。你蘸了墨，又搁下笔。','宫人来取各宫的问安帖。桌上恰好还有一只素封。'][Math.floor(d.turn/3)%3]
  const lines=[
    ['写一封问安帖','愿陛下珍重，忙时也莫误了吃饭。',0],
    ['说件身边小事',small+'。',1],
    ['直说想见他',invite+'，可好？',k===2?3:2]
  ]
  return {title:'一纸问安',text,choices:lines.map(([label,words,style],j)=>{
    const fit=king.style[style]
    const delta=Math.round(7+fit*4+(j===2?(tier<=1?-8:4):0)+(j===0?r.e.etiquette:r.e.response)+
      (p.impression>8?2:0)+(tier===7?2:0))
    const letter=tier===0?'':delta<1?'案上还压着别的事。往后不必常写。':
      tier>=5?closeLetters[k]:tier>=2&&delta>=9?warmLetters[k]:''
    const response=delta<1&&tier>0?'隔了许久，才有口信传回。':acknowledgements[tier]
    return {...option(label,'你写道「'+words+'」\n'+response+(tier>0&&letter?'\n「'+letter+'」':''),delta),style}
  })}
}

// The first drawing stays with both characters through the next two scenes.
const first=[
  '替朕想想，这间屋子要添些什么，才舍得叫人留下来？',
  '从前住过的一间小屋。你看，少了什么？',
  '这间屋子没住过人。若你在，想添件什么？',
  '留白留得多了，竟有些冷清。可愿借我一笔？',
  '朕画得不好，偏还想听你说句实话。缺什么？',
  '这张纸不必盖印。只照你的心意，添上一笔吧。'
]
const middle=[
  '今天若不说笑，也有人肯留朕坐坐么？','今晚不想见人。走到门口，倒想问你一句，灯熄了么？',
  '朕常劝人宽心，轮到自己，竟一句也想不起来。','今晚不听曲了。弦上有一点杂音，倒比平日更叫人难受。',
  '仗打输了尚能再打。今天那封信，朕却没法再回了。','旧日教朕写字的先生走了。讣告上那几个字，朕读了一整晚。'
]
const last=[
  '从前朕说想见谁，就去见谁。现在走到哪儿，竟都想回来告诉你。',
  '朕不擅长说这些。写了七张，才写得下这两个字。',
  '人都说朕待谁都好。朕却怕，你也只当朕是个好人。',
  '朕替无数幅画落过款。唯独这一幅，得等你肯了，才算画完。',
  '朕只问这一回。你若肯点头，往后也不必事事都顺着朕。',
  '宫里万事有旧规矩。将这幅画交到你手上，惟这一件，是朕的私心。'
]
const vowEnd=[
  '往后朕还爱听笑话。只是讲完了，总得回你这里。','好。朕记下了。你也要记得。',
  '总算有一件好事，朕不必同别人分了。','此生这一幅，落款就不再改了。',
  '说好了。下次拌嘴，谁也不许拿今天的话赌气。','收好。逢到朕说了重话，就把这张纸拿出来。'
]
export function vowScene(h,d,i,step){
  const k=h.emperorId,lit=d.people[i].keepsake===1
  if(step===0)return {title:'画中无客',text:'御前送来一幅未完的小画。两椅相对，窗下空空。背面是皇帝的字。\n「'+first[k]+'」',choices:[
    option('添一盏灯，等人夜归','隔日，画送了回来。你画的灯旁，他添了一双沾了泥的靴子。',16),
    option('推开纸上的窗，画一枝春柳','隔日，画送了回来。他在柳枝上添了两只挨着打盹的雀儿。',16),
    option('请内侍原样送回','内侍把画卷好。那只盛墨的小碟，直到夜里也没人收。',-3)
  ]}
  if(step===1)return {title:'今夜无诏',text:'夜深，来人只穿一身常服。'+(lit?'他伸手扶正了灯罩，像极了画里那盏灯。':'他朝窗边看了看，问你画里的雀儿睡了没有。')+'\n「'+middle[k]+'」',choices:[
    option('陪他坐着，等他自己说','你只替他挪了挪椅子。坐到灯花爆开，他才开口讲起年少时的事。「这话，只与你说过。」',19),
    option('握住他的手，说今晚可以不做皇帝','他的手有些凉。过了许久，他轻轻应了一声，把冠放在了案上。',19),
    option('传人备宴，替陛下解闷','脚步声一近，他便又端端正正坐好了。「朕还有事。」',-7)
  ]}
  return {title:'只此一人',text:'那幅小画又回到了案头。'+(lit?'灯烛下':'柳窗边')+'，两把椅子上终于有了人。他落款只写了「'+h.world.kingName+'」，把笔交给你。\n「'+last[k]+'」',choices:[
    option('在他名字旁，写下自己的名字','「'+vowEnd[k]+'」\n印泥还没干，你们的指印便叠在了一处。自此，他心里这一个位置，只留给了你。',35),
    option('把画收好，让我再想一想','他替你把笔上的墨洗净。「等你肯写了，再告诉朕。」'),
    option('还他此画，往后只守君臣之礼','他低头看了很久，将画收进旧匣。以后，他再没有提起落款的事。',-15)
  ]}
}

const news=[
  '内侍隔着帘子传旨，按惯例添两名乳母。待你问起，才知道皇帝早已走了。',
  '宫门外送来一只雕漆盒。长命锁是内库的旧样式，礼单上盖着端正的印。',
  '贺礼里多了一只小银铃。内侍说，皇帝亲自摇过，嫌头一只太响。',
  '他散朝便过来了，进门时还有些喘。抱孩子前，特地把手炉捂了一会儿。',
  '乳母把孩子抱到跟前，他却先掀起帐子来看你。你说口渴，他亲自试了水温。',
  '他在门外守了一夜。帘子才掀开，你就瞧见他袖口被攥出的一道深褶。',
  '案头摊着半本没批完的折子。小榻太短，他屈着腿守在你床边，醒了还握着你的手。',
  '你醒来时，他正给孩子讲一幅小画的故事。说到两把椅子，他回过头，眼眶还是红的。'
]
const parentLines=[
  '朕想了半宿的漂亮话，一见你，倒是一句也想不起。','醒了？别动，朕听得见。',
  '辛苦了。别急着说话，想要什么，同朕指一指就好。','原想写首诗。听见这一声哭，才知怎么写都不及。',
  '朕手上没个轻重。你教教朕，该怎么抱？','礼都行过了。今天在这里，不必再讲规矩。'
]
const nursery=['阿宁','团团','小满','阿禾','岁安','绵绵','阿棠','圆圆','阿梨','阿初','元宝','小鹿','阿昭','小九','阿陶','舟舟','长乐','安安','阿竹','蓁蓁','知春','阿暖','双双','清晏']
const petNames=[...new Set([...nursery,...Array.from('荷莲玉梅桂砚霁川泉桃岚枫桐锦杏芙桂菱宁霜望竹笙梨团棠桔灵兰云辰燕初瑛月清雪乔蓉菊茶昭元玥福筝瑞禾柳萤棉宛萱',c=>[c+c,'阿'+c,'小'+c,c+'儿']).flat()])]
export const childTitle=k=>k.boy?'皇子':'公主'
export function birthScene(h,d,i,child,tier){
  const k=h.emperorId
  const used=new Set(d.children.filter(b=>b!==child).map(b=>b.name))
  const start=(h.seed+child.born+i*5+(child.birthOrder??0)*17)>>>0
  const names=[]
  for(let j=0;j<petNames.length&&names.length<3;j++){
    const candidate=petNames[(start+j)%petNames.length]
    if(!used.has(candidate))names.push(candidate)
  }
  for(let j=1;names.length<3;j++)if(!used.has('阿'+j))names.push('阿'+j)
  const greeting=tier>=3?'\n「'+parentLines[k]+'」':tier===2?'\n随礼还捎了句话。「'+['朕挑的，可还喜欢？','夜间不必来谢恩。','叫她安心歇着。','听着像檐下的风铃。','等大些，朕教孩子骑马。','这几日的请安一起免了。'][k]+'」':''
  const favored=names[2]
  const title=childTitle(child),extra=(child.birthOrder??0)>0,count=child.litter??1
  return {title:count>1?(count===2?'双胞胎':'三胞胎')+' · 第'+((child.birthOrder??0)+1)+'位孩子':'初闻啼声',
    text:(count>1?'这次平安诞下'+count+'位皇嗣。眼前是其中第'+((child.birthOrder??0)+1)+'位'+title+'，请为孩子取乳名。':'平安诞下一位'+title+'，须静养三旬。')+'\n'+(extra?'宫女将这个孩子抱到你身边。分娩的赏赐已统一记下，取名不会重复增加好感或威望。':news[tier]+greeting),
    choices:[
      {...option('唤作「'+names[0]+'」，盼平安长大','你轻声唤了两遍，孩子攥住了你的手指。',extra?0:6),name:names[0]},
      {...option('唤作「'+names[1]+'」，记下今日','你把乳名写在新裁的小衣里襟。'+(tier>=4?'他低声念了一遍，也笑了。':''),extra?0:7),name:names[1]},
      {...option('请皇帝赐一个乳名',(tier>=3?'他低头想了想，轻声道':'后来，内侍捎回了两个字。')+'「'+favored+'」',extra?0:tier>=3?11:4),name:favored}
    ]}
}
