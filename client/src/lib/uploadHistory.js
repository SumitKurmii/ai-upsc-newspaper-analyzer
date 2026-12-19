const DATABASE = 'upsc-analyzer-uploads'
const MAX_UPLOADS = 20
const NOTES = 'notes'
const FILES = 'files'

function openHistory() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('This browser does not allow local upload storage.'))
      return
    }

    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(NOTES, { keyPath: 'id' })
      request.result.createObjectStore(FILES)
    }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  })
}

async function run(stores, mode, action) {
  const db = await openHistory()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode)
      let value
      let failure
      tx.oncomplete = () => resolve(value)
      tx.onabort = () => reject(failure || tx.error || new Error('Could not access saved uploads.'))
      try {
        action(tx, (result) => { value = result }, (error) => {
          failure = error
          tx.abort()
        })
      } catch (error) {
        failure = error
        tx.abort()
      }
    })
  } finally {
    db.close()
  }
}

export async function fingerprintPdf(file) {
  const buffer = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function read(store, id) {
  return run([store], 'readonly', (tx, finish) => {
    const objectStore = tx.objectStore(store)
    const request = id === undefined ? objectStore.getAll() : objectStore.get(id)
    request.onsuccess = () => finish(request.result)
  })
}

export const getSavedAnalysis = (id) => read(NOTES, id)
export const getOriginalPdf = (id) => read(FILES, id)

export async function listSavedUploads() {
  const notes = await read(NOTES)
  return notes.sort((a, b) => b.savedAt - a.savedAt)
}

export async function saveUpload({ id, file, result }) {
  if (!id) id = await fingerprintPdf(file)
  try {
    await run([NOTES, FILES], 'readwrite', (tx, _finish, cancel) => {
      const noteStore = tx.objectStore(NOTES)
      const existing = noteStore.getKey(id)
      existing.onsuccess = () => {
        if (existing.result) return
        const count = noteStore.count()
        count.onsuccess = () => {
          if (count.result >= MAX_UPLOADS) {
            cancel(new Error('My Uploads is full (20). Delete an older upload and try saving again.'))
            return
          }
          noteStore.add({ id, name: file.name, size: file.size, savedAt: Date.now(), result })
          tx.objectStore(FILES).add(file, id)
        }
      }
    })
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      throw new Error('This browser is out of storage. Remove an older upload or free some space.')
    }
    throw error
  }
}

export async function deleteSavedUpload(id) {
  await run([NOTES, FILES], 'readwrite', (tx) => {
    tx.objectStore(NOTES).delete(id)
    tx.objectStore(FILES).delete(id)
  })
}
