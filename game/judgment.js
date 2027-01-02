import {faithOf} from './promises.js?v=2800'
import {memory,callOath,guarantees} from './inquest.js?v=2800'
import {moveHeart} from './heart.js?v=2800'
import {fineOf} from './traits.js?v=2800'
import {prestige,standing,lower} from './rank.js?v=2800'
import {householdStaff,exile} from './retinue.js?v=2800'
import {relation} from './kin.js?v=2800'

// 按 audience.js 中的皇帝次序。看不看得出、看出来后肯不肯护短、
// 真要问罪时罚得多重，分开判断。口谕分别对应存疑、偏护、问罪。
const emperors=[
  {strict:-5,mercy:18,
    doubt:'几句闲话就能定人的罪？散了罢。',
    spare:'朕知道是你。把帘子放下，今天的事，谁也不许再提。',
    blame:'朕是喜欢听好话，可也没糊涂到这份上。'},
  {strict:9,mercy:-15,
    doubt:'凭据不够。退下。',
    spare:'朕心里有数。今天免了，别让朕后悔。',
    blame:'供词留下，不必再说了。'},
  {strict:-6,mercy:12,
    doubt:'事情还没弄清楚，怎么能先处罚人呢？',
    spare:'这件事确是你做的。朕念着旧情，饶你这一回。',
    blame:'朕若只顾你，受委屈的那一个，又该去求谁？'},
  {strict:0,mercy:4,
    doubt:'这几处前后接不上，搁笔吧。',
    spare:'朕替你揭过这一页。你做过的事，朕可没忘。',
    blame:'好端端一张纸，偏要落这么个墨点。'},
  {strict:6,mercy:-6,
    doubt:'拿不出实据，就别来讨朕的旨意。',
    spare:'朕看得清楚，偏要保你这一回。退下吧。',
    blame:'朕把话放在前头，谁再求情也没用。'},
  {strict:10,mercy:-10,
    doubt:'案情未明，依例不议罚。',
    spare:'朕明知你有过，今天破例免罚。下不为例。',
    blame:'宫规写得明白。宣给各宫听。'}
]

export const defenses=[
  {label:'据理分辩',desc:'凭心计驳证词。强辩恐加罚。'},
  {label:'请人作保',desc:'求亲友开口。无人作保则不利。'},
  {label:'陈情求恕',desc:'凭魅力与旧情求皇帝宽宥。'},
  {label:'认错领罚',desc:'认下过错，争取从轻发落。'}
]
const challenges={
  rumor:'同一句话传了几道，怎知头一个开口的是谁？',
  slander:'还请陛下把那前后几句话，一起问清楚。',
  frame:'既说有人动了手脚，倒请把经手的人都叫来对一对。',
  divide:'一人听了一半，不如请两人当面对一对。',
  poison:'请陛下细查来历，莫凭一面之词定妾的罪。'
}
// 妃嫔没有目击事实就只陈情或要求追查，不能凭交情造出一份实证。
const intercede=[
  '妾同她素有往来，愿为她说一句公道话。',
  '她有几分急性子，陛下何妨慢些问？',
  '妾知道别人不肯出头。这句话，妾替她说！',
  '妾求陛下给她留一分余地。',
  '今天妾既站了出来，也就不怕落个偏心的名声。'
]
const insist=[
  '事关宫规，求陛下明察。',
  '若只顾着替她开脱，受委屈的人该向谁讨公道？',
  '求陛下查到底！这口气，妾都咽不下。',
  '陛下也想一想，受苦的是谁呀。',
  '这么多双眼睛瞧着，今天可得有个说法。'
]
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
const chance=p=>Math.random()*100<p
// A quiet year should make a new hearing different from a second charge
// tomorrow. An old save has no date, so keep its existing record intact.
export function recentOffenses(d,p){
  const elapsed=p.caseAt>=0?d.turn-p.caseAt:0
  return Math.max(0,(p.offenses||0)-Math.floor(elapsed/18))
}
const pleas={
  sister:'妾与她同出一门，明知要避嫌，还是想求陛下容她把话说完。',
  clan:'妾与她同族，不敢隐瞒。只求陛下再听她一句。',
  marriage:'两家既结了亲，妾也不敢说自己全无私心。求陛下明察。'
}
function sympathy(d,i,j,link){
  if(link< -20)return 0
  return ({sister:22,clan:14,marriage:11})[relation(d,i,j)]||0
}

// 一场问话至多让一人出面。玩家不会在不知情时自动替旁人说话。
function voices(h,d,{actor,target}){
  const list=[]
  for(const r of h.rows){
    const i=r.i,s=d.people[i]
    if(i===actor||i===target||i===h.me||s.dead||s.banUntil>d.turn)continue
    const debt=j=>faithOf(d.people[i].past,j)+memory(d,i,j)
    const a=d.links[i][actor]+debt(actor)+sympathy(d,i,actor,d.links[i][actor])
    const b=d.links[i][target]+debt(target)+sympathy(d,i,target,d.links[i][target])
    if(a===b||Math.max(a,b)<10)continue
    const will=Math.max(a,b)+Math.abs(a-b)/2+[0,4,12,9,6][r.nature]
    list.push({r,ally:a>b,will})
  }
  return list.sort((a,b)=>b.will-a.will)
}
function speaker(list,defense,evidence){
  const front=defense===1?list.find(v=>v.ally):null
  const person=front||list[0]
  if(!person)return null
  const {will,ally}=person
  const odds=24+will+(front?32:0)+(ally?-1:1)*(evidence-50)/3
  return chance(odds)?person:null
}
function npcDefense(h,d,k,list,stats){
  const r=h.rows[k.actor],s=d.people[k.actor]
  const confess=k.evidence>=85 || k.evidence>=62&&r.nature===2
  if(confess)return standing(s)>=50&&[3,4].includes(r.nature)?2:3
  if(guarantees(d,k.actor).some(({a,oath})=>a!==k.target&&oath.owner===k.actor&&
    (a!==h.me||oath.ready)&&d.people[a].banUntil<=d.turn))return 1
  if(list.some(v=>v.ally)&&(r.nature===0||r.nature===3||list[0].will>=60))return 1
  if(r.nature===4||standing(s)>45&&stats[3]>stats[4])return 2
  return k.evidence>69?3:0
}
// 受害人可以选择追究或原谅。NPC 记的是事发前的情分，避免重复计算本案的损失。
function petitionOf(h,d,k){
  if(d.people[k.target].dead)return 0
  if(k.target===h.me)return k.petition===1||k.petition===-1?k.petition:0
  const old=k.prior??d.links[k.actor][k.target]
  const temper=[0,-3,-14,17,-9][h.rows[k.target].nature]
  const feeling=(old+sympathy(d,k.actor,k.target,old))*.68+temper-9*(k.severity-1)+(k.success?-4:8)+(Math.random()-.5)*26
  return feeling>20?-1:feeling< -18?1:0
}
function punish(h,d,r,weight){
  const player=h.me===r.i
  const p=d.people[r.i],notes=[]
  const grade=[25,41,57,74].filter(t=>weight>=t).length
  const loss=Math.min(r.level,[0,0,0,1,2][grade])
  if(loss){
    notes.push('降为'+lower(h,d,r.i,loss,'涉案获罪，有失宫仪'))
  }
  if(grade===4){
    exile(h,d,r.i)
    p.at=-1
    notes.push('移居冷宫 '+(p.banUntil-d.turn)+' 旬（含本旬）')
  }else if(grade>=2){
    p.banUntil=Math.max(p.banUntil||0,d.turn+grade+1)
    p.at=-1
    notes.push('禁足 '+(p.banUntil-d.turn)+' 旬（含本旬）')
  }
  if(grade===0||grade===1&&!p.silver)notes.push('当面申诫')
  const fine=grade>0&&p.silver>0
  const notice=r.name+'受罚，'+(fine?[...notes,'罚银']:notes).join('，')+'。'
  const deduct=(key,n,minimum,label)=>{
    const before=p[key]
    p[key]=before-Math.min(n,Math.max(0,before-minimum))
    if(player&&before>p[key])notes.push(label+' −'+(before-p[key]))
  }
  deduct('silver',[0,6,10,16,24][grade],0,'银两')
  if(!loss){
    const delta=prestige(d,r.i,-[3,6,10,16,24][grade],'宫斗获罪')
    if(player&&delta)notes.push('威望 −'+(-delta))
  }
  deduct('impression',2+grade*2,-25,'皇帝印象')
  deduct('elder',1+grade*2,-r.initialRegard,'太后好感')
  const lossOfHeart=moveHeart(h,d,r.i,-[5,12,24,45,75][grade],'intrigue')
  if(player&&lossOfHeart<0)notes.push('皇帝好感 −'+(-lossOfHeart))
  return {notice,result:player?r.name+'受罚，'+notes.join('，')+'。':notice}
}

export function judge(h,d,k,choice){
  const {actor,target,evidence,severity}=k
  const r=h.rows[actor],t=h.rows[target],a=d.people[actor],b=d.people[target]
  const voicesHere=voices(h,d,k),stats=fineOf(r.p,a.gains)
  const defense=choice===undefined?npcDefense(h,d,k,voicesHere,stats):choice
  if(!Number.isInteger(defense)||!defenses[defense])throw Error('请选一句回话。')
  const plea=[challenges[k.kind],'若陛下肯听，妾想请一人作保。',
    '陛下从前肯听妾说心里话，今天还要不要念着那点情分？','是妾一时糊涂，甘愿领罚。'][defense]
  const lines=[r.name+' · '+defenses[defense].label+'「'+plea+'」']
  const oath=defense===1?callOath(h,d,k):null
  const witness=oath?.kept?{r:h.rows[oath.a],ally:true}:
    speaker(oath?voicesHere.filter(v=>v.r.i!==oath.a):voicesHere,defense,evidence)
  if(oath&&!oath.kept)lines.push(h.rows[oath.a].name+'曾许下作保之约，今天却避而不见。')
  let delta=0
  let help=0
  if(witness){
    const {r:w,ally}=witness,s=d.people[w.i]
    const influence=7+w.level+standing(s)*.08+w.e.response*2
    help=ally?influence:-influence
    const value=clamp(d.links[actor][w.i]+(ally?3:-3),-100,100)
    delta=value-d.links[actor][w.i]
    d.links[actor][w.i]=d.links[w.i][actor]=value
    const plea=ally?(pleas[relation(d,w.i,actor)]||intercede[w.nature]):insist[w.nature]
    if(oath?.kept)lines.push(w.i===h.me?'你准备好的担保书已送至御前。':w.name+'依旧约出面作保。「'+plea+'」')
    else lines.push(w.name+(ally?'替她美言':'请旨严查')+'「'+plea+'」')
  }
  // The attendant can vouch for her mistress, not invent an alibi. Her
  // intervention never erases the evidence or rules out a severe sentence.
  const maid=householdStaff(h,d,actor)[0]
  const support=maid&&maid.loyalty>=75&&maid.stats[2]>=45
  if(support){
    help+=(witness?.ally?3:6)+maid.stats[1]/20
    lines.push('贴身宫女'+maid.name+'跪了下来。「'+[
      '求陛下许奴婢取来那天的值事簿，与证词一一核对。','奴婢跟了主子这些日子，愿以身作保。',
      '主子急得话都说不全了，求陛下再听她说一句。','主子有错，奴婢也有没有查清之罪，求陛下开恩。'
    ][defense]+'」')
  }else if(defense===1&&!witness?.ally)lines.push('殿里静了片刻，无人作保。')
  const petition=petitionOf(h,d,k)
  if(petition)lines.push(t.name+(petition>0?'请求彻查。':'开口求情。'))
  else if(target===h.me&&!b.dead)lines.push(t.name+'只把知道的事说了一遍。')
  const king=emperors[h.emperorId]
  const love=d.beloved===actor?1:d.beloved===target?-1:0
  const favor=.72*(standing(a)-standing(b))+.55*(a.impression-b.impression)+
    .065*(a.affection-b.affection)+love*22
  const elder=(r.initialRegard+a.elder)-(t.initialRegard+b.elder)
  const previous=recentOffenses(d,a),repeat=Math.min(previous,4)
  if(repeat&&a.caseAt>=0)lines.push(d.turn-a.caseAt<3?'旧案的朱批还没干，新供词又送了进来。':'掌事把先前那宗案子的案卷也呈了上来。')
  const skill=(stats[4]-500)/40+r.e.response*4
  const charm=(stats[3]-500)/60+standing(a)/6
  const style=h.world.king.style[[1,0,3,2][defense]]
  const argument=[skill+25-evidence*.38,witness?.ally||support?9:-7,charm*.6,0][defense]+style*3
  const burden=20+evidence*.86+king.strict+petition*9+repeat*5-
    argument-help-favor*.13-elder*.06
  const finish=(verdict,quote,result)=>{
    lines.push('皇帝「'+quote+'」',result)
    return {text:lines.join('\n'),verdict,defense,result,petition,oath,witness:witness?{i:witness.r.i,ally:witness.ally,delta}:null}
  }
  if(defense!==3&&evidence<85&&!chance(clamp(burden,5,97)))
    return finish('clear',king.doubt,'证据不足，暂不追究。')

  // 偏袒不会抹去前过。两方的感情和威望都按裁决前的值计算。
  a.offenses=Math.min(999,previous+1)
  a.caseAt=d.turn
  const gravity=severity*11+(k.success?5:0)
  const mitigation=[evidence>=70?-9:0,0,charm*.6,10][defense]
  const mercy=.33*standing(a)+.025*a.affection+.54*favor+.09*elder+king.mercy+help*.7+
    mitigation-petition*10-gravity*.68-repeat*13-12
  // Knowing pardons can still happen, but a string of fresh convictions
  // (especially serious ones) eventually exhausts even a favourite's credit.
  const ceiling=clamp(96-repeat*15-Math.max(0,severity-2)*9,8,96)
  if(chance(clamp(mercy,0,ceiling)))
    return finish('pardon',king.spare,'罪已坐实，皇帝免了'+r.name+'的处罚。')
  const clan=d.court?.clans[actor]??r.p
  const family=clan.rank?5-clan.rank:clan.job<=2?-3:0
  const weight=gravity+evidence*.1+king.strict+petition*8+repeat*(severity<3?4:6)-
    favor*.16-elder*.08-family-r.level-help*.65-mitigation
  const {result,notice}=punish(h,d,r,weight)
  return {...finish('punish',king.blame,result),notice}
}
