// Docket numbers are monotone within each household. Neither the number nor
// an entry written before successful inquiry identifies the unseen actor.
import {prestige} from './rank.js?v=2600'
import {namedChild} from './lineage.js?v=2600'

const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
const short=(v,n)=>typeof v==='string'&&v.length<=n
const date=t=>Math.floor((t+6)/36)+1+'年'+(Math.floor((t+6)/3)%12+1)+'月'+['上','中','下'][t%3]+'旬'
export const caseKey=(owner,f)=>f.id*16384+owner
export const docket=(owner,f)=>'卷'+(owner+1)+'·'+f.id
export const keyOwner=id=>id%16384
const validKey=id=>int(id,16384,16384*10000001-1)&&keyOwner(id)<=10000
export const validSerial=id=>int(id,1,10000000)
const limit=1024 // only the protagonist keeps a narrative ledger
export function readChronicle(raw,turn,bad){
  if(!Array.isArray(raw)||raw.length>limit)bad()
  const seen=new Set()
  return raw.map(x=>{
    if(!x||!validKey(x.key)||seen.has(x.key)||!short(x.title,100)||
       !Array.isArray(x.lines)||!x.lines.length||x.lines.length>12||
       x.lines.some(row=>!Array.isArray(row)||row.length!==2||!int(row[0],0,turn)||!short(row[1],240)))bad()
    seen.add(x.key)
    const clean={key:x.key,title:x.title,lines:x.lines.map(v=>v.slice())}
    if(x.arc!=null){
      const {type,peer,since,due,choice}=x.arc
      if(!int(type,0,1)||!int(peer,0,10000)||!int(since,0,turn)||!int(choice,-1,1)||
        due!==since+(choice===-1?(type?72:108):360))bad()
      clean.arc={type,peer,since,due,choice}
    }
    return clean
  })
}
// Keep the original finding, not just the latest memory about the same person.
// These entries survive ordinary journal rotation, with an independent bound.
export function annotate(d,me,key,title,text){
  const book=d.people[me].inquest.book
  const n=book.findIndex(x=>x.key===key)
  const line=n>=0?book.splice(n,1)[0]:{key,title,lines:[]}
  line.lines.push([d.turn,text.slice(0,240)])
  if(line.lines.length>12)line.lines.splice(1,1)
  book.unshift(line)
  if(book.length>limit){
    let i=book.length-1
    while(i>0&&book[i].arc)i--
    book.splice(i,1)
  }
  return line
}
export function scheduleEcho(d,me,line,peer,type){
  // One thread of each kind at a time. Short lives need no manufactured past.
  if(d.people[me].dead||d.people[me].inquest.book.some(x=>x.arc?.type===type))return
  line.arc={type,peer,since:d.turn,due:d.turn+(type?72:108),choice:-1}
}
const active=(d,x)=>x.arc&&x.arc.due<=d.turn&&d.turn<x.arc.due+12
export const openEchoes=(d,i)=>d.people[i].inquest.book.filter(x=>active(d,x))
export function echoScene(h,d,x){
  const {type,peer,choice,due}=x.arc
  const name=h.rows[peer].name,me=h.me
  const regent=d.people[me].office===9
  const child=d.children.find(k=>d.turn-k.born>=216&&(k.guardian===me||k.mother===me))
  const reader=child?namedChild(d,child)+'翻出书里夹着的一页旧纸，问起上面的名字。':'掌事将一页旧纸从夹层里取出来，送到你跟前。'
  const heard=regent?'如今由你掌印，能定下内廷成例。':'你手里没有凤印，仍可以写下亲历，交给掌事。'
  const age=choice<0?(type?'两年后':'三年后'):'十年后'
  let story,options
  if(!type&&choice<0){
    story='当年'+name+'与你私了。如今掌事查库，问要不要将当年的调解书收回销去。案子早已结清，留下它却能证明当初的委屈。'
    options=['退还调解书，保全她的名声','私留原契，给自己留条后路']
  }else if(type&&choice<0){
    story='当年查清'+name+'的旧案，值事宫人留下了证词。如今她求你把自己的姓名从誊本中抹去，说这些年连家里递来的信也有人拆开查。'
    options=['替她隐名，留原卷备查','保留署名，给她请赏']
  }else if(!type){
    story=reader+(choice?'那是你留下的调解原契。有人质疑当年有人徇私，原契正能证明两方自愿。':'当年的调解书已经销去，只剩一纸收据。有人想知道，那年'+name+'究竟许过什么。')+heard
    options=[regent?'立例密存，禁人传抄':'另封手书，托掌事密存',choice?'出示原契，澄清徇私之说':'只记亲历，不补写遗失的原话']
  }else{
    story=reader+(choice?'那年因作证得赏的宫人如今带了徒弟，求你给后来作证的人也留一份赏银。':'当年隐名的宫人送来一叠无名证词。她记得你曾替她隐去姓名，盼你也护住这些人。')+heard
    options=[regent?'立例先护证人再核查':'替证人写下保密的请求',choice?'照旧赏银，勉励后来人':'留下证词，逐条核验']
  }
  return {age,story,options,remain:due+12-d.turn}
}
export function echoMorning(h,d,record){
  const i=h.me,book=d.people[i].inquest.book
  for(const x of book){
    if(!x.arc)continue
    const t=d.turn-x.arc.due
    if(t===0){
      const {age,story}=echoScene(h,d,x)
      const line=age+'，'+story
      x.lines.push([d.turn,line])
      if(x.lines.length>12)x.lines.splice(1,1)
      record(d,'旧案回信 · '+x.title+'。'+line+'可到「宫斗 · 旧案」回话，十二旬内可答。',6)
    }else if(t>=12){
      delete x.arc
      x.lines.push([d.turn,'来人已回去复命，未收到回话。'])
      if(x.lines.length>12)x.lines.splice(1,1)
    }
  }
}
export function answerEcho(h,d,n,record){
  const i=h.me,p=d.people[i]
  const x=openEchoes(d,i).find(a=>a.key===Math.floor(n/2))
  if(!x||!Number.isSafeInteger(n))throw Error('这封旧案来信已过期或已经答过。')
  const {type,peer,choice,since}=x.arc,a=n%2
  const {options}=echoScene(h,d,x)
  const signed=n=>n>0?'+'+n:String(n)
  const effects=[]
  const rank=n=>{
    const delta=prestige(d,i,n,'旧案余波')
    if(delta)effects.push('威望 '+signed(delta))
  }
  const clout=n=>{
    const old=p.inquest.clout
    p.inquest.clout=Math.max(0,Math.min(100,old+n))
    if(old!==p.inquest.clout)effects.push('筹码 '+signed(p.inquest.clout-old))
  }
  const bond=n=>{
    if(d.people[peer].dead)return
    const old=d.links[i][peer],value=Math.max(-100,Math.min(100,old+n))
    d.links[i][peer]=d.links[peer][i]=value
    if(old!==value)effects.push('与'+h.rows[peer].name+'情谊 '+signed(value-old))
  }
  let outcome
  if(choice===-1){
    if(type){
      if(a){rank(4);bond(-3);outcome='内廷赏了她一匹缎子。她收下了，却没肯当众谢恩。'}
      else{clout(3);outcome='誊本上只写了职司。第二日，窗下多了一匣新削的笔。'}
    }else if(a){clout(5);bond(-4);outcome='你将原契缝在匣底，来人空着手回去了。'}
    else{bond(6);rank(2);outcome='当着你的面，那张纸在铜盆里卷成了灰。'}
    x.arc.choice=a;x.arc.due=since+360
  }else{
    const regent=p.office===9
    if(!a){
      rank(regent?6:3);bond(3)
      outcome=regent?'你钤上凤印，命内廷另置密匣，查阅须两人同在。':'掌事交还收据，许你把知情人的名字单独封好。'
    }else if(type&&choice){
      if(p.silver<12)throw Error('给证人留赏须 12 两银。')
      p.silver-=12;effects.push('银两 −12');rank(6)
      outcome='银子分作几份，领赏时不必在明册上签名。'
    }else if(type){
      clout(6);outcome='你发现几份证词出自同一笔迹，另把互相印证的两张递给掌事。'
    }else if(choice){
      clout(4);rank(4);bond(-4);outcome='原契上的两枚手印还在。徇私的议论终于平息，私下的约定也从此为人所知。'
    }else{
      rank(4);outcome='你记下自愿和解四字，旁的空白处，一字都没添。'
    }
    delete x.arc
  }
  const result=options[a]+'。'+outcome+(effects.length?effects.join('，')+'。':'')
  annotate(d,i,x.key,x.title,result)
  const line='旧案回信 · '+x.title+'。'+result
  record(d,line,3)
  return line
}
export const caseDate=date
