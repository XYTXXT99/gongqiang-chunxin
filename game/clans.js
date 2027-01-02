import {births,ranks,towns,family} from './character.js?v=2700'
import {fineOf} from './traits.js?v=2700'

const words=s=>s.split(' ')
const surnames='顾高杜梁陆韩林沈苏黎陈乔许傅赵阮方俞宋崔秦柳周贺江姜曹孟'
const compound=words('欧阳 上官 司马 司徒 司空 令狐 皇甫 诸葛 慕容 夏侯 东方 公孙 南宫 尉迟 长孙 独孤 端木 西门 东郭 轩辕 万俟 闻人 仲孙 拓跋 宇文 澹台 公羊 钟离 百里 赫连 完颜 纳兰 段干 申屠 呼延 闾丘 公冶 太史 南郭 东门')
export const surname=name=>compound.find(s=>name.startsWith(s))||Array.from(name).find(c=>/\p{L}/u.test(c))
const men=words('秉文 履清 远谦 仲衡 观澜 长钧 绍庭 启元 怀远 怀济 义山 循之 允修 世恒 景和 守礼 明恪 肃平 绍先 承毅 文昌 伯章 仲廷 景元 维新 彦清 文靖 季平 望舒 志远 知行 昌龄 弘济 松年 学正 维桢 延之 懋之 怀瑾 正衡 行之 维岳 宗仁 广陵 秉正 若谷 思齐 明达 廷玉 敬山 安国 绍安 靖之 建章 修明 致远 光霁 立诚 庭芳 允恭')
const women=words('玉婉 慧真 素娴 芳仪 清嘉 婉娘 素琴 令容 佩云 如兰 锦娘 湘君 玉华 琼枝 佩容 惠娘 静姝 秀兰 采蘩 令淑 若华 含章 婉如 静贞 昭和 阿瑶 竹君 琳娘 素贞 佩兰 逸梅 文秀 华英 宝珠 仙蕙 楚云 桂娘 明瑟 玉娘 瑶琴 明华 寒梅 碧玉 荣华 秀娘 延芳 敬仪 婉贞')
const brothers=words('子谦 成蹊 之恒 望川 寄舟 少游 明川 知远 瑾瑜 以安 延平 文则 昭明 平章 元礼 君昊 闻溪 临风 江宁 时雨 云澄 伯言 微之 思源 允之 嘉树 玉成 承泽 若水 谨言 安澜 晏清 世宁 怀玉 少卿 云生 望远 若愚 敬之 懋明 景云 德庆 维宁 德昭 仕林 书衡 晏之 怀安')
const sisters=words('棠梨 采芸 秋蕙 锦心 兰芝 素秋 盈袖 含英 芳苓 兰因 怀月 烟萝 宜宁 竹音 青萝 如蘅 雪衣 有容 天香 月华 云影 珠玉 芷晴 云笺 采莲 倚晴 清芷 怜秋 映雪 淑仪 榆晚 寄梅 以棠 青霜 翠微 芳辰 冬雪 拾翠 蝉衣 暮云 芸香 月舒 团圆 兰汀 怀珠 文茵 琼华 如霜')

// An office identifies a branch, not a single appointment. Two relatives
// can both rise to first rank without occupying the same ministry.
const ministries=words('吏部 户部 礼部 兵部 刑部 工部')
const circuits=words('京畿 江南 海东 河西 西川 江北 淮南 河南 浙东 北庭 岭南 湖广 云中 河东 山南 黔中 平海 南越 东川 朔方')
const guards=words('左骁骑 右骁骑 左羽林 右羽林 左金吾 右金吾')
const civil=words('尚书 侍郎 郎中 员外郎 主事 都事 司务 主簿 录事')
const province=words('总督 巡抚 布政使 参政 佥事 通判 知县 县丞 主簿')
const military=words('大将军 将军 指挥使 指挥同知 千户 百户 总旗 队正 什长')
const trades=[
  words('乡塾先生 木匠 茶农 织户 药铺掌柜 窑工 书坊刻工 船匠'),
  words('茶行东家 绸庄东家 盐商 粮行东家 瓷行东家 药材商'),
  words('使团通译 驿馆管事 使团书吏 驼队领队 贡使随员')
]
export function postTitle(a,rank=a.rank){
  const id=a.office
  if(!rank){
    if(a.job<2)return '罢官归里'
    const pool=trades[a.job-2]
    return pool[id%pool.length]
  }
  const title=a.job===1?(id<6?guards[id]:circuits[id-6]+'镇')+military[rank-1]:
    id<6?ministries[id]+civil[rank-1]:circuits[id-6]+province[rank-1]
  return ranks[rank-1]+'品'+title
}
export function clanLabel(a){
  if(!a.rank&&a.job<2)return (a.job?'罢官武将':'罢官文臣')+births[a.birth]
  return family(a.rank&&a.job>1?{...a,job:0}:a)
}

const beginnings=[
  ['家藏历代乡志，族中子弟皆习书礼','家里开始读书先习小楷，次年方许临碑','祖上曾修县志，旧宅至今留有书楼'],
  ['将门家学，孩提时便随家人出入校场','家里几代戍边，年节常在营中度过','幼时随军眷迁居数次，惯听城楼更鼓'],
  ['生在寻常巷陌，常随母亲赶早市','自幼在坊间长大，街邻多是旧相识','家在老街尽头，门前有棵百年槐树'],
  ['家里商号遍及南北，常有远客登门','自幼随商队走南闯北，能辨各地方言','家业起自水运，旧宅与商埠只隔一街'],
  ['随使团远道而来，通晓两地礼俗','自小出入使馆，常替远客指路传话','家里常有异乡客商，幼时便识中原文字']
]
const memories=[
  ['年节家宴上，常以一曲乡音迎远客。','春日踏青，常被邀请为乡人抚琴。','幼时学琴，曾随乐师到邻郡献艺。'],
  ['每逢灯市，常领着邻家的女儿们排舞。','旧年春社一场长袖舞，至今仍有人学。','拜过一位舞师，入宫前曾登台谢师。'],
  ['去年元夜，满街花灯有一半是她题的谜。','每年春日诗会，都有新作传出。','曾替乡里写过几副春联，一时传为佳话。'],
  ['及笄那年的百花绣样，至今还在乡间流传。','一手双面绣，连当地绣庄都来借过花样。','出门那天，赠乡亲的荷包都是她亲手绣的。']
]
const keepsakes=['入宫时带的那本琴谱，是母亲逐页抄的。','故乡灯会上学的几步舞，年年都跳给家人看。','入宫前临过的字帖，还搁在旧宅的窗台上。','从前跟邻家女儿学刺绣，头一件就绣了荷包。']
const service=[
  ['早年在县衙掌管粮册，遇水患曾亲赴各村清点赈粮。','初任时重修官学，亲自领人从旧仓里抢救出数百卷残书。','曾沿河查勘堤岸，绘成一幅河渠图，至今留在工部。'],
  ['少年从军，曾在风雪中带人寻回走失的粮队。','曾随军修缮烽燧，沿途驿站仍沿用他手绘的图记。','早年随军护送使节，过险关时曾亲自探路。']
]
export function buildClans(h){
  // This stream only depends on the original selection, including on migration.
  let seed=(h.seed^0x5acfd12b)>>>0
  function draw(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/4294967296)
  }
  const pick=xs=>xs[draw(xs.length)]
  const initial=h.initial??h.rows.length
  const used=new Set([...h.rows.slice(0,initial).map(r=>r.name.trim()),h.world?.kingName])
  function person(last,pool){
    const start=draw(pool.length)
    for(let k=0;k<pool.length;k++){
      const name=last+pool[(start+k)%pool.length]
      if(!used.has(name)){used.add(name);return name}
    }
    throw Error('宗亲名册重名。')
  }
  const offices=Array.from({length:26},(_,i)=>i)
  function make(r,i){
    const p=r?.p??{job:(i-initial)%2,birth:0,town:draw(13),rank:2+draw(6)}
    const {job,birth,town,rank}=p
    const last=r?surname(r.name.trim()):pick(surnames),name=person(last,men)
    const age=r?p.age+20+draw(15):38+draw(26)
    const office=offices.length?offices.splice(draw(offices.length),1)[0]:draw(26)
    const mother=(r?birth===2?'养母 ':'生母 ':'妻 ')+person(pick(surnames.replace(last,'')),women)
    const son=()=> (r?pick(['兄 ','弟 ']):'子 ')+person(last,brothers)
    const daughter=()=> (r?pick(['姊 ','妹 ']):'女 ')+person(last,sisters)
    const siblings=draw(3)===0?son()+'　'+daughter():draw(2)?son():daughter()
    let origin
    if(r){
      const arts=fineOf(p).slice(6),art=arts.indexOf(Math.max(...arts))
      origin=r.name.trim()+'，'+towns[town].name+last+'氏'+births[birth]+'，'+pick(beginnings[job])+'。'+
        (arts[art]<400?keepsakes[art]:pick(memories[art]))
    }else origin=name+'，'+towns[town].name+'人。'+pick(service[job])+'家眷随任。'
    return {name,age,job,birth,town,rank,office,mother,siblings,origin,
      ability:20+draw(81),integrity:draw(101),ambition:draw(101)}
  }
  // The original officials must keep their identities when the roster grows.
  const base=Array.from({length:initial+6},(_,i)=>make(i<initial?h.rows[i]:null,i))
  const outer=base.splice(initial)
  for(let i=0;i<initial;i++){
    const head=base[h.family?.[i]?.father??i]
    head.age=Math.max(head.age,h.rows[i].age+18)
  }
  for(const r of h.rows.slice(initial)){
    used.add(r.name)
    base.push(make(r,r.i))
  }
  return base.map((a,i)=>{
    const id=h.family?.[i]?.father
    if(id==null||id===i)return a
    const head=base[id]
    return {...head,birth:a.birth,origin:a.origin,mother:a.birth===head.birth?head.mother:a.mother}
  }).concat(outer)
}
