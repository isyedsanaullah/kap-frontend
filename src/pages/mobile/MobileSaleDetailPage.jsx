import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api/api';
import service from '../../api/service';
import { getCachedSale } from '../../db/localDB';
import { usePageHeader } from '../../context/headerContext';
import { CancelIcon, ConfirmIcon, IconActionButton } from './ActionIcons';
import GlassSheet from './GlassSheet';
import { pop } from './pop';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

function AccordionProductCard({ itemKey, expanded, onToggle, name, dimension, isCustom, salePrice, qty }) {
  const lineTotal = (Number(salePrice) || 0) * (Number(qty) || 0);
  return (
    <div className={`ksd-item bg-b-surface2 ${expanded ? 'is-open' : ''}`}>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          navigator.vibrate?.(5);
          onToggle(expanded ? null : itemKey);
        }}
        className="w-full min-h-[56px] flex items-center gap-3 text-left cursor-pointer"
      >
        <span
          className="kset-dev-icon size-10 shrink-0 rounded-[13px] grid place-items-center text-white"
          style={{ background: isCustom ? '#713478' : '#3649a8' }}
        >
          {isCustom ? (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
              <path
                d="M12 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
              <path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold text-t-primary truncate">{name}</span>
          {dimension ? (
            <span className="block text-[12px] font-semibold text-t-secondary truncate">{dimension}</span>
          ) : null}
        </span>

        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          fill="none"
          aria-hidden="true"
          className={`ksd-chev shrink-0 text-t-secondary ${expanded ? 'is-open' : ''}`}
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {expanded ? (
        <div className="ksd-expand mt-3 pt-3 border-t border-s-subtle grid grid-cols-3 gap-2">
          <div className="kprof-device-tile bg-b-surface1 rounded-[12px] px-2.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Price</span>
            <span className="block mt-0.5 text-[13px] font-extrabold text-t-primary tabular-nums truncate">
              PKR {fmt(salePrice)}
            </span>
          </div>
          <div className="kprof-device-tile bg-b-surface1 rounded-[12px] px-2.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Qty</span>
            <span className="block mt-0.5 text-[13px] font-extrabold text-t-primary tabular-nums">{qty}</span>
          </div>
          <div className="kprof-device-tile bg-b-surface1 rounded-[12px] px-2.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Total</span>
            <span className="block mt-0.5 text-[13px] font-extrabold text-t-primary tabular-nums truncate">
              PKR {fmt(lineTotal)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Dedicated Phone Sale View Page (`/sales/:id` on `< 768px`).
 * Desktop continues rendering `SaleDetail.jsx` unchanged.
 */
export default function MobileSaleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedKey, setExpandedKey] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (!navigator.onLine) {
          const cached = await getCachedSale(id);
          if (active) {
            if (cached) setSale(cached);
            else setError('Sale unavailable offline');
          }
          return;
        }
        const data = await service.getSaleById(id);
        if (active) setSale(data);
      } catch (err) {
        const cached = await getCachedSale(id).catch(() => null);
        if (active) {
          if (cached) setSale(cached);
          else setError(err?.response?.data?.message || 'Sale unavailable');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownloadInvoice = useCallback(async () => {
    if (downloading) return;
    navigator.vibrate?.(6);
    setDownloading(true);
    try {
      const response = await api.get(`/invoices/sale/${id}`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${id.slice(-6)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      pop.downloaded('Invoice downloaded');
    } catch {
      pop.error('Download failed');
    } finally {
      setDownloading(false);
    }
  }, [id, downloading]);

  const handleDelete = async () => {
    if (deleting) return;
    navigator.vibrate?.(8);
    setDeleting(true);
    try {
      await service.deleteSale(id);
      pop.deleted('Sale deleted');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      navigate('/sales', { replace: true });
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Delete failed');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const invoiceNo = sale?._id ? `INV-${sale._id.toString().slice(-6).toUpperCase()}` : '';

  const headerActions = useMemo(() => {
    if (!sale) return null;
    return (
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleDownloadInvoice}
          disabled={downloading}
          aria-label="Download invoice"
          title="Download Invoice"
          className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2 text-t-primary cursor-pointer disabled:opacity-55"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <g className={downloading ? 'kdraft-dl-arrow' : ''}>
              <path d="M12 4v11m0 0-4-4m4 4 4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            navigate(`/sales/${id}/edit`);
          }}
          aria-label="Edit sale"
          title="Edit Sale"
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
  }, [sale, handleDownloadInvoice, downloading, navigate, id]);

  usePageHeader({
    title: invoiceNo || 'Sale',
    backTo: () => (window.history.length > 1 ? navigate(-1) : navigate('/sales')),
    extraActions: headerActions,
  });

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-[20px] bg-b-surface2/75 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="kdraft-empty rounded-[24px] bg-b-surface2 py-12 px-4 text-center">
        <p className="text-[16px] font-extrabold text-t-primary">{error || 'Sale unavailable'}</p>
      </div>
    );
  }

  const totalAmount = Number(sale.totalAmount || 0);
  const paidAmount = Number(sale.paidAmount || 0);
  const dueAmount = Math.max(totalAmount - paidAmount, 0);
  const isPaid = dueAmount === 0;
  const isPartial = !isPaid && paidAmount > 0;
  const payColor = isPaid ? '#0f6b4f' : isPartial ? '#a9581a' : '#dc2626';

  const myProducts = sale.myProducts || [];
  const customProducts = sale.customProducts || [];

  const metaTiles = [
    { label: 'Method', value: sale.paymentMethod || 'Cash' },
    { label: 'Sold By', value: sale.createdBy?.name || '—' },
    { label: 'Sale Date', value: fmtDate(sale.createdAt) },
    ...(!isPaid && sale.lastDueDate ? [{ label: 'Due Date', value: fmtDate(sale.lastDueDate) }] : []),
  ];

  const customerId = sale.customer?._id;
  const customerCompany = sale.customer?.companyName;

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Customer 3D Card (Name + Company only; navigates to customer) */}
      <button
        type="button"
        disabled={!customerId}
        onClick={() => {
          if (!customerId) return;
          navigator.vibrate?.(6);
          navigate(`/customers/${customerId}`);
        }}
        className="ksd-cust w-full bg-b-surface2 flex items-center gap-3.5 text-left cursor-pointer disabled:cursor-default"
      >
        <span
          className="kset-dev-icon size-12 shrink-0 rounded-[15px] grid place-items-center text-white"
          style={{ background: '#3649a8' }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
            <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="2.1" />
            <path d="M5 19.5c1.3-3 3.9-4.5 7-4.5s5.7 1.5 7 4.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-extrabold text-t-primary truncate">
            {sale.customer?.name || sale.walkInCustomerName || 'Walk-in Customer'}
          </span>
          {customerCompany ? (
            <span className="block text-[13px] font-semibold text-t-secondary truncate">{customerCompany}</span>
          ) : !customerId ? (
            <span className="block text-[13px] font-semibold text-t-secondary truncate">Direct / Counter Sale</span>
          ) : null}
        </span>
        {customerId ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" className="shrink-0 text-t-secondary">
            <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </button>

      {/* 2. Inventory + Custom Product Accordion Cards (only 1 expanded at a time) */}
      {(myProducts.length > 0 || customProducts.length > 0) && (
        <div className="space-y-2.5" aria-label="Sale items">
          {myProducts.map((item, idx) => {
            const key = `my-${item._id || idx}`;
            return (
              <AccordionProductCard
                key={key}
                itemKey={key}
                expanded={expandedKey === key}
                onToggle={setExpandedKey}
                name={item.product?.name || 'Product'}
                dimension={item.product?.dimensions}
                isCustom={false}
                salePrice={item.salePrice}
                qty={item.quantitySold}
              />
            );
          })}
          {customProducts.map((item, idx) => {
            const key = `custom-${item._id || idx}`;
            return (
              <AccordionProductCard
                key={key}
                itemKey={key}
                expanded={expandedKey === key}
                onToggle={setExpandedKey}
                name={item.name}
                dimension={item.dimension}
                isCustom
                salePrice={item.salePrice}
                qty={item.quantitySold}
              />
            );
          })}
        </div>
      )}

      {/* 3. Payment Detail 3D Card (Green=Paid, Amber=Partial, Red=Unpaid) */}
      <section className="ksd-pay" style={{ '--c': payColor }} aria-label="Payment detail">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {isPaid ? 'Paid' : isPartial ? 'Partial' : 'Unpaid'}
          </span>

          <span className="size-10 rounded-[13px] bg-white/20 grid place-items-center text-white">
            {isPaid ? (
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
                <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="2.1" />
              </svg>
            )}
          </span>
        </div>

        <div className="relative z-10 mt-3">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-white/80">Total Amount</span>
          <p className="mt-0.5 text-[30px] font-extrabold text-white leading-tight tabular-nums">
            PKR {fmt(totalAmount)}
          </p>
        </div>

        {Number(sale.discountAmount || 0) > 0 ? (
          <div className="relative z-10 mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-[14px] bg-white/18 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">Subtotal</span>
              <span className="block mt-0.5 text-[14px] font-extrabold text-white tabular-nums">
                PKR {fmt(sale.subtotalAmount || totalAmount + Number(sale.discountAmount || 0))}
              </span>
            </div>
            <div className="rounded-[14px] bg-white/18 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
                Discount{sale.discountType === 'percent' && sale.discountValue ? ` (${sale.discountValue}%)` : ''}
              </span>
              <span className="block mt-0.5 text-[14px] font-extrabold text-white tabular-nums">
                − PKR {fmt(sale.discountAmount)}
              </span>
            </div>
          </div>
        ) : null}

        {!isPaid ? (
          <div className={`relative z-10 mt-3.5 grid gap-2.5 ${isPartial ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {isPartial ? (
              <div className="rounded-[14px] bg-white/18 px-3 py-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">Paid</span>
                <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums">
                  PKR {fmt(paidAmount)}
                </span>
              </div>
            ) : null}
            <div className="rounded-[14px] bg-white/18 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
                Due Remaining
              </span>
              <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums">
                PKR {fmt(dueAmount)}
              </span>
            </div>
          </div>
        ) : null}
      </section>

      {/* 4. Sale Detail Card (Method, Sold By, Sale Date, Due Date if unpaid/partial) */}
      <section className="ksd-meta bg-b-surface2 rounded-[20px] p-3.5 grid grid-cols-2 gap-2.5" aria-label="Sale detail">
        {metaTiles.map((t) => (
          <div key={t.label} className="kprof-device-tile bg-b-surface1 rounded-[14px] px-3 py-2 min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">{t.label}</span>
            <span className="block mt-0.5 text-[13px] font-bold text-t-primary truncate tabular-nums">{t.value}</span>
          </div>
        ))}
      </section>

      {/* 5. Bottom Delete Sale 3D Button */}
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
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-[15px] font-extrabold tracking-tight">Delete Sale</span>
      </button>

      {confirmDelete ? (
        <GlassSheet
          title="Delete Sale"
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
            <p className="text-[17px] font-extrabold text-t-primary">{invoiceNo}</p>
            <p className="text-[14px] font-semibold text-t-secondary">
              Delete this sale and restore product stock?
            </p>
          </div>
        </GlassSheet>
      ) : null}
    </div>
  );
}
