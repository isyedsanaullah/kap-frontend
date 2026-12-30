import { useEffect, useState } from 'react';
import service from '../../api/service';
import {
  getCachedCustomers,
  getCachedPayments,
  getCachedProducts,
  getCachedSales,
  getMeta,
  setMeta,
} from '../../db/localDB';

const CACHE_KEY = 'mobile_card_graphs_v1';
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildSixMonths() {
  const now = new Date();
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const start = new Date(now.getFullYear(), now.getMonth() - offset, 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0, 23, 59, 59, 999);
    const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
    months.push({ key, label: MONTH_NAMES[start.getMonth()], start, end });
  }
  return months;
}

function monthKeyOf(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

async function buildOfflineFallback() {
  const [sales, payments, products, customers] = await Promise.all([
    getCachedSales().catch(() => []),
    getCachedPayments().catch(() => []),
    getCachedProducts().catch(() => []),
    getCachedCustomers().catch(() => []),
  ]);

  const months = buildSixMonths();
  const now = new Date();
  const nowMs = now.getTime();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

  // 1. Payments fallback
  const payBySale = new Map();
  for (const p of payments || []) {
    const sid = p?.sale?._id || p?.sale;
    if (!sid) continue;
    const key = String(sid);
    if (!payBySale.has(key)) payBySale.set(key, []);
    payBySale.get(key).push(p);
  }

  const payBuckets = new Map(
    months.map((m) => [m.key, { key: m.key, label: m.label, onSpot: 0, withinWeek: 0, overdue: 0 }])
  );

  let totalOverdueAmount = 0;
  let totalOverdueCount = 0;

  for (const sale of sales || []) {
    const totalAmount = Number(sale?.totalAmount) || 0;
    const paidAmount = Number(sale?.paidAmount) || 0;
    const remainingDue = Math.max(0, totalAmount - paidAmount);
    const dueDate = sale?.lastDueDate ? new Date(sale.lastDueDate) : null;
    const validDue = dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null;

    if (remainingDue > 0 && validDue && validDue < todayStart) {
      totalOverdueAmount += remainingDue;
      totalOverdueCount += 1;
    }

    const bucket = payBuckets.get(monthKeyOf(sale?.createdAt));
    if (!bucket) continue;

    const sPays = payBySale.get(String(sale._id)) || [];
    const subsequent = sPays.reduce((s, p) => s + (Number(p?.appliedAmount) || 0), 0);
    bucket.onSpot += Math.max(0, paidAmount - subsequent);

    const saleMs = new Date(sale.createdAt).getTime();
    for (const p of sPays) {
      const applied = Number(p?.appliedAmount) || 0;
      const pDate = new Date(p?.paymentDate || p?.createdAt);
      const days = (pDate.getTime() - saleMs) / 86400000;
      if (validDue && pDate > validDue && days > 7) {
        bucket.overdue += applied;
      } else {
        bucket.withinWeek += applied;
      }
    }

    if (remainingDue > 0) {
      if (validDue && validDue < todayStart) {
        bucket.overdue += remainingDue;
      } else if (!validDue || validDue <= weekEnd) {
        bucket.withinWeek += remainingDue;
      } else {
        bucket.withinWeek += remainingDue;
      }
    }
  }

  const paymentMonths = months.map((m) => {
    const b = payBuckets.get(m.key);
    const onSpot = Math.round(b.onSpot);
    const withinWeek = Math.round(b.withinWeek);
    const overdue = Math.round(b.overdue);
    return { key: b.key, label: b.label, onSpot, withinWeek, timely: onSpot + withinWeek, overdue };
  });

  // 2. Stock fallback (snapshot from cached products)
  const stockList = products || [];
  const totalCurrentStock = stockList.reduce((sum, p) => sum + Math.max(0, Number(p?.stock) || 0), 0);
  const currentOutOfStock = stockList.filter((p) => (Number(p?.stock) || 0) <= 0).length;
  const stockMonths = months.map((m) => {
    const existed = stockList.filter((p) => {
      const ms = p?.createdAt ? new Date(p.createdAt).getTime() : 0;
      return ms <= m.end.getTime();
    });
    const totalStock = existed.reduce((sum, p) => sum + Math.max(0, Number(p?.stock) || 0), 0);
    const outOfStockCount = existed.filter((p) => (Number(p?.stock) || 0) <= 0).length;
    return {
      key: m.key,
      label: m.label,
      totalStock: existed.length ? totalStock : 0,
      outOfStockCount: existed.length ? outOfStockCount : 0,
    };
  });
  let highestStockIndex = -1;
  let maxStock = 0;
  let peakOutOfStockIndex = -1;
  let maxOut = 0;
  stockMonths.forEach((m, i) => {
    if (m.totalStock > maxStock) {
      maxStock = m.totalStock;
      highestStockIndex = i;
    }
    if (m.outOfStockCount > maxOut) {
      maxOut = m.outOfStockCount;
      peakOutOfStockIndex = i;
    }
  });
  if (totalCurrentStock === 0 && currentOutOfStock === 0) highestStockIndex = -1;

  // 3. Customers fallback
  const customerNameMap = new Map(
    (customers || []).map((c) => [String(c._id), c.name || 'Customer'])
  );
  const salesByCustomer = new Map();
  for (const sale of sales || []) {
    const cid = sale?.customer?._id || sale?.customer;
    if (!cid) continue;
    const key = String(cid);
    const name = sale?.customer?.name || customerNameMap.get(key) || 'Customer';
    const prev = salesByCustomer.get(key) || { id: key, name, totalSales: 0, salesCount: 0 };
    prev.totalSales += Number(sale?.totalAmount) || 0;
    prev.salesCount += 1;
    salesByCustomer.set(key, prev);
  }
  let topCustomers = Array.from(salesByCustomer.values())
    .sort((a, b) => b.totalSales - a.totalSales)
    .slice(0, 5)
    .map((c) => ({ ...c, totalSales: Math.round(c.totalSales) }));

  if (topCustomers.length === 0) {
    topCustomers = (customers || []).slice(0, 5).map((c) => ({
      id: String(c._id),
      name: c.name || 'Customer',
      totalSales: 0,
      salesCount: 0,
    }));
  }

  // 4. Products aging fallback
  const tiers = [
    { label: '<7d', min: 0, max: 6, count: 0, zeroStockCount: 0 },
    { label: '7-30d', min: 7, max: 29, count: 0, zeroStockCount: 0 },
    { label: '1-3m', min: 30, max: 89, count: 0, zeroStockCount: 0 },
    { label: '3-6m', min: 90, max: 179, count: 0, zeroStockCount: 0 },
    { label: '6m+', min: 180, max: Infinity, count: 0, zeroStockCount: 0 },
  ];
  let longNonStockedCount = 0;
  let zeroStockCount = 0;
  for (const p of stockList) {
    const baseDate = p?.updatedAt || p?.createdAt || now;
    const days = Math.max(0, Math.floor((nowMs - new Date(baseDate).getTime()) / 86400000));
    const isZero = (Number(p?.stock) || 0) <= 0;
    if (isZero) zeroStockCount += 1;
    if (days >= 30) longNonStockedCount += 1;
    const tier = tiers.find((t) => days >= t.min && days <= t.max) || tiers[tiers.length - 1];
    tier.count += 1;
    if (isZero) tier.zeroStockCount += 1;
  }

  // 5. Sync cumulative data size fallback
  const toSizedEntries = (arr) =>
    (arr || []).map((item) => ({
      ms: item?.createdAt ? new Date(item.createdAt).getTime() : 0,
      bytes: (() => {
        try {
          return JSON.stringify(item).length;
        } catch {
          return 400;
        }
      })(),
    }));
  const allSized = [
    ...toSizedEntries(stockList),
    ...toSizedEntries(customers),
    ...toSizedEntries(sales),
    ...toSizedEntries(payments),
  ];
  let prevBytes = 0;
  const syncMonths = months.map((m, idx) => {
    const endMs = m.end.getTime();
    let cumulativeBytes = 0;
    let records = 0;
    for (const entry of allSized) {
      if (entry.ms <= endMs) {
        cumulativeBytes += entry.bytes;
        records += 1;
      }
    }
    const addedBytes = idx === 0 ? cumulativeBytes : Math.max(0, cumulativeBytes - prevBytes);
    prevBytes = cumulativeBytes;
    return {
      key: m.key,
      label: m.label,
      cumulativeBytes: Math.round(cumulativeBytes),
      addedBytes: Math.round(addedBytes),
      records,
    };
  });
  const firstSync = syncMonths[0] || { cumulativeBytes: 0 };
  const lastSync = syncMonths[syncMonths.length - 1] || { cumulativeBytes: 0, records: 0 };

  return {
    success: true,
    generatedAt: now.toISOString(),
    payments: { months: paymentMonths, totalOverdueAmount: Math.round(totalOverdueAmount), totalOverdueCount },
    stock: { months: stockMonths, highestStockIndex, peakOutOfStockIndex },
    customers: { topCustomers },
    products: {
      buckets: tiers.map(({ label, count, zeroStockCount: z }) => ({ label, count, zeroStockCount: z })),
      longNonStockedCount,
      zeroStockCount,
      totalProducts: stockList.length,
    },
    sync: {
      months: syncMonths,
      totalBytes: lastSync.cumulativeBytes,
      totalRecords: lastSync.records,
      growthBytes: Math.max(0, lastSync.cumulativeBytes - firstSync.cumulativeBytes),
    },
  };
}

export default function useMobileCardGraphs(isOnline = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async (preferNetwork = true) => {
      let hasData = false;
      try {
        const cached = await getMeta(CACHE_KEY);
        if (
          !cancelled &&
          cached?.payments &&
          cached?.stock &&
          cached?.customers &&
          cached?.products
        ) {
          setData(cached);
          setLoading(false);
          if (cached?.sync) hasData = true;
        }
      } catch {
        // Ignore cache read error
      }

      if (preferNetwork && navigator.onLine && isOnline) {
        try {
          const fresh = await service.getMobileCardGraphs();
          if (!cancelled && fresh?.success) {
            setData(fresh);
            setLoading(false);
            hasData = true;
            setMeta(CACHE_KEY, fresh).catch(() => {});
            return;
          }
        } catch {
          // Fall through to offline fallback if no cache
        }
      }

      if (!hasData && !cancelled) {
        try {
          const fallback = await buildOfflineFallback();
          if (!cancelled) {
            setData(fallback);
          }
        } catch {
          // Keep null so graphs render clean empty geometry
        } finally {
          if (!cancelled) setLoading(false);
        }
      } else if (!cancelled) {
        setLoading(false);
      }
    };

    load(true);

    const onRefresh = () => {
      load(true);
    };
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => {
      cancelled = true;
      window.removeEventListener('kap-mobile-refresh', onRefresh);
    };
  }, [isOnline]);

  return { data, loading };
}
