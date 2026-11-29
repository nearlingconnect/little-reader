// On-device storage (IndexedDB). Nothing here ever leaves the tablet except through a backup file.

const DB_NAME = 'little-reader';
const DB_VERSION = 1;
export const COLLECTIONS = ['people', 'vehicles', 'words', 'songs'];
const STORES = ['kv', ...COLLECTIONS];

let dbPromise;
function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      for (const s of COLLECTIONS) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const result = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function kvGet(key, fallback) {
  const v = await run('kv', 'readonly', (s) => s.get(key));
  return v === undefined ? structuredClone(fallback) : v;
}
export const kvSet = (key, value) => run('kv', 'readwrite', (s) => { s.put(value, key); });

export const list = (store) => run(store, 'readonly', (s) => s.getAll());
export const put = (store, rec) => run(store, 'readwrite', (s) => { s.put(rec); });
export const remove = (store, id) => run(store, 'readwrite', (s) => { s.delete(id); });

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Defaults for a brand-new install.
export const DEFAULTS = {
  profile: { childName: '', photo: null },
  reading: { stage: 1, items: {}, history: [], lastStory: null },
  maths: { level: 'M1a', history: [] },
  sessionNo: 0,
  sessions: [],
  placementDone: false,
  lastBackup: null,
};

export async function loadState() {
  const out = {};
  for (const k of Object.keys(DEFAULTS)) out[k] = await kvGet(k, DEFAULTS[k]);
  for (const c of COLLECTIONS) out[c] = await list(c);
  return out;
}

export async function snapshot() {
  const db = await open();
  const kv = {};
  await new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const req = tx.objectStore('kv').openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) { kv[c.key] = c.value; c.continue(); }
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  const stores = {};
  for (const c of COLLECTIONS) stores[c] = await list(c);
  return { kv, stores };
}

export async function restore(snap) {
  const db = await open();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, 'readwrite');
    for (const s of STORES) tx.objectStore(s).clear();
    for (const [k, v] of Object.entries(snap.kv ?? {})) tx.objectStore('kv').put(v, k);
    for (const c of COLLECTIONS) for (const rec of snap.stores?.[c] ?? []) tx.objectStore(c).put(rec);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

// Ask the browser not to clear our data under storage pressure.
export async function protectStorage() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
export async function isProtected() {
  return navigator.storage?.persisted ? navigator.storage.persisted() : false;
}
