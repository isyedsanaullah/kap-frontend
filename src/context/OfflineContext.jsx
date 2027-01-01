// src/context/OfflineContext.jsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  getDrafts,
  saveDraft,
  deleteDraft,
  updateDraft,
  clearStore,
  cacheProducts,
  cacheCustomers,
  cacheSales,
  cachePayments,
  cacheProduct,
  cacheCustomer,
  cacheSale,
  getCachedProducts,
  getCachedCustomers,
  removeCachedProduct,
  removeCachedCustomer,
  getMeta,
  setMeta,
  getLocalStorageStats,
  getShopStorageKey,
  purgeOrphanDraftRecords,
} from '../db/localDB';
import service from '../api/service';
import { cacheCompanySnapshot } from '../utils/offlineMedia';

const OfflineContext = createContext();

const LAST_SYNC_KEY = 'kap_last_sync';
const RANGE_KEY = 'kap_offline_range';
const TEMP_ID_MAP_KEY = 'temp_id_map';
const VALID_RANGES = new Set(['1y', '2y', 'all']);
const OID_RE = /^[a-f\d]{24}$/i;
// Auto-check incremental delta every 5 minutes when online
const AUTO_REFRESH_MS = 5 * 60 * 1000;

/* ── Draft type constants ────────────────────────────────── */
export const DRAFT_TYPES = {
  CREATE_PRODUCT:  'CREATE_PRODUCT',
  UPDATE_PRODUCT:  'UPDATE_PRODUCT',
  ADD_STOCK:       'ADD_STOCK',
  CREATE_CUSTOMER: 'CREATE_CUSTOMER',
  UPDATE_CUSTOMER: 'UPDATE_CUSTOMER',
  CREATE_SALE:     'CREATE_SALE',
  RECEIVE_PAYMENT: 'RECEIVE_PAYMENT',
};

export const DRAFT_META = {
  CREATE_PRODUCT:  { label: 'New Product',      icon: '📦', color: 'blue'   },
  UPDATE_PRODUCT:  { label: 'Edit Product',     icon: '✏️', color: 'indigo' },
  ADD_STOCK:       { label: 'Add Stock',        icon: '📥', color: 'emerald'},
  CREATE_CUSTOMER: { label: 'New Customer',     icon: '👤', color: 'violet' },
  UPDATE_CUSTOMER: { label: 'Edit Customer',    icon: '✏️', color: 'violet' },
  CREATE_SALE:     { label: 'New Sale',         icon: '🧾', color: 'amber'  },
  RECEIVE_PAYMENT: { label: 'Receive Payment',  icon: '💰', color: 'emerald'},
};

const DRAFT_PRIORITY = {
  [DRAFT_TYPES.CREATE_CUSTOMER]: 1,
  [DRAFT_TYPES.CREATE_PRODUCT]:  1,
  [DRAFT_TYPES.UPDATE_CUSTOMER]: 2,
  [DRAFT_TYPES.UPDATE_PRODUCT]:  2,
  [DRAFT_TYPES.ADD_STOCK]:       2,
  [DRAFT_TYPES.CREATE_SALE]:     3,
  [DRAFT_TYPES.RECEIVE_PAYMENT]: 4,
};

function readInitialRange() {
  try {
    const saved = localStorage.getItem(getShopStorageKey(RANGE_KEY));
    return VALID_RANGES.has(saved) ? saved : '1y';
  } catch {
    return '1y';
  }
}

function unwrapId(val) {
  if (val && typeof val === 'object') {
    return String(val._id || val.id || '').trim();
  }
  return String(val || '').trim();
}

function stripInternalFields(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  delete copy._tempId;
  delete copy._isDraft;
  delete copy._id;
  delete copy.__v;
  return copy;
}

async function resolveRefId(rawVal, kind, tempIdMap) {
  const id = unwrapId(rawVal);
  if (!id) return '';
  if (OID_RE.test(id)) return id;
  if (tempIdMap?.[id] && OID_RE.test(tempIdMap[id])) return tempIdMap[id];

  // Legacy fallback for drafts created before `_tempId` tracking was attached
  if (kind === 'customer' && id.startsWith('draft_cust_')) {
    const allCustomers = await getCachedCustomers();
    const tempRec = allCustomers.find((c) => c._id === id);
    if (tempRec) {
      const targetName = String(tempRec.name || '').trim().toLowerCase();
      const targetPhone = String(tempRec.phone || '').trim();
      const match = allCustomers.find(
        (c) =>
          !c._isDraft &&
          OID_RE.test(String(c._id || '')) &&
          String(c.name || '').trim().toLowerCase() === targetName &&
          (!targetPhone || String(c.phone || '').trim() === targetPhone)
      );
      if (match?._id) return String(match._id);
    }
  }

  if (kind === 'product' && id.startsWith('draft_prod_')) {
    const allProducts = await getCachedProducts();
    const tempRec = allProducts.find((p) => p._id === id);
    if (tempRec) {
      const targetName = String(tempRec.name || '').trim().toLowerCase();
      const targetPrice = Number(tempRec.buyPrice) || 0;
      const match = allProducts.find(
        (p) =>
          !p._isDraft &&
          OID_RE.test(String(p._id || '')) &&
          String(p.name || '').trim().toLowerCase() === targetName &&
          Number(p.buyPrice || 0) === targetPrice
      );
      if (match?._id) return String(match._id);
    }
  }

  return id;
}

async function rewritePendingDrafts(oldTempId, newRealId) {
  if (!oldTempId || !newRealId || oldTempId === newRealId) return;
  const all = await getDrafts();
  for (const d of all) {
    const data = d.data || {};
    let changed = false;
    const nextData = { ...data };

    if (nextData.customer === oldTempId) {
      nextData.customer = newRealId;
      changed = true;
    }
    if (nextData.customerId === oldTempId) {
      nextData.customerId = newRealId;
      changed = true;
    }
    if (nextData.productId === oldTempId) {
      nextData.productId = newRealId;
      changed = true;
    }
    if (nextData.id === oldTempId) {
      nextData.id = newRealId;
      changed = true;
    }
    if (Array.isArray(nextData.myProducts)) {
      const updatedRows = nextData.myProducts.map((r) => {
        if (r?.product === oldTempId) {
          changed = true;
          return { ...r, product: newRealId };
        }
        return r;
      });
      if (changed) nextData.myProducts = updatedRows;
    }

    if (changed) {
      await updateDraft(d.localId, { data: nextData });
    }
  }
}

/* ── Execute one draft against the live API ─────────────── */
async function executeDraft(draft, tempIdMap = {}) {
  switch (draft.type) {
    case DRAFT_TYPES.CREATE_PRODUCT: {
      const clean = stripInternalFields(draft.data);
      const p = await service.createProduct(clean);
      await cacheProduct(p);
      const tempId = draft.data?._tempId;
      if (tempId && p?._id) {
        await removeCachedProduct(tempId).catch(() => {});
        tempIdMap[tempId] = String(p._id);
        await setMeta(TEMP_ID_MAP_KEY, tempIdMap);
        await rewritePendingDrafts(tempId, String(p._id));
      }
      return p;
    }
    case DRAFT_TYPES.UPDATE_PRODUCT: {
      const id = await resolveRefId(
        draft.data?.id || draft.data?._id || draft.data?.productId,
        'product',
        tempIdMap
      );
      if (!OID_RE.test(id)) {
        throw new Error('Referenced draft product must be synced first.');
      }
      const cleanUpdates = stripInternalFields(draft.data?.updates);
      const p = await service.updateProduct(id, cleanUpdates);
      await cacheProduct(p);
      return p;
    }
    case DRAFT_TYPES.ADD_STOCK: {
      const productId = await resolveRefId(
        draft.data?.productId || draft.data?.id || draft.data?.product,
        'product',
        tempIdMap
      );
      if (!OID_RE.test(productId)) {
        throw new Error('Product must be synced before adding stock.');
      }
      const qty = Number(draft.data?.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new Error('Invalid stock quantity.');
      }
      const p = await service.addStock(productId, {
        quantity: qty,
        note: String(draft.data?.note || ''),
      });
      await cacheProduct(p?.product || p);
      return p;
    }
    case DRAFT_TYPES.CREATE_CUSTOMER: {
      const clean = stripInternalFields(draft.data);
      const c = await service.createCustomer(clean);
      await cacheCustomer(c);
      const tempId = draft.data?._tempId;
      if (tempId && c?._id) {
        await removeCachedCustomer(tempId).catch(() => {});
        tempIdMap[tempId] = String(c._id);
        await setMeta(TEMP_ID_MAP_KEY, tempIdMap);
        await rewritePendingDrafts(tempId, String(c._id));
      }
      return c;
    }
    case DRAFT_TYPES.UPDATE_CUSTOMER: {
      const id = await resolveRefId(
        draft.data?.id || draft.data?._id || draft.data?.customerId,
        'customer',
        tempIdMap
      );
      if (!OID_RE.test(id)) {
        throw new Error('Referenced draft customer must be synced first.');
      }
      const cleanUpdates = stripInternalFields(draft.data?.updates);
      const c = await service.updateCustomer(id, cleanUpdates);
      await cacheCustomer(c);
      return c;
    }
    case DRAFT_TYPES.CREATE_SALE: {
      const isWalkIn =
        Boolean(draft.data?.isWalkIn) ||
        (!draft.data?.customer && !draft.data?.customerId);

      let customerId = null;
      if (!isWalkIn) {
        customerId = await resolveRefId(
          draft.data?.customer || draft.data?.customerId,
          'customer',
          tempIdMap
        );
        if (!OID_RE.test(customerId)) {
          throw new Error('Customer must be synced before syncing this sale.');
        }
      }

      const rawMyProducts = Array.isArray(draft.data?.myProducts) ? draft.data.myProducts : [];
      const myProducts = [];
      for (const r of rawMyProducts) {
        if (!r || (!r.product && Number(r.quantitySold || 0) <= 0)) continue;
        const prodId = await resolveRefId(r.product, 'product', tempIdMap);
        if (!OID_RE.test(prodId)) {
          throw new Error('Product must be synced before syncing this sale.');
        }
        myProducts.push({
          product: prodId,
          quantitySold: Number(r.quantitySold),
          salePrice: Number(r.salePrice),
          originalPrice: Number(r.originalPrice) || 0,
        });
      }

      const rawCustom = Array.isArray(draft.data?.customProducts) ? draft.data.customProducts : [];
      const customProducts = rawCustom.map((r) => ({
        name: String(r.name || ''),
        dimension: String(r.dimension || ''),
        quantitySold: Number(r.quantitySold),
        salePrice: Number(r.salePrice),
        originalPrice: Number(r.originalPrice) || 0,
      }));

      const rawDue = !isWalkIn && draft.data?.lastDueDate ? new Date(draft.data.lastDueDate) : null;
      const lastDueDate =
        rawDue && !Number.isNaN(rawDue.getTime()) ? draft.data.lastDueDate : null;

      const payload = {
        customer: isWalkIn ? null : customerId,
        isWalkIn,
        walkInCustomerName: isWalkIn ? String(draft.data?.walkInCustomerName || '').trim() : '',
        paymentMethod: draft.data?.paymentMethod === 'Online' ? 'Online' : 'Cash',
        paidAmount: Number(draft.data?.paidAmount) || 0,
        lastDueDate,
        discountType:
          draft.data?.discountType === 'percent' || draft.data?.discountType === 'amount'
            ? draft.data.discountType
            : 'none',
        discountValue: Number(draft.data?.discountValue) || 0,
        myProducts,
        customProducts,
      };
      const s = await service.createSale(payload);
      await cacheSale(s);
      return s;
    }
    case DRAFT_TYPES.RECEIVE_PAYMENT: {
      const customerId = await resolveRefId(
        draft.data?.customerId || draft.data?.customer,
        'customer',
        tempIdMap
      );
      if (!OID_RE.test(customerId)) {
        throw new Error('Customer must be synced before syncing this payment.');
      }
      const amount = Number(draft.data?.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Payment amount must be greater than 0.');
      }
      const result = await service.receivePayment({
        customerId,
        amount,
        paymentMethod: draft.data?.paymentMethod === 'Online' ? 'Online' : 'Cash',
        note: String(draft.data?.note || ''),
      });
      if (Array.isArray(result?.allocations) && result.allocations.length) {
        await cachePayments(result.allocations);
      }
      return result;
    }
    default:
      throw new Error(`Unknown draft type: ${draft.type}`);
  }
}

/* ── Provider ────────────────────────────────────────────── */
export const OfflineProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [drafts, setDrafts] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [showSyncBanner, setShowSyncBanner] = useState(false);
  const [syncResults, setSyncResults] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [cacheSyncing, setCacheSyncing] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [syncPercent, setSyncPercent] = useState(null);
  const [syncStageLabel, setSyncStageLabel] = useState('');
  const [downloadRange, setDownloadRangeState] = useState(readInitialRange);
  const [syncEstimate, setSyncEstimate] = useState(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [localStats, setLocalStats] = useState({
    counts: { products: 0, customers: 0, sales: 0, payments: 0 },
    estimatedBytes: 0,
  });
  const [lastSyncedAt, setLastSyncedAt] = useState(
    () => localStorage.getItem(getShopStorageKey(LAST_SYNC_KEY)) || null
  );

  const autoRefreshTimer = useRef(null);
  const inFlightSyncRef = useRef(false);
  const progressClearTimer = useRef(null);

  /* ── Local stats helper ─────────────────────────────────── */
  const refreshLocalStats = useCallback(async () => {
    try {
      const stats = await getLocalStorageStats();
      setLocalStats(stats);
      return stats;
    } catch {
      return null;
    }
  }, []);

  /* ── Load drafts ────────────────────────────────────────── */
  const loadDrafts = useCallback(async () => {
    try {
      const all = await getDrafts();
      setDrafts(all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      return all;
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    loadDrafts();
    refreshLocalStats();
    return () => {
      if (progressClearTimer.current) clearTimeout(progressClearTimer.current);
    };
  }, [loadDrafts, refreshLocalStats]);

  /* ── Fetch sync size estimate / delta status ────────────── */
  const fetchSyncEstimate = useCallback(
    async (rangeOverride) => {
      const activeRange = VALID_RANGES.has(rangeOverride) ? rangeOverride : downloadRange;
      await refreshLocalStats();
      if (!navigator.onLine || !localStorage.getItem('kap_token')) return null;

      setEstimateLoading(true);
      try {
        const syncedAt = localStorage.getItem(getShopStorageKey(LAST_SYNC_KEY)) || undefined;
        const status = await service.getSyncStatus({
          range: activeRange,
          since: syncedAt,
        });
        if (
          Array.isArray(status?.availableRanges) &&
          status.availableRanges.length > 0 &&
          !status.availableRanges.includes(activeRange)
        ) {
          setDownloadRangeState('all');
          try {
            localStorage.setItem(getShopStorageKey(RANGE_KEY), 'all');
          } catch {
            // ignore storage quota errors
          }
        }
        setSyncEstimate(status);
        return status;
      } catch {
        return null;
      } finally {
        setEstimateLoading(false);
      }
    },
    [downloadRange, refreshLocalStats]
  );

  const setDownloadRange = useCallback(
    (nextRange) => {
      const normalized = VALID_RANGES.has(nextRange) ? nextRange : '1y';
      setDownloadRangeState(normalized);
      try {
        localStorage.setItem(getShopStorageKey(RANGE_KEY), normalized);
      } catch {
        // ignore storage quota errors
      }
      if (navigator.onLine && localStorage.getItem('kap_token')) {
        fetchSyncEstimate(normalized);
      }
    },
    [fetchSyncEstimate]
  );

  /* ── Chunked pull helper ────────────────────────────────── */
  const pullEntityInChunks = useCallback(
    async ({ entity, range, since, onChunkProgress }) => {
      const cacheMap = {
        products: cacheProducts,
        customers: cacheCustomers,
        sales: cacheSales,
        payments: cachePayments,
      };
      const writer = cacheMap[entity];
      let page = 1;
      let pulled = 0;

      while (true) {
        const res = await service.pullSyncChunk({
          entity,
          range,
          ...(since ? { since } : {}),
          page,
          limit: 500,
        });
        const items = Array.isArray(res?.items) ? res.items : [];
        if (items.length && writer) {
          await writer(items);
        }
        pulled += items.length;
        onChunkProgress?.(items.length);
        if (!res?.hasMore || !items.length) break;
        page += 1;
      }
      return pulled;
    },
    []
  );

  const collectActiveTempIds = useCallback(async () => {
    const all = await getDrafts();
    const ids = new Set();
    all.forEach((d) => {
      if (d?.data?._tempId) ids.add(d.data._tempId);
    });
    return ids;
  }, []);

  /* ── Download ALL data (according to selected range) ────── */
  const downloadAll = useCallback(
    async (rangeOverride) => {
      if (!navigator.onLine || !localStorage.getItem('kap_token')) return null;
      if (inFlightSyncRef.current) return null;

      const activeRange = VALID_RANGES.has(rangeOverride) ? rangeOverride : downloadRange;
      if (progressClearTimer.current) {
        clearTimeout(progressClearTimer.current);
        progressClearTimer.current = null;
      }

      navigator.storage?.persist?.().catch(() => {});
      inFlightSyncRef.current = true;
      setDownloading(true);
      setSyncPercent(2);
      setSyncStageLabel('Preparing…');
      setDownloadProgress({
        percent: 2,
        step: 2,
        total: 100,
        label: 'Checking offline data…',
      });

      try {
        const status = await service.getSyncStatus({ range: activeRange });
        setSyncEstimate(status);
        const c = status?.counts || {};
        const totalWork = Math.max(
          1,
          (c.products || 0) +
            (c.customers || 0) +
            (c.sales || 0) +
            (c.payments || 0) +
            1
        );

        let completedWork = 0;
        const bump = (delta, label) => {
          completedWork += delta;
          const pct = Math.min(99, Math.max(3, Math.round((completedWork / totalWork) * 100)));
          setSyncPercent(pct);
          setSyncStageLabel(label);
          setDownloadProgress({ percent: pct, step: pct, total: 100, label });
        };

        // Trim local sales & payments caches before repopulating the chosen range (never touch drafts)
        await Promise.all([clearStore('sales'), clearStore('payments')]);

        bump(0, 'Downloading products…');
        await pullEntityInChunks({
          entity: 'products',
          range: activeRange,
          onChunkProgress: (n) => bump(n, 'Downloading products…'),
        });

        bump(0, 'Downloading customers…');
        await pullEntityInChunks({
          entity: 'customers',
          range: activeRange,
          onChunkProgress: (n) => bump(n, 'Downloading customers…'),
        });

        bump(0, 'Downloading sales…');
        await pullEntityInChunks({
          entity: 'sales',
          range: activeRange,
          onChunkProgress: (n) => bump(n, 'Downloading sales…'),
        });

        if ((c.payments || 0) > 0) {
          bump(0, 'Downloading payments…');
          await pullEntityInChunks({
            entity: 'payments',
            range: activeRange,
            onChunkProgress: (n) => bump(n, 'Downloading payments…'),
          });
        }

        bump(0, 'Caching profile & photo…');
        const existingCompany = await getMeta('company_profile');
        const [compRes, profRes] = await Promise.allSettled([
          service.getCompany(),
          service.getProfile(),
        ]);
        if (compRes.status === 'fulfilled' && compRes.value) {
          await cacheCompanySnapshot(compRes.value, existingCompany);
          window.dispatchEvent(new Event('company-updated'));
        }
        if (profRes.status === 'fulfilled' && profRes.value) {
          await setMeta('user_profile', profRes.value);
        }
        bump(1, 'Finalizing…');

        const activeTemps = await collectActiveTempIds();
        await purgeOrphanDraftRecords(activeTemps);

        const syncedAt = status?.serverTime || new Date().toISOString();
        localStorage.setItem(getShopStorageKey(LAST_SYNC_KEY), syncedAt);
        setLastSyncedAt(syncedAt);
        setSyncPercent(100);
        setSyncStageLabel('Offline ready');
        setDownloadProgress({
          percent: 100,
          step: 100,
          total: 100,
          done: true,
          label: 'All offline data saved!',
        });

        await refreshLocalStats();
        const postStatus = await service
          .getSyncStatus({ range: activeRange, since: syncedAt })
          .catch(() => null);
        if (postStatus) setSyncEstimate(postStatus);

        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));

        progressClearTimer.current = setTimeout(() => {
          setDownloadProgress(null);
          setSyncPercent(null);
          setSyncStageLabel('');
        }, 1800);

        return { success: true };
      } catch (err) {
        console.error('Download failed:', err);
        setDownloadProgress({
          error: true,
          percent: 0,
          label: 'Download failed. Check connection.',
        });
        setSyncPercent(null);
        setSyncStageLabel('');
        progressClearTimer.current = setTimeout(() => setDownloadProgress(null), 3000);
        return { success: false, error: err?.message || 'Download failed' };
      } finally {
        inFlightSyncRef.current = false;
        setDownloading(false);
      }
    },
    [downloadRange, pullEntityInChunks, collectActiveTempIds, refreshLocalStats]
  );

  /* ── Incremental auto-check & delta sync on refresh/boot ── */
  const checkAndSyncNewData = useCallback(
    async (opts = {}) => {
      const options = typeof opts === 'boolean' ? { silent: opts } : opts;
      const forceFullCustomers = Boolean(options?.forceFullCustomers);

      if (!navigator.onLine || !localStorage.getItem('kap_token')) {
        return { synced: false, upToDate: true };
      }
      if (inFlightSyncRef.current) return { synced: false, busy: true };

      inFlightSyncRef.current = true;
      try {
        const local = await getLocalStorageStats();
        setLocalStats(local);
        const storedSyncAt = localStorage.getItem(getShopStorageKey(LAST_SYNC_KEY)) || null;
        const needsBootstrap =
          !storedSyncAt || (local.counts.products === 0 && local.counts.customers === 0);

        const status = await service.getSyncStatus({
          range: downloadRange,
          since: needsBootstrap ? undefined : storedSyncAt,
        });
        setSyncEstimate(status);

        if (!needsBootstrap && !status?.hasNewData && !forceFullCustomers) {
          return { synced: false, upToDate: true };
        }

        const nc = status?.newCounts || {};
        const needsCustomers =
          needsBootstrap ||
          forceFullCustomers ||
          (nc.customers || 0) > 0 ||
          (nc.sales || 0) > 0 ||
          (nc.payments || 0) > 0;
        const needsProducts = needsBootstrap || (nc.products || 0) > 0;
        const needsSales = needsBootstrap || (nc.sales || 0) > 0;
        const needsPayments = (status?.counts?.payments || 0) > 0 && (needsBootstrap || (nc.payments || 0) > 0);
        const needsCompany = needsBootstrap || (nc.company || 0) > 0;

        const custWork = needsCustomers ? (status?.counts?.customers || nc.customers || 1) : 0;
        const totalWork = Math.max(
          1,
          (needsProducts ? nc.products || 0 : 0) +
            custWork +
            (needsSales ? nc.sales || 0 : 0) +
            (needsPayments ? nc.payments || 0 : 0) +
            (needsCompany ? 1 : 0)
        );

        setCacheSyncing(true);
        setSyncPercent(5);
        setSyncStageLabel('Syncing new data…');

        let completedWork = 0;
        const bump = (delta, label) => {
          completedWork += delta;
          const pct = Math.min(99, Math.max(5, Math.round((completedWork / totalWork) * 100)));
          setSyncPercent(pct);
          setSyncStageLabel(label);
        };

        const sinceParam = needsBootstrap ? undefined : storedSyncAt;

        if (needsProducts) {
          await pullEntityInChunks({
            entity: 'products',
            range: downloadRange,
            since: sinceParam,
            onChunkProgress: (n) => bump(n, 'Syncing products…'),
          });
        }

        if (needsCustomers) {
          // Pull without `since` whenever sales/payments changed so `dueRemainings` stays exact
          await pullEntityInChunks({
            entity: 'customers',
            range: downloadRange,
            onChunkProgress: (n) => bump(n, 'Syncing customers…'),
          });
        }

        if (needsSales) {
          await pullEntityInChunks({
            entity: 'sales',
            range: downloadRange,
            since: sinceParam,
            onChunkProgress: (n) => bump(n, 'Syncing sales…'),
          });
        }

        if (needsPayments) {
          await pullEntityInChunks({
            entity: 'payments',
            range: downloadRange,
            since: sinceParam,
            onChunkProgress: (n) => bump(n, 'Syncing payments…'),
          });
        }

        if (needsCompany) {
          const existingCompany = await getMeta('company_profile');
          const [compRes, profRes] = await Promise.allSettled([
            service.getCompany(),
            service.getProfile(),
          ]);
          if (compRes.status === 'fulfilled' && compRes.value) {
            await cacheCompanySnapshot(compRes.value, existingCompany);
            window.dispatchEvent(new Event('company-updated'));
          }
          if (profRes.status === 'fulfilled' && profRes.value) {
            await setMeta('user_profile', profRes.value);
          }
          bump(1, 'Updating profile…');
        }

        const activeTemps = await collectActiveTempIds();
        await purgeOrphanDraftRecords(activeTemps);

        const syncedAt = status?.serverTime || new Date().toISOString();
        localStorage.setItem(getShopStorageKey(LAST_SYNC_KEY), syncedAt);
        setLastSyncedAt(syncedAt);
        setSyncPercent(100);
        setSyncStageLabel('Synced');
        await refreshLocalStats();

        const refreshedStatus = await service
          .getSyncStatus({ range: downloadRange, since: syncedAt })
          .catch(() => null);
        if (refreshedStatus) setSyncEstimate(refreshedStatus);

        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));

        if (progressClearTimer.current) clearTimeout(progressClearTimer.current);
        progressClearTimer.current = setTimeout(() => {
          setSyncPercent(null);
          setSyncStageLabel('');
        }, 1200);

        return { synced: true, upToDate: false };
      } catch {
        setSyncPercent(null);
        setSyncStageLabel('');
        return { synced: false, error: true };
      } finally {
        inFlightSyncRef.current = false;
        setCacheSyncing(false);
      }
    },
    [downloadRange, pullEntityInChunks, collectActiveTempIds, refreshLocalStats]
  );

  /* ── Periodic delta refresh (every 5 min when online) ───── */
  const startAutoRefresh = useCallback(() => {
    if (autoRefreshTimer.current) clearInterval(autoRefreshTimer.current);
    autoRefreshTimer.current = setInterval(() => {
      if (navigator.onLine && localStorage.getItem('kap_token')) {
        checkAndSyncNewData({ silent: true });
      }
    }, AUTO_REFRESH_MS);
  }, [checkAndSyncNewData]);

  /* ── Online / Offline & page load listeners ─────────────── */
  useEffect(() => {
    const onOnline = async () => {
      setIsOnline(true);
      if (localStorage.getItem('kap_token')) {
        startAutoRefresh();
        checkAndSyncNewData({ silent: true });
      }
      const all = await loadDrafts();
      const pending = all.filter((d) => d.status === 'pending' || d.status === 'failed');
      if (pending.length > 0) setShowSyncBanner(true);
    };
    const onOffline = () => {
      setIsOnline(false);
      setShowSyncBanner(false);
      if (autoRefreshTimer.current) clearInterval(autoRefreshTimer.current);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Boot / full page refresh: check for new data to sync
    if (navigator.onLine && localStorage.getItem('kap_token')) {
      startAutoRefresh();
      checkAndSyncNewData({ silent: true });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (autoRefreshTimer.current) clearInterval(autoRefreshTimer.current);
    };
  }, [loadDrafts, startAutoRefresh, checkAndSyncNewData]);

  /* ── Re-scope offline cache state when user logs in / out ── */
  useEffect(() => {
    const onAuthChanged = (e) => {
      const action = e?.detail?.action;
      if (action === 'logout') {
        if (autoRefreshTimer.current) {
          clearInterval(autoRefreshTimer.current);
          autoRefreshTimer.current = null;
        }
        setDrafts([]);
        setLastSyncedAt(null);
        setSyncEstimate(null);
        setLocalStats({
          counts: { products: 0, customers: 0, sales: 0, payments: 0 },
          estimatedBytes: 0,
        });
        return;
      }
      if (action === 'login') {
        setDownloadRangeState(readInitialRange());
        setLastSyncedAt(localStorage.getItem(getShopStorageKey(LAST_SYNC_KEY)) || null);
        setSyncEstimate(null);
        loadDrafts();
        refreshLocalStats();
        if (navigator.onLine) {
          startAutoRefresh();
          checkAndSyncNewData({ silent: true });
        }
      }
    };
    window.addEventListener('kap-auth-changed', onAuthChanged);
    return () => window.removeEventListener('kap-auth-changed', onAuthChanged);
  }, [loadDrafts, refreshLocalStats, startAutoRefresh, checkAndSyncNewData]);

  /* ── Add a draft ─────────────────────────────────────────── */
  const addDraft = useCallback(
    async (type, data, customLabel) => {
      const meta = DRAFT_META[type] || {};
      const label = customLabel || meta.label || type;
      const draft = await saveDraft({ type, data, label });
      await loadDrafts();
      await refreshLocalStats();
      window.dispatchEvent(new CustomEvent('kap-draft-change'));
      return draft;
    },
    [loadDrafts, refreshLocalStats]
  );

  /* ── Remove a draft ──────────────────────────────────────── */
  const removeDraft = useCallback(
    async (localId) => {
      const existing = await getDrafts().then((l) => l.find((x) => x.localId === localId));
      await deleteDraft(localId);
      if (existing?.data?._tempId) {
        await removeCachedCustomer(existing.data._tempId).catch(() => {});
        await removeCachedProduct(existing.data._tempId).catch(() => {});
      }
      await loadDrafts();
      await refreshLocalStats();
      window.dispatchEvent(new CustomEvent('kap-draft-change'));
    },
    [loadDrafts, refreshLocalStats]
  );

  /* ── Edit a draft's data ─────────────────────────────────── */
  const editDraft = useCallback(
    async (localId, newData, newLabel) => {
      await updateDraft(localId, {
        data: newData,
        label: newLabel || undefined,
        status: 'pending',
        error: undefined,
      });
      await loadDrafts();
    },
    [loadDrafts]
  );

  /* ── Sync a single draft ─────────────────────────────────── */
  const syncDraft = useCallback(
    async (localId) => {
      if (!isOnline) return { success: false, error: 'You are offline' };
      const draft = (await getDrafts()).find((d) => d.localId === localId);
      if (!draft) return { success: false, error: 'Draft not found' };

      setSyncing(true);
      setSyncPercent(35);
      setSyncStageLabel('Syncing draft…');
      try {
        const tempIdMap = (await getMeta(TEMP_ID_MAP_KEY)) || {};
        await executeDraft(draft, tempIdMap);
        await deleteDraft(localId);
        await loadDrafts();
        await checkAndSyncNewData({ forceFullCustomers: true });
        window.dispatchEvent(new CustomEvent('kap-draft-change'));
        return { success: true, label: draft.label };
      } catch (err) {
        const msg = err?.response?.data?.message || err.message || 'Sync failed';
        await updateDraft(localId, { status: 'failed', error: msg });
        await loadDrafts();
        return { success: false, label: draft.label, error: msg };
      } finally {
        setSyncing(false);
        setSyncPercent(null);
        setSyncStageLabel('');
      }
    },
    [isOnline, loadDrafts, checkAndSyncNewData]
  );

  /* ── Sync all pending & failed drafts (dependency-ordered) ─ */
  const syncAll = useCallback(async () => {
    if (!isOnline) return { okCount: 0, failCount: 0, results: [] };
    const all = await getDrafts();
    const pending = all
      .filter((d) => d.status === 'pending' || d.status === 'failed')
      .sort((a, b) => {
        const pDiff = (DRAFT_PRIORITY[a.type] || 9) - (DRAFT_PRIORITY[b.type] || 9);
        if (pDiff !== 0) return pDiff;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });

    if (!pending.length) return { okCount: 0, failCount: 0, results: [] };

    setSyncing(true);
    setSyncResults(null);
    setShowSyncBanner(false);
    setSyncPercent(0);
    setSyncStageLabel('Syncing drafts…');

    const tempIdMap = (await getMeta(TEMP_ID_MAP_KEY)) || {};
    const results = [];

    for (let i = 0; i < pending.length; i += 1) {
      // Re-fetch latest draft copy in case earlier CREATE_CUSTOMER / CREATE_PRODUCT rewrote its tempId
      const current = (await getDrafts()).find((d) => d.localId === pending[i].localId) || pending[i];
      try {
        await executeDraft(current, tempIdMap);
        await deleteDraft(current.localId);
        results.push({ label: current.label, success: true });
      } catch (err) {
        const msg = err?.response?.data?.message || err.message || 'Failed';
        await updateDraft(current.localId, { status: 'failed', error: msg });
        results.push({ label: current.label, success: false, error: msg });
      }
      setSyncPercent(Math.round(((i + 1) / pending.length) * 100));
    }

    const activeTemps = await collectActiveTempIds();
    await purgeOrphanDraftRecords(activeTemps);

    setSyncResults(results);
    await loadDrafts();
    window.dispatchEvent(new CustomEvent('kap-draft-change'));
    setSyncing(false);

    // Pull updated dues/stock/sales after export sync completes
    await checkAndSyncNewData({ forceFullCustomers: true });

    const okCount = results.filter((r) => r.success).length;
    return { okCount, failCount: results.length - okCount, results };
  }, [isOnline, loadDrafts, collectActiveTempIds, checkAndSyncNewData]);

  const pendingCount = drafts.filter((d) => d.status === 'pending').length;
  const failedCount = drafts.filter((d) => d.status === 'failed').length;

  const availableRanges =
    Array.isArray(syncEstimate?.availableRanges) && syncEstimate.availableRanges.length > 0
      ? syncEstimate.availableRanges
      : ['1y', '2y', 'all'];

  const isAllDownloaded = Boolean(
    lastSyncedAt &&
      syncEstimate?.counts &&
      (localStats?.counts?.products || 0) >= (syncEstimate.counts.products || 0) &&
      (localStats?.counts?.customers || 0) >= (syncEstimate.counts.customers || 0) &&
      (localStats?.counts?.sales || 0) >= (syncEstimate.counts.sales || 0) &&
      (localStats?.counts?.payments || 0) >= (syncEstimate.counts.payments || 0) &&
      Number(syncEstimate?.newCounts?.total || 0) === 0
  );

  const fmtSyncTime = (iso) => {
    if (!iso) return null;
    const d = new Date(iso);
    return (
      d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }) +
      ' ' +
      d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })
    );
  };

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        drafts,
        pendingCount,
        failedCount,
        syncing,
        cacheSyncing,
        syncResults,
        setSyncResults,
        showSyncBanner,
        setShowSyncBanner,
        downloading,
        downloadProgress,
        syncPercent,
        syncStageLabel,
        downloadRange,
        setDownloadRange,
        availableRanges,
        isAllDownloaded,
        syncEstimate,
        estimateLoading,
        localStats,
        lastSyncedAt,
        lastSyncedAtFmt: fmtSyncTime(lastSyncedAt),
        addDraft,
        removeDraft,
        editDraft,
        syncDraft,
        syncAll,
        downloadAll,
        checkAndSyncNewData,
        refreshCache: checkAndSyncNewData,
        fetchSyncEstimate,
        refreshLocalStats,
        loadDrafts,
        DRAFT_TYPES,
        DRAFT_META,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => useContext(OfflineContext);
