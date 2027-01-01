import {cards} from './album-lines.js?v=1500'
import {QUEEN} from './rank.js?v=1500'
export {cards}
export const artURL=id=>'game/art/cg/'+String(id).padStart(3,'0')+'.webp'
export const modes=['随剧情','仅初见','每次展示','只收藏']
const valid=new Set(cards.map(c=>c.id))
const key='gongqiang-chunxin.pictures.v1'
let memory={}

// A book belongs to the reader, independent of any character slot. Restoring
// the same backup twice never adds to encounter counts or loses a newer entry.
export function cleanBook(input){
  const result={}
  if(!input||typeof input!=='object'||Array.isArray(input))return result
  for(const id of valid){
    const entry=input[id]
    if(!entry)continue
    const {turn,count}=entry
    if(Number.isInteger(turn)&&turn>=-1&&turn<=1e6&&Number.isInteger(count)&&count>=1&&count<=1e9)
      result[id]={turn,count}
  }
  return result
}
function join(book,other){
  for(const [id,entry] of Object.entries(cleanBook(other))){
    const old=book[id]
    if(old)old.count=Math.max(old.count,entry.count)
    else book[id]=entry
  }
  return book
}
export function readAlbum(){
  try{join(memory,JSON.parse(localStorage.getItem(key)))}catch{}
  return cleanBook(memory)
}
function save(book){
  memory=book
  try{localStorage.setItem(key,JSON.stringify(book));return true}
  catch{return false}
}
export function mergeAlbum(input){
  return save(join(readAlbum(),input))
}

// Older slots only prove a few events. Never infer a choice from age or
// affection. In particular, a rolled pregnancy is private until the pulse.
export function backfill(d){
  if(!d)return false
  const me=d.staff.owner,p=d.people[me],book=readAlbum()
  let changed=false
  function add(id,turn=-1){
    if(!book[id]){book[id]={count:1,turn};changed=true}
  }
  add(1,0)
  if(d.staff.chosen)add(89,0)
  if(p.visits>0)add(2,p.visits===1?p.lastVisit:-1)
  if(p.office===QUEEN)add(3)
  if(d.beloved===me)add(4)
  for(const k of d.children){
    if(k.mother!==me)continue
    add(37)
    add(k.boy?39:40,k.born)
  }
  if(d.succession.crown>=0)add(101,d.succession.appointed)
  for(const [i,w] of Object.entries(d.weddings)){
    const k=d.children[i]
    if(k.mother!==me&&k.guardian!==me)continue
    add(k.boy?103:104,w.turn)
    if(w.children.length)add(105,w.children[0].born)
    if(w.children.some(b=>w.lastVisit-b.born>=108))add(106,w.lastVisit)
  }
  if(p.confirmed>=0&&(p.confirmed<d.turn||d.night?.stage==='pulse'))add(37,p.confirmed)
  if(changed)save(book)
  return changed
}

const major=new Set([3,4,101,103,104,105,2,1,39,40,37,55,56,91,92,71,72,74,33,34,35,36])
export function collect(ids,turn,mode,shownThisTurn=false){
  const book=readAlbum(),hits=[...new Set(ids)].filter(id=>valid.has(id))
  const fresh=hits.filter(id=>!book[id])
  for(const id of hits){
    const entry=book[id]??={turn,count:0}
    entry.count=Math.min(1e9,entry.count+1)
  }
  let show=[]
  if(mode===1)show=fresh
  else if(mode===2)show=hits
  else if(mode!==3){
    const special=[...major].find(id=>hits.includes(id))
    if(special)show=[special]
    else if(!shownThisTurn){
      const id=fresh[0]||hits.find(i=>book[i].count%(i===96||i===83?12:5)===0)
      if(id)show=[id]
    }
  }
  return {book,show,fresh,saved:!hits.length||save(book)}
}
