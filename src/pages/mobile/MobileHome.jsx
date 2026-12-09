import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight01Icon,
  CloudUploadIcon,
  Invoice01Icon,
  RefreshIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import { getCachedSales } from '../../db/localDB';
import { HugeIcon, IconBadge } from '../../components/icons/HugeIcon';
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
 * Pure CSS 3D artwork layers for Phone Home cards (zero icons/SVGs/text inside).
 */
function CardArtwork({ kind }) {
  if (kind === 'payment') {
    return (
      <div className="kap-art-bills" aria-hidden="true">
        <span className="bill bill-1" />
        <span className="bill bill-2" />
        <span className="bill bill-3" />
      </div>
    );
  }
  if (kind === 'stock') {
    return (
      <div className="kap-art-boxes" aria-hidden="true">
        <div className="iso-cube cube-base-l">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
        <div className="iso-cube cube-base-r">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
        <div className="iso-cube cube-top">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
      </div>
    );
  }
  if (kind === 'customer') {
    return (
      <div className="kap-art-profiles" aria-hidden="true">
        <span className="prof-layer prof-1" />
        <span className="prof-layer prof-2" />
        <span className="prof-layer prof-3">
          <span className="prof-avatar" />
          <span className="prof-lines">
            <span />
            <span />
          </span>
        </span>
      </div>
    );
  }
  if (kind === 'product') {
    return (
      <div className="kap-art-parcel" aria-hidden="true">
        <span className="parcel-shadow" />
        <div className="parcel-body">
          <span className="parcel-lid" />
          <span className="parcel-left" />
          <span className="parcel-right" />
        </div>
      </div>
    );
  }
  return (
    <div className="kap-art-export" aria-hidden="true">
      <span className="sheet sheet-1" />
      <span className="sheet sheet-2" />
      <span className="sheet sheet-3">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

/**
 * Action-First Phone Home (< 768px)
 * - Row 1: Horizontal 3D swipe carousel (Receive Payment, Add Stock, Add Customer, Add Product)
 * - Row 2: Full-width shorter 3D Export card (admin only)
 * - Box-free Recent Activity with equal-width sliding-underline Sales / Payments tabs
 */
export default function MobileHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, pendingCount, failedCount } = useOffline();
  const { openReceivePayment, openAddStock, openAddCustomer, openExport } = useMobileActions();

  const isAdmin = user?.role === 'admin';
  const totalDraftIssues = pendingCount + failedCount;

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

  const carouselCards = [
    {
      id: 'receive-payment',
      title: 'Receive Payment',
      themeCls: 'kap-3d-payment',
      artwork: 'payment',
      onClick: () => openReceivePayment(),
    },
    {
      id: 'add-stock',
      title: 'Add Stock',
      themeCls: 'kap-3d-stock',
      artwork: 'stock',
      onClick: () => openAddStock(),
    },
    {
      id: 'add-customer',
      title: 'Add Customer',
      themeCls: 'kap-3d-customer',
      artwork: 'customer',
      onClick: () => openAddCustomer(),
    },
    {
      id: 'add-product',
      title: 'Add Product',
      themeCls: 'kap-3d-product',
      artwork: 'product',
      onClick: () => navigate('/products/new'),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Offline / Pending Drafts Strip */}
      {(!isOnline || totalDraftIssues > 0) && (
        <button
          type="button"
          onClick={() => navigate('/drafts')}
          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-3xl bg-b-surface2 border border-[#F97316]/35 shadow-widget text-left active:scale-[0.99] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <IconBadge
              icon={CloudUploadIcon}
              size={18}
              className="bg-[#F97316]/12 text-[#B45309] dark:text-[#FB923C]"
            />
            <div className="min-w-0">
              <p className="text-sub-title-2 font-bold text-t-primary truncate">
                {!isOnline ? 'Working Offline' : 'Offline Drafts Ready'}
              </p>
              <p className="text-caption text-t-secondary truncate">
                {totalDraftIssues > 0
                  ? `${pendingCount} pending${failedCount > 0 ? `, ${failedCount} failed` : ''} — tap to review & sync`
                  : 'Sales, payments, stock & customers queue safely offline'}
              </p>
            </div>
          </div>
          <HugeIcon icon={ArrowRight01Icon} size={18} tone="muted" />
        </button>
      )}

      {/* Row 1 & Row 2: 3D Home Action Cards */}
      <section aria-label="Quick actions" className="space-y-2">
        <div
          role="region"
          aria-label="Action cards carousel"
          className="-mx-3 px-3 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-3 scroll-pr-3 pt-0.5 pb-4"
        >
          {carouselCards.map((card, index) => {
            const isLast = index === carouselCards.length - 1;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
                  card.onClick();
                }}
                className={`kap-3d-card ${card.themeCls} relative w-[78vw] h-[160px] shrink-0 snap-always ${
                  isLast ? 'snap-end' : 'snap-start'
                } flex items-end p-5 text-left cursor-pointer`}
              >
                <div className="pointer-events-none absolute top-3.5 right-3.5">
                  <CardArtwork kind={card.artwork} />
                </div>
                <span className="relative z-10 text-[22px] font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
                  {card.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Full-width shorter 3D Export card (admin only) */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
              openExport();
            }}
            className="kap-3d-card kap-3d-export w-full h-[84px] flex items-end px-5 py-4 text-left cursor-pointer"
          >
            <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-4">
              <CardArtwork kind="export" />
            </div>
            <span className="relative z-10 text-[20px] font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
              Export
            </span>
          </button>
        )}
      </section>

      {/* Recent Activity (Direct on page background, no outer box/card) */}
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
                    onClick={() => navigate(`/sales/${s._id}`)}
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
                onClick={() => navigate(`/payment-history/${g.batchId || g.id}`)}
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
    </div>
  );
}
