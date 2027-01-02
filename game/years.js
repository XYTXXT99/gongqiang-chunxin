import {faithOf} from './promises.js?v=2800'
import {lifeMorning,readLife,newLife} from './lives.js?v=2800'
import {otherLetters,extraLetters,rootIds,followups,followupIds,threads as all,motives,promiseLine} from './late-letters.js?v=2800'
export {lifeRetrospect} from './lives.js?v=2800'
import {prestige} from './rank.js?v=2800'
import {relation,familyHead} from './kin.js?v=2800'
import {namedChild} from './lineage.js?v=2800'
import {ranks} from './selection.js?v=2800'
import {record,publicDeed,familyEcho} from './records.js?v=2800'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const turnOf=(h,year,r)=>r.i===h.me?year*36+3+((h.seed>>>year%24)+year*7)%15:
  year*36+1+((h.seed>>>r.index%19)+r.index*11+year*7)%23
const thread=n=>all[n]
const learned=(past,i)=>past.debts.find(a=>a[0]===i)
// Search the helper's own dated receipts, not just the latest kindness of
// each pair. A years-long sequel survives other exchanges in between.
export function nextLetter(d,i,j,taken){
  const m=d.people[i].past
  function find(id,n,turn){
    if(id<0||d.turn-turn<36)return -1
    const index=followups.findIndex(([topic,choice,delay])=>topic===id&&choice===n&&d.turn-turn>=36*delay)
    const answer=followupIds[index]
    return index<0||m.read.includes(answer)||taken?.has(answer)?-1:answer
  }
  for(const [t,peer,id,n,,status] of m.papers){
    if(peer===j&&status>0&&status<4){
      const k=find(id,n,t)
      if(k>=0)return k
    }
  }
  const old=learned(d.people[j].past,i)
  return old?find(old[2],old[3],old[4]):-1
}
export function extraLetterEligible(h,d,r,j,id){
  const extra=extraLetters[id-100]
  if(!extra||d.people[j].dead)return false
  const age=Math.floor((d.turn-r.joined)/36)
  const sender=d.people[j],senderAge=Math.floor((d.turn-(h.rows[j].joined??0))/36)
  if(age<extra.years||senderAge<extra.years)return false
  if(extra.kind==='child'&&!d.children.some(k=>k.mother===j||k.guardian===j))return false
  if(extra.kind==='office'&&sender.office<5)return false
  if(extra.kind==='close'&&d.links[r.i][j]<30)return false
  if(extra.kind==='family'&&!(d.court.clans[familyHead(d,j)]?.heat>=20))return false
  return true
}
function subject(h,d,r,j){
  const m=d.people[r.i].past,age=Math.floor((d.turn-r.joined)/36)
  const era=Math.min(5,Math.floor(age/5)),year=Math.floor(d.turn/36)
  const taken=new Set(d.people.filter(p=>p.past.year===year).map(p=>p.past.read.at(-1)))
  const sequel=nextLetter(d,r.i,j,taken)
  if(sequel>=0)return sequel
  // Reserve the later themes for residents with a shared history. Use the
  // recipient's own tenure. A newcomer in year 38 still has her first day.
  const candidates=[]
  for(const id of rootIds){
    const chapter=id<36?Math.floor(id/6):-1
    const extra=id>=100?extraLetters[id-100]:null
    if(extra){if(!extraLetterEligible(h,d,r,j,id))continue
    }else if(chapter>era||id>=36+otherLetters.length&&age<30)continue
    const offset=m.read.indexOf(id)
    const weight=extra?14:chapter===era&&age<30?12:chapter===-1&&id>=36+otherLetters.length?14:chapter===-1?5:1
    const score=(offset>=0?-1000-offset*2:0)-(taken.has(id)?200:0)+weight+Math.random()*10
    candidates.push({id,score})
  }
  const id=candidates.sort((a,b)=>b.score-a.score)[0].id
  if(taken.has(id)){
    // Large fresh cohorts can exhaust all 22 current themes. Draw another
    // situation that doesn't require years together rather than duplicate it.
    const spare=[6,7,8,9,10,11,13,15,17,20,21,23,26,29].find(n=>!taken.has(n)&&!m.read.includes(n))
    if(spare!=null)return spare
  }
  return id
}
export function blankPast(){return {letter:null,friend:-1,faith:0,year:-1,read:[],debts:[],papers:[],...newLife()}}
export function restorePast(p,i,n,t,children){
  if(p==null)return blankPast()
  const {friend,faith,letter,year,read=[],debts=[],papers=[]}=p
  const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
  const person=v=>integer(v,0,n-1)&&v!==i
  if((friend!==-1&&!person(friend))||!integer(faith,-12,24)||!integer(year,-1,Math.floor(t/36)))bad()
  if(!Array.isArray(read)||read.length>all.length||!read.every(id=>integer(id,0,all.length-1))||new Set(read).size!==read.length)bad()
  if(!Array.isArray(debts)||debts.length>=n||debts.some(a=>!Array.isArray(a)||a.length!==5||!person(a[0])||
    !integer(a[1],-12,24)||!integer(a[2],-1,all.length-1)||!integer(a[3],-1,1)||!integer(a[4],0,t))||
    new Set(debts.map(a=>a[0])).size!==debts.length)bad()
  // Compact receipts contain ids, never free-form story or HTML. A missing
  // price means that the 0.18 player had already paid before the upgrade.
  if(!Array.isArray(papers)||papers.length>36||papers.some(a=>!Array.isArray(a)||a.length!==6||
    !integer(a[0],0,t)||!person(a[1])||!integer(a[2],0,all.length-1)||!integer(a[3],0,1)||
    !integer(a[4],-1,100)||!integer(a[5],0,4)||(a[3]===1&&a[4]!==0)))bad()
  const m={letter:null,friend,faith,year,read:read.slice(),debts:debts.map(a=>a.slice()),papers:papers.map(a=>a.slice()),...readLife(p,i,n,t,bad,children)}
  if(friend>=0&&!learned(m,friend))m.debts.unshift([friend,faith,-1,-1,0])
  if(m.debts.length&&(m.debts[0][0]!==friend||m.debts[0][1]!==faith))bad()
  if(!letter)return m
  const {peer,id,choice,due}=letter
  if(!person(peer)||!integer(id,0,all.length-1)||!integer(choice,-1,1)||!integer(due,t+1,t+9))bad()
  m.letter={peer,id,choice,due}
  if(letter.want!==undefined){
    if(!integer(letter.want,0,1)||!integer(letter.fee,1,100))bad()
    Object.assign(m.letter,{want:letter.want,fee:letter.fee})
  }else if(letter.paid!==undefined){
    if(choice!==0||!integer(letter.paid,1,100))bad()
    m.letter.paid=letter.paid
  }
  return m
}
function bad(){throw Error('故人来笺记录有误。')}
function tie(d,i,j,n){
  d.links[i][j]=d.links[j][i]=clamp(d.links[i][j]+n,-100,100)
}
function price(d,i){return 4+3*d.people[i].office}
// The sender's situation and disposition influence what she hoped for.
// Store the terms when she writes: an intervening promotion does not
// silently change the requested silver, and reloading never rerolls a wish.
const wishes={
  friend:[0,4],child:[4,0],family:[2,3],office:[3,4],favor:[1,0],guard:[2,1]
}
const hints=[
  ['「能有人陪着就好，别的倒在其次。」','她在落款后留了个空位，又描了一只茶杯。'],
  ['「旧东西要是丢了，往后就说不清了。」','信尾压着半截褪了色的旧丝带。'],
  ['「现在先把东西备齐，其他的容后再说。」','信背列了一张短短的用物单。'],
  ['「我想知道事情的来龙去脉，免得往后再错。」','随信夹了一页名册，日期都用朱笔圈过。'],
  ['「也该让当事的人自己拿个主意了。」','有一句替人作主的话，让她用浓墨抹去了。']
]
function terms(h,d,r,j,id){
  const sender=d.people[j],pair=motives[id]
  const nature=[1,3,4,0,2][h.rows[j].nature]
  const preference=wishes[sender.past.aim?.kind]||[]
  const score=n=>(n===nature?3:0)+(preference.includes(n)?3:0)+
    (n===0&&d.links[r.i][j]>=45?2:0)+(n===2&&sender.silver<15?2:0)+(n===4&&sender.banUntil>d.turn?2:0)
  const salt=(h.seed^Math.imul(d.turn+1,2654435761)^Math.imul(j+13,2246822519)^id)>>>0
  const want=Number(score(+pair[0])-score(+pair[1])<(salt%7)-3)
  const fee=clamp(Math.round(price(d,r.i)*[.6,.8,1.25,1,.7][+pair[0]])+salt%5-2,2,60)
  return {want,fee}
}
export function request(h,d,i=h.me){
  const l=d.people[i].past?.letter
  if(!l||l.choice>=0||d.people[l.peer].dead)return null
  const [title,text,a,b]=thread(l.id),peer=h.rows[l.peer]
  const hint=l.want==null?'':hints[+motives[l.id][l.want]][Number(d.links[i][l.peer]<20)]
  return {title,text,a,b,hint,days:l.due-d.turn,name:peer.rank+peer.name,price:l.fee??price(d,i)}
}
export function answer(h,d,i,choice){
  const q=request(h,d,i),p=d.people[i]
  if(!q||![0,1,2].includes(choice)||p.dead)bad()
  const past=p.past,l=past.letter
  if(choice===0&&p.silver<q.price)throw Error('张罗此事的银两不足。')
  if(choice===2){
    past.letter=null
    if(i===h.me)record(d,q.name+'的来信，已婉言回绝。',1)
    return '你把信纸叠好，回了一封婉辞。'
  }
  if(!choice){
    p.silver-=q.price
    if(l.fee===undefined)l.paid=q.price
  }
  l.choice=choice
  l.due=d.turn+3+(h.seed+l.id+i)%6
  const line=q.title+' · '+q.name+'来信。你决定'+(choice?q.b:q.a)+'。'+(choice?'':'用银 '+q.price+' 两。')
  if(i===h.me)record(d,line,1)
  return line+'过些日子听回音。'
}
function resolve(h,d,i,l){
  const p=d.people[i],peer=d.people[l.peer],j=l.peer
  p.past.letter=null
  if(l.choice<0)return
  const item=thread(l.id),close=d.links[i][j],shelter=l.choice===0
  const old=l.want===undefined
  const method=+motives[l.id][l.choice]
  const heard=l.want===l.choice
  const broken=close< -10||p.banUntil>d.turn||peer.banUntil>d.turn
  const paid=shelter?l.fee??l.paid??-1:0
  const status=peer.dead?4:broken?0:old?1:heard?2:3
  p.past.papers.unshift([d.turn,j,l.id,l.choice,paid,status])
  // Preserve a founding memory even as the intervening years turn over.
  if(p.past.papers.length>36)p.past.papers.splice(35,1)
  if(peer.dead){
    if(i===h.me)record(d,h.rows[j].name+'已故，「'+item[0]+'」没能等到回信。',1)
    return
  }
  const trust=peer.past
  if(!broken){
    const faith=old?(shelter?9:4):(heard?7:2)+(method===0?2:method===1?1:0)
    trust.faith=clamp(faithOf(trust,i)+faith,0,24)
    trust.friend=i
    trust.debts=trust.debts.filter(a=>a[0]!==i)
    trust.debts.unshift([i,trust.faith,l.id,l.choice,d.turn])
    p.past.kept++
  }
  const favor=broken?-2:old?(shelter?6:2):heard?[8,6,5,4,7][method]:[2,1,0,0,2][method]
  tie(d,i,j,favor)
  const line=broken?'约定未能兑现。她派人来取回了旧笺。':item[4+l.choice]+(old||l.id>=100&&heard?'':heard?
    ['她说，难得别人肯花这份心思。','她将来信放进妆匣最上面一层。','她长舒一口气。','这回她再也不必猜了。','她说，这样一来，自己也敢开口了。'][method]:
    ['她特意道了谢，又问往后该怎么办。','她把回信读了又读，慢慢折了起来。','她道过谢，倒把原想说的话咽了回去。','她看过回信，轻轻叹了口气。','她捎来一句话，问还有没有别的法子。'][method])
  const worth=old?(shelter?1:3):[0,1,2,3,1][method]+(heard?1:0)
  const gain=prestige(d,i,broken?-1:worth,broken?'失约':'旧约有信')
  const formal=old?l.choice===1:method===3
  if(!broken&&formal)familyEcho(d,i,2,1,'两宫协办旧事')
  if(i===h.me||j===h.me){
    const who=h.rows[i===h.me?j:i].name
    const change=d.links[i][j]-close
    const news=item[0]+' · '+who+'。'+line+
      (change?'　情谊 '+(change>0?'+':'')+change:'')+(i===h.me&&gain?'　威望 '+(gain>0?'+':'')+gain:'')
    record(d,news,1)
    if(i===h.me)d.echo={turn:d.turn,text:news}
  }else if(!broken&&formal){
    publicDeed(d,i,'与'+h.rows[j].name+'合办「'+item[0]+'」。')
  }
}
function penPal(h,d,i){
  let best=-Infinity,id=-1
  for(const r of h.rows){
    const j=r.i,q=d.people[j]
    if(i===j||q.dead||q.banUntil>d.turn||d.links[i][j]<-6)continue
    // Never volunteer the player to write a request or agree on her behalf.
    if(j===h.me)continue
    const returnVisit=nextLetter(d,i,j)>=0
    const wish=q.past.aim?.peer===i
    const w=(relation(d,i,j)?12:0)+Math.min(24,d.links[i][j]/2)+Math.random()*45+
      (returnVisit?36:0)+(wish?12:0)+Math.min(8,faithOf(q.past,i))
    if(w>best){id=j;best=w}
  }
  return id
}
export function yearMorning(h,d){
  const year=Math.floor(d.turn/36)
  if(d.echo&&d.turn-d.echo.turn>1)delete d.echo
  for(const r of h.rows){
    const i=r.i,p=d.people[i],m=p.past
    if(p.dead){m.letter=null;continue}
    if(m.letter){
      if(d.people[m.letter.peer].dead||m.letter.due<=d.turn)resolve(h,d,i,m.letter)
    }
    lifeMorning(h,d,r)
    if(d.turn!==turnOf(h,year,r)||m.letter||m.year===year||p.banUntil>d.turn)continue
    m.year=year
    if(i!==h.me&&Math.random()>.46)continue
    const j=penPal(h,d,i)
    if(j<0)continue
    if(i===h.me)d.people[j].acquainted=true
    const id=subject(h,d,r,j)
    m.read=m.read.filter(a=>a!==id)
    m.read.push(id)
    m.letter={peer:j,id,choice:-1,due:d.turn+9,...terms(h,d,r,j,id)}
    if(i===h.me)record(d,h.rows[j].name+'递来一封信。九旬内可在寝宫回信。',1)
    else{
      const l=m.letter
      const chance=[.4,.48,.36,.74,.6][r.nature]+(l.want===0?.22:-.2)+(d.links[i][j]>=30?.1:0)
      answer(h,d,i,p.silver>=l.fee&&Math.random()<chance?0:1)
    }
  }
}
// Changes in a resident's circumstances alter her next choice. These are
// motives, not public labels. No free actions are granted for following them.
export function intention(h,d,r){
  const p=d.people[r.i],m=p.past
  if(p.alertAt>=0&&d.turn-p.alertAt<6)return 'guard'
  if(p.serviceBook.notice>=0&&d.turn-p.serviceBook.notice<9)return 'office'
  if(m.debts.some(([j,f])=>f>0&&!d.people[j].dead&&
      (d.people[j].honor<0||d.people[j].alertAt>=0&&d.turn-d.people[j].alertAt<6)))return 'friend'
  if(m.aim&&((d.turn+r.index)%4)!==0)return m.aim.kind
  const season=Math.floor((d.turn-r.joined)/9)
  const roll=((h.seed>>>r.index%18)+r.index*7+season*13)%23
  if(roll<4&&d.children.some(k=>k.guardian===r.i&&!k.destiny))return 'child'
  if(roll<9&&d.court.clans[r.i].heat>55)return 'family'
  if(roll<10&&p.lastVisit<d.turn-9)return 'favor'
  return ['office','friend','favor','friend','office'][(roll+r.nature)%5]
}

// Only a letter this player actually exchanged can be recalled verbatim.
export function sharedLetter(h,d,i){
  const peer=d.people[i]
  if(!peer?.acquainted||peer.dead||d.links[i][h.me]<10)return ''
  const paper=d.people[h.me].past.papers.find(a=>a[1]===i)
  if(paper)return promiseLine(h,paper)
  const memory=peer.past?.debts?.find(([j,,id,n])=>j===h.me&&id>=0&&n>=0)
  if(!memory)return ''
  const [,,id,n,turn]=memory,item=thread(id),year=Math.floor((turn+6)/36)+1
  return (year===1?'元':year)+'年 · 「'+item[0]+'」那回，你替她拿过主意。'+item[4+n]
}

// Keep a compact annual memory even after ordinary diary entries expire.
// At the New Year call the completed year ends on the preceding xun.
export function yearSummary(h,d){
  const i=h.me,p=d.people[i],a=p.past,v=p.serviceBook.voice
  const recent=t=>t>=0&&t>=d.turn-36&&t<d.turn
  const highlights=[]
  if(recent(a.crowned))highlights.push('六宫第一封送到你案上的信，落款已经改称皇后。')
  if(recent(a.fell))highlights.push('交还凤印，宫人一时还改不过口。')
  if(recent(p.rankTurn)&&p.rankTurn>0&&p.rankTurn!==a.crowned&&p.rankTurn!==a.fell)
    highlights.push('年末留在宫册上的位分是'+ranks[p.office]+'。')
  if(recent(p.since)&&d.beloved===i)highlights.push('御前那句只许一人的话，留在了这一年。')
  const kids=d.children.filter(k=>k.guardian===i||k.mother===i)
  const born=kids.find(k=>k.mother===i&&recent(k.born))
  if(born)highlights.push('新添了'+namedChild(d,born)+'，那只小襁褓还放在榻边。')
  const moved=kids.find(k=>recent(k.changed))
  if(moved)highlights.push(namedChild(d,moved)+(moved.guardian===i?'搬进了你的住处。':'换了住处，随身的小东西装了满满一箱。'))
  const chosen=d.children[d.succession?.crown]
  if(chosen&&kids.includes(chosen)&&recent(d.succession.appointed))highlights.push(namedChild(d,chosen)+'入主东宫。')
  const home=d.court?.clans[familyHead(d,i)]
  if(home?.successor&&recent(home.successor.since))highlights.push('家中的印信交到了'+home.successor.name+'手里。')
  const seal=recent(v.turned)?'这一年，你把协理的功劳让了出去。':''
  if(seal)highlights.push(seal)
  const note=a.papers.find(row=>recent(row[0]))
  if(note)highlights.push(promiseLine(h,note).replace(/^(元|\d+)年，/,''))
  const page=d.chronicle?.pages.find(row=>recent(row.turn))
  if(page)highlights.push('翻到流年册里这一笔。'+page.line.split('　')[0])
  const annual=highlights.slice(0,3)
  if(annual.length<2){
    // Every line below comes from the player's own record, a known child,
    // or a public notice. Never infer a participant from a name match.
    const stamp=turn=>['正','二','三','四','五','六','七','八','九','十','十一','腊'][Math.floor((turn+6)%36/3)]+'月，'
    const fresh=s=>!d.years.slice(0,5).some(e=>e.text.includes(s))
    const options=[]
    const add=(turn,text,priority)=>{
      if(!recent(turn)||!text)return
      const line=text.split(/[　\n]/)[0]
      if(line.length<4||line.length>105||!fresh(line)||annual.some(a=>a.includes(line)))return
      const date=stamp(turn)
      options.push({text:date+line+(/[。？！…」]$/.test(line)?'':'。'),priority,turn})
    }
    for(const e of d.chronicle?.events??[]){
      if(e.person!==i&&!e.line.includes('→')&&!/搬到了|入主东宫/.test(e.line))add(e.turn,e.line,6)
    }
    for(const k of kids){
      for(const e of k.notes??[]){
        if(e.text.startsWith('生辰 · '))continue
        add(e.turn,namedChild(d,k)+' · '+e.text,e.kept?5:3)
      }
    }
    for(const e of d.court.news)if(e.i===familyHead(d,i))add(e.turn,e.text,4)
    for(const e of d.log)if(e.kind===2&&e.text.startsWith('宫人说，'))add(e.turn,e.text,3)
    if(!annual.length)for(const e of d.important)if(!e.text.includes('→'))add(e.turn,e.text,2)
    const best=options.sort((a,b)=>b.priority-a.priority||b.turn-a.turn)[0]
    if(best)annual.push(best.text)
  }
  if(!annual.length){
    const friends=h.rows.filter(r=>r.i!==i&&!d.people[r.i].dead&&d.people[r.i].acquainted&&d.links[i][r.i]>=30)
    const kin=kids.filter(k=>recent(k.visits?.[i]))
    const paths=[
      ...kin.map(k=>'翻看起居册，'+namedChild(d,k)+'来往的日子一一圈着。'+(k.bonds[i]>=70?'见到你，孩子总有说不完的话。':'你又把明年的空白处折了个角。')),
      ...friends.map(r=>r.name+'还在宫里。'+(d.links[i][r.i]>=60?'有些话，现在只放心说给她听。':'初识时说过的话，偶尔还会想起来。'))
    ]
    if(paths.length)annual.push(paths[((Math.floor(d.turn/36)+h.seed)>>>0)%paths.length])
  }
  const art=d.base.map((v,j)=>p.gains[j+6]-v)
  const best=Math.max(...art)
  if(best>0)annual.push(['音律','舞艺','才学','刺绣'][art.indexOf(best)]+'进益最多，长了 '+best+' 点。')
  if(!annual.length){
    const peers=h.rows.filter(r=>r.i!==i&&r.joined===h.rows[i].joined&&!d.people[r.i].dead)
    const years=Math.floor((d.turn+6)/36)
    annual.push('在宫中过了第'+years+'个岁末。'+(peers.length?'同年入宫的旧人还有'+peers.length+'位。':'入宫那一批人里，现在只余你一人。'))
  }
  return annual.join('').slice(0,600)
}
