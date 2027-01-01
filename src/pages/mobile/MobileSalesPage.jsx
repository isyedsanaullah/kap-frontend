import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { getCachedSales } from '../../db/localDB';
import {
  MobileListChips,
  MobileListEmpty,
  MobileListSearchBar,
  MobileListSkeleton,
  MobileListSummary,
} from './MobileListPrimitives';
import MobilePagination from './MobilePagination';
import { formatAlertDateTime } from './notificationFormat';
import { pop } from './pop';

const PAGE_SIZE = 20;
const fmt = (v) => (Number(v) || 0).toLocaleString();

export default function MobileSalesPage() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const loadSales = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedSales();
        setSales(
          [...(cached || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        );
        return;
      }
      const res = await service.getSales({ getAll: 'true' });
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.sales)
          ? res.sales
          : Array.isArray(res?.data)
            ? res.data
            : [];
      setSales([...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch {
      const cached = await getCachedSales().catch(() => []);
      if (Array.isArray(cached) && cached.length) {
        setSales(
          [...cached].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        );
      } else {
        pop.error('Could not load sales');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSales(false);
    const onRefresh = () => loadSales(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadSales]);

  const counts = useMemo(() => {
    let due = 0;
    let paid = 0;
    let cash = 0;
    let online = 0;
    for (const s of sales) {
      const remaining = Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0));
      if (remaining > 0) due += 1;
      else paid += 1;
      if (s.paymentMethod === 'Online') online += 1;
      else cash += 1;
    }
    return { all: sales.length, due, paid, cash, online };
  }, [sales]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      const total = Number(s.totalAmount) || 0;
      const paid = Number(s.paidAmount) || 0;
      const due = Math.max(0, total - paid);
      if (filter === 'due' && due <= 0) return false;
      if (filter === 'paid' && due > 0) return false;
      if (filter === 'cash' && s.paymentMethod !== 'Cash') return false;
      if (filter === 'online' && s.paymentMethod !== 'Online') return false;

      if (!q) return true;
      const cust = String(s.customer?.name || s.walkInCustomerName || '').toLowerCase();
      const inv = String(s.invoiceNumber || s._id?.slice(-6) || '').toLowerCase();
      const method = String(s.paymentMethod || '').toLowerCase();
      return cust.includes(q) || inv.includes(q) || method.includes(q);
    });
  }, [sales, search, filter]);

  const totals = useMemo(() => {
    let sumTotal = 0;
    let sumDue = 0;
    for (const s of filtered) {
      const t = Number(s.totalAmount) || 0;
      const p = Number(s.paidAmount) || 0;
      sumTotal += t;
      sumDue += Math.max(0, t - p);
    }
    return { sumTotal, sumDue };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <MobileListSearchBar
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Search customer or invoice..."
        onRefresh={() => loadSales(true)}
        refreshing={refreshing}
        onAdd={() => navigate('/sales/new')}
        addLabel="New sale"
      />

      <MobileListChips
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setPage(1);
        }}
        options={[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'due', label: 'Due', count: counts.due },
          { id: 'paid', label: 'Paid', count: counts.paid },
          { id: 'cash', label: 'Cash', count: counts.cash },
          { id: 'online', label: 'Online', count: counts.online },
        ]}
      />

      {!loading && (
        <MobileListSummary
          items={[
            { label: 'Sales', value: fmt(filtered.length) },
            { label: 'Total', value: `PKR ${fmt(totals.sumTotal)}` },
            { label: 'Due', value: `PKR ${fmt(totals.sumDue)}` },
          ]}
        />
      )}

      {loading ? (
        <MobileListSkeleton count={5} />
      ) : pageItems.length === 0 ? (
        <MobileListEmpty
          title="No sales found"
          subtitle={search ? 'Try a different search term.' : 'Tap + to create a new sale.'}
        />
      ) : (
        <div className="space-y-2.5">
          {pageItems.map((s) => {
            const total = Number(s.totalAmount) || 0;
            const paid = Number(s.paidAmount) || 0;
            const due = Math.max(0, total - paid);
            const tag =
              due <= 0
                ? { text: 'Paid', cls: 'mlist-tag--ok' }
                : paid > 0
                  ? { text: `Due ${fmt(due)}`, cls: 'mlist-tag--warn' }
                  : { text: 'Unpaid', cls: 'mlist-tag--due' };
            const inv = s.invoiceNumber || s._id?.slice(-6).toUpperCase();

            return (
              <button
                key={s._id}
                type="button"
                onClick={() => navigate(`/sales/${s._id}`)}
                className="mlist-card is-tap"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-t-primary truncate">
                    {s.customer?.name || s.walkInCustomerName || 'Walk-in Customer'}
                  </p>
                  <p className="text-[12px] text-t-secondary mt-0.5 truncate">
                    {inv} · {s.paymentMethod || 'Cash'}
                  </p>
                  <p className="text-[11px] font-medium text-t-tertiary mt-1 tabular-nums">
                    {formatAlertDateTime(s.createdAt)}
                  </p>
                </div>

                <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                  <span className="text-[14px] font-extrabold text-t-primary tabular-nums">
                    PKR {fmt(total)}
                  </span>
                  <span className={`mlist-tag ${tag.cls}`}>{tag.text}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <MobilePagination
          currentPage={current}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </div>
  );
}
