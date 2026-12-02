/* Persistence shim.
   The browser build keeps settings in localStorage and larger records in
   IndexedDB. The Fire TV WebView build can inject window.xvNativePrefs first;
   if it does, that bridge is used unchanged. */
(() => {
'use strict';
const NS = 'xv:v3:';
const mem = new Map();
function localGet(k){
  try { const v = localStorage.getItem(NS + k); if (v !== null) return v; } catch {}
  return mem.has(k) ? mem.get(k) : null;
}
function localSet(k, v){
  mem.set(k, v);
  try { localStorage.setItem(NS + k, v); return true; } catch { return false; }
}
function localRemove(k){
  mem.delete(k);
  try { localStorage.removeItem(NS + k); } catch {}
}
if (!window.xvNativePrefs) {
  window.xvNativePrefs = {
    get: localGet,
    set: localSet,
    remove: localRemove,
    keys(){
      const out = new Set(mem.keys());
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(NS)) out.add(k.slice(NS.length)); } } catch {}
      return [...out];
    }
  };
}

/* IndexedDB key/value store for weather, cached shelves and poster blobs. */
let dbPromise = null;
function db(){
  if (!('indexedDB' in window)) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise(resolve => {
    let req;
    try { req = indexedDB.open('xtra-vision', 1); } catch { return resolve(null); }
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}
async function tx(store, mode, fn){
  const d = await db();
  if (!d) return null;
  return new Promise(resolve => {
    let t;
    try { t = d.transaction(store, mode); } catch { return resolve(null); }
    const s = t.objectStore(store);
    let result = null;
    try { result = fn(s); } catch { return resolve(null); }
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : null);
    t.onerror = () => resolve(null);
    t.onabort = () => resolve(null);
  });
}
const xvCache = {
  async get(key, store = 'kv'){
    const d = await db(); if (!d) return null;
    return new Promise(resolve => {
      let t; try { t = d.transaction(store, 'readonly'); } catch { return resolve(null); }
      const r = t.objectStore(store).get(key);
      r.onsuccess = () => resolve(r.result ?? null);
      r.onerror = () => resolve(null);
    });
  },
  async set(key, value, store = 'kv'){
    const d = await db(); if (!d) return false;
    return new Promise(resolve => {
      let t; try { t = d.transaction(store, 'readwrite'); } catch { return resolve(false); }
      t.objectStore(store).put(value, key);
      t.oncomplete = () => resolve(true);
      t.onerror = () => resolve(false);
      t.onabort = () => resolve(false);
    });
  },
  async del(key, store = 'kv'){
    return (await tx(store, 'readwrite', s => s.delete(key))) !== null;
  },
  async keys(store = 'kv'){
    const d = await db(); if (!d) return [];
    return new Promise(resolve => {
      let t; try { t = d.transaction(store, 'readonly'); } catch { return resolve([]); }
      const r = t.objectStore(store).getAllKeys();
      r.onsuccess = () => resolve(r.result || []);
      r.onerror = () => resolve([]);
    });
  }
};
window.xvCache = xvCache;

/* Ask the browser not to evict the shop's saved shelves. */
try { navigator.storage?.persist?.().catch(() => {}); } catch {}

/* Keep the last good catalogue snapshot for a near-instant shelf on reload. */
window.xvSaveCatalogue = async catalogue => {
  try {
    await xvCache.set('catalogue', { ts: Date.now(), movies: catalogue }, 'kv');
  } catch {}
};
window.xvLoadCatalogue = async () => {
  try {
    const row = await xvCache.get('catalogue', 'kv');
    if (!row || !Array.isArray(row.movies) || !row.movies.length) return null;
    if (Date.now() - row.ts > 1000 * 60 * 60 * 24 * 30) return null;
    return row;
  } catch { return null; }
};
})();
