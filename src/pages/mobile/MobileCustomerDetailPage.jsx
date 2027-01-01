import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import service from '../../api/service';
import { cacheCustomer, getCachedCustomer, getCachedSales } from '../../db/localDB';
import { usePageHeader } from '../../context/headerContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import CustomerReportModal from '../../components/CustomerReportModal';
import { CancelIcon, ConfirmIcon, IconActionButton } from './ActionIcons';
import GlassSheet from './GlassSheet';
import { MobileListChips } from './MobileListPrimitives';
import MobilePagination from './MobilePagination';
import { formatAlertDateTime } from './notificationFormat';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
const getInitial = (n) => (n ? n.charAt(0).toUpperCase() : '?');
const PAGE_SIZE = 10;

function MobileEditCustomerSheet({ customer, onSaved, onClose }) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    companyName: customer?.companyName || '',
    address: customer?.address || '',
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  const setKey = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    if (k === 'name') setErr('');
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setErr('Customer name required.');
      scrollFieldIntoView(nameRef.current);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        companyName: form.companyName.trim(),
        address: form.address.trim(),
      };
      const updated = await service.updateCustomer(customer._id, payload);
      await cacheCustomer(updated || { ...customer, ...payload }).catch(() => {});
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      pop.added('Customer updated');
      onSaved?.();
      onClose?.();
    } catch (e) {
      pop.error(e?.response?.data?.message || 'Failed to update customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassSheet
      title="Edit Customer"
      manageHistory={false}
      onClose={saving ? undefined : onClose}
      footer={
        <IconActionButton
          label="Save customer"
          variant="primary"
          icon={<ConfirmIcon />}
          loading={saving}
          onClick={handleSave}
          className="flex-1"
        />
      }
    >
      <div className="space-y-3.5">
        <div ref={nameRef} className={`kf-field bg-b-surface2 ${err ? 'kf-err' : ''}`}>
          <label htmlFor="mcd-name" className="block text-caption text-t-secondary">
            Customer name
          </label>
          <input
            id="mcd-name"
            type="text"
            value={form.name}
            onFocus={() => scrollFieldIntoView(nameRef.current)}
            onChange={setKey('name')}
            placeholder="Full name"
            className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err ? (
          <p role="alert" className="-mt-1.5 px-1 text-[12px] font-bold text-[#dc2626]">
            {err}
          </p>
        ) : null}

        <div className="kf-field bg-b-surface2">
          <label htmlFor="mcd-phone" className="block text-caption text-t-secondary">
            Phone
          </label>
          <input
            id="mcd-phone"
            type="tel"
            value={form.phone}
            onChange={setKey('phone')}
            placeholder="0300..."
            className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>

        <div className="kf-field bg-b-surface2">
          <label htmlFor="mcd-company" className="block text-caption text-t-secondary">
            Company name
          </label>
          <input
            id="mcd-company"
            type="text"
            value={form.companyName}
            onChange={setKey('companyName')}
            placeholder="Business / shop name"
            className="mt-1 w-full bg-transparent text-[15px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>

        <div className="kf-field bg-b-surface2">
          <label htmlFor="mcd-address" className="block text-caption text-t-secondary">
            Address
          </label>
          <input
            id="mcd-address"
            type="text"
            value={form.address}
            onChange={setKey('address')}
            placeholder="Market / city address"
            className="mt-1 w-full bg-transparent text-[15px] font-semibold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
      </div>
    </GlassSheet>
  );
}

/**
 * Dedicated Phone Customer Detail Page (`/customers/:id` on `< 768px`).
 * Desktop continues rendering `CustomerDetail.jsx` unchanged.
 */
export default function MobileCustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openReceivePayment } = useMobileActions();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showEdit, setShowEdit] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
    const buildOfflineCustomer = async () => {
      const [cust, allSales] = await Promise.all([
        getCachedCustomer(id),
        getCachedSales(),
      ]);
      if (!cust) return null;
      const custSales = (allSales || [])
        .filter((s) => (s.customer?._id || s.customer) === id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((s) => ({
          ...s,
          dueAmount: Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0)),
        }));
      const totalSales = custSales.reduce((acc, s) => acc + (Number(s.totalAmount) || 0), 0);
      const totalPaid = custSales.reduce((acc, s) => acc + (Number(s.paidAmount) || 0), 0);
      const totalDue = Math.max(0, totalSales - totalPaid);
      return {
        ...cust,
        sales: custSales,
        totalSales,
        totalPaid,
        totalDue,
        saleCount: custSales.length,
      };
    };

    if (!silent) setLoading(true);
    setError('');
    try {
      if (!navigator.onLine) {
        const offlineData = await buildOfflineCustomer();
        if (offlineData) setCustomer(offlineData);
        else setError('Customer unavailable offline');
        return;
      }
      const data = await service.getCustomerById(id);
      setCustomer(data);
    } catch (err) {
      const offlineData = await buildOfflineCustomer().catch(() => null);
      if (offlineData) setCustomer(offlineData);
      else setError(err?.response?.data?.message || 'Customer unavailable');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load(false);
    const onRefresh = () => load(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [load]);

  // Consume ?edit=1 once and strip it so back button won't re-open the sheet
  useEffect(() => {
    if (searchParams.get('edit') !== '1' || !customer) return;
    const t = setTimeout(() => {
      setShowEdit(true);
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }, 0);
    return () => clearTimeout(t);
  }, [searchParams, setSearchParams, customer]);

  const handleDelete = async () => {
    if (deleting) return;
    navigator.vibrate?.(8);
    setDeleting(true);
    try {
      await service.deleteCustomer(id);
      pop.deleted('Customer deleted');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      navigate('/customers', { replace: true });
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Delete failed');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const headerActions = useMemo(() => {
    if (!customer) return null;
    return (
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            setShowReport(true);
          }}
          aria-label="Export PDF report"
          title="Export PDF"
          className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2 text-t-primary cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M12 4v11m0 0-4-4m4 4 4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            setShowEdit(true);
          }}
          aria-label="Edit customer"
          title="Edit Customer"
          className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2 text-t-primary cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path
              d="M4 20h4l10.5-10.5a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4 16v4Z"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    );
  }, [customer]);

  usePageHeader({
    title: customer?.name || 'Customer',
    backTo: () => (window.history.length > 1 ? navigate(-1) : navigate('/customers')),
    extraActions: headerActions,
  });

  const sales = useMemo(() => customer?.sales || [], [customer]);

  const counts = useMemo(() => {
    let due = 0;
    let paid = 0;
    for (const s of sales) {
      const d = Number(s.dueAmount ?? Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0)));
      if (d > 0) due += 1;
      else paid += 1;
    }
    return { all: sales.length, due, paid };
  }, [sales]);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const d = Number(s.dueAmount ?? Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0)));
      if (filter === 'due' && d <= 0) return false;
      if (filter === 'paid' && d > 0) return false;
      return true;
    });
  }, [sales, filter]);

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-[20px] bg-b-surface2/75 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="kdraft-empty rounded-[24px] bg-b-surface2 py-12 px-4 text-center">
        <p className="text-[16px] font-extrabold text-t-primary">{error || 'Customer unavailable'}</p>
      </div>
    );
  }

  const totalSales = Number(customer.totalSales) || 0;
  const totalPaid = Number(customer.totalPaid) || 0;
  const totalDue = Number(customer.totalDue ?? customer.dueRemainings ?? 0);
  const hasDue = totalDue > 0;
  const heroColor = hasDue ? '#dc2626' : '#0f6b4f';

  const infoTiles = [
    { label: 'Phone', value: customer.phone || '—' },
    { label: 'Company', value: customer.companyName || '—' },
    { label: 'Invoices', value: fmt(customer.saleCount ?? sales.length) },
    { label: 'Since', value: fmtDate(customer.createdAt) },
  ];

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedSales = filteredSales.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Customer Identity Glass Card */}
      <div className="ksd-cust bg-b-surface2 flex items-center gap-3.5">
        <span
          className="kset-dev-icon size-12 shrink-0 rounded-[15px] grid place-items-center text-white text-[20px] font-extrabold"
          style={{ background: '#3649a8' }}
        >
          {getInitial(customer.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-extrabold text-t-primary truncate">{customer.name}</p>
          <p className="text-[13px] font-semibold text-t-secondary truncate">
            {customer.companyName || customer.phone || 'Registered Customer'}
          </p>
        </div>
        {customer.phone ? (
          <a
            href={`tel:${customer.phone}`}
            aria-label={`Call ${customer.name}`}
            className="size-11 shrink-0 rounded-[14px] grid place-items-center text-white"
            style={{ background: '#0f6b4f' }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
              <path
                d="M5 4h4l1.8 4.5-2.3 1.7a13 13 0 0 0 5.3 5.3l1.7-2.3L20 15v4a2 2 0 0 1-2 2C10.3 21 3 13.7 3 6a2 2 0 0 1 2-2Z"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        ) : null}
      </div>

      {/* 2. Receivables 3D Hero Card */}
      <section className="ksd-pay" style={{ '--c': heroColor }} aria-label="Account balance">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {hasDue ? 'Outstanding Due' : 'All Clear'}
          </span>

          <span className="size-10 rounded-[13px] bg-white/20 grid place-items-center text-white">
            {hasDue ? (
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
                <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="2.1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                <path
                  d="M5 12.5l4.5 4.5L19 7"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </div>

        <div className="relative z-10 mt-3">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-white/80">
            Total Due
          </span>
          <p className="mt-0.5 text-[30px] font-extrabold text-white leading-tight tabular-nums">
            PKR {fmt(totalDue)}
          </p>
          {hasDue ? (
            <p className="mt-1 text-[12px] font-semibold text-white/85">
              Pending across {counts.due} invoice{counts.due === 1 ? '' : 's'}
            </p>
          ) : null}
        </div>

        <div className="relative z-10 mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-[14px] bg-white/18 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
              Total Sales
            </span>
            <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums truncate">
              PKR {fmt(totalSales)}
            </span>
          </div>
          <div className="rounded-[14px] bg-white/18 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
              Total Paid
            </span>
            <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums truncate">
              PKR {fmt(totalPaid)}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Receive Payment Button (when balance due) */}
      {hasDue ? (
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            openReceivePayment(customer);
          }}
          style={{ '--c': '#0f6b4f', '--i': 0 }}
          className="kset-tile !min-h-[54px] !py-3 w-full flex items-center justify-center gap-2.5 text-white cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
            <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
            <path d="M12 9v6m0 0-2.5-2.5M12 15l2.5-2.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[15px] font-extrabold">Receive Payment</span>
        </button>
      ) : null}

      {/* 4. Contact & Account Details Grid */}
      <section
        className="ksd-meta bg-b-surface2 rounded-[20px] p-3.5 grid grid-cols-2 gap-2.5"
        aria-label="Customer details"
      >
        {infoTiles.map((t) => (
          <div key={t.label} className="kprof-device-tile bg-b-surface1 rounded-[14px] px-3 py-2 min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">
              {t.label}
            </span>
            <span className="block mt-0.5 text-[13.5px] font-bold text-t-primary truncate tabular-nums">
              {t.value}
            </span>
          </div>
        ))}
        {customer.address ? (
          <div className="col-span-2 kprof-device-tile bg-b-surface1 rounded-[14px] px-3 py-2.5 min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">
              Address
            </span>
            <p className="mt-0.5 text-[13px] font-semibold text-t-primary break-words leading-snug">
              {customer.address}
            </p>
          </div>
        ) : null}
      </section>

      {/* 5. Sales History Section */}
      <section className="space-y-2.5" aria-label="Sales history">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-caption font-bold uppercase tracking-wider text-t-secondary">
            Sales History ({sales.length})
          </h2>
        </div>

        {sales.length > 0 && (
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
            ]}
          />
        )}

        {pagedSales.length === 0 ? (
          <div className="kset-dev bg-b-surface2 py-6 text-center">
            <p className="text-[13.5px] font-semibold text-t-secondary">No invoices found.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {pagedSales.map((sale) => {
              const total = Number(sale.totalAmount) || 0;
              const paid = Number(sale.paidAmount) || 0;
              const due = Number(sale.dueAmount ?? Math.max(0, total - paid));
              const tag =
                due <= 0
                  ? { text: 'Paid', cls: 'mlist-tag--ok' }
                  : paid > 0
                    ? { text: `Due ${fmt(due)}`, cls: 'mlist-tag--warn' }
                    : { text: 'Unpaid', cls: 'mlist-tag--due' };
              const inv = sale.invoiceNumber || `INV-${sale._id?.slice(-6).toUpperCase()}`;

              return (
                <button
                  key={sale._id}
                  type="button"
                  onClick={() => navigate(`/sales/${sale._id}`)}
                  className="mlist-card is-tap"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-bold text-t-primary truncate">{inv}</p>
                    <p className="text-[12px] text-t-secondary mt-0.5 truncate">
                      {sale.paymentMethod || 'Cash'} · Paid PKR {fmt(paid)}
                    </p>
                    <p className="text-[11px] font-medium text-t-tertiary mt-1 tabular-nums">
                      {formatAlertDateTime(sale.createdAt)}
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

        {filteredSales.length > PAGE_SIZE && (
          <MobilePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredSales.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* 6. Bottom Delete Customer Button */}
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(8);
          setConfirmDelete(true);
        }}
        disabled={deleting}
        className="kprof-signout min-h-[52px] w-full flex items-center justify-center gap-2.5 px-4 text-white cursor-pointer disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path
            d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[15px] font-extrabold tracking-tight">Delete Customer</span>
      </button>

      {showEdit ? (
        <MobileEditCustomerSheet
          customer={customer}
          onSaved={() => load(true)}
          onClose={() => setShowEdit(false)}
        />
      ) : null}

      {confirmDelete ? (
        <GlassSheet
          title="Delete Customer"
          manageHistory={false}
          onClose={deleting ? undefined : () => setConfirmDelete(false)}
          footer={
            <>
              <IconActionButton
                label="Cancel delete"
                variant="neutral"
                icon={<CancelIcon />}
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              />
              <IconActionButton
                label="Confirm delete"
                variant="danger"
                icon={<ConfirmIcon />}
                loading={deleting}
                onClick={handleDelete}
                className="flex-1"
              />
            </>
          }
        >
          <div className="kf-field bg-b-surface2 space-y-1">
            <p className="text-[17px] font-extrabold text-t-primary">{customer.name}</p>
            <p className="text-[14px] font-semibold text-t-secondary">
              Are you sure you want to delete this customer? This action cannot be undone.
            </p>
          </div>
        </GlassSheet>
      ) : null}

      {showReport && <CustomerReportModal customer={customer} onClose={() => setShowReport(false)} />}
    </div>
  );
}
