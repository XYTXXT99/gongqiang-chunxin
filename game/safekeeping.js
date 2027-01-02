// Independent from the v1 save bank. Older clients still see exactly 161 possible slots.
// Keep the first pre-upgrade entry and the latest displaced entry per slot. Copies are
// written before the bank's revision-checked transaction, never in place of a live entry.
const KEY='gongqiang-chunxin.rescue.v1'
const STORE='copies'
const previous=entry=>!entry.summary?.edition
const keyOf=e=>(previous(e)?'original.':'recent.')+e.slot
let opening
function openVault(){
  let used=false
  try{
    if(localStorage.getItem(KEY)!==null)return null
    used=localStorage.getItem(KEY+'.indexed')==='1'
  }catch{}
  if(!globalThis.indexedDB){
    if(used)throw Error()
    return null
  }
  if(!opening)opening=new Promise((resolve,reject)=>{
    const req=indexedDB.open(KEY,1)
    let blocked=false
    req.onblocked=()=>{blocked=true;reject(Error())}
    req.onerror=()=>reject(req.error)
    req.onupgradeneeded=()=>{
      for(const s of [STORE,'index'])req.result.createObjectStore(s)
    }
    req.onsuccess=()=>{
      const db=req.result
      if(blocked)return db.close()
      try{localStorage.setItem(KEY+'.indexed','1')}catch{}
      db.onversionchange=()=>{db.close();opening=null}
      db.onclose=()=>{opening=null}
      resolve(db)
    }
  }).catch(e=>{
    opening=null
    if(!used&&['SecurityError','NotAllowedError','InvalidStateError','NotSupportedError'].includes(e?.name))return null
    throw e
  })
  return opening
}
function describe(key,e){
  return {key,slot:e.slot,rev:e.rev,summary:e.summary,updatedAt:e.updatedAt,original:key.startsWith('original.')}
}
function local(cmd,values){
  const table=JSON.parse(localStorage.getItem(KEY)??'{}')
  if(cmd==='list')return Object.entries(table).map(([k,e])=>describe(k,e))
  if(cmd==='get')return table[values]
  if(cmd==='drop'){
    if(table[values.key]?.rev!==values.rev)throw Error()
    delete table[values.key]
  }else for(const e of values){
    const k=keyOf(e)
    if(!table[k]||!previous(e))table[k]=e
  }
  localStorage.setItem(KEY,JSON.stringify(table))
}
async function run(cmd,values){
  const write=cmd==='keep'||cmd==='drop'
  try{
    const db=await openVault()
    if(!db){
      if(globalThis.navigator?.locks)return await navigator.locks.request(KEY,async()=>local(cmd,values))
      return local(cmd,values)
    }
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction([STORE,'index'],write?'readwrite':'readonly')
      const copies=tx.objectStore(STORE),index=tx.objectStore('index')
      let answer
      tx.oncomplete=()=>resolve(answer)
      tx.onabort=()=>reject(tx.error)
      if(!write){
        const read=cmd==='get'?copies.get(values):index.getAll()
        read.onsuccess=()=>{answer=read.result}
      }else if(cmd==='drop'){
        const check=index.get(values.key)
        check.onsuccess=()=>{
          if(check.result?.rev!==values.rev){tx.abort();return}
          copies.delete(values.key);index.delete(values.key)
        }
      }else for(const e of values){
        const k=keyOf(e)
        const put=()=>{copies.put(e,k);index.put(describe(k,e),k)}
        if(previous(e)){
          const check=index.get(k)
          check.onsuccess=()=>{if(!check.result)put()}
        }else put()
      }
    })
  }catch{
    throw Error(cmd==='keep'?'无法留存替换前的副本，本次写入已暂停。请导出备份、腾出空间或另存到空位。':'找回簿暂时不可用或已更改，请重新打开。')
  }
}
export const preserve=entries=>entries.length?run('keep',entries):Promise.resolve()
export const copies=async()=>(await run('list')).sort((a,b)=>b.updatedAt-a.updatedAt)
export const discard=meta=>run('drop',meta)
export async function copyOf(meta){
  const entry=await run('get',meta.key)
  if(!entry||entry.rev!==meta.rev||entry.slot!==meta.slot)throw Error('副本已更改，请重新打开找回簿。')
  return entry
}
