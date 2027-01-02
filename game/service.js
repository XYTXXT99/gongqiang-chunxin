import {faceCounts,faceIds} from './face-catalog.js?v=3100'
import {ageAt,personDay} from './kin.js?v=3100'
import {fineOf} from './traits.js?v=3100'
import {prestige} from './rank.js?v=3100'
import {record} from './records.js?v=3100'
import {condition} from './lantern.js?v=3100'

// One regular contact at each office. Names, temperaments and faces are
// drawn at appointment. Opening the roster and reading a save never reroll.
const posts=[
  {
    role:'侍卫',key:'watch',age:20,span:15,faces:faceCounts.guards,
    names:'陆峥 秦朔 段明远 方临川 燕行舟 顾承钧 罗毅 霍景和 章淮 孟知衡 薛恪 裴云骁'.split(' '),
    nature:['沉稳','严谨','爽直'],
    hello:['卑职在门外候命。是要添人，还是要看门簿？','值牌和门簿都带来了，请您过目。','东边角门已落了闩，您只管放心。'],
    defense:'加派巡夜',effect:'防栽赃、下毒',fee:3,
    done:['他把歇脚的长凳搬到廊下。两班换岗时，角门也有人照看。','他在门上多挂了一盏灯，打更声渐渐近了。','两盏灯在屋檐下交错，巡夜的脚步绕过宫墙。'],
    duty:'核对门籍',
    detail:['他指着一行淡墨。原来轿夫换了班，名册上却还是旧人的名。','你看清两张相似的腰牌，才知错在刻痕深浅。','你和他核过交班的时辰，补齐了门簿上漏记的一笔。'],
    ask:'角门漏雨，一处灯罩破了，门簿也淋湿了。库里那匹油布只够先补一处。',
    answers:[
      ['先护风灯','往后巡夜多一旬','他把补好的灯挂在门洞下。隔着雨幕，你也认得那一圈微光。','角门那盏灯还亮着，雨再大也不怕了。'],
      ['先护门簿','核对门籍多得 1 威望','他用余下的布角包住笔管。从此再无一笔墨迹洇开。','新抄的门簿，就夹在您赏的油布里。']
    ],
    close:'您若听见一长两短三下梆子，就是卑职带人巡回来了。'
  },
  {
    role:'太监',key:'whisper',age:24,span:23,faces:faceCounts.eunuchs,
    names:'福顺 顺喜 来安 进宝 常禄 双全 添寿 广平 元吉 祥生 进忠 长贵'.split(' '),
    nature:['圆融','精细','厚道'],
    hello:['奴才跑了半天腿，就等您一句吩咐。','您的份例，奴才另夹了一张红签。','廊下风大，您隔着帘子吩咐就成。'],
    defense:'拦下闲话',effect:'防流言、进谗、离间',fee:2,
    done:['他把传话的叫到一处，约好只照原话回报。','他笑着添了两盏茶，话头便从各宫的私事转到了戏文上。','他把口信另抄一份送回，谁也不好再往里添字。'],
    duty:'折领宫物',
    detail:['本月余下的灯油还未开封，他拿回去折了银子。','他展开库房的收条，帐缦省下的余料都折作了银子。','他把用不完的香饼按惯例折银，一起奉上库房的凭条。'],
    ask:'新来的小太监伶俐得很，跟奴才学哪样好？',
    answers:[
      ['学传口谕','往后拦闲话多一旬','孩子先把长长一段口谕背给你听，连停顿都学得一丝不差。','那孩子传话前总要再问一句，谁说的，什么时候说的。'],
      ['学打算盘','折领宫物多得 2 两','小太监捧着算盘挨到你跟前，拨出来的头一笔正是你宫里的余料钱。','您教出来的小账房，现在一边走一边就把账算清了。']
    ],
    close:'旧年您随口说的事，别人许是忘了，奴才还记在心上。'
  },
  {
    role:'太医',key:'check',age:38,span:16,faces:faceCounts.physicians,
    names:'周怀素 沈知微 江仲平 许景明 孙谨 林修远 温衡 陶济 陆青岩 程闻 纪长宁 陈安和'.split(' '),
    nature:['谨慎','温和','耿直'],
    hello:['臣已带了药簿，容臣逐样核过。','昨夜睡得可安稳？臣听您慢慢说。','臣只照脉案说话，您可别嫌臣啰嗦。'],
    defense:'查验药膳',effect:'防下毒',fee:3,
    done:['他仔细核对了膳房与药房的印记，另留一页给值夜的人。','药匣重新上了封签，膳房也留了专人照看。','他把今天的药膳一一记下，嘱人下次仍照此查验。'],
    duty:'请脉调养',
    detail:['他将两次脉案并在一处，叮嘱你留一段清静时辰。','屏风前的香燃尽了。太医收起脉枕，轻声让人放下帐子。','他把起居簿递给宫人，临走时特意放轻了脚步。'],
    ask:'旧医案散在几只箱笼里，臣想趁这几日抄出一册常用的。您看先理哪本？',
    answers:[
      ['先理药膳簿','往后验药多一旬','他重订了膳簿，连交接时辰也一笔笔补上了。','新膳簿上的字大了一倍，值夜也看得清。'],
      ['先理起居簿','调养多恢复 8 精力','他将你睡得最安稳的几个日子标了出来，细细问过那几晚的起居。','您的起居簿，臣每次出诊都带着。']
    ],
    close:'您有事总爱先说没关系。今天且让臣听一句实话。'
  }
]
const valid=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const month=t=>Math.floor(t/3)
const invalid=()=>{throw Error('值房名册不完整，无法读取。')}
export function buildService(rng,usedOfficers){
  const draw=max=>Math.floor(rng()*max)
  return {watch:0,whisper:0,check:0,officers:posts.map((post,k)=>{
    const id=draw(post.names.length),used=usedOfficers?.[k],all=Array.from({length:post.faces},(_,i)=>i+1)
    const unused=used?all.filter(n=>!used.has(n)):all,pool=unused.length?unused:all
    const face=pool[draw(pool.length)];used?.add(face)
    return {id,face,age:post.age+draw(post.span),temper:draw(post.nature.length),bond:6+draw(10),last:-1,duty:-1,answer:-1}
  })}
}
export function restoreService(home,turn){
  if(!Array.isArray(home?.officers)||home.officers.length!==posts.length)invalid()
  const officers=posts.map((post,k)=>{
    const x=home.officers[k]
    if(!x)invalid()
    const {id,face,age,temper,bond,last,duty,answer}=x
    if(!valid(id,0,post.names.length-1)||!valid(face,1,post.faces)||
      !valid(age,post.age,post.age+post.span-1)||!valid(temper,0,post.nature.length-1)||
      !valid(bond,0,100)||!valid(last,-1,turn)||!valid(duty,-1,last)||!valid(answer,-1,1)||
      (answer>=0&&(bond<30||last<0))||!valid(home[post.key],0,last<0?0:last+(answer===0?4:3)))invalid()
    return {id,face,age,temper,bond,last,duty,answer}
  })
  return {watch:home.watch,whisper:home.whisper,check:home.check,officers}
}

// Render, AI selection and execution share the same paid options. A special
// request stays available until answered and never replaces a regular duty.
function options(d,i,k){
  const post=posts[k],home=d.staff.homes[i],x=home.officers[k],p=d.people[i]
  const remaining=home[post.key]-d.turn
  const busy=p.dead?'旧事已止':!d.ap?'已入夜':p.banUntil>d.turn&&k!==2?'禁足中':
    x.last===d.turn?'本旬已当差':''
  const offer=(name,desc,fx,reason='')=>{
    const block=busy||reason||(fx.fee>p.silver?'银两不足':fx.cost>p.energy?'精力不足':'')
    return {name,desc,block,fx}
  }
  const fee=post.fee-(x.bond>=60?1:0),duration=x.answer===0?4:3
  const list=[offer(post.defense,fee+' 两 · '+post.effect+' '+duration+' 旬',{fee,duration},
    remaining>0?'尚余 '+remaining+' 旬':'')]
  const improved=x.answer===1
  const done=month(x.duty)===month(d.turn)?'本月已办':''
  if(k===0){
    const honor=improved?2:1
    list.push(offer(post.duty,'精力 −4 · 心计 +1 · 威望 +'+honor,{cost:4,honor,stat:4,add:1},done))
  }else if(k===1){
    const silver=4+Math.floor(p.office/2)+(improved?2:0)
    list.push(offer(post.duty,'精力 −2 · 银两 +'+silver,{cost:2,silver},done))
  }else{
    const state=condition(d,p)
    const add=state.pregnant||state.postpartum||state.recovering?3:2,energy=improved?26:18
    list.push(offer(post.duty,'4 两 · 精力 +'+energy+' · 体质 +'+add,{fee:4,energy,stat:0,add},
      done||(p.doctor?'本旬已请过脉':'')))
  }
  if(x.bond>=30&&x.answer<0){
    post.answers.forEach(([name,desc],answer)=>list.push(offer(name,desc,{answer})))
  }
  return list
}

export function serviceList(h,d,i){
  const home=d.staff.homes[i]
  return posts.map((post,k)=>{
    const x=home.officers[k],list=options(d,i,k),prompt=list.length>2,remaining=home[post.key]-d.turn
    const line=prompt?post.ask:x.answer<0?post.hello[x.temper]:
      x.bond>=80?post.close:post.answers[x.answer][3]
    const day=personDay(h,post.names[x.id],'service/'+h.rows[i].index+'/'+k)
    return {name:post.names[x.id],role:post.role,face:x.face,day,age:ageAt(x.age,day,d.turn,Math.max(h.rows[i].joined||0,d.staff.joined??0)),
      nature:post.nature[x.temper],bond:x.bond,line,prompt,
      status:remaining>0?post.defense+'余 '+remaining+' 旬':'',
      actions:list.map(({name,desc,block})=>({name,desc,block}))}
  })
}

export function serviceAct(h,d,i,which,n){
  const home=d.staff?.homes?.[i]
  if(!home||!valid(which,0,posts.length-1)||!valid(n,0,3))throw Error('请重选值房差事。')
  const opt=options(d,i,which)[n]
  if(!opt||opt.block)throw Error(opt?.block||'此事已经办过。')
  const {name,fx}=opt,p=d.people[i],x=home.officers[which],post=posts[which]
  const changes=[]
  const change=(label,v)=>{if(v)changes.push(label+(v>0?' +':' −')+Math.abs(v))}
  const money=p.silver,energy=p.energy,original=x.bond
  p.at=-1
  p.silver=Math.min(20000000,p.silver+(fx.silver||0)-(fx.fee||0))
  p.energy=Math.min(100,p.energy+(fx.energy||0)-(fx.cost||0))
  change('银两',p.silver-money)
  change('精力',p.energy-energy)
  // A monthly appointment often lands on the same day each month.
  const variation=(d.turn+month(d.turn)+x.id+x.temper)%3
  let line
  if(n===0){
    home[post.key]=d.turn+fx.duration
    line=post.done[variation]
    changes.push(post.effect+' '+fx.duration+' 旬')
  }else if(n===1){
    x.duty=d.turn
    line=post.detail[variation]
    if(which===2){
      p.doctor=true
      const state=condition(d,p)
      if(state.pregnant)line='他在脉案上记下了胎龄，嘱咐宫人替你撤去几场应酬。'
      else if(state.recovering)line='他把脉枕收好，轻声说只管安心将养，不必勉强自己见客。'
      else if(state.postpartum)line='他问过你这几日的睡眠，在产后的脉案上添了一行小字。'
    }
    if(fx.add){
      const before=fineOf(h.rows[i].p,p.gains)[fx.stat]
      const add=Math.min(fx.add,999-before,999-p.gains[fx.stat])
      p.gains[fx.stat]+=add
      change(fx.stat===4?'心计':'体质',fineOf(h.rows[i].p,p.gains)[fx.stat]-before)
    }
    if(fx.honor)change('威望',prestige(d,i,fx.honor,'核对门籍'))
  }else{
    x.answer=fx.answer
    line=post.answers[x.answer][2]
    changes.push(post.answers[x.answer][1])
  }
  x.last=d.turn
  x.bond=Math.min(100,x.bond+(n>=2?10:6+(x.temper===n?2:0)))
  change('好感',x.bond-original)
  if(original<60&&x.bond>=60)changes.push('日后'+post.defense+'少花 1 两')
  const result=post.names[x.id]+' · '+name+'\n'+line+'\n'+changes.join('，')
  if(i===h.me)record(d,(n>=2?post.ask+'\n':'')+result,1)
  return result
}

export function npcService(h,d,i){
  const p=d.people[i]
  if(!d.staff?.homes?.[i]||p.dead||!d.ap||Math.random()>=.05)return false
  const ill=condition(d,p),weak=ill.pregnant||ill.postpartum||ill.recovering||p.energy<36
  const grudge=d.links[i].some((v,j)=>v< -12&&!d.people[j].dead)
  const available=[]
  for(let k=0;k<posts.length;k++){
    options(d,i,k).forEach(({block},n)=>{
      if(block)return
      let weight=2
      if(n>=2)weight=5
      else if(n===0)weight=grudge||k===2&&ill.pregnant?5:1
      else if(k===1&&p.silver<14||k===2&&weak)weight=8
      available.push({k,n,weight})
    })
  }
  if(!available.length)return false
  let pick=Math.random()*available.reduce((s,x)=>s+x.weight,0)
  const choice=available.find(x=>(pick-=x.weight)<0)
  serviceAct(h,d,i,choice.k,choice.n)
  return true
}
