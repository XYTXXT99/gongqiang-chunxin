import {fineOf} from './traits.js?v=2500'
import {record} from './records.js?v=2500'
import {cold,duties,nextTale} from './retinue.js?v=2500'
import {serviceAct} from './service.js?v=2500'
import {prestige} from './rank.js?v=2500'
import {storyFor,rememberAnswer,afterTale} from './maid-tales.js?v=2500'

const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const clamp=n=>Math.min(100,Math.max(0,n))
const month=t=>Math.floor(t/3)
const signed=n=>(n>0?'+':'')+n
const warmth=['你递去一盏茶，她这才肯在杌子上坐半边。','她顺口学了两句窗外的画眉，惹得你也笑了。','她把今天不痛快的事一股脑讲了出来，末了，又有些不好意思。','她把一碟点心推向你，自己挑了块最小的。','她起初只点头，听你说得入神，竟忘了放下手里的绣绷。','你问起她从前当的差，她细数了半日，一件错也没漏掉。']
const jobStats=[3,0,1,2]
const jobs=['侍读','查账','递礼','整院']
const purpose=['替你温书，增进才学','核查月例，追回短银','向长宁宫奉茶问安','归拢被褥，多恢复精力']
const jobText=['她把生僻处夹上了绢签。你一翻书就看到了。','她抱回账册，指给你看少记的几笔分例。','长宁宫收下茶叶，回了一句「她有心了」。','她将晒暖的被褥叠好，你倚着靠枕歇了好一会儿。']
const learn=['核对领物的签子','替你回一封帖','带人夜里查门','跟着女官记事']
const topic=['听她讲值夜琐事','问她新近的趣闻','让她把委屈说完','分她一碟点心','留她说些家常','夸她办事利落']

export function tasksFor(h,d,i,k){
  const a=d.staff.homes[i],p=d.people[i],m=a.crew[k]
  const busy=m.last===d.turn?'本旬已当过差':''
  const outside=p.banUntil>d.turn
  const swap=month(a.shift)===month(d.turn)?'本月已调任':cold(d,i)?'长门院不便调任':
    a.crew[0].last===d.turn?'贴身已当差':''
  const items=[
    ['谈心',topic[m.temper],''],
    ['赏银','赏她 4 两，增进情分',p.silver<4?'银两不足':''],
    ['教习','亲授本职，精力 −4',p.energy<4?'精力不足':''],
    [jobs[k],purpose[k],month(a.work)===month(d.turn)?'本月差事已办':outside&&(k===1||k===2)?'禁足中':''],
    ['责问','严加管束，可能离心',''],
    ['调任贴身',a.crew[0].name+'忠诚 −6',swap]
  ]
  if(k===0)items.pop()
  return items.map(([name,desc,block])=>({name,desc,block:busy||block}))
}

function perform(h,d,i,k,m){
  const p=d.people[i],a=d.staff.homes[i]
  a.work=d.turn
  const stat=m.stats[jobStats[k]]
  const value=stat*.6+m.loyalty*.4
  if(value<37)return ['她应了声「是」，过了午时才来回话，说差事没办好。',-2,-2]
  let n,label
  if(k===0){
    n=Math.min(999-fineOf(h.rows[i].p,p.gains)[8],999-p.gains[8],Math.round(value/12))
    p.gains[8]+=n;label='才学'
  }else if(k===1){
    n=Math.min(20000000-p.silver,Math.round(value/11))
    p.silver+=n;label='银两'
  }else if(k===2){
    n=Math.min(100-h.rows[i].initialRegard-p.elder,value>=70?2:1)
    p.elder+=n;label='太后好感'
    if(n)prestige(d,i,n,'侍奉太后')
  }else{
    n=Math.min(100-p.energy,Math.round(value*.51))
    p.energy+=n;label='精力'
  }
  return [jobText[k]+'　'+label+' +'+n,3,2]
}
function deed(h,d,i,k,n,answer=false){
  const a=d.staff.homes[i],p=d.people[i],m=a.crew[k]
  const loyal=m.loyalty,close=m.bond,temper=m.temper
  if(!int(n,0,answer?1:5)||m.last===d.turn)throw Error('本旬她已经当过差了。')
  let line,bond,trust
  if(answer){
    if(!nextTale(m))throw Error('她眼下没有别的话。')
    const tale=storyFor(m,k)
    const [label,reply,x,y]=tale.options[n]
    line=tale.title+' · '+label+'　'+reply
    bond=x;trust=y
    if(i===h.me)rememberAnswer(m,k,n,tale.extra)
    if(tale.extra<0)m.tale++
  }else{
    const option=tasksFor(h,d,i,k)[n]
    if(!option||option.block)throw Error(option?.block||'请重新选差事。')
    if(n===0){
      line=(d.turn%3===0&&afterTale(m))||warmth[temper];bond=[8,9,10,10,7,8][temper];trust=3
    }else if(n===1){
      p.silver-=4
      line=loyal>=75?'她捧着银子，先问你上月的例银够不够花。':'她把银子收进荷包，向你郑重行了一礼。'
      line+='　银两 −4';bond=5;trust=temper===1||temper===5?10:7
    }else if(n===2){
      p.energy-=4
      const ix=jobStats[k],gain=Math.min(100-m.stats[ix],2+Math.floor(m.stats[3]/20))
      m.stats[ix]+=gain
      line='你让她'+learn[ix]+'。'+(gain?'她照你的样子做了一遍。　'+['细心','口才','胆识','悟性'][ix]+' +'+gain:'这点事已经难不倒她了。')+'　精力 −4'
      bond=temper===5?6:3;trust=4
    }else if(n===3){
      ;[line,bond,trust]=perform(h,d,i,k,m)
    }else if(n===4){
      const resents=temper===2||temper===5||loyal<40
      line=resents?'她跪下领了训，攥着衣角，始终没抬头。':'她低头把规矩又背了一遍，往后办事更谨慎了。'
      bond=-9;trust=resents?-12:-4
      if(!resents&&m.stats[0]<100){m.stats[0]++;line+='　细心 +1'}
    }else{
      const former=a.crew[0]
      former.loyalty=clamp(former.loyalty-6)
      former.last=d.turn
      a.crew[0]=m;a.crew[k]=former;a.shift=d.turn
      line='你将随身的钥匙交给'+m.name+'，从此由她贴身服侍。'+former.name+'改任'+duties[k]+'。'
      bond=4;trust=6
    }
  }
  p.at=-1;m.last=d.turn
  m.bond=clamp(close+bond)
  m.loyalty=clamp(loyal+trust)
  if(m.bond!==close)line+='　好感 '+signed(m.bond-close)
  if(m.loyalty!==loyal)line+='　忠诚 '+signed(m.loyalty-loyal)
  if(i===h.me)record(d,m.name+' · '+line,1)
  return line
}
export function npcMaid(h,d,i){
  if(!d.staff||Math.random()>.028)return false
  const a=d.staff.homes[i],k=Math.random()<.55?0:1+Math.floor(Math.random()*3),m=a.crew[k]
  if(m.last===d.turn)return false
  if(nextTale(m))deed(h,d,i,k,h.rows[i].nature===3?0:Math.floor(Math.random()*2),true)
  else{
    const options=tasksFor(h,d,i,k),index=options[3].block?m.loyalty<40?1:Math.floor(Math.random()*3):3
    deed(h,d,i,k,options[index].block?0:index)
  }
  return true
}
export function workAtHome(h,d,action,n){
  const s=d.staff,k=s.page,a=s.homes[h.me]
  if(action==='retinueOpen'&&k===-1){s.page=0;return}
  if(k<0)throw Error('请先传唤宫人。')
  if(action==='retinueBack'||action==='retinueTab'&&int(n,0,7)){
    if(action==='retinueTab'||!s.talking)s.page=action==='retinueTab'?n:-1
    s.talking=false;s.answer=''
    return
  }
  if(k===7)throw Error('请先传唤宫人。')
  if(!s.talking&&action==='retinueListen'&&k<4&&nextTale(a.crew[k])&&a.crew[k].last!==d.turn){
    s.talking=true;s.answer=''
    return
  }
  if(s.talking? action!=='retinueAnswer':action!=='retinueWork')throw Error('请先听她说完。')
  s.answer=k<4?deed(h,d,h.me,k,n,s.talking):serviceAct(h,d,h.me,k-4,n)
  s.talking=false
  if(k>0&&k<4&&n===5)s.page=0
  return s.answer
}
