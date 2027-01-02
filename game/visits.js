// Keep seen as a list of distinct acquaintances contacted in this xun. Its
// parallel mask distinguishes a walk (1), a note (2) and having done both (3).
const mark=invite=>invite?2:1
export function usedCall(p,i,invite){
  const k=p.seen.indexOf(i)
  return k>=0&&!!((p.callKinds?.[k]??3)&mark(invite))
}
export function spendCall(p,i,invite){
  const k=p.seen.indexOf(i),kind=mark(invite)
  if(k<0){p.seen.push(i);p.callKinds.push(kind)}
  else p.callKinds[k]|=kind
}
export function readCallKinds(d,h,i,p,bad){
  if(p.callKinds!==undefined){
    if(!Array.isArray(p.callKinds)||p.callKinds.length!==p.seen.length||
      !p.callKinds.every(mask=>[1,2,3].includes(mask)))bad()
    return p.callKinds.slice()
  }
  // 0.22 kept the current visit and the player's dated report but only one
  // common flag. If neither survives, honour that old flag until the morning.
  return p.seen.map(j=>{
    if(i!==h.me)return 3
    if(d.trip?.peer===j&&d.trip.phase!=='gate')return mark(d.trip.invite)
    const row=d.log.find(e=>e?.turn===d.turn&&e.kind===1&&typeof e.text==='string'&&
      ['登门拜访','下帖相邀'].some(what=>e.text.startsWith(what+h.rows[j].name+'，')))
    return row?mark(row.text.startsWith('下帖相邀')):3
  })
}
export const callCost=invite=>invite?3:8
export const callUsed=invite=>invite?'本旬已给她下过帖。':'本旬已登门拜访过。'
export function rankWeight(a,b,bond,invite){
  const gap=a.office-b.office
  if(!gap)return 0
  // A close friend may set aside precedence in private. Calling a senior
  // out of her residence is always less likely than going to greet her.
  const distance=Math.min(19,4+2*Math.abs(gap)+(invite?3:0))
  return Math.sign(gap)*Math.round(distance*(bond>=60?.4:1))
}
export const rebukeCost=(a,b)=>a.office<b.office?Math.min(8,4+b.office-a.office):3
export function titles(a,b){
  if(a.office<b.office)return ['请安','奉礼','请教','讥讽','请罪','设茶席','当众责难']
  if(a.office>b.office)return ['叙话','赏礼','比试','敲打','赔礼','留茶','当众责难']
  return null
}

// The other woman speaks. Her position is checked at the actual meeting,
// not derived from her first title on entering the palace.
const higher=[
  ['起来罢。新得几页破损的字帖，正缺人辨字。','你的字倒比上回来请安的人好认。'],
  ['请安倒不必。先说说，谁让你来的？','帖子写得周正，偏少了请我的原因。'],
  ['礼行过了。有什么事，直说。','我来了。有什么话不能上我那里说？'],
  ['别站在一旁吹风，坐过来些。','既请了我，倒也不必迎到廊下。'],
  ['起身让我看看，今天这身倒衬你。','请我来，总有点新鲜东西给我瞧吧？']
]
const lower=[
  ['怠慢了，让我先把上座的书挪开。','给您请安。怕误了时辰，我一路抄的近道。'],
  ['您亲自来，我这满屋的人竟都忘了奉茶。','接了您的帖子，别人都在猜我得了什么好。'],
  ['给您请安。屋里窄，还请将就。','您叫我，我就来了。谁也没告诉。'],
  ['您请上座，脚下当心那道高槛。','给您请安。您坐着就好，我自己来。'],
  ['难得您肯赏光，得把那对新盏拿出来。','您瞧这簪子，照您的帖子挑的颜色。']
]
const closeAbove=['免礼。书先合上，今天只听你说话。','人都走了，别再一口一个请安。','在我跟前还装什么规矩，快坐！','不必行礼，我给你留了热的。','又肯来逗我高兴了？免礼，坐近些。']
const closeBelow=['人前要给您请安。关起门，我还想照旧叫你。','先把礼行完，省得有人说你偏心。','我行我的礼，你可别再扶了。','请安的话说完了。手还凉不凉？','我今天这礼行得周全，你得夸一句。']
const stiffAbove=['礼到了便好，我只听一句。','问安的话，还是留给外头的人听吧。','起身。旧账还记着么？','不必多礼，隔着帘子说吧。','今儿肯低头了？']
const stiffBelow=['给您请安。别的，我无话可说。','礼数我记得。别的也没忘。','您位分高，这一礼该我行。','请您容我站着说完。','我既行了礼，便挑不出错来吧？']
const equalGuest=[
  ['有事便在这里说吧。','叨扰了。刚才那张帖子，字写得好。','正巧我也想见你，便带了本新书来。'],
  ['你的帖子，我可看了两遍才敢来。','看来我来得巧，赶上了头一道茶。','我就猜着你嫌闷，特地来给你说件趣事。'],
  ['有话直说，咱们也别绕弯子了。','我来得急，没叫你久等吧？','人还没进门，就闻见你这里的茶香了。'],
  ['我坐一会儿就走，你别忙。','劳你惦记。外头凉，快些进去吧。','你下次只管叫人捎句话，不必费心写帖。'],
  ['难得你肯请我，来听听也好。','你瞧，我连衣裳都没来得及换。','我新得了支簪子，正想戴来给你瞧呢。']
]
export function salutation(d,i,j,type,invite,ordinary){
  const a=d.people[i],b=d.people[j],bond=d.links[i][j]
  const higherGuest=b.office>a.office
  const seat=higherGuest?(invite?'你迎出门外，向她行过礼。':'你依礼问安，等她赐座。'):
    b.office<a.office?(invite?'她在门前向你行礼。':'她亲自迎出来，先向你请安。'):'你们互相见礼，并肩落座。'
  if(a.office===b.office)return [seat,invite?equalGuest[type][bond<0?0:bond<30?1:2]:ordinary]
  const line=bond<0?(higherGuest?stiffAbove:stiffBelow)[type]:
    bond>=30?(higherGuest?closeAbove:closeBelow)[type]:(higherGuest?higher:lower)[type][+invite]
  return [seat,line]
}
export function audienceResult(a,b,type,n,bond,ordinary){
  if(a.office===b.office)return ordinary
  const above=b.office>a.office
  const dear=bond>=30,cold=bond<0
  if(n===6)return above?['把这番话记下。明天请后宫评一评。','你倒是真敢说，我替你请个见证如何？','当众犯上，你可想好了？','人前这样驳我的脸面，叫我怎么护你？','殿前的规矩，看来该有人再教一遍了。'][type]:
    ['您教训的是。也请让我留一份笔录。','您说得响亮，想必外头也听清了。','我敬您的位分，可我不认这件错！','我给您赔礼。能否让她们先出去？','就算当众低头，我也要问个明白。'][type]
  if(n===3)return above?['这话越了分寸。','你敢这样说，倚仗的是谁？','谁教你这么同我说话的？','方才那一句，请收回去。','惦记我的位子，也不必这样急。'][type]:
    ['我低着头，也听得清。','您说笑了，我哪敢接这句话。','我只好行礼告退了。','是我不周，请您宽容。','您在上首，我就不还嘴了。'][type]
  if(dear&&n!==4)return ordinary
  if(n===1)return above?(cold?'礼单上记下就是，不劳你再送一趟。':type===1?'替我记在礼簿上，免得外头猜我偏私。':'这份心意我收下了。叫人备回礼。'):
    cold?'您的赏，我收下。别的还请求见面谅。':['多谢您赏的这一份。','谢赏。您挑的东西，自然比我眼光好。','谢您！我一定好好用。','领了您的赏，我反倒不知怎样谢才好。','这可得摆在最显眼的地方。谢赏。'][type]
  if(n===4)return above?(cold&&bond<-24?'起来罢。礼我受了，旧事以后再说。':'起身。你肯当面来请罪，便算有心。'):
    type===2?'您的礼我不敢受，可这句话我想听许久了。':'这礼我怎敢当。您肯开口，便已难得。'
  if(n===2)return above?['这头一句，你再试试。','我只教一遍，看你记不记得住。','不必让我，拿出真本事来。','别拘着，错了我陪你重来。','学了我的本事，改日可得报上师承。'][type]:
    ['容我献丑了。','您真要听实话，我可不让了。','请您尽管出题。','您先来，我跟着学。','您作个见证，可别说我有意藏拙。'][type]
  if(n===5)return above?(cold?'看在这盏茶的分上，今天就免了别的礼。':'茶不错。下次请安，记得再带些来。'):
    cold?'多谢您赐茶。让我只喝一盏。':'谢您赐茶。我能讨教一句，这是哪里的水？'
  if(cold)return above?'问安的话我听见了，别的就免了。':'您说的，我记下了。'
  return above?['你说得好，不必字字都看我脸色。','还有什么，是她们不肯当着我说的？','坐着说，我又没叫你站起来。','外头有人为难你，尽可来告诉我。','满宫的吉祥话，倒是你这句新鲜。'][type]:
    ['您慢慢说，我听着。','要我给您打听，还是只当没听见？','您既问了，我就直说了。','您还肯听我说这些，实在难得。','他们见您都不敢抬头。我倒想听下文。'][type]
}
export function decline(d,i,j,invite){
  const a=d.people[i],b=d.people[j],rel=d.links[i][j]
  if(b.office>a.office)return rel<0?(invite?'她让人把帖子原样退回，连封都没拆。':'宫人拦在阶前，说今天免了你的安。'):invite?'她叫人送还请帖，让你改日亲去请安。':'她免了今天的请安，吩咐不必等着。'
  if(b.office<a.office)return rel<0?(invite?'她在回帖里连声告罪，没敢来。':'她隔着门告了罪，却不肯见你。'):invite?'她派人来请罪，说今天实在不能赴约。':'她叫贴身宫女出来赔礼，未能亲迎。'
  return rel<0?'她说近来不便相见，改日再说。':invite?'她回了礼，说今天不得空。':'她今天有些倦了，吩咐不见客。'
}
