import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import service from '../../api/service';
import { getCachedPayments } from '../../db/localDB';
import { useMobileActions } from '../../context/mobileActionsContext';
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

function groupPaymentBatches(list) {
  const map = new Map();
  for (const p of list || []) {
    const dt = p.paymentDate || p.createdAt;
    const minute = dt ? new Date(dt).toISOString().slice(0, 16) : '';
    const key = p.paymentBatchId || (p._id ? String(p._id) : `${p.customer?._id}-${minute}`);
    if (!map.has(key)) {
      map.set(key, {
        batchId: key,
        id: p._id,
        customer: p.customer,
        paymentMethod: p.paymentMethod || 'Cash',
        note: p.note || '',
        date: dt,
        totalAmount: 0,
        allocationsCount: 0,
      });
    }
    const entry = map.get(key);
    entry.totalAmount += Number(p.appliedAmount) || 0;
    entry.allocationsCount += 1;
  }
  return Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
}

export default function MobilePaymentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openReceivePayment } = useMobileActions();

  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('all');
  const [page, setPage] = useState(1);

  const loadPayments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedPayments();
        setBatches(groupPaymentBatches(cached || []));
        return;
      }
      const res = await service.getAllPayments({ page: 1, limit: 500 });
      const list = Array.isArray(res?.payments) ? res.payments : Array.isArray(res) ? res : [];
      setBatches(groupPaymentBatches(list));
    } catch {
      const cached = await getCachedPayments().catch(() => []);
      if (Array.isArray(cached) && cached.length) {
        setBatches(groupPaymentBatches(cached));
      } else {
        pop.error('Could not load payments');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPayments(false);
    const onRefresh = () => loadPayments(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadPayments]);

  useEffect(() => {
    if (searchParams.get('receive') === '1') {
      openReceivePayment();
      const next = new URLSearchParams(searchParams);
      next.delete('receive');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, openReceivePayment]);

  const counts = useMemo(() => {
    let cash = 0;
    let online = 0;
    for (const b of batches) {
      if (b.paymentMethod === 'Online') online += 1;
      else cash += 1;
    }
    return { all: batches.length, cash, online };
  }, [batches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (method === 'cash' && b.paymentMethod !== 'Cash') return false;
      if (method === 'online' && b.paymentMethod !== 'Online') return false;
      if (!q) return true;
      return (
        String(b.customer?.name || '').toLowerCase().includes(q) ||
        String(b.paymentMethod || '').toLowerCase().includes(q) ||
        String(b.note || '').toLowerCase().includes(q)
      );
    });
  }, [batches, search, method]);

  const totalCollected = useMemo(
    () => filtered.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0),
    [filtered]
  );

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
        placeholder="Search customer or note..."
        onRefresh={() => loadPayments(true)}
        refreshing={refreshing}
        onAdd={() => openReceivePayment()}
        addLabel="Receive payment"
      />

      <MobileListChips
        value={method}
        onChange={(v) => {
          setMethod(v);
          setPage(1);
        }}
        options={[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'cash', label: 'Cash', count: counts.cash },
          { id: 'online', label: 'Online', count: counts.online },
        ]}
      />

      {!loading && (
        <MobileListSummary
          items={[
            { label: 'Payments', value: fmt(filtered.length) },
            { label: 'Collected', value: `PKR ${fmt(totalCollected)}` },
          ]}
        />
      )}

      {loading ? (
        <MobileListSkeleton count={5} />
      ) : pageItems.length === 0 ? (
        <MobileListEmpty
          title="No payments found"
          subtitle={search ? 'Try a different search term.' : 'Tap + to receive a payment.'}
        />
      ) : (
        <div className="space-y-2.5">
          {pageItems.map((g) => (
            <button
              key={g.batchId}
              type="button"
              onClick={() => navigate(`/payment-history/${g.batchId || g.id}`)}
              className="mlist-card is-tap"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold text-t-primary truncate">
                  {g.customer?.name || 'Customer'}
                </p>
                <p className="text-[12px] text-t-secondary mt-0.5 truncate">
                  {g.paymentMethod}
                  {g.allocationsCount > 1 ? ` · ${g.allocationsCount} sales` : ''}
                  {g.note ? ` · ${g.note}` : ''}
                </p>
                <p className="text-[11px] font-medium text-t-tertiary mt-1 tabular-nums">
                  {formatAlertDateTime(g.date)}
                </p>
              </div>

              <span className="shrink-0 text-[14.5px] font-extrabold text-t-primary tabular-nums">
                +PKR {fmt(g.totalAmount)}
              </span>
            </button>
          ))}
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
