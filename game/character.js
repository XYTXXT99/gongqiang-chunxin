export const portraits = '海棠照水 金铃逐风 春山初见 霁月流光 紫藤晚照 丹阙惊鸿 杏雨初晴 沧海明珠 墨竹疏影 绛雪凝香'.split(' ')
export const attributes = '体质 容貌 气质 魅力 心计 福缘 音律 舞艺 才学 刺绣'.split(' ')
export const grades = [
  '孱弱 柔弱 无恙 康健 健朗 强健 充沛 非凡',
  '朴拙 平淡 清秀 秀美 娇俏 明艳 绝丽 倾城',
  '拘谨 生涩 端庄 娴雅 秀雅 脱俗 高华 出尘',
  '木讷 内敛 可亲 灵动 动人 迷人 夺目 摄心',
  '懵懂 单纯 知礼 通透 聪敏 机巧 深沉 玲珑',
  '微薄 浅淡 平顺 顺遂 有福 吉庆 祥瑞 天佑',
  ...Array(4).fill('初学 入门 上手 纯熟 精通 出众 卓越 绝伦')
].map(line => line.split(' '))
export const traits = [
  ['过目不忘','一眼看过的席次与名帖，都记得分明。'],
  ['长袖善舞','陌生人面前，也能把冷场的闲话接下去。'],
  ['玲珑心窍','几句寒暄，便能听出旁人的言外之意。'],
  ['天生丽质','不施脂粉，也常引人驻足回眸。'],
  ['身强体健','舟车劳顿之后，比旁人恢复得快些。'],
  ['福星高照','无意中走错一条路，亦可能遇上好事。']
]
export const jobs = ['文官','武职','平民']
export const births = ['嫡女','庶女','养女']
export const ranks = '一二三四五六七八九'
export const base = [3,3,3,3,3,3,1,1,1,1]
export const roll = n => Math.floor(Math.random()*n)
const pick = list => list[roll(list.length)]
export const two = n => String(n).padStart(2,'0')
export const picture = (c,small=false) => c.custom || 'game/art/'+(small?'t':'P')+two(c.face)+'.webp'
export const family = c => (c.job===2?'平民之':ranks[c.rank-1]+'品'+jobs[c.job])+ (c.job===2 && c.birth===0?'女':births[c.birth])
export const nameOf = c => c.name.trim() || '未署名'
export const left = c => 20 - c.stats.reduce((total,v,i)=>total+v-base[i],0) - (c.trait<0 ? 0 : 2)
export const randomName = () => pick('谢沈顾宋裴叶柳崔程周陆林萧阮姜苏秦孟许晏温云薛洛徐楚江南虞傅') +
  pick('听澜 云舒 惜月 昭华 念卿 令仪 芷兰 如初 晚棠 清辞 怀瑾 亦柔 凝霜 明珠 疏影 青芜 予安 书音 玉笙 绾宁 婉清 锦书 知微 宜春 千雪 汀兰 舒窈 星晚 栖迟 清禾 玉容 清歌 寄秋 初晴 月白 照影 瑶光 灵犀 幼薇 昭宁 云岫 嘉言 采薇 芙蕖 芸 嫣 楹 照 绾 芷'.split(' '))
export function fresh(){
  return {version:1, name:randomName(), age:18, job:0, rank:3, birth:0, face:1, custom:null,
    locked:false, stats:[...base], trait:-1, stage:'edit', tab:0}
}
export function allocate(c){
  c.stats=[...base]
  while(left(c)>0){
    const candidates=c.stats.map((value,i)=>i).filter(i=>c.stats[i]<8)
    c.stats[pick(candidates)]++
  }
}
export function randomize(c){
  c.name=randomName()
  c.age=18+roll(8)
  c.job=roll(3)
  c.rank=1+roll(9)
  c.birth=pick(c.job===2?[0,2]:[0,1,2])
  if(!c.locked){ c.face=1+roll(10); c.custom=null }
  c.trait=roll(traits.length+1)-1
  allocate(c)
}
export const validName = text => typeof text==='string' && /^[\p{L}\p{M}· ]{1,8}$/u.test(text) && /\p{L}/u.test(text)
const within = (n,a,b) => Number.isInteger(n) && n>=a && n<=b
export function validate(c){
  if(!c || c.version!==1 || !['edit','done'].includes(c.stage) || !within(c.tab,0,3) ||
    typeof c.name!=='string' || c.name.length>16 || (c.stage==='done' && !validName(c.name)) ||
    !within(c.age,18,35) || !within(c.job,0,2) || !within(c.rank,1,9) ||
    !within(c.birth,0,2) || (c.job===2 && c.birth===1) || !within(c.face,1,10) ||
    typeof c.locked!=='boolean' || !within(c.trait,-1,traits.length-1) ||
    !Array.isArray(c.stats) || c.stats.length!==base.length ||
    !c.stats.every((n,i)=>within(n,base[i],8)) || left(c)<0 ||
    (c.custom!==null && !(typeof c.custom==='string' && c.custom.length<=1600000 &&
      /^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/]+=*$/u.test(c.custom))))
      throw new Error('存档格式不正确，或与本版本不兼容。')
  return Object.fromEntries(Object.keys(fresh()).map(k=>[k,c[k]]))
}
