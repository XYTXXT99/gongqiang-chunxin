// One namespace for this game only. Slot 0 is separate from the 8 × 20 manual slots.
const NAME = 'gongqiang-chunxin.saves.v1'
const IDB_USED = NAME + '.indexed'
const META = 'summaries'
const FULL = 'entries'
const MAX = 160

class SaveError extends Error {}
function describe(error) {
  if (error instanceof SaveError) return error
  if (error?.name === 'QuotaExceededError')
    return new SaveError('本机存储空间不足。请先导出备份，再清理空间或换用较小的立绘。')
  if (['SecurityError', 'NotAllowedError', 'InvalidStateError'].includes(error?.name))
    return new SaveError('浏览器限制了本地存档。请允许网站存储，或退出无痕模式后再试。')
  return new SaveError('无法读写本地存档，请检查浏览器存储权限与可用空间后重试。')
}

function checkSlot(slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot > MAX) throw new SaveError('无效的存档位。')
}
function checkRevision(previous, expectedRev, slot) {
  if (slot === 0 && expectedRev === undefined) return
  if ((previous?.rev ?? null) !== (expectedRev ?? null))
    throw new SaveError('这个存档已更改，请重新打开存档列表后再操作。')
}
function summaryOf({ slot, rev, updatedAt, summary }) {
  return { slot, rev, updatedAt, summary }
}
function validBody(entry) {
  return entry && typeof entry.data === 'object' && entry.data !== null &&
    typeof entry.summary === 'object' && entry.summary !== null &&
    Number.isSafeInteger(entry.updatedAt) && entry.updatedAt >= 0 && entry.updatedAt <= 8640000000000000
}
function prepare({ slot, data, summary, updatedAt }) {
  checkSlot(slot)
  // Clone now so that a later edit to the character cannot change a queued save.
  try {
    const copy = JSON.parse(JSON.stringify({ slot, data, summary, updatedAt }))
    if (!validBody(copy)) throw new Error()
    copy.rev = globalThis.crypto?.randomUUID?.() ??
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
    return copy
  } catch {
    throw new SaveError('存档内容不完整或格式不正确。')
  }
}

let connection
async function openStorage() {
  // Never create a shadow save bank if access to existing IndexedDB data is revoked.
  let usedIDB = false
  try {
    if (localStorage.getItem(NAME) != null) return null
    usedIDB = localStorage.getItem(IDB_USED) === '1'
  } catch {}
  function fallback() {
    if (usedIDB) throw new SaveError('暂时无法访问原来的本地存档。请恢复网站存储权限并刷新页面。')
    return null
  }
  try {
    if (!globalThis.indexedDB) return fallback()
    return await new Promise((resolve, reject) => {
      const request = indexedDB.open(NAME, 1)
      request.onupgradeneeded = () => {
        for (const store of [META, FULL]) request.result.createObjectStore(store, { keyPath: 'slot' })
      }
      let blocked = false
      request.onblocked = () => {
        blocked = true
        reject(new SaveError('请关闭其他游戏标签页后重新打开存档。'))
      }
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        if (blocked) return db.close()
        db.onversionchange = () => { db.close(); connection = undefined }
        db.onclose = () => { connection = undefined }
        resolve(db)
      }
    })
  } catch (error) {
    if (['SecurityError', 'NotAllowedError', 'InvalidStateError', 'NotSupportedError'].includes(error?.name))
      return fallback()
    throw error
  }
}

function indexedOperation(db, { action, slot, entries, expectedRev, revisions, source }) {
  const kind = action === 'list' ? META : FULL
  return new Promise((resolve, reject) => {
    const tx = entries ? db.transaction([FULL, META], 'readwrite') : db.transaction(kind)
    let failure, result
    tx.onerror = event => { failure ??= event.target.error }
    tx.onabort = () => reject(failure || tx.error)
    tx.oncomplete = () => {
      if (entries?.length) {
        try { localStorage.setItem(IDB_USED, '1') } catch {}
      }
      resolve(result)
    }
    if (!entries) {
      const store = tx.objectStore(kind)
      const request = action === 'read' ? store.get(slot) : store.getAll()
      request.onsuccess = () => { result = request.result ?? null }
      return
    }
    const meta = tx.objectStore(META)
    const full = tx.objectStore(FULL)
    // Compare and mutate inside the same read/write transaction, including both stores.
    function apply(previous) {
      try {
        if (action !== 'restore') checkRevision(previous, expectedRev, slot)
        if (action === 'delete') {
          meta.delete(slot)
          full.delete(slot)
        }
        for (const entry of entries) {
          meta.put(summaryOf(entry))
          full.put(entry)
        }
        result = action === 'restore' ? entries.length : entries[0]
      } catch (error) {
        failure = error
        tx.abort()
      }
    }
    if (action === 'restore' && revisions) {
      // Check the slots the user confirmed in this same transaction. A tab
      // writing while the import dialogue was open must not lose its progress.
      const check = meta.getAll()
      check.onsuccess = () => {
        try {
          checkImport(check.result, entries, revisions)
          apply()
        } catch (error) { failure = error; tx.abort() }
      }
    } else if (action === 'restore') apply()
    else {
      // A load confirms both the selected manual slot and the autosave it replaces.
      // Read both revisions inside this transaction, before modifying either store.
      const guard = source && meta.get(source.slot)
      const request = meta.get(slot)
      request.onsuccess = () => {
        try {
          if (guard) checkRevision(guard.result, source.rev, source.slot)
          apply(request.result)
        } catch (error) { failure = error; tx.abort() }
      }
    }
  })
}

function localOperation({ action, slot, entries, expectedRev, revisions, source }) {
  function run() {
    const raw = localStorage.getItem(NAME)
    const bank = new Map()
    try {
      const rows = raw == null ? [] : JSON.parse(raw)
      if (!Array.isArray(rows)) throw new Error()
      for (const row of rows) {
        if (!validBody(row) || !row.rev || bank.has(row.slot)) throw new Error()
        checkSlot(row.slot)
        bank.set(row.slot, row)
      }
    } catch {
      throw new SaveError('本地存档异常，已停止写入以保留原始数据。')
    }
    if (action === 'read') return bank.get(slot) ?? null
    if (!entries) {
      const all = [...bank.values()].sort((a, b) => a.slot - b.slot)
      return action === 'list' ? all.map(summaryOf) : all
    }
    if (action === 'restore' && revisions) checkImport([...bank.values()], entries, revisions)
    if (source) checkRevision(bank.get(source.slot), source.rev, source.slot)
    if (action !== 'restore') checkRevision(bank.get(slot), expectedRev, slot)
    if (action === 'delete') bank.delete(slot)
    for (const row of entries) bank.set(row.slot, row)
    // A single setItem commits all changes together or leaves the old value intact.
    localStorage.setItem(NAME, JSON.stringify([...bank.values()]))
    return action === 'restore' ? entries.length : entries[0]
  }
  return entries && globalThis.navigator?.locks ? navigator.locks.request(NAME, async () => run()) : run()
}

async function execute(command) {
  try {
    connection ??= openStorage().catch(error => { connection = undefined; throw error })
    const db = await connection
    return await (db ? indexedOperation(db, command) : localOperation(command))
  } catch (error) {
    throw describe(error)
  }
}

export async function listSaves() { return execute({ action: 'list' }) }
export async function getAllSaves() { return execute({ action: 'all' }) }
export async function readSave(slot) {
  checkSlot(slot)
  return execute({ action: 'read', slot })
}
export async function writeSave(slot, data, summary, expectedRev) {
  const entry = prepare({ slot, data, summary, updatedAt: Date.now() })
  return execute({ action: 'write', slot, expectedRev, entries: [entry] })
}
export async function resumeManual(slot, rev, data, summary, expectedRev) {
  checkSlot(slot)
  if (!slot || !rev || expectedRev === undefined) throw new SaveError('请重新选择手动存档。')
  const entry = prepare({ slot: 0, data, summary, updatedAt: Date.now() })
  return execute({ action: 'write', slot: 0, source: { slot, rev }, expectedRev, entries: [entry] })
}
export async function deleteSave(slot, expectedRev) {
  checkSlot(slot)
  return execute({ action: 'delete', slot, expectedRev, entries: [] })
}
function checkImport(rows, entries, revisions) {
  const current = new Map(rows.map(r => [r.slot, r.rev]))
  for (const {slot} of entries) {
    if (current.get(slot) !== revisions.get(slot))
      throw new SaveError('确认期间存档发生了变化，未导入任何内容。请核对后再试。')
  }
}
export async function restoreSaves(entries, snapshot) {
  if (!Array.isArray(entries) || entries.length > MAX + 1 ||
      entries.some(entry => !entry) || new Set(entries.map(e => e.slot)).size !== entries.length)
    throw new SaveError('备份中存在无效或重复的存档位。')
  const revisions = snapshot && new Map(snapshot.map(r => [r.slot, r.rev]))
  return execute({ action: 'restore', entries: entries.map(prepare), revisions })
}
