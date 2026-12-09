import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Add01Icon,
  ArrowRight01Icon,
  CloudUploadIcon,
  Download04Icon,
  Invoice01Icon,
  Layers01Icon,
  MoneyReceive01Icon,
  PackageAddIcon,
  RefreshIcon,
  UserAdd01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import { getCachedSales } from '../../db/localDB';
import { HugeIcon, IconBadge } from '../../components/icons/HugeIcon';
import { Label } from '../../components/ui';
import SegmentedControl from '../../components/shared/SegmentedControl';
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
 * Action-First Phone Home (< 768px)
 * - Fast thumb-friendly tiles for daily shop operations (New Sale, Receive Payment, Add Stock, Add Customer, Add Product, Export)
 * - Offline drafts status banner when offline or pending/failed drafts exist
 * - Compact Recent 5 Sales & Payments list below (no heavy charts or stat strips)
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

  const actions = useMemo(() => {
    const list = [
      {
        id: 'new-sale',
        title: 'New Sale',
        subtitle: 'Create invoice',
        icon: Add01Icon,
        primary: true,
        spanFull: !isAdmin,
        onClick: () => navigate('/sales/new'),
      },
      {
        id: 'receive-payment',
        title: 'Receive Payment',
        subtitle: 'Collect due Rs',
        icon: MoneyReceive01Icon,
        iconCls: 'bg-[#289A48]/12 text-[#1E7B3A] dark:text-[#3DBE63]',
        onClick: () => openReceivePayment(),
      },
      {
        id: 'add-stock',
        title: 'Add Stock',
        subtitle: 'Restock item',
        icon: Layers01Icon,
        iconCls: 'bg-[#0369A1]/12 text-[#0369A1] dark:text-[#60A5FA]',
        onClick: () => openAddStock(),
      },
      {
        id: 'add-customer',
        title: 'Add Customer',
        subtitle: 'New account',
        icon: UserAdd01Icon,
        iconCls: 'bg-[var(--accent-soft)] text-[var(--accent-text)]',
        onClick: () => openAddCustomer(),
      },
      {
        id: 'add-product',
        title: 'Add Product',
        subtitle: 'New catalog SKU',
        icon: PackageAddIcon,
        iconCls: 'bg-[#F97316]/12 text-[#B45309] dark:text-[#FB923C]',
        onClick: () => navigate('/products/new'),
      },
    ];

    if (isAdmin) {
      list.push({
        id: 'export',
        title: 'Export',
        subtitle: 'PDF & Excel',
        icon: Download04Icon,
        iconCls: 'bg-[#0B4D94]/10 text-[#0B4D94] dark:text-[#60A5FA]',
        onClick: () => openExport(),
      });
    }

    return list;
  }, [isAdmin, navigate, openReceivePayment, openAddStock, openAddCustomer, openExport]);

  return (
    <div className="space-y-5">
      {/* Offline / Pending Drafts Strip */}
      {(!isOnline || totalDraftIssues > 0) && (
        <button
          type="button"
          onClick={() => navigate('/drafts')}
          className="w-full flex items-center justify-between gap-3 p-4 rounded-3xl bg-b-surface2 border border-[#F97316]/35 shadow-widget text-left active:scale-[0.99] transition-transform cursor-pointer"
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

      {/* Action Grid */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3">
        {actions.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
              item.onClick();
            }}
            className={`group flex flex-col justify-between gap-3 p-4 min-h-29 rounded-3xl border text-left transition-transform active:scale-[0.97] cursor-pointer ${
              item.spanFull ? 'col-span-2' : ''
            } ${
              item.primary
                ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] border-transparent shadow-dropdown'
                : 'bg-b-surface2 text-t-primary border-s-subtle shadow-widget hover:border-s-highlight'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              {item.primary ? (
                <span className="flex items-center justify-center size-10 rounded-2xl bg-white/15 text-white">
                  <HugeIcon icon={item.icon} size={20} tone="inherit" />
                </span>
              ) : (
                <span
                  className={`flex items-center justify-center size-10 rounded-2xl ${item.iconCls || ''}`}
                >
                  <HugeIcon icon={item.icon} size={20} tone="inherit" />
                </span>
              )}
              <HugeIcon
                icon={ArrowRight01Icon}
                size={16}
                tone={item.primary ? 'inherit' : 'muted'}
                className={item.primary ? 'opacity-80' : ''}
              />
            </div>

            <div>
              <p
                className={`text-sub-title-1 font-bold leading-tight ${
                  item.primary ? 'text-white' : 'text-t-primary'
                }`}
              >
                {item.title}
              </p>
              <p
                className={`text-caption mt-0.5 ${
                  item.primary ? 'text-white/80' : 'text-t-secondary'
                }`}
              >
                {item.subtitle}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* Recent Activity (Last 5 Sales & Payments) */}
      <section
        aria-label="Recent activity"
        className="rounded-4xl bg-b-surface2 border border-s-subtle shadow-widget p-4 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sub-title-1 font-bold text-t-primary">Recent Activity</h2>
          <button
            type="button"
            onClick={loadRecent}
            disabled={loadingActivity}
            aria-label="Refresh recent activity"
            className="flex items-center justify-center size-9 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary disabled:opacity-50 cursor-pointer"
          >
            <HugeIcon
              icon={RefreshIcon}
              size={15}
              className={loadingActivity ? 'animate-spin' : ''}
            />
          </button>
        </div>

        <SegmentedControl
          value={activityTab}
          onChange={setActivityTab}
          className="w-full"
          items={[
            { id: 'sales', label: `Sales (${recentSales.length})` },
            { id: 'payments', label: `Payments (${recentPayments.length})` },
          ]}
        />

        {loadingActivity ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-16 rounded-2xl bg-b-surface1 animate-pulse border border-s-subtle"
              />
            ))}
          </div>
        ) : activityTab === 'sales' ? (
          recentSales.length === 0 ? (
            <EmptyState
              icon={Invoice01Icon}
              title="No recent sales"
              description="Tap New Sale above to create your first invoice."
            />
          ) : (
            <div className="space-y-2">
              {recentSales.map((s) => {
                const total = Number(s.totalAmount) || 0;
                const paid = Number(s.paidAmount) || 0;
                const due = Math.max(total - paid, 0);
                return (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => navigate(`/sales/${s._id}`)}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle text-left active:scale-[0.99] transition-transform cursor-pointer"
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
                    <div className="text-right shrink-0 space-y-1">
                      <p className="font-mono text-sub-title-2 font-bold text-t-primary tabular-nums">
                        PKR {fmt(total)}
                      </p>
                      <div>
                        {due <= 0 ? (
                          <Label variant="green" className="!h-5 !text-[10px]">
                            Paid
                          </Label>
                        ) : paid > 0 ? (
                          <Label variant="yellow" className="!h-5 !text-[10px]">
                            Due {fmt(due)}
                          </Label>
                        ) : (
                          <Label variant="red" className="!h-5 !text-[10px]">
                            Unpaid
                          </Label>
                        )}
                      </div>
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
                : 'Tap Receive Payment above to record a customer payment.'
            }
          />
        ) : (
          <div className="space-y-2">
            {recentPayments.map((g) => (
              <button
                key={g.batchId}
                type="button"
                onClick={() => navigate(`/payment-history/${g.batchId || g.id}`)}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle text-left active:scale-[0.99] transition-transform cursor-pointer"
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
