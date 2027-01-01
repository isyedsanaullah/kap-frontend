import { useCallback, useEffect, useState } from 'react';
import { Invoice01Icon, RefreshIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { getCachedPayments, getCachedSales } from '../../db/localDB';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { EmptyState } from '../../components/shared/EmptyState';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtTime = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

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
    map.get(key).totalAmount += Number(p.appliedAmount) || 0;
  });
  return Array.from(map.values())
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
}
const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="kact-chev">
      <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
/**
 * Recent Activity for Phone Home (< 768px).
 * Pairs with MobileActionCards: same surface, hairlines, type scale and palette.
 * Paired CSS: Section 8 in client/src/index.css (.kact-*).
 */
export default function MobileRecentActivity({ isOnline = true, isAdmin = true, onNavigate }) {
  const [activityTab, setActivityTab] = useState('sales');
  const [recentSales, setRecentSales] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const loadRecent = useCallback(async () => {
    setLoadingActivity(true);
    try {
      if (!navigator.onLine) {
        const [cachedSales, cachedPayments] = await Promise.all([
          getCachedSales(),
          isAdmin ? getCachedPayments() : Promise.resolve([]),
        ]);
        setRecentSales([...(cachedSales || [])].sort(byNewest).slice(0, 5));
        setRecentPayments(isAdmin ? groupPaymentBatches(cachedPayments || []) : []);
        return;
      }

      const [salesRes, paymentsRes] = await Promise.allSettled([
        service.getSales({ limit: 5 }),
        isAdmin ? service.getAllPayments({ page: 1, limit: 30 }) : Promise.resolve(null),
      ]);

      if (salesRes.status === 'fulfilled') {
        const raw = salesRes.value;
        const list = Array.isArray(raw?.sales) ? raw.sales : Array.isArray(raw) ? raw : [];
        setRecentSales([...list].sort(byNewest).slice(0, 5));
      } else {
        const cachedSales = await getCachedSales();
        setRecentSales([...(cachedSales || [])].sort(byNewest).slice(0, 5));
      }

      if (isAdmin) {
        if (paymentsRes.status === 'fulfilled' && paymentsRes.value) {
          const rawP = paymentsRes.value;
          const pList = Array.isArray(rawP?.payments) ? rawP.payments : Array.isArray(rawP) ? rawP : [];
          setRecentPayments(groupPaymentBatches(pList));
        } else {
          const cachedPayments = await getCachedPayments().catch(() => []);
          setRecentPayments(groupPaymentBatches(cachedPayments || []));
        }
      } else {
        setRecentPayments([]);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingActivity(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadRecent();
    const onRefresh = () => loadRecent();
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadRecent]);

  const isSales = activityTab === 'sales';
  const viewAllPath = isSales ? '/sales' : '/payment-history';
  const showFooter =
    !loadingActivity &&
    (isSales ? recentSales.length > 0 : isAdmin && recentPayments.length > 0);

  return (
    <section aria-label="Recent activity" className="kact-root">
      <div className="kact-header">
        <h2 className="kact-heading">Recent Activity</h2>
        <button
          type="button"
          onClick={loadRecent}
          disabled={loadingActivity}
          aria-label="Refresh recent activity"
          className="kact-refresh"
        >
          <HugeIcon icon={RefreshIcon} size={15} className={loadingActivity ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="kact-tabs" role="tablist" aria-label="Activity type">
        <span aria-hidden="true" className="kact-thumb" data-pos={activityTab} />
        {['sales', 'payments'].map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activityTab === tab}
            onClick={() => setActivityTab(tab)}
            className="kact-tab"
          >
            {tab === 'sales' ? 'Sales' : 'Payments'}
          </button>
        ))}
      </div>

      <div className="kact-panel" role="tabpanel" key={activityTab}>
        {loadingActivity ? (
          <div className="kact-skel" aria-busy="true">
            {[1, 2, 3].map((k) => (
              <div key={k} className="kact-skel-row">
                <span className="kact-skel-chip" />
                <span className="kact-skel-lines">
                  <i />
                  <i />
                </span>
                <span className="kact-skel-amt" />
              </div>
            ))}
          </div>
        ) : isSales ? (
          recentSales.length === 0 ? (
            <div className="kact-empty">
              <EmptyState
                icon={Invoice01Icon}
                title="No recent sales"
                description="Tap + Sale on the bottom bar to create your first invoice."
              />
            </div>
          ) : (
            recentSales.map((s, i) => {
              const total = Number(s.totalAmount) || 0;
              const paid = Number(s.paidAmount) || 0;
              const due = Math.max(total - paid, 0);
              const state = due <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
              const pill = state === 'paid' ? 'Paid' : state === 'partial' ? `Due PKR ${fmt(due)}` : 'Unpaid';

              return (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => onNavigate?.(`/sales/${s._id}`)}
                  style={{ '--i': i }}
                  data-state={state}
                  className="kact-row"
                >
                  <span className="kact-chip" aria-hidden="true">
                    <HugeIcon icon={Invoice01Icon} size={18} />
                  </span>
                  <span className="kact-main">
                    <span className="kact-name">{s.customer?.name || s.walkInCustomerName || 'Walk-in Customer'}</span>
                    <span className="kact-meta">
                      <span className="kact-inv">{s.invoiceNumber || s._id?.slice(-6).toUpperCase()}</span>
                      <i aria-hidden="true" />
                      {fmtTime(s.createdAt)}
                    </span>
                  </span>
                  <span className="kact-amt">
                    <span className="kact-total">PKR {fmt(total)}</span>
                    <span className="kact-pill">{pill}</span>
                  </span>
                </button>
              );
            })
          )
        ) : recentPayments.length === 0 ? (
          <div className="kact-empty">
            <EmptyState
              icon={Wallet01Icon}
              title={!isOnline ? 'Payments unavailable offline' : 'No recent payments'}
              description={
                !isOnline
                  ? 'Payments recorded while offline stay in Offline Drafts until you reconnect.'
                  : 'Tap Receive Payment above to record a customer payment.'
              }
            />
          </div>
        ) : (
          recentPayments.map((g, i) => (
            <button
              key={g.batchId}
              type="button"
              onClick={() => onNavigate?.(`/payment-history/${g.batchId || g.id}`)}
              style={{ '--i': i }}
              data-state="paid"
              className="kact-row"
            >
              <span className="kact-chip" aria-hidden="true">
                <HugeIcon icon={Wallet01Icon} size={18} />
              </span>
              <span className="kact-main">
                <span className="kact-name">{g.customer?.name || 'Customer'}</span>
                <span className="kact-meta">
                  {g.paymentMethod || 'Cash'}
                  <i aria-hidden="true" />
                  {fmtTime(g.date)}
                </span>
              </span>
              <span className="kact-amt">
                <span className="kact-total kact-in">+PKR {fmt(g.totalAmount)}</span>
              </span>
            </button>
          ))
        )}

        {showFooter && (
          <button type="button" className="kact-all" onClick={() => onNavigate?.(viewAllPath)}>
            View all {isSales ? 'sales' : 'payments'}
            <Chevron />
          </button>
        )}
      </div>
    </section>
  );
}
