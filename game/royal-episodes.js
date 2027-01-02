import {firstEpisodes} from './royal-episodes-01.js?v=3100'
import {secondEpisodes} from './royal-episodes-02.js?v=3100'
// IDs are append-only; saves retain the exact authored branch.
import {thirdEpisodes} from './royal-episodes-03.js?v=3100'
export const episodes=[...firstEpisodes,...secondEpisodes,...thirdEpisodes]
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const book=p=>p.imperialBook??{seen:[],pending:[]}
function eligible(h,d,i,tier,mode,e){
 const p=d.people[i],preg=p.confirmed>=0&&d.turn-p.confirmed<27,month=Math.floor((d.turn+6)/3)%12+1
 return e.mode===mode&&tier>=e.min&&tier<=e.max&&(!e.kings||e.kings.includes(h.emperorId))&&
 ({any:true,pregnant:preg,child:d.children.some(k=>k.mother===i||k.guardian===i),higher:p.office>=6,early:d.turn-h.rows[i].joined<36,winter:month===12||month<=2})[e.gate]
}
export function pickEpisode(h,d,i,tier,mode,coin){
 const b=book(d.people[i]),ids=episodes.map((_,i)=>i).filter(j=>eligible(h,d,i,tier,mode,episodes[j]))
 const due=b.pending.filter(x=>ids.includes(x.id)&&d.turn>=x.at+3+x.id%4&&d.turn<=x.at+21)
 if(due.length){const {id,first,second}=due[0];return {id,first,second}}
 let pool=ids.filter(j=>!b.seen.includes(j))
 // Night can fall back to existing open-ended encounters; day audiences
 // rotate the oldest eligible scene after exhausting the new ones, rather
 // than permanently refusing to see a long-running player.
 if(!pool.length&&mode==='day')pool=b.seen.filter(j=>ids.includes(j)&&!b.pending.some(y=>y.id===j&&d.turn-y.at<=21)).slice(0,Math.max(1,Math.min(3,ids.length-3)))
 if(!pool.length)return null
 return {id:pool[Math.min(pool.length-1,Math.floor(coin*pool.length))]}
}
export const isFollow=x=>x.first!==undefined
export function startEpisode(p,x){
 const b=p.imperialBook??={seen:[],pending:[]}
 if(!isFollow(x)){b.seen=b.seen.filter(j=>j!==x.id);b.seen.push(x.id)}
}
export function finishEpisode(p,x,a,b,turn){
 const ledger=p.imperialBook??={seen:[],pending:[]}
 ledger.pending=ledger.pending.filter(y=>y.id!==x.id&&turn-y.at<=21)
 if(!isFollow(x))ledger.pending.push({id:x.id,first:a,second:b,at:turn})
 if(ledger.pending.length>12)ledger.pending.shift()
}
export function question(x){
 const e=episodes[x.id],follow=isFollow(x)
 return {title:e.title+(follow?' · 后来':''),ask:follow?e.paths[x.first].ends[x.second].later:e.setup,
 options:follow?e.follow.map(([text,echo,heart,credit],j)=>({text,echo,heart,credit,style:j?2:3})):
 e.paths.map(p=>({text:p.label,echo:p.reply,style:p.style,heart:p.heart}))}
}
export const branchOf=(x,a)=>episodes[x.id].paths[a]
export function outcome(x,a,b){
 const q=question(x).options[a]
 if(isFollow(x))return {text:q.echo,first:q.text,second:'',chat:q.heart,act:0,credit:q.credit}
 const end=branchOf(x,a).ends[b]
 return {text:end.text,first:q.text,second:end.label,chat:q.heart,act:end.heart,credit:end.credit}
}
export function restoreEpisode(x,mode){
 if(!x||!int(x.id,0,episodes.length-1)||episodes[x.id].mode!==mode)throw Error('御前剧情记录不完整。')
 if(isFollow(x)){if(!int(x.first,0,2)||!int(x.second,0,1))throw Error('御前剧情分支不完整。');return {id:x.id,first:x.first,second:x.second}}
 if(x.second!==undefined)throw Error('御前剧情分支不完整。')
 return {id:x.id}
}
export function restoreEpisodeBook(p,turn){
 if(p.imperialBook===undefined)return {}
 const b=p.imperialBook
 if(!b||!Array.isArray(b.seen)||!Array.isArray(b.pending)||b.seen.length>episodes.length||new Set(b.seen).size!==b.seen.length||
 b.seen.some(i=>!int(i,0,episodes.length-1))||b.pending.length>12||new Set(b.pending.map(x=>x.id)).size!==b.pending.length||
 b.pending.some(x=>!x||!b.seen.includes(x.id)||!int(x.first,0,2)||!int(x.second,0,1)||!int(x.at,0,turn)))throw Error('御前往事记录不完整。')
 return {imperialBook:{seen:b.seen.slice(),pending:b.pending.map(({id,first,second,at})=>({id,first,second,at}))}}
}
