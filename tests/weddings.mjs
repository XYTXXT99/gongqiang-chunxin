import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {build}=JSON.parse(readFileSync(new URL('../version.json',import.meta.url)))
const {candidates,wed,chooseMatch,wedBlock,weddingMorning,restoreWeddings,familyVisit,visitBlock,harmonyLabel}=
  await import('../game/weddings.js?v='+build)

const h={me:0,seed:63,world:{kingName:'萧珩'},rows:[{name:'谢卿'},{name:'宋锦'}]}
const child=(seed,mother=0,boy=false)=>({seed,mother,boy,name:'安安',born:27+seed,nature:seed%5,
  guardian:mother,stats:[640],bonds:[40,40],mood:60,notes:[],destiny:'已成年'})
function fixture(){
  const people=h.rows.map(()=>({dead:false,banUntil:-1}))
  const clans='谢宋萧沈林朱贺程'.split('').map((s,i)=>({name:s+'大人',rank:i}))
  return {v:11,ap:5,turn:820,court:{clans,deeds:[[],[]]},log:[],important:[],people,weddings:{},
    children:[child(1),{...child(2,1,true),guardian:0},child(3,1),{...child(4),born:819,destiny:''}]}
}
const d=fixture(),[first,foster,peer,young]=d.children
assert.throws(()=>wed(h,d,young,1))
assert.throws(()=>wed(h,d,peer,0))
assert.throws(()=>wed(h,d,first,3))
assert.deepEqual(candidates(h,d,young),[])
assert.equal(wedBlock(h,d,foster),'')
d.people[0].banUntil=821
assert.throws(()=>wed(h,d,foster,0))
d.people[0].banUntil=820
const seen=new Set(),choices=new Set()
const batch=fixture()
batch.children=Array.from({length:100},(_,i)=>child(i,0,i%2===0))
const snapshot=structuredClone(batch)
for(const k of batch.children){
  const list=candidates(h,batch,k)
  assert.equal(list.length,3)
  assert.equal(new Set(list.map(p=>p.house)).size,3)
  assert.equal(new Set(list.map(p=>p.trait)).size,3)
  assert.equal(list.filter(p=>p.clan>=2).length,2)
  choices.add(list.filter(p=>p.liked).length)
  for(const p of list){
    assert.ok(p.age>=18&&!seen.has(p.name)&&!'谢萧'.includes(p.name[0]))
    seen.add(p.name)
  }
}
assert.deepEqual(choices,new Set([0,1]))
assert.deepEqual(batch,snapshot)
const index=batch.children.findIndex(k=>candidates(h,batch,k).some(p=>p.liked))
const love=candidates(h,batch,batch.children[index]).findIndex(p=>p.liked)
const other=structuredClone(batch)
const own=structuredClone(batch)
chooseMatch(h,own,own.children[index])
assert.equal(own.weddings[index].choice,love)
wed(h,batch,batch.children[index],love)
wed(h,other,other.children[index],(love+1)%3)
assert.ok(batch.weddings[index].harmony>other.weddings[index].harmony)
assert.ok(batch.children[index].bonds[0]>other.children[index].bonds[0])
assert.throws(()=>wed(h,batch,batch.children[index],0))

const picked=candidates(h,d,first)[0]
wed(h,d,first,0)
wed(h,d,foster,2)
assert.ok(harmonyLabel(d.weddings[0]))
assert.equal(visitBlock(h,d,first),'')
familyVisit(h,d,first)
assert.throws(()=>familyVisit(h,d,first))
for(let n=0;n<30;n++){d.turn++;weddingMorning(h,d)}
assert.ok(d.weddings[2])
assert.throws(()=>familyVisit(h,d,peer))
assert.ok(first.notes.some(x=>x.text.startsWith('家书')))
assert.deepEqual(peer.notes,[])
assert.ok(d.court.deeds[1].some(x=>x.text.includes('成婚')))
assert.equal(visitBlock(h,d,first),'')
for(let n=30;n<36*14;n++){d.turn++;weddingMorning(h,d)}
assert.ok(Object.values(d.weddings).every(w=>w.children.length<=2))
assert.ok(first.notes.filter(x=>!x.kept).length<=16)
assert.equal(candidates(h,d,first)[0].name,picked.name)
assert.equal(candidates(h,d,first)[0].age,picked.age+14)
const parent=[0,1].find(i=>d.weddings[i].children.length)
const youngest=d.weddings[parent].children.at(-1)
assert.ok(familyVisit(h,d,d.children[parent]).includes(youngest.name))
const restored=structuredClone(d)
restoreWeddings(h,restored,JSON.parse(JSON.stringify(d)))
assert.deepEqual(restored.weddings,d.weddings)
restoreWeddings(h,restored,{v:10})
assert.deepEqual(restored.weddings,{})
for(const mutate of [
  w=>w[0].choice=-1,w=>w[0].turn=28,w=>w[0].lastVisit=d.turn+1,
  w=>w[parent].children[0].name='替换',w=>w[parent].children[0].born=821,
  w=>w['1e0']=w[1],w=>w[9]=w[0]
]){
  const bad=structuredClone(d)
  mutate(bad.weddings)
  assert.throws(()=>restoreWeddings(h,restored,bad))
}
console.log('PASS wedding proposals, family ties, favourites, letters, grandchildren and save validation')
