// No real browser storage is touched by this test.
import assert from 'node:assert/strict'

const memory = new Map()
let full = false
Object.defineProperty(globalThis, 'indexedDB', { value: undefined, configurable: true })
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: key => memory.get(key) ?? null,
    setItem(key, data) {
      if (full) throw new DOMException('full', 'QuotaExceededError')
      memory.set(key, data)
    }
  }
})
const a = await import('../game/storage.js?test=first')
const b = await import('../game/storage.js?test=second')
for (let slot = 0; slot <= 160; slot++) {
  await a.writeSave(slot, { name: String(slot) }, { name: String(slot) }, null)
}
assert.equal((await b.listSaves()).length, 161)
const snapshot = await a.listSaves()
const save = await a.readSave(160)
const auto = await a.readSave(0)
const resume = (entry, prior) => a.resumeManual(160, entry.rev, entry.data, entry.summary, prior.rev)
const newer = await b.writeSave(160, { name: '谢卿' }, { name: '谢卿' }, save.rev)
await assert.rejects(resume(save, auto), /已更改/)
assert.deepEqual(await b.readSave(0), auto)
await assert.rejects(a.restoreSaves([auto, save], snapshot), /发生了变化/)
assert.deepEqual(await b.readSave(160), newer)
assert.deepEqual(await b.readSave(0), auto)
const current = await b.writeSave(0, { name: '素兰' }, { name: '素兰' }, auto.rev)
await assert.rejects(resume(newer, auto), /已更改/)
assert.deepEqual(await b.readSave(0), current)
const all = await a.getAllSaves()
full = true
await assert.rejects(resume(newer, current), /空间不足/)
full = false
assert.deepEqual(await b.getAllSaves(), all)
const loaded = await resume(newer, current)
assert.deepEqual((await b.getAllSaves()).slice(1), all.slice(1))
assert.deepEqual(await b.readSave(0), loaded)
assert.deepEqual(loaded.data, newer.data)
console.log('PASS 160 manual slots, autosave, conflicts across two pages, quota failure, backup and resume')
