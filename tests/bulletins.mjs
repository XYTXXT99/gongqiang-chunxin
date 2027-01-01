import assert from 'node:assert/strict'
import fs from 'node:fs'
const build=JSON.parse(fs.readFileSync(new URL('../version.json',import.meta.url))).build
const {pregnancyNews,latestImportant}=await import('../game/bulletins.js?v='+build)
const {journal}=await import('../game/journal.js?v='+build)
function record(d,text,kind){
  const e={turn:d.turn,text,kind}
  d.log.unshift(e)
  if(kind===6)d.important.unshift(e)
}
const h={me:0,rows:[
  {i:0,name:'谢卿',rank:'美人'},
  {i:1,name:'薛昭华',rank:'美人'}
]}
const d={turn:12,night:{stage:'away'},log:[],important:[],years:[],people:[{confirmed:-1},{confirmed:12}]}
pregnancyNews(h,d,record)
assert.match(latestImportant(d).text,/薛昭华（美人）.*喜脉/)
h.rows[1].rank='婕妤'
d.turn++
d.night=null
pregnancyNews(h,d,record)
assert.equal(d.important.length,1)
assert.equal(latestImportant(d).turn,12)
assert.match(journal(d),/重要<\/small>/)
assert.match(journal(d,8),/薛昭华（美人）/)
assert.doesNotMatch(journal(d,7),/薛昭华/)
d.turn++
assert.equal(latestImportant(d),null)
d.people[0].confirmed=14
d.night={stage:'result'}
pregnancyNews(h,d,record)
assert.equal(d.important.length,1)
d.night.stage='pulse'
pregnancyNews(h,d,record)
assert.equal(d.important.length,2)
assert.match(latestImportant(d).text,/谢卿/)
d.log=[]
pregnancyNews(h,d,record)
assert.equal(d.important.length,2)
assert.equal(d.log.length,0)

// A 0.9.0 save can predate the announcement. Keep the original date without
// displacing a newer notice or announcing a birth as an ongoing pregnancy.
const old={turn:28,night:null,log:[],important:[],people:[{confirmed:1},{confirmed:21}]}
record(old,'今日晋封。',6)
pregnancyNews(h,old,record)
pregnancyNews(h,old,record)
assert.deepEqual(old.log.map(e=>e.turn),[28,21])
assert.deepEqual(old.important,old.log)
assert.equal(latestImportant(old).text,'今日晋封。')
console.log('PASS public pregnancies, pulse timing, important journal, old saves and deduplication')
