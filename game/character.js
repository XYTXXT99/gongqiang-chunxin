import { positives, hiddenTraits, rollHidden, assignConsortTraits } from './traits.js?v=200'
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
export const births = ['嫡女','庶女','养女']
export const ranks = '一二三四五六七八九'
export const base = [3,3,3,3,3,3,1,1,1,1]
export const roll = n => Math.floor(Math.random()*n)
const pick = list => list[roll(list.length)]
export const two = n => String(n).padStart(2,'0')
export const picture = (c,small=false) => c.custom || 'game/art/'+(small?'t':'P')+two(c.face)+'.webp'
export const nameOf = c => c.name.trim() || '未署名'
export const randomName = () => pick('谢沈顾宋裴叶柳崔程周陆林萧阮姜苏秦孟许晏温云薛洛徐楚江南虞傅') +
  pick('听澜 云舒 惜月 昭华 念卿 令仪 芷兰 如初 晚棠 清辞 怀瑾 亦柔 凝霜 明珠 疏影 青芜 予安 书音 玉笙 绾宁 婉清 锦书 知微 宜春 千雪 汀兰 舒窈 星晚 栖迟 清禾 玉容 清歌 寄秋 初晴 月白 照影 瑶光 灵犀 幼薇 昭宁 云岫 嘉言 采薇 芙蕖 芸 嫣 楹 照 绾 芷'.split(' '))

const jobs = ['文官','武职','民女','富商之女','异国贡女']
export const family = c => c.job<2 ? ranks[c.rank-1]+'品'+jobs[c.job]+births[c.birth]
  : c.job===2 && c.birth===2 ? '平民养女' : jobs[c.job]
export const cost = 2
export const left = c => c.budget - c.stats.reduce((n,v,i)=>n+v-base[i],0) - c.traits.length*cost
export const range = c => c.job>=2 ? [32,32] : c.rank<=3 ? [24,26] : c.rank<=7 ? [26,28] : [30,30]
export function drawFamily(previous){
  // Both the office and the household role are drawn together. No manual choice of rank.
  let next
  do {
    const job=pick([0,0,0,0,1,1,1,1,2,3,4])
    next={job,rank:job<2?1+roll(9):0,birth:job<2?pick([0,0,0,1,1,2]):0}
  } while(previous && family(previous)===family(next))
  const [min,max]=range(next)
  return {...next,budget:min+roll(max-min+1)}
}
export function story(c){
  if(c.job===2) return '离家那日，娘把攒了半年的碎银缝进了你的衣角。'
  if(c.job===3) return '父亲的商船走遍南北。头一回，他托人给你捎的是家书，没夹银票。'
  if(c.job===4) return '使团明早便要回国。今夜，你又听见了驿馆里的故乡小调。'
  if(c.birth===2) return '养母替你理好衣襟，忽然说起接你进门那天，也是这样的春雨。'
  if(c.birth===1) return '正院备了整整两箱衣裳。你只把生母绣的那只香囊贴身收好。'
  if(c.job===1) return c.rank<=3?'父亲领兵在外，送你进京的，是跟了他十年的老副将。':'从前听惯了校场的鼓声。进京第一夜，窗外只有檐铃在响。'
  return c.rank<=3?'拜帖堆了半案。父亲一张也没拆，只叫你早些歇下。':'父亲校了半辈子的书，落笔写你名字时，偏偏洇了一滴墨。'
}

// Draw an independent pool once per court, separate from portrait selection.
// A later scene can bind any slot to a consort, with her family supplied separately.
const pool=()=>Array.from({length:100},()=>assignConsortTraits())
export function fresh(){
  return {version:2,name:randomName(),age:18,...drawFamily(),face:1,custom:null,
    locked:false,stats:[...base],traits:[],hidden:rollHidden(),court:pool(),stage:'edit',tab:0}
}
export function allocate(c){
  c.stats=[...base]
  while(left(c)>0){
    const candidates=c.stats.map((value,i)=>i).filter(i=>c.stats[i]<8)
    c.stats[pick(candidates)]++
  }
}
export function randomize(c){
  Object.assign(c,drawFamily(c))
  c.name=randomName()
  c.age=18+roll(8)
  if(!c.locked){c.face=1+roll(10);c.custom=null}
  c.traits=[...new Set(Array.from({length:roll(4)},()=>roll(positives.length)))]
  c.hidden=rollHidden()
  allocate(c)
}
export const validName = text => typeof text==='string' && /^[\p{L}\p{M}· ]{1,8}$/u.test(text) && /\p{L}/u.test(text)
const within=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const validGifts=(p,n)=>p && Array.isArray(p.traits) && p.traits.length<=n &&
  new Set(p.traits).size===p.traits.length && p.traits.every(i=>within(i,0,positives.length-1)) &&
  Array.isArray(p.hidden) && p.hidden.length<=1 && p.hidden.every(k=>hiddenTraits.some(t=>t.id===k))
const fields='version name age job rank birth budget face custom locked stats traits hidden stage tab'.split(' ')
function invalid(){throw new Error('存档格式不正确，或与本版本不兼容。')}
export function validate(raw){
  let c=raw
  if(c?.version===1){
    if(!within(c.job,0,2)||!within(c.rank,1,9)||!within(c.trait,-1,5)) invalid()
    // Old characters retain their existing family and choices, and get the middle allowance.
    const [lo,hi]=range(c)
    c={...c,version:2,rank:c.job===2?0:c.rank,budget:(lo+hi)/2,
      traits:c.trait<0?[]:[c.trait],hidden:[],court:pool()}
  }
  if(!c || c.version!==2 || !['edit','done'].includes(c.stage) || !within(c.tab,0,3) ||
    typeof c.name!=='string' || c.name.length>16 || (c.stage==='done' && !validName(c.name)) ||
    !within(c.age,18,35) || !within(c.job,0,4) || !(c.job<2?within(c.rank,1,9):c.rank===0) ||
    !within(c.birth,0,2) || (c.job>=2 && c.birth!==0 && !(c.job===2&&c.birth===2)) ||
    !within(c.face,1,10) || typeof c.locked!=='boolean' || !within(c.budget,...range(c)) ||
    !validGifts(c,positives.length) || !Array.isArray(c.court) || c.court.length!==100 ||
    !c.court.every(p=>validGifts(p,2)) || !Array.isArray(c.stats) || c.stats.length!==base.length ||
    !c.stats.every((n,i)=>within(n,base[i],8)) || left(c)<0 ||
    (c.custom!==null && !(typeof c.custom==='string' && c.custom.length<=1600000 &&
      /^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/]+=*$/u.test(c.custom)))) invalid()
  return {...Object.fromEntries(fields.map(k=>[k,c[k]])),court:c.court.map(({traits,hidden})=>({traits,hidden}))}
}
