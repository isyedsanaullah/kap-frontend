import { useCallback, useEffect, useState } from 'react';
import { Invoice01Icon, RefreshIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { getCachedSales } from '../../db/localDB';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { EmptyState } from '../../components/shared/EmptyState';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtTime = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

function groupPaymentBatches(list) {
  const map = new Map();
  list.forEach((p) => {
    const dt = p.paymentDate || p.createdAt;
    const minute = dt ? new Date(dt).toISOString().slice(0, 16) : '';
    const key = p.paymentBatchId || (p._id ? String(p._id) : `${p.customer?._id}-${minute}`);
    if (!map.has(key)) {
      map.set(key, {
        batchId: key,
        id: p._id,
        customer: p.customer,
        paymentMethod: p.paymentMethod,
        date: dt,
        totalAmount: 0,
      });
    }
    const entry = map.get(key);
    entry.totalAmount += Number(p.appliedAmount) || 0;
  });
  return Array.from(map.values())
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
}

/**
 * Box-free Recent Activity feed for Phone Home (< 768px)
 * - Equal-width Sales & Payments tabs with sliding underline
 * - Soft red (unpaid) and soft amber (partial) rows showing due balance explicitly
 */
export default function MobileRecentActivity({ isOnline = true, onNavigate }) {
  const [activityTab, setActivityTab] = useState('sales');
  const [recentSales, setRecentSales] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const loadRecent = useCallback(async () => {
    setLoadingActivity(true);
    try {
      if (!navigator.onLine) {
        const cachedSales = await getCachedSales();
        const sorted = [...cachedSales]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5);
        setRecentSales(sorted);
        setRecentPayments([]);
        return;
      }

      const [salesRes, paymentsRes] = await Promise.allSettled([
        service.getSales({ limit: 5 }),
        service.getAllPayments({ limit: 30, getAll: 'true' }),
      ]);

      if (salesRes.status === 'fulfilled') {
        const raw = salesRes.value;
        const list = Array.isArray(raw?.sales) ? raw.sales : Array.isArray(raw) ? raw : [];
        setRecentSales(
          [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
        );
      } else {
        const cachedSales = await getCachedSales();
        setRecentSales(
          [...cachedSales]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5)
        );
      }

      if (paymentsRes.status === 'fulfilled') {
        const rawP = paymentsRes.value;
        const pList = Array.isArray(rawP?.payments)
          ? rawP.payments
          : Array.isArray(rawP)
            ? rawP
            : [];
        setRecentPayments(groupPaymentBatches(pList));
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    loadRecent();
    const onRefresh = () => loadRecent();
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadRecent]);

  return (
    <section aria-label="Recent activity" className="pt-1 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sub-title-1 font-bold text-t-primary">Recent Activity</h2>
        <button
          type="button"
          onClick={loadRecent}
          disabled={loadingActivity}
          aria-label="Refresh recent activity"
          className="flex items-center justify-center size-8 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary disabled:opacity-50 cursor-pointer"
        >
          <HugeIcon
            icon={RefreshIcon}
            size={14}
            className={loadingActivity ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {/* Two Equal-Width Tabs with Sliding Underline */}
      <div className="relative grid grid-cols-2 border-b border-s-subtle" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activityTab === 'sales'}
          onClick={() => setActivityTab('sales')}
          className={`py-2.5 text-center text-button font-semibold transition-colors cursor-pointer ${
            activityTab === 'sales' ? 'text-t-primary' : 'text-t-secondary hover:text-t-primary'
          }`}
        >
          Sales
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activityTab === 'payments'}
          onClick={() => setActivityTab('payments')}
          className={`py-2.5 text-center text-button font-semibold transition-colors cursor-pointer ${
            activityTab === 'payments' ? 'text-t-primary' : 'text-t-secondary hover:text-t-primary'
          }`}
        >
          Payments
        </button>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 w-1/2 h-[2.5px] rounded-full bg-[var(--accent,var(--primary-01))] transition-transform duration-200 ease-out ${
            activityTab === 'payments' ? 'translate-x-full' : 'translate-x-0'
          }`}
        />
      </div>

      {loadingActivity ? (
        <div className="space-y-2 py-1">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-16 rounded-2xl bg-b-surface2 animate-pulse border border-s-subtle"
            />
          ))}
        </div>
      ) : activityTab === 'sales' ? (
        recentSales.length === 0 ? (
          <EmptyState
            icon={Invoice01Icon}
            title="No recent sales"
            description="Tap + Sale on the bottom bar to create your first invoice."
          />
        ) : (
          <div className="space-y-2">
            {recentSales.map((s) => {
              const total = Number(s.totalAmount) || 0;
              const paid = Number(s.paidAmount) || 0;
              const due = Math.max(total - paid, 0);
              const isPartial = due > 0 && paid > 0;
              const isUnpaid = due > 0 && paid <= 0;

              const rowSurface = isUnpaid
                ? 'bg-[#DC2626]/[0.09] dark:bg-[#DC2626]/[0.15] border-[#DC2626]/30'
                : isPartial
                  ? 'bg-[#F59E0B]/[0.11] dark:bg-[#F59E0B]/[0.15] border-[#F59E0B]/35'
                  : 'bg-b-surface2 border-s-subtle';

              const dueTextCls = isUnpaid
                ? 'text-[#B91C1C] dark:text-[#F87171]'
                : 'text-[#B45309] dark:text-[#FBBF24]';

              return (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => onNavigate?.(`/sales/${s._id}`)}
                  className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left active:scale-[0.99] transition-transform cursor-pointer ${rowSurface}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-caption font-bold text-primary-01">
                        {s.invoiceNumber || s._id?.slice(-6).toUpperCase()}
                      </span>
                      <span className="text-caption text-t-tertiary">
                        • {fmtTime(s.createdAt)}
                      </span>
                    </div>
                    <p className="text-sub-title-2 font-semibold text-t-primary truncate mt-0.5">
                      {s.customer?.name || 'Cash Customer'}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-mono text-sub-title-2 font-bold text-t-primary tabular-nums">
                      PKR {fmt(total)}
                    </p>
                    {due > 0 && (
                      <p className={`font-mono text-caption font-bold tabular-nums ${dueTextCls}`}>
                        Due PKR {fmt(due)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : recentPayments.length === 0 ? (
        <EmptyState
          icon={Wallet01Icon}
          title={!isOnline ? 'Payments unavailable offline' : 'No recent payments'}
          description={
            !isOnline
              ? 'Payments recorded while offline stay in Offline Drafts until you reconnect.'
              : 'Swipe to Receive Payment above to record a customer payment.'
          }
        />
      ) : (
        <div className="space-y-2">
          {recentPayments.map((g) => (
            <button
              key={g.batchId}
              type="button"
              onClick={() => onNavigate?.(`/payment-history/${g.batchId || g.id}`)}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface2 border border-s-subtle text-left active:scale-[0.99] transition-transform cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sub-title-2 font-semibold text-t-primary truncate">
                  {g.customer?.name || 'Customer'}
                </p>
                <p className="text-caption text-t-tertiary mt-0.5">
                  {g.paymentMethod || 'Cash'} • {fmtTime(g.date)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-sub-title-2 font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                  +PKR {fmt(g.totalAmount)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
