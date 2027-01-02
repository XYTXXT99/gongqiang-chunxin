// The chronicle is part of this playthrough. No cross-game unlock is required.
// Personal history is captured at the transition itself, not inferred from journal prose.
import {ranks} from './selection.js?v=2800'
import {familyHead} from './kin.js?v=2800'
import {namedChild} from './lineage.js?v=2800'
import {prestige} from './rank.js?v=2800'
import {record} from './records.js?v=2800'

const clamp=(a,l,r)=>Math.max(l,Math.min(r,a))
const int=(a,l,r)=>Number.isSafeInteger(a)&&a>=l&&a<=r
const intervals=[0,15,81,180,315,432,558,720,900,1080]
const keepsakes=['青玉环','旧灯罩','双面绣']
const starts=['缺了一笔的当票','灯下无名','绣框背面']
const mid=['当铺改了招牌','一盏灯的去处','拆线的人']
const topics=['','','第一次分账','锁在库里的名册','女学的最后一席','她留的一页纸','谁来保管钥匙','宫门外的请求','一墙之隔','旧物归谁']
function peerFor(h,d){
  const others=h.rows.filter(r=>r.i!==h.me&&!d.people[r.i].dead)
  if(!others.length)return -1
  // A person already met, a neighbour or someone from home is a more plausible witness.
  const score=r=>Number(d.people[r.i].acquainted)*4+Number(r.p.town===h.rows[h.me].p.town)*2+
    Number(r.palace===h.rows[h.me].palace)+r.entry.dice[2]
  return others.sort((a,b)=>score(b)-score(a))[0].i
}
export function openYears(h,d){
  const start=d.turn||0
  return {start,origin:(h.seed+h.rows[h.me].p.job)%3,peer:peerFor(h,d),pages:[],events:[],closed:-1}
}
export function readYears(h,d,raw){
  if(raw===undefined)return openYears(h,d)
  const bad=()=>{throw Error('流年册缺页，原存档未改动。')}
  const text=(x,lim)=>typeof x==='string'&&x.length<=lim
  if(!raw||!int(raw.start,0,d.turn)||!int(raw.origin,0,2)||!int(raw.peer,-1,d.people.length-1)||raw.peer===h.me||
    !Array.isArray(raw.pages)||raw.pages.length>intervals.length||!Array.isArray(raw.events)||raw.events.length>180||
    !int(raw.closed,-1,2))bad()
  const {start,origin,peer,closed}=raw
  let prior=start-1
  const pages=raw.pages.map((a,i)=>{
    if(!a||!int(a.turn,Math.max(prior+1,start+intervals[i]),d.turn)||!int(a.pick,0,2)||!text(a.line,510))bad()
    prior=a.turn
    return {turn:a.turn,pick:a.pick,line:a.line}
  })
  const events=raw.events.map(a=>{
    if(!a||!int(a.turn,start,d.turn)||!text(a.line,220)||!int(a.person,-1,d.people.length-1))bad()
    return {turn:a.turn,line:a.line,person:a.person}
  })
  return {start,origin,peer,pages,events,closed}
}
export const nameOfChapter=(book,n)=>n===0?starts[book.origin]:n===1?mid[book.origin]:topics[n]
export function dueAt(book){
  const n=book.pages.length
  if(n===intervals.length)return Infinity
  return Math.max(book.start+intervals[n],n?book.pages[n-1].turn+(n===1?12:36):0)
}
export const due=d=>d.chronicle&&d.turn>=dueAt(d.chronicle)
export const canFinish=(d,i)=>d.turn>=540||d.people[i].serviceBook.voice.fallen>0||
  d.children.some((k,n)=>(k.guardian===i||k.mother===i)&&(d.weddings[n]||d.succession.crown===n))
export function takeNotes(h,prev,d){
  const book=d.chronicle
  if(!book)return
  const i=h.me,p=d.people[i],was=prev.people[i]
  const put=(line,person=-1)=>book.events.unshift({turn:d.turn,line:line.slice(0,220),person})
  if(was.office!==p.office)put(ranks[was.office]+' → '+ranks[p.office]+'。'+
    (d.log.find(x=>x.turn===d.turn&&x.kind===6&&x.text.includes(h.rows[i].name)&&x.text.includes(ranks[p.office]))?.text||'宫中的称呼又换了一次。'),i)
  if(p.dead&&!was.dead)put('宫门落锁。',i)
  if(prev.beloved!==i&&d.beloved===i)put('陛下许下此生惟一的诺言。',i)
  const a=prev.succession?.crown,b=d.succession?.crown
  if(a!==b){
    if(b>=0&&d.children[b])put(namedChild(d,d.children[b])+'入主东宫。',d.children[b].mother)
    else if(a>=0&&d.children[a])put(namedChild(d,d.children[a])+'卸下储位。',d.children[a].mother)
  }
  if(d.turn!==prev.turn||d.children.length!==prev.children.length||d.nursery||prev.nursery){
    d.children.forEach((k,n)=>{
      const old=prev.children[n]
      if(!old&&k.mother===i)put('你生下了'+namedChild(d,k)+'。',i)
      if(old&&old.guardian!==k.guardian&&(old.guardian===i||k.guardian===i||k.mother===i)){
        const home=k.guardian===i?'你身边':k.guardian<0?'尚宫局':h.rows[k.guardian].name+'身边'
        put(namedChild(d,k)+'搬到了'+home+'。',k.mother)
      }
      if((k.guardian===i||k.mother===i)&&d.weddings[n]&&!prev.weddings[n])put(namedChild(d,k)+'成家了。',k.mother)
    })
  }
  if(d.turn!==prev.turn){
    const last=prev.people.findIndex(q=>q.office===9&&!q.dead),now=d.people.findIndex(q=>q.office===9&&!q.dead)
    if(last!==now&&now!==i){
      if(now>=0)put(h.rows[now].name+'受封中宫。',now)
      else if(last>=0)put('中宫暂缺。',last)
    }
  }
  if(book.peer>=0){
    const j=book.peer
    if(book.pages.length&&d.people[j].dead&&!prev.people[j].dead)put(h.rows[j].name+'已故。她经手的'+keepsakes[book.origin]+'一事仍留在册中。',j)
    else if(d.people[j].office!==prev.people[j].office&&d.people[j].acquainted)
      put(h.rows[j].name+'由'+ranks[prev.people[j].office]+'改封'+ranks[d.people[j].office]+'。',j)
  }
  if(book.events.length>180)book.events.length=180
}
function childOf(d,i){
  return d.children.filter(k=>d.turn-k.born>=7*36&&(k.mother===i||k.guardian===i)).sort((a,b)=>b.bonds[i]-a.bonds[i]||a.born-b.born)[0]
}
export function chapter(h,d){
  const {me:i,rows}=h,b=d.chronicle,n=b.pages.length,p=d.people[i],j=b.peer,k=childOf(d,i)
  if(!due(d)||p.dead||b.closed>=0)return null
  const m=b.origin,item=keepsakes[m],name=j<0?'管库的女史':rows[j].name
  const alive=j>=0&&!d.people[j].dead
  const who=alive?name:j<0?name:'接手旧簿的女史'
  const child=k?namedChild(d,k):'女史的小徒弟'
  const first=b.pages[0]?.pick,prior=b.pages[n-1]?.pick
  const link=alive?d.links[i][j]:0
  const trust=link+(b.pages.filter(x=>x.pick===0).length-b.pages.filter(x=>x.pick===2).length)*5
  const top=p.office===9,held=p.serviceBook.voice.fallen>0
  const direct=top?'裁定':'提议'
  const voice=alive?(link>=30?'私底下仍叫你的小名，':link<0?'立在门槛外，不肯进来，':'在灯下翻过一页，'):''
  const past=j>=0&&!alive&&(n===1||n===9)?'经手此事的'+name+'已不在了。':''
  const memory=n?'你上次选了「'+b.pages[n-1].line.split('。')[0]+'」。':''
  let text
  const opts=[]
  const opt=(label,after,effects={})=>opts.push({label,after,effects})
  if(n===0&&m===1){
    text=(b.start?'寝殿换灯，':'家书抵达那一晚，')+'宫女在旧灯罩内侧发现了一张方子。那年城南闹疫，正是它救了你家。可太医院贴出的功簿上，开方人只有一位早已离宫的太医。'+who+'指给你看，灯纸上有六种笔迹。'
    opt('出钱寻回制灯的女工','她托人捎来半根灯芯，请你别把名字交给官家。',{silver:-14,tie:7,heat:-3})
    opt('请太医院重抄功簿','太医院要你家先具结作保。老院判说，揭榜那晚他在场。',{merit:5,heat:6,honor:3})
    opt('藏下灯纸，只给太后看灯骨','太后一摸竹篾，问你有没有听过女医试。你没提那六个人。',{elder:6,clout:3,tie:-5})
  }else if(n===0&&m===2){
    text=(b.start?'开旧箱时，':'入宫那日，')+'你摸到一幅双面绣。正面是喜鹊，底衬下却藏着你的乳名。绣娘的女儿来信，说娘亲病了，想拿回最后一件署过名的手艺。'+who+'认得针法，可你家的礼单上分明写着「家传」。'
    opt('自费补礼，把绣品还她','你换了份入库的礼。绣娘收到原物，拆开一角，又原样缝好。',{silver:-18,merit:-3,tie:9})
    opt('带她去尚衣局当面辨针','掌事将东西封入盒子里，让两家各递一件旧作。',{honor:4,clout:3,heat:5})
    opt('保留家传的说法','家里的贺信来得很快。那女孩收回了原本要送给你的绷架。',{merit:6,tie:-8,heat:4})
  }else if(n===0){
    text=(b.start?'翻修寝殿，墙缝里掉出一只旧纸袋。':'第一批家书里夹了个没有封口的小纸袋。')+
    '一只青玉环，半张当票。娘的笔迹你认得，唯有当户的名字被水洇掉了。'+
    (alive||j<0?name+'认得':'一张小签上写着，'+name+'生前认出了')+'当铺的印记。'
    opt('托人悄悄寻访','你将纸袋交给跑腿的内侍，嘱他只问人，不提家门。',{silver:-8,tie:6})
    opt('送到长宁宫核验','太后拨了个老掌事来。家里被追问了三次。',{elder:5,heat:4})
    opt('留下原物，只递摹本','你留着真迹，来人带走一张没有落款的描纸。',{clout:4,tie:-3})
  }else if(n===1&&m===1){
    text=past+['制灯女工在灯芯中夹了张小字条。','老院判交出了当年值夜的名册。','太后让人取来当年女医试的落卷。'][first]+'原来六个没能入选的姑娘轮流记下病家的起居，才试出那张方子。有人想讨回名次，有人怕家里知道自己曾出门行医。'
    opt('只替愿意的人补名','三个人领了赏钱，携钱开了一间教人识药的书房。'+(first===0?'那位女工给书房扎了第一盏灯。':'名单由你家逐户送到。'),{silver:first===0?-6:-16,honor:5,tie:5})
    opt('请太后复开女医试','复试这一年，她们在城南借了两间屋教人认字。'+(first===2?'太后还记得那副灯骨。':'院判记下了你越过他的这一天。'),{elder:first===2?8:4,merit:4,heat:5})
    opt('照原功簿追索六人应得的药钱','旧账归档，太医退了银子。姑娘们靠这笔钱在城南教人抄方。',{clout:first===1?9:5,merit:-3,tie:-3})
  }else if(n===1&&m===2){
    text=past+['绣娘把拆下的底线缠在信尾。','尚衣局拆开了封好的绣框。','绣娘的女儿带人来讨工钱。'][first]+'底衬的绣线竟是一行旧账。你家欠着二十名绣娘的工钱，家里却说当年已把银子全交给领班。'
    opt('先替她们垫上','她们从工钱里凑出了两张书桌，要教下一辈自己认账。',{silver:first===2?-35:-22,merit:6,tie:5})
    opt('让两家各派一人对账','账对到天明，最后一张签字竟是假的。剩下的银两被拿去租了间书房。',{clout:first===1?8:4,heat:3,honor:4})
    opt('让绣娘凭自己的名字接活','她们在坊里挂了自己的招牌。第一件事就是请个先生来教姑娘们写名字。',{elder:-3,merit:-2,tie:first===0?10:6,honor:4})
  }else if(n===1){
    text=past+'当铺改成了茶铺。来还利钱的老妇人说，当年押玉是为赎一批做工的绣娘。'+
    ['那内侍守了口，来人只肯同你说话。','老掌事要把这笔账记在你家名下。','对方拿出摹本，问你为何防着她。'][first]
    opt('替家里结清旧账','你得了张收条。收条后面写着，余钱要拿去教姑娘们认字。',{silver:first===0?-12:-24,merit:6,tie:4})
    opt('请女史逐户分明','欠得最多的一家当堂责问了你，别人却接连送来证据。',{honor:first===1?7:3,heat:2,clout:3})
    opt('收下凭据，按住不提','你把以前的东西与口供收进同一只匣子，没人拿到银子。',{clout:first===2?8:4,merit:-4,tie:-6})
  }else if(n===2&&m===1){
    text=who+'送来一张新的药包纸。'+['领过赏银的姑娘','准备应试的姑娘','抄过方子的姑娘'][prior]+'想让人白天来认字，夜里能留在书房照顾病人。官府说，药钱和拜师礼不能记在一本账上。'
    opt('另给夜诊留一笔银钱','书房里点起两盏灯，一盏照药秤，一盏照账簿。',{silver:-30,merit:5,tie:7})
    opt('向长宁宫求一块行医的匾','长宁宫的掌事每月来翻一次账。第一位病人再没进门。',{elder:6,heat:4,honor:3})
    opt('让两边的学生分头记账','抄书和抄方各算一份钱。有个姑娘两头奔忙，认识了送信的内侍。',{clout:5,heat:3,honor:3})
  }else if(n===2&&m===2){
    text=who+'带来一匹没绣完的缎子。'+['当年凑钱买书桌的绣娘','查出假押的那位绣娘','头一个挂起招牌的绣娘'][prior]+'想把女儿送去书房读书。得先找个人顶替她做满这一季的宫绣。'
    opt('赎回这一季的工期','姑娘白天进书房，夜里仍在绣坊替娘亲算账。',{silver:-28,tie:8,merit:4})
    opt('请长宁宫开女工学馆','新匾挂在书房门前，学馆每月要交六幅绣样。',{elder:7,honor:3,heat:5})
    opt('以抄写花样换读书的时间','书房里多了半箱绣谱。夹页中竟有一封不该出宫的信。',{clout:6,honor:2,heat:2})
  }else if(n===2){
    text=past+who+voice+'送来一页账。'+['当年的余钱办了间小书房。','查清旧账后，几家人合办了间书房。','等不到你的答复，姑娘们自己凑钱办了书房。'][prior]+'今年有三个女孩愿意教认字，只缺灯油。'
    opt('匿名供三年灯油','从此每到上元，窗台就有一盏朝你寝殿亮着的灯。',{silver:-36,tie:8,merit:4})
    opt('请太后题名','书房挂上了长宁宫的匾，新来的孩子先得学宫规。',{elder:6,heat:3,tie:-2})
    opt('让她们拿抄书钱自立','书房多了几份抄写的差事。她们留下自己的工钱，也收下了不该外传的信。',{clout:5,honor:2})
  }else if(n===3){
    text=[['书房里最晚熄的那盏灯，照出一张留了两次名字的领钱单。','长宁宫的匾刚卸下来清洗，就有人递了状纸。','抄错的一封密信，终究被人拿来敲门。'],['两本账上同时领过钱的人被查出来了。','掌事奉命来查夜诊，发现一张重复的领钱单。','内侍递来的名单上有两个一样的指印。'],['绣坊与书房同时来了一张领钱单。','学馆的绣样里藏着一纸诉状。','绣谱中的那封信，终究被人拿来敲门。']][m][prior]+'同一个女孩替两户人家抄书。'+who+'说，她还养着一个没有户籍的妹妹。'
    opt('先替妹妹补上名字','妹妹有了名籍，姐姐免了责。往后若再有人托你走门路，这件事就是先例。',{silver:-30,heat:5,tie:7})
    opt('公开核账，追回重领的银钱','两份工钱改作一份。姐姐离开了书房，妹妹仍在。',{honor:7,tie:-8,elder:2})
    opt('扣下原状，留下证人','两人获准继续抄书。她们把几年来的往来名单交给了你。',{clout:8,honor:-3})
  }else if(n===4){
    text=past+'宫外女学只余一个旁听的名额。'+(k?child+'想替一位侍读争取。':'你身边的女史想送徒弟去。')+
      ['当年补名的妹妹','被追回工钱的姐姐','替你留过名单的姑娘'][prior]+'也寄来文章。'+(top?'名册上只差你的凤印。':'由你递一份保书。')
    opt('为那篇文章作保','落选的人退回了拜师礼。你记得她那晚没有来看灯。',{tie:6,child:-4,honor:3})
    opt('封去姓名，另请人评卷','两份文章互换过一次封套。重评之后，入学的是'+(trust>=12?'书房的姑娘。':k?'宫里的侍读。':'女史的徒弟。'),{elder:3,honor:4,silver:-18})
    opt('把机会留在自己宫里','你的名帖送出去了。那篇文章被誊了十份，抄写的人不再落款。',{child:8,tie:-6,merit:2})
  }else if(n===5){
    text=past+'有人把'+item+'画在书扉。'+(trust>=12&&alive?name+'先替你挡下了一场盘问。':who+'把书交给了掌事，没知会你。')+
      ['受你举荐的姑娘将旧账写成一篇策问。','当日被调换的封套里夹着你的名签。','落选者写了一本薄薄的《门外》。'][prior]
    opt('请写书的人来，听她讲完','她说到母亲如何守着一盏灯，才肯讲起你。',{tie:10,heat:3})
    const proof=[first===2,first===1,first===1][m]
    opt('随书附上原账','证词和账目一同送走。'+(proof?['幸而你留着原件，俸银照发。','太医院翻出当初由你担保的功簿。','尚衣局送回了当年封存的绣样。'][m]:'缺了最初的证据，你出了一份誊抄费。'),{silver:proof?0:-18,honor:proof?9:4,merit:3})
    opt('只交出画，不许添名','宫里收下了画，书在宫外却传得更广。',{clout:7,tie:-5,heat:3})
  }else if(n===6){
    text=past+(top?'六宫等着你选择一项名管事。':held?'交印以后，第一次有人来问你的意见。':'你当年的书房现在也有了一间小库。')+who+'送来两把黄铜钥匙。'+(k?child+'说，只拿一把就够了。':'管库的人催你在两张收条上落名。')
    opt('留一把给书房','那把钥匙传给了下一个教书的人。',{tie:5,child:4,honor:-2})
    opt(direct+'两人同开一锁','第一笔急用的银子迟了三日，账上从此却再没缺过一页。',{elder:4,honor:6,silver:-24})
    opt('把两把都收回','急用的银钱来得快。教书的人从这件事事先来问你。',{clout:9,tie:-5})
  }else if(n===7){
    text=past+['掌钥匙的姑娘来信，','两名管库人联名上书，','一封催你开库的信到了，'][prior]+'大雨冲垮了城南的学堂。'+(top?'你能以中宫名义调度，账也算在你头上。':'库房先要一个肯出面担责的人。')
    opt('接她们在廊下开课','第一堂课念的是旧书扉上的名字。',{silver:top?-60:-32,honor:6,tie:8})
    opt('以家门名义重建','新学堂的门额刻上了家里的姓。'+(trust<0?'建成那天，旧人一个也没来。':'从宫外捎回来一把新刻的戒尺。'),{merit:8,heat:7,honor:trust<0?-4:4})
    opt('只送图纸，请她们自选去处','她们把书房搬到渡口，来听课的多了些船家孩子。',{child:4,clout:2,elder:-3})
  }else if(n===8){
    text=past+['廊下听过书的孩子','新学舍头一届学生','渡口的船家女儿'][prior]+'现在做了女先生。她隔墙读了一封信，问'+(k?child:'身边的女史')+'，你当年最怕谁看见账页？'
    opt('承认自己也有过私心','墙外静了许久。回来的人捎给你一枝石榴花。',{honor:-3,tie:7,child:5})
    opt('请她来当面问','她带来几页宫外的账。旧名册上的人有了自己的学生。',{elder:3,silver:-18,merit:3})
    opt('不回答，送她以前的东西的拓本','那张纸被折成一只船，顺着宫渠漂出去了。',{clout:3,child:-2,honor:3})
  }else{
    text=past+'书房要修一部志。第一页空着，正好放下那件'+item+'。'+(alive&&trust>=18?name+'说，若你不愿留下姓名，她也不写。':who+'问你，这一页该从哪年写起？')
    const last=['几名绣娘终于查清了玉环的当户。那是她们一起起的假名。','六个人的笔迹各不相同。有人在灯纸背面补了一行字，轮到她教自己的学生了。','最末一幅双面绣上，正反两面都绣着绣娘自己的名字。'][m]
    text=last+text
    opt(['从那张当票写起','从那场疫病写起','从绣娘的名字写起'][m],'志书第一页写满了做工的姑娘们的名字。你在最后一页找到了自己。',{tie:9,child:6})
    opt('把账和书一起留给后来人','几处涂抹都没刮去。后来人可以自己判断，你究竟帮了谁。',{merit:6,honor:6})
    opt('带走以前的东西，把空页留给她们','纸袋仍轻。你忽然想起，入宫那天，行李也只有这么多。',{elder:3,child:4})
  }
  return {n,title:nameOfChapter(b,n),text,opts,memory,alive,k}
}
export function decide(h,d,pick){
  const q=chapter(h,d)
  if(!q||!int(pick,0,2))throw Error('这一页已经翻过。')
  const {me:i}=h,p=d.people[i],b=d.chronicle,j=b.peer,a=d.court.clans[familyHead(d,i)]
  const {label,after,effects:e}=q.opts[pick]
  if(p.silver+(e.silver||0)<0)throw Error('银两不足，这页可以留待日后再答。')
  const log=[]
  function inc(obj,key,v,lo,hi,title){
    if(!v)return
    const prev=obj[key]
    obj[key]=clamp(prev+v,lo,hi)
    const delta=obj[key]-prev
    if(delta)log.push(title+(delta>0?' +':' ')+delta)
  }
  inc(p,'silver',e.silver,0,20000000,'银两')
  inc(p,'elder',e.elder,-h.rows[i].initialRegard,100-h.rows[i].initialRegard,'太后好感')
  inc(p.inquest,'clout',e.clout,0,100,'筹码')
  inc(a,'merit',e.merit,0,100,'家门清誉')
  inc(a,'heat',e.heat,0,100,'风声')
  if(q.alive){
    d.people[j].acquainted=true
    inc(d.links[i],j,e.tie,-100,100,h.rows[j].name+'情谊')
    d.links[j][i]=d.links[i][j]
  }
  if(q.k)inc(q.k.bonds,i,e.child,0,100,namedChild(d,q.k)+'亲近')
  const honor=prestige(d,i,e.honor,'流年 · '+q.title)
  if(honor)log.push('威望 '+(honor>0?'+':'')+honor)
  const line=label+'。'+after+(log.length?'　'+log.join('，'):'')
  b.pages.push({turn:d.turn,pick,line})
  record(d,q.title+' · '+line,1)
  return line
}
