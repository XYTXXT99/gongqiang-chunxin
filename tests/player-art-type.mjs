import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const mod=n=>import('../game/'+n+'.js?v='+build)
const {fresh,validate,randomize,portraits,playerFaceCount,allocate,picture}=await mod('character')
const {traitsOf}=await mod('traits')
const {profileView}=await mod('chamber')
const {startSelection,advance}=await mod('selection')
const {begin,restoreGame}=await mod('life')
const assertNames=c=>{
  const attr=[...profileView(c,0).body.matchAll(/data-trait-id="([^"]+)">([^<]+)</g)].map(x=>[x[1],x[2]])
  const detailed=[...profileView(c,3).body.matchAll(/data-trait-id="([^"]+)">([^<]+)</g)].map(x=>[x[1],x[2]])
  assert.deepEqual(attr,detailed)
  assert.ok(attr.some(x=>x[1]==='不易怀孕'))
  assert.ok(attr.some(x=>x[1]==='嫁妆丰厚'))
}
assert.equal(playerFaceCount,50)
assert.equal(portraits.length,50)
const seen=new Set()
for(let n=1;n<=playerFaceCount;n++){
 const id=String(n).padStart(2,'0')
 const png=readFileSync(new URL('../assets/portraits/player/P'+id+'.png',import.meta.url))
 assert.equal(png[25],6)
 assert.equal(png.readUInt32BE(16)*3,png.readUInt32BE(20)*2)
 const hash=createHash('sha256').update(png).digest('hex')
 assert(!seen.has(hash));seen.add(hash)
 for(const path of [picture({face:n}),picture({face:n},true)]){
  const b=readFileSync(new URL('../'+path,import.meta.url))
  assert.equal(b.toString('ascii',8,12),'WEBP')
 }
}
let seed=272800
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
let c=fresh()
for(const n of [1,10,11,25,50]){c.face=n;assert.equal(validate(c).face,n)}
c.face=51;assert.throws(()=>validate(c));c.face=50
c.locked=true;randomize(c);assert.equal(c.face,50)
c.locked=false
let picks=new Set()
for(let i=0;i<300;i++){randomize(c);picks.add(c.face)}
assert.equal(picks.size,50)
for(let i=0;i<120;i++){
 c=fresh();c.job=0;c.rank=1;c.birth=0;c.town=0;c.budget=26;c.traits=[18];c.hidden=['subfertility'];c.face=50;allocate(c);c.stage='done';c.selection=startSelection(c);c.selection.gate=null
 for(let q=0;q<5;q++)c.selection=advance(c,1)
 try{c.life=begin(c)}catch{continue}
 break
}
assert.ok(c.life)
const names=traitsOf(c).map(t=>t.name)
assert.ok(names.includes('官宦世家'))
assertNames(c)
let restored=restoreGame(JSON.parse(JSON.stringify(c)))
assert.equal(restored.face,50)
assertNames(restored)
console.log('PASS 50 unique 2:3 RGBA images and webp pairs, old/new face validation, lock, 50 random faces, high-ID restore, identical trait labels in both pages')
