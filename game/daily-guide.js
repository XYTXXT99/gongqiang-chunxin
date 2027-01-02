// Read-only, deliberately small list of decisions based on actual saved state.
// It never predicts an unknown culprit or guarantees a promotion.
import {dangerActive,lethalRiskCeiling} from './intrigue.js?v=3000'
import {caseSignal} from './inquest.js?v=3000'
import {chapter} from './chronicle.js?v=3000'
import {request} from './years.js?v=3000'
import {hasBirthday} from './birthday.js?v=3000'
import {taskBlock,constraint,need,atDesk} from './rank.js?v=3000'
export function dailyAdvice(h,d){
  const i=h.me,p=d.people[i],out=[],canAct=atDesk(d)
  const add=(action,label,detail,n=0,disabled=false)=>out.push({action,label,detail,n,disabled})
  if(p.dead||d.chronicle?.closed>=0)return []
  if(dangerActive(d,i))add('schemeProtect',p.wardUntil>d.turn?'警讯 · 已设防':'警讯 · 优先防备',
    '尚不知来路；本宫致命风险上限 '+lethalRiskCeiling(d,i)+'%。',0,!canAct)
  const deadline=p.serviceBook.notice>=0?p.serviceBook.notice+9-d.turn:0
  if(deadline>0&&deadline<=9)add('rankBook','复审将近',deadline+'旬后复审；查看本季要完成的事。')
  const letter=request(h,d)
  if(letter)add('yearRead','家书待回复',letter.name+' · 余 '+letter.days+' 旬，未回复不会替你决定。',0,!canAct)
  const old=caseSignal(d,i)
  if(old)add('coldFiles','旧案待处理',old+'；呈报、暂缓或结案由你选择。',0,!canAct)
  if(hasBirthday(d))add('birthdayOpen','生辰待查看','查看寿帖、贺礼与赴宴安排。',0,!canAct)
  const scene=chapter(h,d)
  if(scene)add('chronicle','流年新章',scene.title+'；可先阅读，选择消耗1次行动。')
  if(p.energy<30)add('arts','先休息','精力 '+p.energy+'，可恢复后再做其他事。',0,!canAct)
  if(out.length<3&&p.office<9){
    const missing=need[p.office]-p.honor
    const text=constraint(h,d,i)
    add('rankBook',missing>0?'了解晋封进度':'威望已足 · 查看条件',
      (missing>0?'还差 '+missing+' 威望。':'')+(text||(!taskBlock(d,i)?'本月还有宫务可做。':'也可通过相见、家事和实际表现积累。')))
  }
  if(out.length<3)add('arts','自由安排日常','练习、休息及连续日常；不代答剧情。',0,!canAct)
  if(out.length<3)add('almanac','看看宫历','节庆、生日、前朝；不急着推进时间。')
  return out.slice(0,4)
}
