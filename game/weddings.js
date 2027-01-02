import {title,namedChild} from './lineage.js?v=2500'
import {personDay,ageAt} from './kin.js?v=2500'
import {record,publicDeed,familyEcho} from './records.js?v=2500'

const year=36,adult=18*year
const eligible=(d,k)=>!!k?.destiny&&d.turn-k.born>=adult
const family=(h,k)=>k.mother===h.me||k.guardian===h.me
const season=t=>Math.floor((t+6)/9)
const limit=x=>Math.max(0,Math.min(100,x))
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const refuse=why=>{throw Error(why)}
// A family has its own stream. Opening a file or trying another slot cannot
// reroll a favourite, a wedding or a letter, or affect the palace's random draw.
function draw(k,key,n){
  let x=k.seed^Math.imul(key+31,0x9e3779b1)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)%n
}
const styles=['沉静，善弈','爽朗，好骑射','细致，通医理','机敏，善理财','温厚，喜莳花','洒脱，工画','好学，擅诗文','开朗，通音律']
const households=['江南书院山长之家','京中名医之家','河西牧马世家','淮南制墨世家','南山隐士之家','蜀中琴师之家']
const names=[
  ['景明怀承知长思亦庭云行修少平清世彦伯君文元允弘子守维沐听峻言舒季','章安珩衡钧瑾宁远朔昭川松舟澜初砚朗徽泽白逸简深然恪霁礼风亭墨桓曜'],
  ['若清盈疏云听宁锦采知含初姝静素晚映书宛令思明雪微惜言怀予南曼玉绾','月荷兰华青影衣棠秋琴竹筝桐真意瑶绫宜霜香萝苓茵薇溪瑟鸢仪萤柔音岚']
]
// A permutation of pairs of characters reserves independent names for each
// child, including unchosen proposals. Selection order never changes a spouse.
function givenName(h,k,id){
  const [first,last]=names[Number(k.boy)]
  const x=(id*373+h.seed)%1024
  return first[x%32]+last[Math.floor(x/32)]+(id>=1024?String(Math.floor(id/1024)):'')
}
export function candidates(h,d,k){
  const index=d.children.indexOf(k)
  if(index<0||!eligible(d,k))return []
  const w=d.weddings[index],t=w?.turn??d.turn
  // Only collateral branches of the extra officials. No relatives from
  // another consort's household, the imperial line or either mother's clan.
  const excluded=new Set([h.world.kingName[0],h.rows[k.mother].name[0],h.rows[k.guardian]?.name[0]])
  const pool=d.court.clans.map((a,i)=>i).slice(h.rows.length)
  const traits=[...styles],origins=[...households]
  const favourite=draw(k,1,100)<[48,59,67,53,72][k.nature]?draw(k,2,3):-1
  return [0,1,2].map(choice=>{
    const key=choice*8+10
    const kin=pool.filter(i=>!excluded.has(d.court.clans[i].name[0]))
    const clan=choice<2&&kin.length?kin[draw(k,key,kin.length)]:-1
    const free=[...'叶温钟白徐严邵程樊邱洛魏贺袁唐'].filter(x=>!excluded.has(x))
    const surname=clan<0?free[draw(k,key+1,free.length)]:d.court.clans[clan].name[0]
    excluded.add(surname)
    const name=surname+givenName(h,k,index*3+choice)
    const house=clan<0?origins.splice(draw(k,key+2,origins.length),1)[0]:
      d.court.clans[clan].name+'的族'+(k.boy?'侄女':'侄')
    const trait=traits.splice(draw(k,key+3,traits.length),1)[0]
    const day=personDay(h,name,'mate/'+index+'/'+choice)
    const age=ageAt(Math.max(18,Math.floor((t-k.born)/year)+draw(k,key+4,8)-3),day,d.turn,t)
    return {name,house,trait,age,day,liked:favourite===choice,clan}
  })
}

function letter(h,d,k,text,important=false){
  if(!family(h,k))return
  let daily=0
  k.notes.unshift({turn:d.turn,text,kept:false})
  k.notes=k.notes.filter(e=>e.kept||++daily<=16)
  record(d,namedChild(d,k)+' · '+text,important?6:5,true)
}
function arrange(h,d,k,list,n,by){
  const partner=list[n],wish=list.find(p=>p.liked)
  const joy=partner===wish?1:wish?-1:0
  const harmony=55+joy*17+draw(k,40+n,15)
  d.weddings[d.children.indexOf(k)]={branch:partner.clan<0?-1:partner.clan-h.rows.length,choice:n,turn:d.turn,harmony,lastVisit:-1,children:[]}
  if(by>=0)k.bonds[by]=limit(k.bonds[by]+[-5,2,6][joy+1])
  k.mood=limit(k.mood+[-8,4,10][joy+1])
  const notice=title(d,k)+k.name+'与'+partner.name+'今日成婚。'
  publicDeed(d,k.mother,notice)
  if(!family(h,k))return record(d,notice,5)
  const reaction=joy===1?'「母妃怎么猜到的？」孩子嘴里这么问，手却早接过了那张红帖。':
    joy<0?'送亲前夜，孩子将旧日的一封信压进了匣底。「母妃，让我独自坐一会儿吧。」':
    '合卺酒才斟上，两人不约而同先去扶那只斜了的杯子，相视一笑。'
  const text=notice+'\n'+reaction
  letter(h,d,k,text,true)
  return text
}
function block(h,d,k){
  if(!eligible(d,k)||!d.children.includes(k)||!family(h,k)||d.people[h.me].dead)return '眼下不能替这孩子做主。'
  if(!d.ap)return '今日已无行动。'
  if(d.people[h.me].banUntil>d.turn)return '禁足中，不便操办。'
  return ''
}
export function wedBlock(h,d,k){
  return block(h,d,k)||(d.weddings[d.children.indexOf(k)]?'已有婚配。':'')
}
export function wed(h,d,k,n){
  const reason=wedBlock(h,d,k)
  if(reason||!int(n,0,2))refuse(reason||'请从名帖中挑选。')
  return arrange(h,d,k,candidates(h,d,k),n,h.me)
}
function ownChoice(d,k,list){
  const love=list.findIndex(p=>p.liked)
  if(love>=0)return love
  const taste=[null,/骑射|莳花/,/诗文|弈/,/骑射|理财/,/音律|工画/][k.interest]
  const weights=list.map((p,n)=>draw(k,91+n,25)+(taste?.test(p.trait)?16:0)+
    (p.clan<0?0:10-(d.court.clans[p.clan].rank||10)))
  return weights.indexOf(Math.max(...weights))
}
export function chooseMatch(h,d,k){
  const reason=wedBlock(h,d,k)
  if(reason)refuse(reason)
  const list=candidates(h,d,k)
  return arrange(h,d,k,list,ownChoice(d,k,list),h.me)
}
export const harmonyLabel=w=>w.harmony<45?'略有隔阂':w.harmony<65?'相敬如宾':w.harmony<82?'两心相契':'琴瑟和鸣'
export function visitBlock(h,d,k){
  const w=d.weddings[d.children.indexOf(k)]
  return block(h,d,k)||(!w?'尚未成婚。':w.lastVisit>=0&&season(w.lastVisit)===season(d.turn)?'本季已经团聚过了。':'')
}
// A married daughter has as much agency as a son. Each family decides a
// household matter over dinner, then sends the actual outcome one month later.
const plans=[
  ['梅雨压塌了旧学堂，西厢倒还有两间空屋。','修屋延师','腾出西厢','学生把第一本新订的书送给了先生。','夜里还要挪桌子，夫妻俩索性把自己的书房也让了出来。','木价陡涨，开课只得推到来年。'],
  ['退下来的旧医官想开义诊，只差个存药的地方。','置办药柜','亲自理方','义诊才开半月，已有十几户来还空药罐。','两个人轮流誊清方子，忙到天亮才想起没吃晚饭。','几味药受了潮，医官闭门重筛了一遍。'],
  ['府里寻出一本旧谱，谱上还夹着张褪色的戏单。','寻访老乐师','留在家中补谱','乐师听着头三句就红了眼，替他们续完了最后一折。','两人在窗下对了一夜拍子，第二日一同落下手印。','缺的一页终究没有找回来，旧戏暂时唱不成了。'],
  ['旧驿道断了桥，附近几户人家要绕行十几里。','合资修桥','先借出小船','桥上钉好最后一块木板时，正赶上孩子们放学。','府里的船夫排起班来，每日天未亮就出门接人。','春水冲走了木料，来往只好再绕些日子。'],
  ['乡中有人捧来一卷旧县志，请他们替亡故的摆渡人补一笔。','请人访旧','分头记口述','刻本问世，第一页便是几个从不识字的船工。','两份口述对不上，他们把两个说法都留下了。','作证的老人搬走了，县志里暂留了一行白。'],
  ['院里有株老梨树，枝干碰着了邻家的瓦。','请花匠移植','和邻家商议','老树挪到了巷口，来年整条街都有梨吃。','两家分了果子，也分摊了补瓦的钱。','新移的枝条没有挺过霜冻，只好从树根重新养起。'],
  ['雪封关道，行脚的商人住满了驿馆。','添置被褥','开放客院','商队开春捎来一匹素绢，信上列了二十几个人的名字。','府里一连几日支着热汤锅，最后一队也平安出了关。','被褥滞在驿路，等运到时积雪已经化了。'],
  ['邻家有位瞎眼的说书人，想把一辈子的故事传下去。','收徒传艺','请来府里讲古','小徒弟学会了第一段，师父在台下听得直点头。','两个人同记一卷书，连咳嗽停顿的地方也记了。','听书的人渐少，只留下几页零散的抄本。']
]
function album(h,d,k,w){
  const n=w.children.find(x=>d.turn-x.born>=6*year)
  const lead=n?n.name+'趴在你膝上，替长辈说起了近来最挂心的事。':'席间谈起一件家事。'
  const id=(draw(k,524,plans.length)+Math.floor((d.turn-w.turn)/year))%plans.length
  return {id,lead,topic:plans[id]}
}
function workBlock(d,w,actor,n){
  if(!int(n,1,2))return '请重新选。'
  if(d.turn-w.turn<year)return '成婚满一年后，再与孩子共商家事。'
  if(w.project&&d.turn-w.project.turn<year)return '这一年的家事已有人操持。'
  if(n===1&&d.people[actor].silver<24)return '置办费用需银 24 两。'
  return ''
}
export function matters(h,d,k){
  const w=d.weddings[d.children.indexOf(k)]
  if(!w||!family(h,k)||d.turn-w.turn<year)return null
  const p=w.project
  if(p&&d.turn-p.turn<year)return {text:p.done?'上回家事 · '+plans[p.id][p.n]+'。'+plans[p.id][p.done===1?2+p.n:5]:
    '已商定「'+plans[p.id][p.n]+'」，再过 '+(3+p.turn-d.turn)+' 旬听回信。',options:[]}
  const {lead,topic}=album(h,d,k,w)
  return {text:lead+topic[0],options:[1,2].map(n=>({n,label:topic[n],
    hint:n===1?'自付 24 两 · 事成可替家中扬名':'留给孩子做主 · 更看重彼此和睦',
    block:visitBlock(h,d,k)||workBlock(d,w,h.me,n)}))}
}
function sponsor(h,d,k,w,actor,n){
  const reason=workBlock(d,w,actor,n)
  if(reason)refuse(reason)
  const a=album(h,d,k,w)
  if(n===1)d.people[actor].silver-=24
  w.lastVisit=d.turn
  w.project={turn:d.turn,id:a.id,n,actor,done:0}
  const text='家宴 · '+a.topic[0]+'一家人商量好「'+a.topic[n]+'」。'+(n===1?'用银 24 两。':'')+'三旬后有回音。'
  letter(h,d,k,text)
  return text
}
function outcome(h,d,k,w,p){
  const chance=p.n===1?50+w.harmony/5+(k.stats[5]??500)/40:26+w.harmony*.48+k.bonds[p.actor]*.27
  p.done=draw(k,p.turn+530,100)<chance?1:2
  const good=p.done===1
  const text=plans[p.id][good?2+p.n:5]
  w.harmony=limit(w.harmony+(good?p.n===2?7:2:-3))
  k.bonds[p.actor]=limit(k.bonds[p.actor]+(good?p.n===2?6:2:-2))
  k.mood=limit(k.mood+(good?5:-3))
  if(good&&p.n===1){
    familyEcho(d,p.actor,4,1,'儿女在外行善，乡里来信致谢。')
    publicDeed(d,p.actor,'家门来信 · '+namedChild(d,k)+'一家'+plans[p.id][1]+'。'+text)
  }
  if(k.boy&&d.succession&&p.n===1){
    const i=d.children.indexOf(k),book=d.succession.merit
    book[i]=Math.min(20,Math.max(-14,(book[i]||0)+(good?2:-1)))
  }
  const cause=good?p.n===1?'家中添了好名声。':'夫妻愈发和睦。':'两人都为此有些懊恼。'
  letter(h,d,k,'家书 · '+plans[p.id][p.n]+'。'+text+cause)
}
export function npcFamily(h,d,r){
  const i=r.i,p=d.people[i]
  if(!d.ap||p.dead||p.banUntil>d.turn||d.turn%3||!d.weddings)return false
  for(const key in d.weddings){
    const w=d.weddings[key],k=d.children[key]
    if(k.guardian!==i&&k.mother!==i||family(h,k)||w.lastVisit>=0&&season(w.lastVisit)===season(d.turn))continue
    if(draw(k,820+d.turn+i,100)>=4)continue
    const n=r.nature!==3&&p.silver>80&&draw(k,831+d.turn,2)?1:2
    if(workBlock(d,w,i,n))continue
    sponsor(h,d,k,w,i,n)
    p.at=-1
    return true
  }
  return false
}

export function familyVisit(h,d,k,n=0){
  const reason=visitBlock(h,d,k)
  if(reason)refuse(reason)
  const w=d.weddings[d.children.indexOf(k)],baby=w.children.at(-1)
  if(n!==0)return sponsor(h,d,k,w,h.me,n)
  const name=candidates(h,d,k)[w.choice].name
  let text
  if(baby){
    const age=d.turn-baby.born
    text=age<year?'你刚抱过'+baby.name+'，襁褓里便伸出一只小手，紧紧攥住你的指头。':
      age<6*year?baby.name+'踮脚往你碗里添了一块酥糖，低声道「这一块留着，回去再吃。」':
      age<12*year?baby.name+'带来一幅家宴图。画上你的座位还空着，等你亲手添一笔。':
      age<18*year?baby.name+'第一次独自进宫，隔着门就喊道：「给您留的书，我一页也没让人动过。」':
      baby.name+'亲手替你把椅子挪近窗前。「小时候这把椅子有我一人高，如今倒嫌矮了。」'
  }else text=w.harmony<55?'两个人入席时各坐一头。你说起旧事，散席时他们已在商量下次同来。':
    [name+'带来一碟亲手做的点心。孩子叮嘱你尝最小的那个，说那只包得最甜。',
      '你才讲到孩子幼时的一桩糗事，'+name+'就忍不住笑弯了腰。孩子忙给你添茶，想岔开话头。'][draw(k,d.turn+60,2)]
  w.lastVisit=d.turn
  w.harmony=limit(w.harmony+4)
  k.bonds[h.me]=limit(k.bonds[h.me]+3)
  k.mood=limit(k.mood+4)
  letter(h,d,k,'家宴 · '+text)
  return text
}

const letters=[
  '两人争起书房该朝哪边开窗，末了在院里坐了一夜，数着星星等天亮。',
  '小院种下的梅树活了。信角有一笔小字，约你来年去折第一枝。',
  '随信寄来两张扇面，一面是画，另一面是和诗，墨痕还连在一处。',
  '重翻旧箱，翻出一双虎头鞋。来信问你，那只绣得一大一小的耳朵可有来历？',
  '府里试做宫中旧日的桂花糕，连做三回也不像，托人来求一张方子。'
]
const babyNames='松柏桃杏枣禾栗棠竹桐柳梨菱莲梅桂'.split('')
function oldBaby(k,w,born){
  const n=w.children.length
  const name='小'+babyNames[(draw(k,80,16)+n*7)%16]+'儿'
  return {name,boy:!!draw(k,81+n,2),born}
}
// Independent reservations, two per family. Old three-character nicknames
// remain exactly as they appeared in the original letters and birthday book.
const heads='春夏秋冬清云锦小新月乐怀朝知松玉南初安宜长思明念晨夕素青兰阿昕晓'
const ends='宁安禾枝书晴果年云舒溪满竹欢秋芽远舟荷音玉棠晴月晴明生棉星然平意'
const choices=[...new Set(ends)]
function newborn(h,k,w,born,key){
  const old=oldBaby(k,w,born),id=key*2+w.children.length
  const size=heads.length*choices.length
  const code=(id*317+h.seed)%size
  const name=heads[code%heads.length]+choices[Math.floor(code/heads.length)]+(id>=size?'儿'.repeat(Math.floor(id/size)):'')
  return {...old,name}
}
function milestones(h,d,k,w){
  for(const b of w.children){
    const age=(d.turn-b.born)/year
    if(![6,12,18,26].includes(age))continue
    const hobby=['刻章','抄书','调琴','习射','画花鸟','辨药'][draw(k,b.born,6)]
    const text=age===6?'入学了。第一次捧笔，写的就是自己的名字。':
      age===12?'迷上了'+hobby+'，捎来一封央求添置用具的信。':
      age===18?'行了成人礼，挑了一件'+hobby+'的旧物放进行装。':
      '收了个小徒弟，从前学的'+hobby+'如今也教给了别人。'
    letter(h,d,k,'家书 · '+b.name+text)
  }
}
export function weddingMorning(h,d){
  d.children.forEach((k,i)=>{
    if(!eligible(d,k))return
    const w=d.weddings[i]
    if(!w){
      // A foster or birth parent in the player's household retains the choice.
      if(family(h,k)||d.turn-k.born<adult+6||d.turn%24!==draw(k,90,24))return
      const list=candidates(h,d,k)
      const by=[k.guardian,k.mother].find(j=>j>=0&&!d.people[j].dead)??-1
      arrange(h,d,k,list,ownChoice(d,k,list),by)
      return
    }
    if(w.project&&!w.project.done&&d.turn>=w.project.turn+3)outcome(h,d,k,w,w.project)
    if(family(h,k))milestones(h,d,k,w)
    const elapsed=d.turn-w.turn
    if(elapsed===3||elapsed>0&&elapsed%year===0&&(elapsed<=year*12||elapsed%(3*year)===0)){
      const y=Math.floor(elapsed/year)
      const quarrel=draw(k,100+y,100)<(100-w.harmony)/2
      w.harmony=limit(w.harmony+(quarrel?-4:3))
      const text=quarrel?'两人为一件小事拌了嘴，夜里却都留了廊下那盏灯。':
        y===0?'新婚满月，家书上并排落着两个名字。末尾写道「新家安好，请母妃放心。」':
        letters[(draw(k,98,letters.length)+y)%letters.length]
      letter(h,d,k,'家书 · '+text)
    }
    if(elapsed<27||(elapsed-27)%year||w.children.length>=2||d.turn-(w.children.at(-1)?.born??-100)<54)return
    const age=k.boy?candidates(h,d,k)[w.choice].age:Math.floor((d.turn-k.born)/year)
    if(age>45||draw(k,200+elapsed,100)>=Math.round(9+w.harmony*.32+k.stats[0]/100))return
    const baby=newborn(h,k,w,d.turn,i)
    w.children.push(baby)
    const news='府中添了'+(baby.boy?'一子':'一女')+'，乳名「'+baby.name+'」。'
    if(family(h,k))letter(h,d,k,news,true)
    else record(d,title(d,k)+k.name+news,5)
  })
}

export function restoreWeddings(h,d,raw){
  d.weddings={}
  if(raw.v<11)return
  const bad=()=>refuse('婚配名册不完整，无法读取。')
  const book=raw.weddings
  if(!book||typeof book!=='object'||Array.isArray(book))bad()
  for(const [key,row] of Object.entries(book)){
    const k=d.children[key]
    if(!int(+key,0,d.children.length-1)||String(+key)!==key||!eligible(d,k)||!row)bad()
    const {turn,choice,harmony,lastVisit,children}=row
    if(!int(turn,k.born+adult,d.turn)||!int(choice,0,2)||!int(harmony,0,100)||
      lastVisit!==-1&&!int(lastVisit,turn,d.turn)||!Array.isArray(children)||children.length>2)bad()
    const w=d.weddings[key]={branch:int(row.branch,-1,5)?row.branch:-1,turn,choice,harmony,lastVisit,children:[]}
    if(row.project!=null){
      const {turn:started,id,n,actor,done}=row.project
      if(!int(started,turn+year,d.turn)||started>lastVisit||!int(id,0,plans.length-1)||!int(n,1,2)||
        !int(actor,0,d.people.length-1)||k.mother!==actor&&k.guardian!==actor||
        (started+3>d.turn?done!==0:!int(done,1,2)))bad()
      w.project={turn:started,id,n,actor,done}
    }
    for(const child of children){
      if(!child||!int(child.born,turn+27,d.turn)||(child.born-turn-27)%year||
        w.children.length&&child.born-w.children[0].born<54)bad()
      const original=oldBaby(k,w,child.born)
      const expected=original.name===child.name?original:newborn(h,k,w,child.born,+key)
      if(child.name!==expected.name||child.boy!==expected.boy)bad()
      w.children.push(expected)
    }
  }
}

export function weddingBranches(h,d){
  for(const [key,w] of Object.entries(d.weddings)){
    const spouse=candidates(h,d,d.children[key])[w.choice]
    w.branch=spouse.clan<0?-1:spouse.clan-h.rows.length
  }
}
