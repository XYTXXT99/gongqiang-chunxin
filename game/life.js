import {roll,attributes} from './character.js?v=400'
import {fineOf,effectsOf} from './traits.js?v=400'
import {results,courtOf,restoreCharacter} from './selection.js?v=400'
import {encounters,response} from './exchanges.js?v=400'

const pick=a=>a[roll(a.length)]
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const bruise=n=>n>0?'+'+n:String(n)
export const points=5
export const acts=['练琴','习舞','读书','刺绣','歇息','问诊','游园','拜访']
export const costs=[12,16,10,10,0,0,8,8]
export const calls=['清谈','赠礼','切磋','奚落','赔礼']
export const kinds=['chat','gift','art','snub','mend']
const phases=['清晨','巳时','午后','黄昏','入夜','夜深']
const sayings=[
  ['把昨儿总弹错的几小节拆开，慢慢抚了一遍。','换了根新弦，音总算调准了。','曲子弹到一半，窗外的鸟也跟着叫。'],
  ['跟着鼓点转过身去，这回裙摆没绊住脚。','把长袖挽起来，单练了半个时辰的步子。','身段练过几遍，鬓边一层薄汗。'],
  ['读到一句喜欢的诗，随手抄在了扇背。','一卷读罢，案上的茶也凉了。','书页间掉出一片旧叶子。你捡起来，夹回原处。'],
  ['细细绣出一对燕子，还剩半扇竹帘。','针尖在绷上起落，绣成了小半枝桃花。','拆掉一圈不齐的针脚，另拣了两股丝线。']
]
const strolls=[
  '池边的锦鲤全围了过来。你摊开空空的掌心，它们便散了。',
  '小径尽头有架秋千，四下无人，你坐了一会儿。',
  '从回廊数着柱子走到尽头，正巧撞见一只打盹的花猫。',
  '园丁剪下几枝花，问你要不要带回去插瓶。'
]
const eventFor=when=>pick(encounters.map((e,i)=>e.when===when?i:-1).filter(i=>i>=0))
const stipend=r=>[12,16,22,30,40][r.level]
export function calendar(turn,ap=points){
  const t=turn+6,month=Math.floor(t/3)%12+1,years=Math.floor(t/36)
  return {years,month,season:['spring','summer','autumn','winter'][Math.floor((month-1)/3)],
    time:ap<=1?'night':'day',phase:phases[points-ap],
    stamp:(years?years+1+'年':'元年')+month+'月'+['上','中','下'][turn%3]+'旬'}
}
// Index every resident, including the player, by the order of the edict.
// Life never writes back into the frozen audition attributes.
export function household(c){
  const {accepted,self}=results(c),a=courtOf(c.selection)
  const rows=accepted.map((r,i)=>{
    const p=r.entry.slot<0?c:c.court[r.entry.slot]
    const nature=r.entry.slot<0?a.question.options[r.entry.moves[2]].style:r.entry.nature
    return {...r,i,p,nature,e:effectsOf(p)}
  })
  return {rows,me:accepted.indexOf(self),era:a.era}
}
function record(d,text,kind=0){
  d.log.unshift({turn:d.turn,text,kind})
  if(d.log.length>64)d.log.length=64
}
function change(d,i,j,n){
  const old=d.links[i][j],v=clamp(old+n,-100,100)
  d.links[i][j]=d.links[j][i]=v
  return v-old
}
function seedFriend(a,b){
  const kin=a.p.town===b.p.town?8:0
  const shared=a.palace===b.palace?2:0
  return clamp(roll(10)+a.e.firstFriendship+b.e.firstFriendship+kin+shared,-100,100)
}
export function begin(c){
  const {rows,me}=household(c)
  if(me===-1)throw Error('尚未留牌。')
  const d={v:1,ids:rows.map(r=>r.index),turn:0,ap:points,
    people:rows.map(r=>({energy:90,silver:stipend(r)+r.e.silver,gains:Array(10).fill(0),
      last:-1,doctor:false,seen:[]})),
    links:rows.map(()=>rows.map(()=>0)),log:[],event:null,met:false,rumor:false}
  const self=rows[me]
  const gate=c.selection.gate
  for(const a of rows)for(const b of rows)if(a.i<b.i){
    change(d,a.i,b.i,seedFriend(a,b))
    if(a.i!==me&&b.i!==me&&roll(9)===0){
      const e=encounters[eventFor('gate')]
      change(d,a.i,b.i,pick(e.options).delta)
    }
  }
  if(gate){
    const other=(self.index+1)%c.selection.entrants.length
    const person=rows.find(r=>r.index===other)
    const choice=encounters[gate.event].options[gate.choice]
    const name=c.selection.entrants[other].name
    if(person){
      const delta=change(d,me,person.i,choice.delta)
      record(d,'候旨时，'+choice.after+'　与'+person.name+'情谊 '+bruise(delta),1)
    }else record(d,'廊下遇到的'+name+'没能留牌，散时已不见她的人影。',1)
  }
  const nearby=rows.filter(r=>r.i!==me&&r.palace===self.palace)
  const note=nearby.length?'同住的还有'+nearby.map(r=>r.name).join('、')+'。':'这座宫里眼下只住着你。'
  const mark=self.senior<4.35?'太后那边再没捎话来。':self.senior<6.26?'太后让人照例送来两匹宫绸。':'太后还记得你，特地添了柄白玉梳。'
  record(d,mark)
  record(d,'你受封'+self.rank+'，住进了'+(self.alone?self.place.split(' · ')[0]:self.place.replace(' · ',''))+'。'+note)
  return d
}

export function giftPrice(r){return Math.max(1,Math.round(6*r.e.purchaseRate))}
function improve(r,state,idx,n){
  const current=fineOf(r.p,state.gains)[idx]
  const add=Math.min(n,999-current)
  state.gains[idx]+=add
  return add
}
function pay(state,action){
  if(state.energy<costs[action])throw Error('有些乏了，先歇一歇吧。')
  state.energy-=costs[action]
  state.last=action
}
function pastime(d,r,action){
  const state=d.people[r.i]
  if(action===5 && state.doctor)throw Error('本旬已请过脉。')
  pay(state,action)
  if(action<4){
    const idx=action+6,value=fineOf(r.p,state.gains)[idx]
    const n=value>=850?1:value>=650?1+roll(2):2+roll(3)
    const rate=r.e.practiceRate
    const add=improve(r,state,idx,Math.floor(n*rate+Math.random()))
    return pick(sayings[action])+'　'+attributes[idx]+(value===999?'已至上限':' +'+add)
  }
  const old=state.energy
  if(action===4){
    state.energy=Math.min(100,old+Math.round(32*r.e.restRate))
    return (old===100?'你闭目养神，听了一会儿檐铃。':'撂下帘子小睡了一觉。')+'　精力 +'+(state.energy-old)
  }
  if(action===5){
    state.doctor=true
    state.energy=Math.min(100,old+10)
    const v=fineOf(r.p,state.gains)[0]
    const desc=v<400?'脉象略虚，要按时用膳。':old<40?'近来劳神，早些歇下吧。':'脉象平和，照常起居便好。'
    return '太医收了脉枕。「'+desc+'」　体质 '+v+'，精力 +'+(state.energy-old)
  }
  const plus=improve(r,state,0,1)
  return pick(strolls)+(plus?'　体质 +1':'')
}

function socialize(d,from,to,n){
  const i=from.i,j=to.i,s=d.people[i],t=d.people[j],old=d.links[i][j]
  if(s.seen.includes(j)) throw Error('本旬已去过她那里了。')
  if(n===1&&s.silver<giftPrice(from))throw Error('手头的银两不够置办礼物。')
  if(n===4&&old>=0)throw Error('彼此并无嫌隙。')
  pay(s,7)
  s.seen.push(j)
  const type=to.nature
  let delta=0,side=''
  if(n===0)delta=2+roll(3)+(type===3?2:0)+(old<0?-2:0)
  if(n===1){
    const price=giftPrice(from)
    s.silver-=price
    side='　银两 −'+price
    delta=4+roll(3)+(type===4?2:0)
  }
  if(n===2){
    const art=6+roll(4)
    const gain=improve(from,s,art,1)
    improve(to,t,art,1)
    side=gain?'　'+attributes[art]+' +1':''
    delta=1+roll(4)+([0,1].includes(type)?2:0)
  }
  if(n===3)delta=-9-roll(6)-(type===2?3:0)
  if(n===4)delta=4+roll(5)+(type===3?3:0)
  if(delta>0)delta=Math.round(delta*from.e.visitRate)
  const actual=change(d,i,j,delta)
  return {delta:actual,side,quote:response(type,old,kinds[n])}
}
const others=(rows,i)=>rows.filter(r=>r.i!==i)
function partner(rows,d,i){
  const p=d.people[i]
  const candidates=others(rows,i).filter(r=>!p.seen.includes(r.i))
  const pool=[]
  for(const r of candidates){
    const val=d.links[i][r.i]
    let weight=2+(rows[i].palace===r.palace?2:0)+(rows[i].p.town===r.p.town?1:0)+Math.floor(Math.abs(val)/25)
    while(weight-->0)pool.push(r)
  }
  return pick(pool)
}
const rumorLines=[
  (a,b)=>a+'去找'+b+'说话，茶都续了两回。',
  (a,b)=>a+'给'+b+'送了盒点心，走时还借走了食盒。',
  (a,b)=>a+'和'+b+'在一处切磋才艺。',
  (a,b)=>a+'同'+b+'拌了几句嘴，隔着院墙都听得见。',
  (a,b)=>a+'亲自上门，向'+b+'赔了礼。'
]
function npcAction(h,d,r,allowDoor){
  const {rows,me}=h,i=r.i,s=d.people[i],nature=r.nature
  if(s.energy<16 || s.energy<45&&roll(4)===0){pastime(d,r,4);return}
  if(roll(100)<[17,26,24,30,25][nature]){
    const peer=partner(rows,d,i)
    if(peer){
      const j=peer.i
      if(j===me&&(d.met||d.event||s.seen.includes(me)))return pastime(d,r,roll(4))
      const val=d.links[i][j]
      if(j===me&&allowDoor&&roll(3)===0){
        pay(s,7);s.seen.push(me)
        d.met=true
        d.event={id:eventFor('door'),peer:i}
        return
      }
      const tension=val<0?44:val>=30?2:[9,16,25,5,19][nature]
      const n=roll(100)<tension?3:val<0&&roll(2)===0?4:
        s.silver>=giftPrice(r)&&roll(6)===0?1:roll(2)?0:2
      const out=socialize(d,r,peer,n)
      if(j===me){
        d.met=true
        record(d,rumorLines[n](r.name,'你')+'　情谊 '+bruise(out.delta),1)
      }else if(!d.rumor && (n===3||roll(3)===0)){
        d.rumor=true
        record(d,'听说'+rumorLines[n](r.name,peer.name),2)
      }
      return
    }
  }
  const choice=roll(10)
  const activity=choice<2?6:choice===2&&!s.doctor?5:choice<6?r.entry.moves[1]:roll(4)
  pastime(d,r,activity)
}
function step(h,d,allowDoor=true){
  const crowd=others(h.rows,h.me)
  while(crowd.length)npcAction(h,d,crowd.splice(roll(crowd.length),1)[0],allowDoor)
  d.ap--
}
function nextTurn(h,d){
  while(d.ap>0)step(h,d,false)
  d.turn++;d.ap=points;d.met=false;d.rumor=false
  for(const r of h.rows){
    const s=d.people[r.i]
    s.energy=Math.min(100,s.energy+22+r.e.nightEnergy)
    s.doctor=false;s.seen=[]
    if(d.turn%3===0)s.silver+=stipend(r)
  }
  const grant=d.turn%3===0?'本月例银已送到，得 '+stipend(h.rows[h.me])+' 两。':''
  const t=calendar(d.turn)
  record(d,grant||pick(['推开半扇窗，天色还早。','宫人捧了温水来，问今日梳什么发髻。','廊下已洒扫干净，茶也备好了。']))
  return t.stamp+'　'+(grant||'又是新的一旬。')
}
// Mutate only a private snapshot. An invalid action cannot consume a turn,
// and an in-flight local save cannot observe the next interaction.
export function act(c,action,n){
  const h=household(c),{rows,me}=h,r=rows[me]
  const d=JSON.parse(JSON.stringify(c.life))
  const info={}
  if(d.event){
    if(action!=='resolve')throw Error('眼前的事还没了结。')
    const {id,peer}=d.event,choice=encounters[id].options[n]
    if(!choice)throw Error('请重新选择。')
    const delta=change(d,me,peer,choice.delta)
    info.message=choice.after+'　与'+rows[peer].name+'情谊 '+bruise(delta)
    record(d,info.message,1);d.event=null
  }else if(action==='next'){
    info.message=nextTurn(h,d)
  }else{
    if(d.ap<=0)throw Error('本旬的行动已用完，请结束本旬。')
    if(action==='visit'){
      if(!rows[n.peer]||n.peer===me||!calls[n.kind])throw Error('此人不在宫中。')
      const peer=rows[n.peer],out=socialize(d,r,peer,n.kind)
      info.message='与'+peer.name+calls[n.kind]+'，情谊 '+bruise(out.delta)+out.side
      info.quote=out.quote;info.peer=peer.i
      record(d,info.message+'。「'+info.quote+'」',1)
    }else{
      if(action!=='do'||!Number.isInteger(n)||n<0||n>6)throw Error('没有这项行动。')
      info.message=pastime(d,r,n)
      const pool=others(rows,me)
      if(n===6 && pool.length && roll(4)!==0){
        d.event={id:eventFor('garden'),peer:pick(pool).i}
        d.met=true
        info.message='你沿着花径往园中走去。'
      }
      record(d,info.message)
    }
    step(h,d,!info.quote)
  }
  c.life=d
  return info
}

const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const vector=(a,n)=>Array.isArray(a)&&a.length===n
function invalid(){throw Error('寝宫存档不完整，无法读取。')}
export function restoreGame(raw){
  const c=restoreCharacter(raw)
  if(c.selection?.step!==5){
    if(raw.life!=null)invalid()
    return c
  }
  if(!raw.life && raw.version<4){c.life=begin(c);return c}
  const {rows,me}=household(c),n=rows.length,d=raw.life
  if(!d||d.v!==1||!int(d.turn,0,1000000)||!int(d.ap,0,points)||
    !vector(d.ids,n)||!d.ids.every((id,i)=>id===rows[i].index)||
    !vector(d.links,n)||!vector(d.people,n)||!Array.isArray(d.log)||d.log.length>64||
    typeof d.rumor!=='boolean'||typeof d.met!=='boolean')invalid()
  const links=d.links.map((line,i)=>{
    if(!vector(line,n)||line[i]!==0||!line.every((x,j)=>int(x,-100,100)&&d.links[j]?.[i]===x))invalid()
    return line.slice()
  })
  const people=d.people.map((p,i)=>{
    if(!p||!int(p.energy,0,100)||!int(p.silver,0,20000000)||!vector(p.gains,10)||
      !p.gains.every(g=>int(g,0,999))||!int(p.last,-1,7)||typeof p.doctor!=='boolean'||
      !Array.isArray(p.seen)||p.seen.length>points||!p.seen.every(x=>int(x,0,n-1)&&x!==i))invalid()
    return {energy:p.energy,silver:p.silver,gains:p.gains.slice(),last:p.last,doctor:p.doctor,seen:p.seen.slice()}
  })
  const log=d.log.map(l=>{
    if(!l||!int(l.turn,0,d.turn)||typeof l.text!=='string'||l.text.length>600||!int(l.kind,0,2))invalid()
    return {turn:l.turn,text:l.text,kind:l.kind}
  })
  const e=d.event
  if(e!=null&&(!int(e.peer,0,n-1)||e.peer===me||!int(e.id,0,encounters.length-1)||encounters[e.id].when==='gate'))invalid()
  c.life={v:1,turn:d.turn,ap:d.ap,ids:d.ids.slice(),rumor:d.rumor,met:d.met,people,links,log,event:e?{peer:e.peer,id:e.id}:null}
  return c
}
