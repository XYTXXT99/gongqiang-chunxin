import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const {base,left,fresh,fillPoints}=await import('../game/character.js?v='+build)
let seed=1830
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
for(let j=0;j<150;j++){
  const c=fresh(), picked=j%10
  c.stats[picked]=8
  c.stats[(picked+1)%10]+=2
  const old=structuredClone(c)
  assert.ok(left(c)>0)
  fillPoints(c)
  assert.equal(left(c),0)
  assert.deepEqual({...c,stats:old.stats},old)
  c.stats.forEach((n,k)=>assert(n<=8&&n>=old.stats[k]&&n>=base[k]))
  const state=structuredClone(c)
  fillPoints(c)
  assert.deepEqual(state,c)
}
console.log('PASS first-game point fill keeps all manual choices and consumes only the remaining budget')
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
for(const [role,count] of Object.entries({maids:30,emperors:20,dowagers:20,consorts:100,guards:30,eunuchs:30})){
  assert(sw.includes("'"+role+"'"))
  for(let n=0;n<=count;n++){
    const file=role+(n?'-'+String(n).padStart(3,'0'):'')
    const data=readFileSync(new URL('../game/art/faces/'+file+'.webp',import.meta.url))
    assert.equal(data.toString('ascii',8,12),'WEBP')
    if(n)assert(existsSync(new URL('../assets/portraits/'+role+'/'+String(n).padStart(3,'0')+'.png',import.meta.url)))
  }
}
console.log('PASS six quick sheets and 230 WebP portraits with original fallbacks')

const {faceCounts,baseFaces,faceIds}=await import('../game/face-catalog.js?v='+build)
let total=0
for(const [role,count] of Object.entries(faceCounts)){
  assert(count>baseFaces[role],role+' must include new character art')
  assert.equal(faceIds(role).at(-1),count)
  const sheet=readFileSync(new URL('../game/art/faces/'+role+'-extra.webp',import.meta.url))
  assert.equal(sheet.toString('ascii',8,12),'WEBP')
  const seen=new Set()
  for(let n=baseFaces[role]+1;n<=count;n++){
    const data=readFileSync(new URL('../game/art/faces/'+role+'-'+String(n).padStart(3,'0')+'.webp',import.meta.url))
    assert.equal(data.toString('ascii',8,12),'WEBP')
    const bytes=data.toString('base64')
    assert(!seen.has(bytes),role+' duplicate portrait '+n)
    seen.add(bytes);total++
  }
}
console.log('PASS append-only '+total+' new portraits, all added preview sheets and no identical files')
