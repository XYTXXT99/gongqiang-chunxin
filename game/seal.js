// A ruling takes effect immediately, then leaves an outstanding obligation.
// Keep the former empress responsible for promises made during her tenure.
import {record,publicDeed,familyEcho} from './records.js?v=1800'
import {lot} from './mandates.js?v=1800'
const clamp=(x,l,h)=>Math.min(h,Math.max(x,l))
export const petitions=[
 ['织坊旧债','织坊拖欠女工的工钱，却查不清是谁验的货。','垫付欠薪','另请旁人复尺','照旧签结算','女工领到了钱。','几匹短绢退回了货栈。','旧账合了，女工却少领一季的工钱。'],
 ['老宫人归里','八名老宫人请一同回乡，路上无人照料。','雇车护送','托一宫办路引','依年资放人','车轮碾过了宫门最后一块青砖。','驿站给她们预留了两间屋。','门在半数人身后合上了。'],
 ['失火的账房','烧毁的旧账里牵涉几家勋贵，宗室劝你作罢。','延请旧吏补录','请人访查证词','免查旧账','两份底账拼在了一起。','作证的人画了押。','几家勋贵松了一口气。'],
 ['女学名额','宗室女学只余一席，教书的女史想收一名宫人的女儿。','另设一席','请人匿名阅卷','依门第取舍','两名孩子都得了书箱。','名次贴上了墙。','落选的孩子把字帖留在门外。'],
 ['宫门夜禁','照顾病母的女官误了关门的时辰。','设夜间值房','交人代为轮值','照例扣月钱','夜归人有了落脚处。','换班的时辰重新排过。','她接下罚单，一言未发。'],
 ['两张生辰帖','两座偏殿同日设宴，尚食局只肯备一桌。','补一桌家宴','托人劝两席合办','只供高位','两处灯火都亮了。','两个席主挨着坐了下来。','小院里的灯笼撤了下来。'],
 ['边关寒衣','太后要送寒衣去边关，绣局说来不及赶制。','另请民间裁缝','请人调各宫针线','先发旧衣','城外多了几副绣架。','各宫交来一摞棉衣。','箱子轻了，袖口也短了一截。'],
 ['告密的账簿','有人送来写满人名的私账，头一页却被撕去。','另雇人核查','请人辨认笔迹','压下不理','找到了缺失的存根。','有人认出了册尾的小印。','纸页封进了匣子。'],
 ['水患与花朝','京郊水患，花朝宴上仍要添一面金屏。','代出赈银','托人改宴为赈','停宴存银','粮船趁着夜色出城。','宴单上的珍馐换成了稻米。','账上余银未动，郊外仍在等粮。'],
 ['无主的家信','数封旧信找不到收信人，有人想拆开辨认。','雇人寻访故里','托人核对名簿','依例封存','寻人的车马出了京。','名簿上多了几行旧姓。','封蜡一点点凉透了。'],
 ['选侍的旧例','新入宫的宫女要抄一百遍规训，入夜仍有人跪着。','请人重印规训','择人当面教导','仍照旧例','每人手里都有了册子。','女史搬来凳子，坐下一条条讲。','纸上的字被泪水洇开。'],
 ['药铺保人','宫里旧用的药铺要人作保。另一家愿意半价供药。','自费验两家药材','托人问过太医','取价低者','两只药箱一同送进了太医院。','太医在药方后画了圈。','折下的银钱入了库。']
]
const returns=[
 '新一场雨里，库管终于敢在领绢前先报屋漏。','当初认字的小宫女捧来一页自己写的交班簿。','当年告假的宫人寄来一枝家乡的干桂花。','几座偏殿把拼剩的碎绸做成了灯穗。','来年开春，药匣里多了一张贫苦宫人的领药单。','一件夹袍被改了三回，终于合了小宫女的身。','传膳的宫人能空出手，扶起了廊下摔倒的老人。','旧谱在宫宴上重响，老乐师坐在帘后听完了全曲。',
 '重新领薪的女工替绣坊带出了三个徒弟。','宫门收到了平安信，八枚指印挤在一张纸上。','补录的旧账翻出一笔重领的冬炭。','女学送来的第一篇策论，写的是寒门求学。','夜里急召御医，轮值的女官及时开了侧门。','去年争席的两宫，今年合送了一张寿帖。','守军寄来一封道谢信，纸角还沾着关外的细沙。','私账指认错了人，掌事亲自上门赔礼。','京郊重修了渡口，有人把去年的赈簿送来还你。','一封迟了十年的信，终于回到收信人手中。','那批新来的宫人如今能教人识规矩了。','太医院留下两份药样，免去一场药材争执。'
]
const fallout=[
 '旧例被下一任管事搬了出来，原先吃亏的人又受了一回委屈。','旧事再提，几位低位嫔妃联名递上了一页请愿书。','省下的银子虽在库中，原本肯出面的人却都称病不来了。'
]
function tie(d,i,j,delta){
  if(j>=0&&!d.people[j].dead)d.links[i][j]=d.links[j][i]=clamp(d.links[i][j]+delta,-100,100)
}
export function rememberOrder(h,d,r,id,n,j,value){
  const v=d.people[r.i].serviceBook.voice
  v.decree=Math.min(9999,v.decree+1)
  if(n===1&&value<0){v.trust=Math.max(-10,v.trust-1);return}
  if(v.debts.length<3)v.debts.push([d.turn,n,j,id])
}
export function followOrders(h,d,r,prestige,matters){
  const i=r.i,p=d.people[i],v=p.serviceBook.voice
  const due=v.debts.filter(([t])=>d.turn-t>=18)
  if(!due.length)return
  v.debts=v.debts.filter(([t])=>d.turn-t<18)
  if(p.dead)return
  for(const [t,n,j,id] of due){
    const other=d.people[j],name=j>=0?h.rows[j].name:'内务府'
    const freed=other&&!other.dead&&other.banUntil<=d.turn
    const roll=lot(h,t,id+1350+i)
    let text,gain=0
    if(n===0){
      if(roll<.36){
        text='各宫循例又来求助。你当初垫付的私银，竟被当成了常例。'
        if(p.silver>=42){p.silver-=42;text+='再付 42 两，非议仍传到了前朝。';familyEcho(d,i,-1,6,'宫中私支成例');gain=-1}
        else{text+='手头已无力照应。';gain=-2}
      }else{text=returns[id];gain=1}
    }else if(n===1){
      if(!freed){
        text='旧事缺人接手，内务府只好重办。';gain=-1
      }else if(d.links[i][j]<0||roll<.18){
        text=name+'自称一手经办，功劳全记在了她名下。';gain=-1
        prestige(d,j,9,'旧案领功');tie(d,i,j,-4)
      }else{
        text=name+'当众提起你的托付。'+returns[id];gain=2
        tie(d,i,j,5);prestige(d,j,4,'协理有功')
      }
    }else if(roll<(h.world.mother.name==='尚俭'?.55:.27)){
      text='恰逢修缮急用，余银填上了缺口。太后使人来道谢。';gain=1
      p.elder=Math.min(100-r.initialRegard,p.elder+3)
    }else{
      text=fallout[(id+t)%fallout.length];gain=-2
      for(const a of h.rows)if(a.i!==i&&d.people[a.i].office<=5)tie(d,i,a.i,-2)
    }
    v.trust=clamp(v.trust+gain,-10,10)
    prestige(d,i,gain*3,'旧政回响')
    const line='旧政 · '+matters[id][0]+'。'+text
    if(i===h.me)record(d,line+'　公信 '+(gain>0?'+':'')+gain,4)
    else if(n===1&&j===h.me)record(d,r.name+'掌印时的「'+matters[id][0]+'」有了下文。'+text.replace(name,'你').replace('你的托付','她的托付').replace('全记在了她名下','全记在了你名下'),4)
    publicDeed(d,i,'掌印旧事「'+matters[id][0]+'」'+(gain>0?'获称许。':'又生波折。'))
  }
}
