// Append-only. A conversation is optional. Both a first choice and its
// return are an alternative to the ordinary, already-paid interaction.
const thread=(title,line,first,second,replies)=>({title,line,options:[first,second],replies})
// [choice, result, change of bond, change of prestige, question on a later visit]
const tales=[
  // She outranks you.
  thread('错递的匣子','她将一只金漆匣推到你面前。签上写着你的宫名，封泥却是她的。',
    ['请她当面启封','里头是两家合送的寿屏小样。她把你的名字添在自己的旁边。',3,1,'寿屏送到了。工匠问，两家的名字该如何排列？'],
    ['将匣子原样退回','她当众夸你懂礼。进门的小内侍却像是松了一口气。',0,3,'她找到了递错匣子的内侍。原来他收了钱，想叫你们生隙。'],
    [[['按位分落款','她的名字在前，你的印却盖得端正。',1,3],['两家各绣一面','屏风转过来，两个人的名字竟叠成了一朵花。',5,0]],
     [['请他指出买主','内侍咬定不肯说。她倒肯将账簿拿给你看了。',4,0],['按宫规交办','两宫往后各留一张签收单，免得再惹是非。',0,3]]]),
  thread('错了半拍','她让人撤下乐谱，问你方才那支曲子究竟哪里不妥。',
    ['指出收尾抢了拍','她拨了一遍弦，果然早了半拍。帘后有人偷笑。',-1,3,'她叫人把帘子都卷起来，请你听那支重新练过的曲子。'],
    ['替她唱出末一句','她顺着你的声音收住尾音。旁人只当本来如此。',4,0,'她递来一张合谱，末句只写了个「你」字。'],
    [[['当众为她击节','曲子一收，她把拍板塞进你掌心，头一个笑了。',5,0],['请掌乐姑姑评曲','姑姑听得点头，也记住了听出差错的你。',1,3]],
     [['就着她的琴唱','新曲头一回唱全，窗下站满了人。',2,2],['写下两种尾音','她在其中一行旁画了个小圈，和你想的一样。',5,0]]]),
  thread('留守的差事','她将花名册摊开，问你肯不肯把自己那日的清闲换给一个病中的小宫女。',
    ['留下自己的名字','她说记下了。回去时，你手里多了半册要核的旧账。',3,1,'她指着半册旧账。那个小宫女已经病愈，想亲自谢你。'],
    ['请她依次轮值','她收回了笔。值房照着旧例补上了空缺。',-1,3,'轮值册上又空了一日。这回有人想借你的名义换班。'],
    [[['请她替你传话','小宫女遵嘱早早歇下。她将剩下的账拉到自己手边。',4,0],['当面问她账目','错记了半年的花销，三句话便弄明白了。',1,3]],
     [['将名字划去','这条规矩总算立住了。值房里没人再敢代写名字。',-1,4],['陪她核实缘故','原是两个同姓的人填错了格。她又把笔递给你。',4,1]]]),
  // Neither is entitled to precedence.
  thread('同色宫绦','两个人的宫绦一模一样。宫人取下替你们熏香，回来却只捧着一条。',
    ['同她改编成两条','你们各分一半。她在你的那一条尾上多打了个结。',4,0,'原来另一条宫绦夹在香笼底下。她拿来问，多出来的这一条呢？'],
    ['让掌事按领单查','掌事查清了谁领的，却查不出谁丢的。她索性解下自己的荷包代替。',0,3,'领单上多了一笔补发的宫绦。两人只许签一个名字。'],
    [[['留给那日的宫人','那孩子低头接过去，你们才看见她的腰带已经起了毛。',3,1],['拆成一对扇坠','每到夏天，你们便能认出人群里那把扇子。',5,0]],
     [['一人写一个字','掌事举着领单笑了。两份签押挤在一个格里。',4,0],['交由司衣库保管','短了一条的账终于销了。两人各自领了收据。',1,3]]]),
  thread('屏后听戏','隔壁小戏台试新戏，两位同阶的妃嫔正为谁先落座吵个不停。她侧过脸来等你笑。',
    ['学她们互请上座','你请她，她请你。一盏茶凉透，你们谁也没肯先坐。',5,0,'戏班听见那日的笑话，想添一段两人互让的戏。'],
    ['去问谁点的戏','小太监连道是巧合，手里却捏着一张没有落款的戏单。',-1,3,'她终于拿到戏单。点戏的人连你们那天的衣裳颜色都写对了。'],
    [[['补个同坐的结尾','锣鼓响了三回，两个人挤在一把椅子上，满座喝彩。',2,3],['只在私下演给她看','她捏着嗓子接了一句，你笑得再也接不下去。',5,0]],
     [['留着单子作证','你们把戏单一人签一角，再没人拿此事取笑。',3,1],['请掌事换戏','新戏演的是双燕归巢。两位主角谁也不必让谁。',0,4]]]),
  thread('并蒂花签','太后赏了一盆并蒂莲，签上写着两个人的名字。管花的问该送往哪一宫。',
    ['轮流照料','她折了张小笺，仔细记下上回浇水的时辰。',4,0,'并蒂莲结了两只莲蓬。她问可还要轮流养？'],
    ['放在路旁共赏','往来宫人都认得那张花签了。她嫌这条路绕得远。',0,3,'花下多了几枚祈愿的木牌。她一眼认出其中有你的名字。'],
    [[['各留一粒莲子','她将两粒莲子摆在手上，让你闭眼挑。',5,0],['请太后先尝','太后问起养花的事，两人抢着替对方表功。',2,3]],
     [['翻面替她也写一愿','她把木牌藏进叶下。起风时，两面的字轮流露出来。',5,0],['交给掌园收好','木牌一一归还，再没人当众翻看旁人的心愿。',1,3]]]),
  // She owes the player the first salute.
  thread('杌子太低','她坐的矮杌一晃，险些洒了茶。掌事指着座次单，说按她的位分只能用这一张。',
    ['换张稳当的矮杌','她扶稳茶盏，向你道了声谢。掌事把坏凳子搬了出去。',2,2,'修好的杌子送回来了。凳面底下刻着三个历任主人的名字。'],
    ['也搬张矮杌坐下','她终于肯抬头和你说话。掌事没敢再翻那张单子。',5,-1,'有人将那天的事传成你故意让两个人平起平坐。'],
    [[['留住那三行名字','她在纸上拓了一份，告诉你其中一人是她的旧相识。',5,0],['送回库里登记','掌事翻出旧年名册，补上了漏记的三次调拨。',0,4]],
     [['说是自己坐惯了','她偷偷把今日的凳子往你那边挪了一寸。',4,0],['请掌事说清原委','传言渐歇。她再来时，又照规矩站了一会儿。',-1,4]]]),
  thread('最后一盏羹','她给你请安时袖口沾着汤渍。原来她的那份羹叫人送错了，找回来已冷透。',
    ['分她半盏热的','她捧着小碗暖手，直到最后也没肯说是谁送错的。',4,0,'她带来一张食单。那半盏羹竟也算在她宫中的开销里。'],
    ['查清膳房的签条','送膳的认了错。她只求别为一碗汤闹出动静。',-1,3,'膳房换了签条，近来连小宫女的饭也是热的了。她想托你道谢。'],
    [[['同她核销错账','通共只差几文钱，账上却牵出了七八个重名。',2,2],['亲手写一张赠帖','她把那张只写着「半盏羹」的帖子收得极好。',5,0]],
     [['让她自己去说','她第一次在一屋子掌事面前说完了整句话。',5,0],['请内务府记功','新签条铺到了别宫，她也分得一声好评。',2,2]]]),
  thread('一封退帖','她手心藏着一封退回的帖子。纸角上有人批了个「卑」字。见你留意，她急忙把手缩回去。',
    ['替她抹掉那个字','你蘸了清水，墨迹淡去，纸上留了个小洞。她没有把帖子扔掉。',4,0,'她把纸洞剪成一朵梅花，重新写了帖子。这一回想先送给你。'],
    ['问清退帖的规矩','收帖的掌事挨了问。她捏着帖子，怕往后更难进门。',-1,3,'收帖处贴出新规。往后无论位分，一律照收，再由主人回话。'],
    [[['回她一枝真梅','梅枝上系了张小笺。她拆完又重新系好。',5,0],['教她剪出一对','她学得很快。宫中渐渐时兴起这种帖子。',1,3]],
     [['请她自己再试一次','她拿着收条回来，眼里终于有了笑意。',4,1],['去看新规可有落实','掌事当面演示。最底下一张帖子果然也有回话。',0,4]]])
]
export const taleCount=tales.length
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const delay=id=>3*(id%3+1)
export function restoreTale(p,turn,bad){
  if(p.callTale===undefined)return {}
  const a=p.callTale
  if(!a||!int(a.id,0,tales.length-1)||!int(a.at,0,turn)||!int(a.pick,0,1)||!int(a.end,-1,turn)||
    (a.end>=0&&a.end<a.at+delay(a.id)))bad()
  return {callTale:{at:a.at,id:a.id,pick:a.pick,end:a.end}}
}
export const revisit=(p,t)=>p.callTale?.end===-1&&t>=p.callTale.at+delay(p.callTale.id)
export function question(h,d,j){
  const p=d.people[j],prior=p.callTale
  const gap=Math.sign(d.people[h.me].office-p.office)
  if(prior?.end===-1){
    if(!revisit(p,d.turn))return null
    const {id,pick}=prior,topic=tales[id],then=Math.floor(id/3)-1
    const change=then===gap?'':then!==0&&gap===-then?'如今行礼的人换了。':gap===0?'如今你们已是同阶。':'如今两人已分了尊卑。'
    return {id,title:topic.title,echo:true,line:change+topic.options[pick][4],options:topic.replies[pick]}
  }
  if(prior&&d.turn-prior.end<18||d.links[h.me][j]<-20)return null
  const start=(gap+1)*3
  let id=start+(h.seed+Math.floor(d.turn/3)+j*7+h.rows[j].nature)%3
  if(id===prior?.id)id=start+(id+1)%3
  const topic=tales[id]
  return {id,title:topic.title,line:topic.line,options:topic.options,echo:false}
}
export function decideVisit(h,d,n,change,prestige,record){
  const tr=d.trip,j=tr.peer,i=h.me,p=d.people[j]
  const q=question(h,d,j)
  if(tr.phase!=='met'||!q||!int(n,0,1))throw Error('这番话已经说过了。')
  const [choice,after,tie,credit]=q.options[n]
  const delta=change(d,i,j,tie),honor=prestige(d,i,credit,'相见 · '+q.title)
  if(q.echo)p.callTale.end=d.turn
  else p.callTale={at:d.turn,id:q.id,pick:n,end:-1}
  const signed=v=>v>0?'+'+v:String(v)
  const line=h.rows[j].name+' · '+q.title+(q.echo?' · 续':'')+'　'+choice+'。'+after
  tr.result=line+(delta?'　情谊 '+signed(delta):'')+(honor?'　威望 '+signed(honor):'')
  tr.quote=''
  tr.phase='done'
  record(d,tr.result,1)
  if(d.chronicle){
    d.chronicle.events.unshift({person:j,turn:d.turn,line:line.slice(0,220)})
    if(d.chronicle.events.length>180)d.chronicle.events.length=180
  }
}
