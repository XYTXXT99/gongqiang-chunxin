// Keep the order stable: save files refer to selectable traits by index.
const gift = (id,name,group,detail,bonus) => ({id,name,group,detail,bonus})
export const positives = [
  gift('memory','过目不忘','才艺','才学判定 +1',{stat:8}),
  gift('sociable','长袖善舞','交际','与妃嫔初识时好感 +4',{firstFriendship:4}),
  gift('insight','玲珑心窍','处世','心计判定 +1',{stat:4}),
  gift('beauty','天生丽质','天资','容貌判定 +1',{stat:1}),
  gift('vitality','身强体健','天资','体质判定 +1',{stat:0}),
  gift('fortune','福星高照','天资','福缘判定 +1',{stat:5}),
  gift('grace','仪态万方','天资','气质判定 +1',{stat:2}),
  gift('charm','顾盼生辉','天资','魅力判定 +1',{stat:3}),
  gift('music','琴心妙韵','才艺','音律判定 +1',{stat:6}),
  gift('dance','翩若惊鸿','才艺','舞艺判定 +1',{stat:7}),
  gift('needle','巧夺天工','才艺','刺绣判定 +1',{stat:9}),
  gift('diligence','勤学不倦','才艺','练习才艺所得 +20%',{practiceRate:.2}),
  gift('radiance','明眸善睐','交际','入宫时受关注度 +6',{attentionBonus:6}),
  gift('courtesy','知书达礼','交际','初见太后时好感 +5',{dowagerFavor:5}),
  gift('kindness','宽厚待下','交际','贴身宫女初始忠心 +6',{attendantLoyalty:6}),
  gift('tact','善解人意','交际','探望他人所得好感 +20%',{visitRate:.2}),
  gift('thrift','精打细算','处世','日常采买开销 −15%',{purchaseRate:-.15}),
  gift('reserve','谨言慎行','处世','流言造成的声望损失 −20%',{rumorLossRate:-.2}),
  gift('dowry','妆奁丰厚','处世','随身银两 +50 两',{silver:50}),
  gift('resilience','随遇而安','处世','休息时恢复的精力 +20%',{restRate:.2})
]

// Hidden traits are assigned once, never when opening a tab or reading a save.
export const hiddenTraits = [
  gift('subfertility','珠胎难结','隐性','每旬受孕概率低于 5%',{fertilityCap:.045}),
  gift('fertility','宜子之相','隐性','每次受孕机会提高 20%',{fertilityRate:.2}),
  gift('lightSleep','夜不安枕','隐性','夜间额外耗费 2 点精力',{nightEnergy:-2}),
  gift('earlyBird','晨起神清','隐性','晨起额外恢复 2 点精力',{nightEnergy:2}),
  gift('homesick','思乡情切','隐性','读家书时心绪额外恢复 5 点',{letterMood:5}),
  gift('sensitive','多愁善感','隐性','受冷落时心绪损失增加 20%',{neglectLossRate:.2})
]
const humble = gift('humble','家世低微','出身','入宫时受关注度 −8',{attentionBonus:-8})
export const lowBirth = c => c.job===2 || ((c.job===0 || c.job===1) && (c.rank===8 || c.rank===9))

export function rollHidden(c){
  // One mutually exclusive draw. 76% of characters have no hidden trait.
  const pick=hiddenTraits[Math.floor(Math.random()*25)]
  return pick ? [pick.id] : []
}
// Call only for a new consort. Read existing characters with traitsOf or effectsOf.
export function assignConsortTraits(c={}){
  const pool=positives.map((_,i)=>i)
  const r=Math.random()
  const count=r<.35?0:r<.85?1:2
  const traits=Array.from({length:count},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  return {...c,traits,hidden:rollHidden(c)}
}
export function traitsOf(c){
  const active=[...new Set(c.traits || [])].map(i=>positives[i]).filter(Boolean)
  const hidden=hiddenTraits.find(t=>c.hidden?.includes(t.id))
  if(hidden) active.push(hidden)
  if(lowBirth(c)) active.push(humble)
  return active
}

// Additions are flat unless suffixed Rate. Checks can exceed the allocation cap by one.
export function effectsOf(c){
  const stats=Array.from({length:10},(_,i)=>c.stats?.[i]??(i<6?3:1))
  const e={stats,attentionBonus:0,firstFriendship:0,dowagerFavor:0,attendantLoyalty:0,
    practiceRate:1,visitRate:1,purchaseRate:1,rumorLossRate:1,restRate:1,silver:0,
    fertilityRate:1,fertilityCap:1,nightEnergy:0,letterMood:0,neglectLossRate:1}
  for(const {bonus} of traitsOf(c)){
    for(const [key,value] of Object.entries(bonus)){
      if(key==='stat') stats[value]++
      else if(key==='fertilityCap') e.fertilityCap=value
      else e[key]+=value
    }
  }
  e.initialAttention=Math.max(0,stats[1]*2+stats[2]+stats[3]+e.attentionBonus)
  return e
}

// One turn, returned as a probability in [0, 1]. No roll takes place here.
export function pregnancyChance(c,emperor,visits){
  if(!Number.isFinite(visits) || visits<1) return 0
  const a=effectsOf(c), b=effectsOf(emperor)
  const perVisit=Math.min(.35, (.015+.012*a.stats[0]+.009*b.stats[0])*a.fertilityRate)
  const total=1-(1-perVisit)**Math.floor(visits)
  return a.fertilityCap*total
}
