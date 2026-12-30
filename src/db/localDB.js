// src/db/localDB.js
// IndexedDB wrapper for offline caching and draft queue

const DEFAULT_DB_NAME = 'kap_offline';
const DB_VERSION = 2;

let _db = null;
let _dbName = null;

export function getActiveShopTid() {
  try {
    const token = localStorage.getItem('kap_token');
    if (!token) return 'kap';
    const parts = token.split('.');
    if (parts.length < 2) return 'kap';
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    const tid = String(payload?.tid || '').trim().toLowerCase();
    return tid || 'kap';
  } catch {
    return 'kap';
  }
}

export function getCurrentDbName() {
  const tid = getActiveShopTid();
  return tid === 'kap' ? DEFAULT_DB_NAME : `${DEFAULT_DB_NAME}_${tid}`;
}

export function getShopStorageKey(baseKey) {
  const tid = getActiveShopTid();
  return tid === 'kap' ? baseKey : `${baseKey}_${tid}`;
}

export function resetLocalDBConnection() {
  try {
    _db?.close();
  } catch {
    // ignore close errors
  }
  _db = null;
  _dbName = null;
}

function openDB() {
  const targetName = getCurrentDbName();
  return new Promise((resolve, reject) => {
    if (_db && _dbName === targetName) return resolve(_db);
    if (_db && _dbName !== targetName) {
      resetLocalDBConnection();
    }
    const req = indexedDB.open(targetName, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('products'))
        db.createObjectStore('products', { keyPath: '_id' });
      if (!db.objectStoreNames.contains('customers'))
        db.createObjectStore('customers', { keyPath: '_id' });
      if (!db.objectStoreNames.contains('sales'))
        db.createObjectStore('sales', { keyPath: '_id' });
      if (!db.objectStoreNames.contains('drafts'))
        db.createObjectStore('drafts', { keyPath: 'localId' });
      if (!db.objectStoreNames.contains('payments'))
        db.createObjectStore('payments', { keyPath: '_id' });
      if (!db.objectStoreNames.contains('meta'))
        db.createObjectStore('meta', { keyPath: 'key' });
    };

    req.onsuccess = (e) => {
      _db = e.target.result;
      _dbName = targetName;
      _db.onversionchange = () => {
        resetLocalDBConnection();
      };
      resolve(_db);
    };
    req.onerror   = ()  => reject(req.error);
  });
}

async function getAll(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror   = () => reject(req.error);
  });
}

async function getOne(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror   = () => reject(req.error);
  });
}

async function putMany(store, items) {
  if (!items?.length) return;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const s  = tx.objectStore(store);
    items.forEach(item => {
      if (item && item._id) s.put(item);
    });
    tx.oncomplete = resolve;
    tx.onerror    = () => reject(tx.error);
  });
}

async function putOne(store, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readwrite').objectStore(store).put(item);
    req.onsuccess = () => resolve(item);
    req.onerror   = () => reject(req.error);
  });
}

async function deleteOne(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readwrite').objectStore(store).delete(key);
    req.onsuccess = resolve;
    req.onerror   = () => reject(req.error);
  });
}

export async function clearStore(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readwrite').objectStore(store).clear();
    req.onsuccess = resolve;
    req.onerror   = () => reject(req.error);
  });
}

export async function getStoreCount(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).count();
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror   = () => reject(req.error);
  });
}

/* ── Products ─────────────────────────────────────────────── */
export const cacheProducts       = (items) => putMany('products', items);
export const cacheProduct        = (item)  => (item?._id ? putOne('products', item) : Promise.resolve(null));
export const getCachedProducts   = ()      => getAll('products');
export const getCachedProduct    = (id)    => getOne('products', id);
export const removeCachedProduct = (id)    => deleteOne('products', id);

/* ── Customers ────────────────────────────────────────────── */
export const cacheCustomers      = (items) => putMany('customers', items);
export const cacheCustomer       = (item)  => (item?._id ? putOne('customers', item) : Promise.resolve(null));
export const getCachedCustomers  = ()      => getAll('customers');
export const getCachedCustomer   = (id)    => getOne('customers', id);
export const removeCachedCustomer = (id)   => deleteOne('customers', id);

/* ── Sales ────────────────────────────────────────────────── */
export const cacheSales          = (items) => putMany('sales', items);
export const cacheSale           = (item)  => (item?._id ? putOne('sales', item) : Promise.resolve(null));
export const getCachedSales      = ()      => getAll('sales');
export const getCachedSale       = (id)    => getOne('sales', id);
export const removeCachedSale    = (id)    => deleteOne('sales', id);

/* ── Payments ─────────────────────────────────────────────── */
export const cachePayments       = (items) => putMany('payments', items);
export const cachePayment        = (item)  => (item?._id ? putOne('payments', item) : Promise.resolve(null));
export const getCachedPayments   = ()      => getAll('payments');

/* ── Meta (Company Profile, Images, Temp ID Maps) ─────────── */
export const getMeta = async (key) => {
  const row = await getOne('meta', key);
  return row ? row.value : null;
};

export const setMeta = (key, value) =>
  putOne('meta', { key, value, updatedAt: new Date().toISOString() });

/* ── Drafts ───────────────────────────────────────────────── */
export const getDrafts    = ()    => getAll('drafts');
export const getDraft     = (id)  => getOne('drafts', id);
export const deleteDraft  = (id)  => deleteOne('drafts', id);

export const saveDraft = async (draft) => {
  const item = {
    ...draft,
    localId:   draft.localId || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status:    draft.status  || 'pending',
    createdAt: draft.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await putOne('drafts', item);
  return item;
};

export const updateDraft = async (localId, updates) => {
  const existing = await getDraft(localId);
  if (!existing) throw new Error('Draft not found');
  const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
  await putOne('drafts', updated);
  return updated;
};

/* ── Storage Stats & Orphan Cleanup ───────────────────────── */
const byteEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
function measureJsonBytes(value) {
  try {
    const str = JSON.stringify(value);
    return byteEncoder ? byteEncoder.encode(str).length : str.length;
  } catch {
    return 0;
  }
}

async function estimateStoreBytes(store, count) {
  if (!count) return 0;
  try {
    const rows = await getAll(store);
    let total = 0;
    for (const row of rows) {
      total += measureJsonBytes(row);
    }
    return Math.round(total);
  } catch {
    return count * 400;
  }
}

export async function getLocalStorageStats() {
  const [prodCount, custCount, salesCount, payCount, metaList] = await Promise.all([
    getStoreCount('products'),
    getStoreCount('customers'),
    getStoreCount('sales'),
    getStoreCount('payments'),
    getAll('meta').catch(() => []),
  ]);

  const [prodBytes, custBytes, saleBytes, payBytes] = await Promise.all([
    estimateStoreBytes('products', prodCount),
    estimateStoreBytes('customers', custCount),
    estimateStoreBytes('sales', salesCount),
    estimateStoreBytes('payments', payCount),
  ]);

  const metaBytes = metaList.reduce((sum, m) => sum + measureJsonBytes(m), 0);

  return {
    counts: {
      products: prodCount,
      customers: custCount,
      sales: salesCount,
      payments: payCount,
    },
    estimatedBytes: prodBytes + custBytes + saleBytes + payBytes + metaBytes,
  };
}

export async function purgeOrphanDraftRecords(activeTempIds = new Set()) {
  const [prods, custs] = await Promise.all([getCachedProducts(), getCachedCustomers()]);
  const removals = [];
  for (const p of prods) {
    if ((p._isDraft || String(p._id).startsWith('draft_')) && !activeTempIds.has(p._id)) {
      removals.push(removeCachedProduct(p._id));
    }
  }
  for (const c of custs) {
    if ((c._isDraft || String(c._id).startsWith('draft_')) && !activeTempIds.has(c._id)) {
      removals.push(removeCachedCustomer(c._id));
    }
  }
  await Promise.all(removals);
}
