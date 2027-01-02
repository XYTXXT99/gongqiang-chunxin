// Keep the order stable: save files refer to selectable traits by index.
// Leave old picks in place when loading, but never roll a dormant effect.
const pendingIds = new Set(['peace','homesick','sensitive'])
function gift(id,name,group,detail,bonus){
  const pending=pendingIds.has(id)
  return {id,name,group,detail:detail+(pending?'（暂未生效）':''),bonus,pending}
}
export const positives = [
  gift('memory','过目不忘','才艺','才学 +100',{stat:8}),
  gift('sociable','长袖善舞','交际','与妃嫔初识时好感 +4',{firstFriendship:4}),
  gift('insight','玲珑心窍','处世','心计 +100',{stat:4}),
  gift('beauty','天生丽质','天资','容貌 +100',{stat:1}),
  gift('vitality','身强体健','天资','体质 +100',{stat:0}),
  gift('fortune','福星高照','天资','福缘 +100',{stat:5}),
  gift('grace','仪态万方','天资','气质 +100',{stat:2}),
  gift('charm','顾盼生辉','天资','魅力 +100',{stat:3}),
  gift('music','琴心妙韵','才艺','音律 +100',{stat:6}),
  gift('dance','翩若惊鸿','才艺','舞艺 +100',{stat:7}),
  gift('needle','巧夺天工','才艺','刺绣 +100',{stat:9}),
  gift('diligence','勤学不倦','才艺','练习才艺获得的提升 +20%',{practiceRate:.2}),
  gift('radiance','明眸善睐','交际','入宫时受关注度 +6',{attentionBonus:6}),
  gift('courtesy','知书达礼','交际','初见太后时好感 +5',{dowagerFavor:5}),
  gift('kindness','宽厚待下','交际','宫女初始忠诚 +6，替你购买物品的跑腿费减少 3 两',{attendantLoyalty:6}),
  gift('tact','善解人意','交际','探望他人所得好感 +20%',{visitRate:.2}),
  gift('thrift','精打细算','处世','日常采买开销 −15%',{purchaseRate:-.15}),
  gift('reserve','谨言慎行','处世','流言、进谗与离间造成的损失 −20%',{rumorLossRate:-.2}),
  gift('dowry','嫁妆丰厚','处世','随身银两 +50 两',{silver:50}),
  gift('resilience','随遇而安','处世','休息时恢复的精力 +20%',{restRate:.2}),
  gift('voice','声如莺啭','天资','献艺表现 +1',{performance:1}),
  gift('presence','神采照人','天资','入宫时受关注度 +4',{attentionBonus:4}),
  gift('stamina','精力充沛','天资','晨起额外恢复 2 点精力',{nightEnergy:2}),
  gift('poise','游刃有余','才艺','献艺表现 +1',{performance:1}),
  gift('recite','出口成章','才艺','临场应变 +1',{response:1}),
  gift('ceremony','娴于礼乐','才艺','殿前礼仪 +1',{etiquette:1}),
  gift('ease','落落大方','交际','殿前礼仪 +1',{etiquette:1}),
  gift('warmth','和颜悦色','交际','与妃嫔初识时好感 +3',{firstFriendship:3}),
  gift('elder','敬老承欢','交际','初见太后时好感 +3',{dowagerFavor:3}),
  gift('composure','处变不惊','处世','临场应变 +1',{response:1}),
  gift('frugal','量入为出','处世','日常采买开销 −10%',{purchaseRate:-.10}),
  gift('peace','心宽自安','处世','受冷落时心绪损失减少 20%',{neglectLossRate:-.2})
]

// These ids, not the localized names, are saved. They cannot be picked in the editor.
export const hiddenTraits = [
  gift('subfertility','不易怀孕','隐性','每旬受孕概率低于 5%',{fertilityCap:.045}),
  gift('fertility','容易怀孕','隐性','每次受孕机会提高 20%',{fertilityRate:.2}),
  gift('lightSleep','夜不安枕','隐性','夜间额外耗费 2 点精力',{nightEnergy:-2}),
  gift('earlyBird','晨起神清','隐性','晨起额外恢复 2 点精力',{nightEnergy:2}),
  gift('homesick','思乡情切','隐性','读家书时心绪额外恢复 5 点',{letterMood:5}),
  gift('sensitive','多愁善感','隐性','受冷落时心绪损失增加 20%',{neglectLossRate:.2}),
  gift('fright','当众易紧张','隐性','献艺表现 −1',{performance:-1}),
  gift('restless','心浮气躁','隐性','殿前礼仪 −1',{etiquette:-1}),
  gift('hesitant','踌躇不决','隐性','临场应变 −1',{response:-1}),
  gift('silverTongue','口齿伶俐','隐性','临场应变 +1',{response:1}),
  gift('unsteady','顾此失彼','隐性','献艺表现 −1，殿前礼仪 −1',{performance:-1,etiquette:-1}),
  gift('stiff','拘于成规','隐性','殿前礼仪 +1，临场应变 −1',{etiquette:1,response:-1}),
  gift('untamed','不拘小节','隐性','殿前礼仪 −1，临场应变 +1',{etiquette:-1,response:1}),
  gift('remote','不善言辞','隐性','与妃嫔初识时好感 −4',{firstFriendship:-4}),
  gift('wasteful','挥金如土','隐性','日常采买开销 +25%',{purchaseRate:.25}),
  gift('gossip','口无遮拦','隐性','流言、进谗与离间造成的损失 +25%',{rumorLossRate:.25}),
  gift('gifted','触类旁通','隐性','练习才艺获得的提升 +15%',{practiceRate:.15}),
  gift('lazy','三日打鱼','隐性','练习才艺获得的提升 −15%',{practiceRate:-.15}),
  gift('frail','体弱多病','隐性','体质 −60',{offset:[0,-60]}),
  gift('awkward','举止拘谨','隐性','气质 −50',{offset:[2,-50]}),
  gift('offkey','不擅音律','隐性','音律 −40',{offset:[6,-40]})
]
const origins={
  humble:gift('humble','家世低微','出身','入宫时受关注度 −8',{attentionBonus:-8}),
  noble:gift('noble','官宦世家','出身','入宫时受关注度 +4',{attentionBonus:4}),
  wealthy:gift('wealthy','家境富裕','出身','随身银两 +40 两',{silver:40}),
  traveler:gift('traveler','行远见广','出身','临场应变 +1',{response:1})
}
const pregnancy={...gift('pregnant','身怀有孕','状态','怀孕期间不会再次怀孕',{fertilityCap:0}),special:true}
const recovery={...gift('postpartum','产后休养','状态','产后休养期间不会再次怀孕',{fertilityCap:0}),special:true}
export const lowBirth = c => c.job===2 || ((c.job===0 || c.job===1) && (c.rank===8 || c.rank===9))
export function familyTrait(c){
  if(lowBirth(c)) return origins.humble
  if(c.job===3) return origins.wealthy
  if(c.job===4) return origins.traveler
  if((c.job===0||c.job===1) && (c.rank===1||c.rank===2)) return origins.noble
  return null
}

export const traitLimit=6
const hiddenById=new Map(hiddenTraits.map(t=>[t.id,t]))
const exclusive=[
  ['subfertility','fertility'],['lightSleep','earlyBird'],['sensitive','peace'],
  ['hesitant','silverTongue','composure'],['stiff','untamed'],['remote','sociable'],
  ['fright','poise'],['gossip','reserve'],['gifted','lazy'],['lazy','diligence'],
  ['wasteful','thrift'],['wasteful','frugal'],['restless','composure'],
  ['frail','vitality'],['awkward','grace'],['awkward','ease'],['offkey','music']
]
const clashes=(a,b)=>exclusive.some(group=>group.includes(a)&&group.includes(b))
function accepts(active,t){
  return !!t && active.length<traitLimit && !active.some(a=>a.id===t.id||clashes(a.id,t.id))
}
function ordinary(c){
  const origin=familyTrait(c)
  const active=origin?[origin]:[]
  for(const key of c.hidden||[]){
    const t=hiddenById.get(key)
    if(accepts(active,t))active.push(t)
  }
  for(const index of c.traits||[]){
    const t=positives[index]
    if(accepts(active,t))active.push(t)
  }
  return active
}
export const ordinaryCount=c=>ordinary(c).length
export const canPick=(c,index)=>Number.isInteger(index)&&accepts(ordinary(c),positives[index])
// Birth is derived, so changing the family cannot leave a stale rule on the character.
export function fitChoices(c){
  const p={...c,traits:[]}
  for(const index of c.traits||[]) if(canPick(p,index))p.traits.push(index)
  return p.traits
}
export function traitsOf(c){
  const active=ordinary(c)
  const pregnant=c.pregnant || (typeof c.pregnancy==='object' ? c.pregnancy?.active || c.pregnancy?.weeks>0 : c.pregnancy)
  if(pregnant)active.push(pregnancy)
  else if(c.postpartum)active.push(recovery)
  else if(c.recovering)active.push({...recovery,id:'recuperating',name:'小产静养'})
  return active
}

// Draw only at creation. Conditional and hidden traits occupy ordinary places but cost no points.
export function rollHidden(c={}){
  const r=Math.random()
  const count=r<.49?0:r<.89?1:2
  const active=ordinary({...c,hidden:[]})
  const hidden=[]
  for(let n=0;n<count;n++){
    const options=hiddenTraits.filter(t=>!t.pending&&accepts(active,t))
    if(!options.length)break
    const t=options[Math.floor(Math.random()*options.length)]
    hidden.push(t.id)
    active.push(t)
  }
  return hidden
}
export function assignConsortTraits(c={}){
  const p={...c,traits:[],hidden:rollHidden({...c,traits:[]})}
  const r=Math.random()
  const count=[.24,.48,.68,.83,.92,.97,1].findIndex(cut=>r<cut)
  for(let n=0;n<count;n++){
    const options=positives.map((_,i)=>i).filter(i=>!positives[i].pending&&canPick(p,i))
    if(!options.length) break
    p.traits.push(options[Math.floor(Math.random()*options.length)])
  }
  return p
}

// Stats show the final check value. Rate fields are multipliers, all other bonuses additive.
export function effectsOf(c){
  const stats=Array.from({length:10},(_,i)=>c.stats?.[i]??(i<6?3:1))
  const e={stats,offsets:stats.map(()=>0),attentionBonus:0,firstFriendship:0,dowagerFavor:0,attendantLoyalty:0,
    practiceRate:1,visitRate:1,purchaseRate:1,rumorLossRate:1,restRate:1,silver:0,
    fertilityRate:1,fertilityCap:1,nightEnergy:0,letterMood:0,neglectLossRate:1,
    etiquette:0,response:0,performance:0}
  for(const {bonus} of traitsOf(c)){
    for(const [key,value] of Object.entries(bonus)){
      if(key==='stat')stats[value]++
      else if(key==='offset')e.offsets[value[0]]+=value[1]
      else if(key==='fertilityCap')e.fertilityCap=Math.min(e.fertilityCap,value)
      else e[key]+=value
    }
  }
  e.initialAttention=Math.max(0,stats[1]*2+stats[2]+stats[3]+e.attentionBonus)
  return e
}

// The editor spends whole ranks. Remainders, partial penalties and later
// practice apply only after the rank has been converted to its full value.
export function fineOf(p,gains=[]){
  const {stats,offsets}=effectsOf(p)
  return stats.map((rank,i)=>{
    const value=rank*100+(p.tails?.[i]??0)+offsets[i]+(gains[i]??0)
    return Math.min(999,Math.max(0,Math.floor(value)))
  })
}

export function pregnancyChance(c,emperor,visits){
  if(!Number.isFinite(visits) || visits<1) return 0
  const a=effectsOf(c)
  const health=fineOf(c,c.gains)[0]/100
  const royalHealth=fineOf(emperor,emperor.gains)[0]/100
  // One shared game curve, applied before compounding multiple visits.
  const years=Math.max(0,(c.age??18)-29)
  const ageFactor=Math.max(0,1-years*.027-Math.max(0,years-7)*.041)
  const perVisit=Math.min(.35, (.015+.012*health+.009*royalHealth)*a.fertilityRate*ageFactor)
  const total=1-(1-perVisit)**Math.floor(visits)
  return a.fertilityCap*total
}
