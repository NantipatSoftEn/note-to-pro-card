const DB_NAME = 'note-to-pro-card'
const STORES = ['card-sets', 'photos'] as const
type StoreName = (typeof STORES)[number]

let connection: Promise<IDBDatabase> | undefined

function openDb(): Promise<IDBDatabase> {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      for (const store of STORES) request.result.createObjectStore(store)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      connection = undefined
      reject(request.error)
    }
  })
  return connection
}

async function run<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode)
    const request = action(transaction.objectStore(store))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

export const idbGet = <T>(store: StoreName, key: string) =>
  run<T | undefined>(store, 'readonly', (s) => s.get(key))

export const idbSet = (store: StoreName, key: string, value: unknown) =>
  run(store, 'readwrite', (s) => s.put(value, key))

export const idbDelete = (store: StoreName, key: string) =>
  run(store, 'readwrite', (s) => s.delete(key))

export const idbKeys = (store: StoreName) =>
  run(store, 'readonly', (s) => s.getAllKeys())

export async function idbEntries<T>(store: StoreName): Promise<[string, T][]> {
  const [keys, values] = await Promise.all([
    idbKeys(store),
    run(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>),
  ])
  return keys.map((key, i) => [String(key), values[i]])
}
