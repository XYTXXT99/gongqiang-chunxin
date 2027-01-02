import {fineOf} from './traits.js?v=2800'
import {favoredArt} from './lantern.js?v=2800'
import {moveHeart} from './heart.js?v=2800'
import {prestige} from './rank.js?v=2800'

export const styles=[
  {name:'稳妥',hint:'循旧例，少有差池'},
  {name:'出新',hint:'临场求变，成败难料'},
  {name:'应景',hint:'扣合节意，看重筹备'}
]
// In the same order as kings in audience.js. Public tastes, not private standing.
const tastes=[
  {fit:[-2,7,2],hint:'最爱新花样'},
  {fit:[6,-2,1],hint:'喜欢干净稳当'},
  {fit:[2,0,6],hint:'看重应节的心意'},
  {fit:[-2,6,3],hint:'最赏别出心裁'},
  {fit:[1,7,-1],hint:'欣赏敢出新的胆气'},
  {fit:[7,-4,2],hint:'最重循礼稳妥'}
]
export function preferredStyle(h){
  const fit=tastes[h.emperorId].fit
  return fit.indexOf(Math.max(...fit))
}
export function taste(h){
  const art=['琴音','舞姿','诗文','绣艺'][favoredArt[h.emperorId]]
  return '陛下偏爱'+art+'，'+tastes[h.emperorId].hint+'。'
}
const replies=[
  ['可惜了，好端端的兴致。','刚才恍了神，倒觉得收尾这一下有趣。','刚才朕还在同人说话，反倒让你勾住了。','去把名笺给朕，这个名字要记牢了。'],
  ['到此为止。','嗯，退下吧。','收得好，多一分便嫌多。','别急着传下一位，朕再想一想。'],
  ['下次熟些再来，别叫人替你捏把汗。','费心了，回席用些热的。','母后看得连茶都忘了喝。','连廊下守门的都探头瞧了，好啊。'],
  ['可惜，末了把原先的意思丢了。','章法不错，倒像在哪里见过。','妙在末了这一转，朕没猜着。','笔墨拿来，朕忽然得了两句诗。'],
  ['怎么临到跟前，自己先怯了？','有几分底子，再练练。','满殿的人都看着，你倒镇得住。','好，朕要亲自敬你一盏！'],
  ['呈进来之前，就该再过一遍。','礼数都到了。','有心思，也守得住规矩。','传礼官，来岁照此例办。']
]
const closeReplies=[
  ['刚才瞧朕那一眼，倒误了你。','你眼里有笑，朕就知道是你。','你倒会吊朕的胃口，散席后别急着走。','还叫他们唱什么名，朕闭眼也认得你。'],
  ['朕瞧见了，回去再练。','不必再行礼，过来坐。','嗯，朕知道你做得到。','这份心意，朕想私下收着。'],
  ['手怎么这样凉，先到朕身边来。','坐近些，给你留了块糕。','费了多少个晚上才成的？','明年今天，朕还想与你一道过。'],
  ['你自己也觉出那一处不妥了吧？','你的心思，朕倒猜中了一半。','这一处留白，是等朕来补么？','回去替朕磨墨，今晚咱们合题一首。'],
  ['先别急着认错，回去找出错在哪儿。','你还有几分本事藏着呢。','看你扬眉，朕就知道你拿得准。','朕刚才带头叫好，你听见没有？'],
  ['朕信你用心了，只是礼前还须仔细。','辛苦了，朕给你留了座。','满殿都看礼数，朕倒看出你的用心。','礼单让他们留着，这份心意朕自己记。']
]
function reply(h,d,i,event,tier,variation){
  const id=h.emperorId,p=d.people[i]
  if(d.beloved===i||p.affection>=700)return closeReplies[id][tier]
  if(p.affection<0&&tier>=2)return '这一回，倒是朕小瞧了你。'
  if(variation<.55){
    if(tier===0)return event.miss
    if(tier>=2)return event.praise
  }
  return replies[id][tier]
}

// The festival date and the original audition number fix one draw per guest.
// Reloading or changing the order of guests does not change the draw.
function draw(h,d,i,event){
  const guest=h.rows[i].index??i
  let x=h.seed^Math.imul(d.turn+1,0x9e3779b1)^Math.imul(guest+17,0x6d2b79f5)
  // A movable birthday can fall on another holiday. Keep one draw per feast.
  if(event.royal&&event.month!==event.id)x^=0x66110
  x=Math.imul(x^(x>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return (x^(x>>>15))>>>0
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const titles=['失手','平平','出彩','惊艳']

export const gradeOf=score=>score<45?0:score<67?1:score<85?2:3

export function tributeResult(h,d,i,event,entry,style){
  const p=d.people[i],r=h.rows[i]
  if(!p||!r||p.dead||p.banUntil>d.turn||!valid(entry?.art,3)||!valid(entry.prep,2)||!valid(style,2))
    throw Error('请核对献礼名册。')
  const {art,prep}=entry,id=h.emperorId
  const skill=fineOf(r.p,p.gains)[6+art]
  const roll=draw(h,d,i,event),luck=(roll&65535)/32768-1
  const route=[4+luck*5+r.e.etiquette,2+luck*18+r.e.response,prep*5-3+luck*10][style]
  const favor=tastes[id].fit[style]+(art===favoredArt[id]?5:0)
  const merit=18+skill*.062+prep*6+(p.energy-60)/10+3*r.e.performance
  // Leave room to distinguish fully trained guests when several reach 999.
  const raw=merit+route+favor
  const score=clamp(Math.round(raw>85?85+(raw-85)/2:raw),0,100)
  const tier=gradeOf(score)
  // Judge in the relationship they had on arrival, before granting the reward.
  const line=reply(h,d,i,event,tier,(roll>>>16)/65536)
  const old=p.impression
  p.impression=clamp(old+[-3,0,2,3][tier],-25,25)
  const heart=moveHeart(h,d,i,[-7,2,8,14][tier],'tribute')
  // Once the court already expects a brilliant performance, applause
  // still wins affection, but carries less weight on the next appointment.
  const acclaim=p.office>=6&&old>=16?[-3,0,2,4]:[-3,1,4,7]
  const honor=prestige(d,i,acclaim[tier],event.name+'献礼')
  const changes='御前印象 '+signed(p.impression-old)+'　皇帝好感 '+signed(heart)+'　威望 '+signed(honor)
  return {score,tier,title:titles[tier],line,changes}
}
