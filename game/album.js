import {cards} from './album-lines.js?v=2800'
export {cards}
export const artURL=id=>'game/art/cg/'+String(id).padStart(3,'0')+'.webp'
export const modes=['新画与大事','仅初见','每次展示','只收藏，不弹出']
const valid=new Set(cards.map(c=>c.id))
const key='gongqiang-chunxin.pictures.v1'
const sources=['legacy','kept','viewed']
const memory={},waiting={}

// Numeric keys remain compatible with existing exports. Waiting pictures
// are kept outside the collection so old clients cannot unlock a failed load.
export function cleanBook(input){
  const result={}
  if(!input||typeof input!=='object'||Array.isArray(input))return result
  for(const id of valid){
    const entry=input[id]
    if(!entry)continue
    const {turn,count,source}=entry
    if(Number.isInteger(turn)&&turn>=-1&&turn<=1e6&&Number.isInteger(count)&&count>=1&&count<=1e9)
      result[id]={turn,count,source:sources.includes(source)?source:'legacy'}
  }
  return result
}
function join(input){
  for(const [id,e] of Object.entries(cleanBook(input))){
    const old=memory[id]
    if(!old)memory[id]=e
    else{
      old.count=Math.max(old.count,e.count)
      if(sources.indexOf(e.source)>sources.indexOf(old.source))old.source=e.source
    }
    if(waiting[id]){
      memory[id].count=Math.max(memory[id].count,waiting[id].count)
      delete waiting[id]
    }
  }
  for(const [id,{turn,count}] of Object.entries(cleanBook(input?.pending))){
    const old=memory[id]||waiting[id]
    if(old)old.count=Math.max(old.count,count)
    else waiting[id]={turn,count}
  }
}
function sync(){
  try{join(JSON.parse(localStorage.getItem(key)))}catch{}
}
export function readAlbum(){
  sync()
  return cleanBook(memory)
}
export function pendingAlbum(){
  sync()
  return Object.fromEntries(Object.entries(waiting).map(([id,e])=>[id,{...e}]))
}
export function unreadAlbum(){
  sync()
  return !!Object.keys(waiting).length||Object.values(memory).some(e=>e.source==='kept')
}
export function exportAlbum(){
  const book=readAlbum(),pending=pendingAlbum()
  if(Object.keys(pending).length)book.pending=pending
  return book
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(exportAlbum()));return true}
  catch{return false}
}
export function mergeAlbum(input){
  sync()
  join(input)
  return save()
}

// Only a decoded, visible painting may move from waiting to the collection.
// Reopening the same picture manually does not add another story encounter.
export function viewed(id){
  if(!valid.has(id))return false
  sync()
  const entry=memory[id]||waiting[id]
  if(!entry)return false
  if(entry.source==='viewed')return true
  memory[id]={turn:entry.turn,count:entry.count,source:'viewed'}
  delete waiting[id]
  return save()
}

const major=new Set([3,4,101,103,104,105,2,1,39,40,37,55,56,91,92,71,72,74,33,34,35,36])
export function collect(ids,turn,mode,shownThisTurn=false){
  sync()
  const hits=[...new Set(ids)].filter(id=>valid.has(id))
  const fresh=hits.filter(id=>memory[id]?.source!=='viewed')
  for(const id of hits){
    if(!memory[id]&&mode===3){
      memory[id]={...(waiting[id]||{turn,count:0}),source:'kept'}
      delete waiting[id]
    }
    const entry=memory[id]||(waiting[id]??={turn,count:0})
    entry.count=Math.min(1e9,entry.count+1)
  }
  // A first showing always outranks a repeated illustration, even when
  // several events occur in a single action or in the same ten-day period.
  let show=mode===3?[]:mode===2?hits:fresh
  if(!show.length&&mode!==3&&mode!==1&&!shownThisTurn)
    show=hits.filter(id=>major.has(id)).slice(0,1)
  return {show,saved:!hits.length||save()}
}
