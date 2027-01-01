import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import service from '../../api/service';
import { cacheProduct, getCachedProduct } from '../../db/localDB';
import { usePageHeader } from '../../context/headerContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import { CancelIcon, ConfirmIcon, IconActionButton } from './ActionIcons';
import GlassSheet from './GlassSheet';
import MobilePagination from './MobilePagination';
import { formatAlertDateTime } from './notificationFormat';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const LOG_PAGE_SIZE = 10;

const ACTION_LABELS = {
  STOCK_ADD: 'Stock Added',
  SALE_CREATE: 'Sale',
  SALE_DELETE: 'Sale Deleted',
  SALE_UPDATE_RESTORE: 'Sale Restored',
  SALE_UPDATE_DEDUCT: 'Sale Deducted',
};

function MobileEditProductSheet({ product, onSaved, onClose }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || '',
    dimensions: product?.dimensions || '',
    buyPrice: product?.buyPrice !== undefined ? String(product.buyPrice) : '',
    salePrice: product?.salePrice !== undefined ? String(product.salePrice) : '',
    description: product?.description || '',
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
      setErr('Product name required.');
      scrollFieldIntoView(nameRef.current);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        dimensions: form.dimensions.trim(),
        buyPrice: Number(form.buyPrice) || 0,
        salePrice: form.salePrice !== '' ? Number(form.salePrice) || 0 : undefined,
        description: form.description.trim(),
      };
      const updated = await service.updateProduct(product._id, payload);
      const next = updated?.product || updated || { ...product, ...payload };
      await cacheProduct(next).catch(() => {});
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      pop.added('Product updated');
      onSaved?.(next);
      onClose?.();
    } catch (e) {
      pop.error(e?.response?.data?.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassSheet
      title="Edit Product"
      manageHistory={false}
      onClose={saving ? undefined : onClose}
      footer={
        <IconActionButton
          label="Save product"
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
          <label htmlFor="mpd-name" className="block text-caption text-t-secondary">
            Product name
          </label>
          <input
            id="mpd-name"
            type="text"
            value={form.name}
            onFocus={() => scrollFieldIntoView(nameRef.current)}
            onChange={setKey('name')}
            placeholder="Product name"
            className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err ? (
          <p role="alert" className="-mt-1.5 px-1 text-[12px] font-bold text-[#dc2626]">
            {err}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="kf-field bg-b-surface2">
            <label htmlFor="mpd-cat" className="block text-caption text-t-secondary">
              Category
            </label>
            <input
              id="mpd-cat"
              type="text"
              value={form.category}
              onChange={setKey('category')}
              placeholder="e.g. Filters"
              className="mt-1 w-full bg-transparent text-[15px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>

          <div className="kf-field bg-b-surface2">
            <label htmlFor="mpd-dim" className="block text-caption text-t-secondary">
              Dimensions
            </label>
            <input
              id="mpd-dim"
              type="text"
              value={form.dimensions}
              onChange={setKey('dimensions')}
              placeholder="Size / SKU"
              className="mt-1 w-full bg-transparent text-[15px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="kf-field bg-b-surface2">
            <label htmlFor="mpd-buy" className="block text-caption text-t-secondary">
              Buy Price (PKR)
            </label>
            <input
              id="mpd-buy"
              type="number"
              inputMode="decimal"
              min="0"
              value={form.buyPrice}
              onChange={setKey('buyPrice')}
              placeholder="0"
              className="mt-1 w-full bg-transparent text-[16px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>

          <div className="kf-field bg-b-surface2">
            <label htmlFor="mpd-sale" className="block text-caption text-t-secondary">
              Sale Price (PKR)
            </label>
            <input
              id="mpd-sale"
              type="number"
              inputMode="decimal"
              min="0"
              value={form.salePrice}
              onChange={setKey('salePrice')}
              placeholder="Optional"
              className="mt-1 w-full bg-transparent text-[16px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>
        </div>

        <div className="kf-field bg-b-surface2">
          <label htmlFor="mpd-desc" className="block text-caption text-t-secondary">
            Description
          </label>
          <textarea
            id="mpd-desc"
            rows={2}
            value={form.description}
            onChange={setKey('description')}
            placeholder="Optional notes..."
            className="mt-1 w-full resize-none bg-transparent text-[14px] font-semibold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
      </div>
    </GlassSheet>
  );
}

/**
 * Dedicated Phone Product Detail Page (`/products/:id` on `< 768px`).
 * Desktop continues rendering `ProductDetail.jsx` unchanged.
 */
export default function MobileProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openAddStock } = useMobileActions();

  const [product, setProduct] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logPage, setLogPage] = useState(1);
  const [showEdit, setShowEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      if (!navigator.onLine) {
        const cached = await getCachedProduct(id);
        if (cached) setProduct(cached);
        else setError('Product unavailable offline');
        setLogs([]);
        return;
      }
      const [prod, stockLogs] = await Promise.all([
        service.getProductById(id),
        service.getStockLogs(id).catch(() => []),
      ]);
      setProduct(prod?.product || prod);
      const logList = Array.isArray(stockLogs?.logs)
        ? stockLogs.logs
        : Array.isArray(stockLogs)
          ? stockLogs
          : [];
      setLogs(logList);
    } catch (err) {
      const cached = await getCachedProduct(id).catch(() => null);
      if (cached) {
        setProduct(cached);
        setLogs([]);
      } else {
        setError(err?.response?.data?.message || 'Product unavailable');
      }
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

  const handleDelete = async () => {
    if (deleting) return;
    navigator.vibrate?.(8);
    setDeleting(true);
    try {
      await service.deleteProduct(id);
      pop.deleted('Product deleted');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      navigate('/products', { replace: true });
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Delete failed');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const headerActions = useMemo(() => {
    if (!product) return null;
    return (
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            openAddStock(product);
          }}
          aria-label="Add stock"
          title="Add Stock"
          className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2 text-t-primary cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            setShowEdit(true);
          }}
          aria-label="Edit product"
          title="Edit Product"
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
  }, [product, openAddStock]);

  usePageHeader({
    title: product?.name || 'Product',
    backTo: () => (window.history.length > 1 ? navigate(-1) : navigate('/products')),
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

  if (error || !product) {
    return (
      <div className="kdraft-empty rounded-[24px] bg-b-surface2 py-12 px-4 text-center">
        <p className="text-[16px] font-extrabold text-t-primary">{error || 'Product unavailable'}</p>
      </div>
    );
  }

  const stock = Number(product.stock) || 0;
  const isOut = stock <= 0;
  const isLow = !isOut && stock < 5;
  const heroColor = isOut ? '#dc2626' : isLow ? '#a9581a' : '#0f6b4f';
  const statusLabel = isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock';
  const stockProgress = isOut ? 4 : Math.min(100, (stock / 25) * 100);

  const buyPrice = Number(product.buyPrice) || 0;
  const salePrice = Number(product.salePrice) || 0;
  const inventoryValue = stock * buyPrice;
  const margin =
    salePrice > 0 && buyPrice > 0
      ? `${(((salePrice - buyPrice) / buyPrice) * 100).toFixed(1)}%`
      : null;

  const infoTiles = [
    { label: 'Category', value: product.category || '—' },
    { label: 'Dimensions', value: product.dimensions || '—' },
    { label: 'Buy Price', value: `PKR ${fmt(buyPrice)}` },
    ...(salePrice > 0 ? [{ label: 'Sale Price', value: `PKR ${fmt(salePrice)}` }] : []),
    ...(margin ? [{ label: 'Margin', value: margin }] : []),
    { label: 'Stock Value', value: `PKR ${fmt(inventoryValue)}` },
  ];

  const totalLogPages = Math.max(1, Math.ceil(logs.length / LOG_PAGE_SIZE));
  const currentLogPage = Math.min(logPage, totalLogPages);
  const pagedLogs = logs.slice((currentLogPage - 1) * LOG_PAGE_SIZE, currentLogPage * LOG_PAGE_SIZE);

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Stock Health 3D Hero Card */}
      <section className="ksd-pay" style={{ '--c': heroColor }} aria-label="Stock health">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {statusLabel}
          </span>

          <span className="size-10 rounded-[13px] bg-white/20 grid place-items-center text-white">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
              <path
                d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        <div className="relative z-10 mt-3">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-white/80">
            Available Stock
          </span>
          <p className="mt-0.5 text-[30px] font-extrabold text-white leading-tight tabular-nums">
            {fmt(stock)} {stock === 1 ? 'unit' : 'units'}
          </p>
          <div className="mt-2.5 w-full h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-white/90 transition-all duration-500"
              style={{ width: `${stockProgress}%` }}
            />
          </div>
        </div>

        <div className="relative z-10 mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-[14px] bg-white/18 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
              Buy Price
            </span>
            <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums truncate">
              PKR {fmt(buyPrice)}
            </span>
          </div>
          <div className="rounded-[14px] bg-white/18 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
              Inventory Value
            </span>
            <span className="block mt-0.5 text-[15px] font-extrabold text-white tabular-nums truncate">
              PKR {fmt(inventoryValue)}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Primary Action: Add Stock */}
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(6);
          openAddStock(product);
        }}
        style={{ '--c': '#3649a8', '--i': 0 }}
        className="kset-tile !min-h-[54px] !py-3 w-full flex items-center justify-center gap-2.5 text-white cursor-pointer"
      >
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <span className="text-[15px] font-extrabold">Add Stock</span>
      </button>

      {/* 3. Product Info Glass Grid */}
      <section
        className="ksd-meta bg-b-surface2 rounded-[20px] p-3.5 grid grid-cols-2 gap-2.5"
        aria-label="Product details"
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
        {product.description ? (
          <div className="col-span-2 kprof-device-tile bg-b-surface1 rounded-[14px] px-3 py-2.5 min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">
              Description
            </span>
            <p className="mt-0.5 text-[13px] font-semibold text-t-primary break-words leading-snug">
              {product.description}
            </p>
          </div>
        ) : null}
      </section>

      {/* 4. Stock History */}
      <section className="space-y-2.5" aria-label="Stock history">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-caption font-bold uppercase tracking-wider text-t-secondary">
            Stock History ({logs.length})
          </h2>
        </div>

        {logs.length === 0 ? (
          <div className="kset-dev bg-b-surface2 py-6 text-center">
            <p className="text-[13.5px] font-semibold text-t-secondary">No stock movements recorded.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {pagedLogs.map((log, idx) => {
              const qty = Number(log.quantity ?? 0);
              const isPos = qty > 0;
              return (
                <div key={log._id || idx} className="mlist-card">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-t-primary truncate">
                      {ACTION_LABELS[log.action] || log.action}
                    </p>
                    <p className="text-[12px] font-semibold text-t-secondary mt-0.5 tabular-nums">
                      {log.previousStock} → {log.newStock}
                      {log.note ? ` · ${log.note}` : ''}
                    </p>
                    <p className="text-[11px] font-medium text-t-tertiary mt-1 tabular-nums">
                      {formatAlertDateTime(log.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`mlist-tag ${isPos ? 'mlist-tag--ok' : 'mlist-tag--due'}`}>
                      {isPos ? '+' : ''}
                      {qty} units
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {logs.length > LOG_PAGE_SIZE && (
          <MobilePagination
            currentPage={currentLogPage}
            totalPages={totalLogPages}
            totalItems={logs.length}
            pageSize={LOG_PAGE_SIZE}
            onPageChange={setLogPage}
          />
        )}
      </section>

      {/* 5. Bottom Delete Product Button */}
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
        <span className="text-[15px] font-extrabold tracking-tight">Delete Product</span>
      </button>

      {showEdit ? (
        <MobileEditProductSheet
          product={product}
          onSaved={(updated) => setProduct((prev) => ({ ...(prev || {}), ...(updated || {}) }))}
          onClose={() => setShowEdit(false)}
        />
      ) : null}

      {confirmDelete ? (
        <GlassSheet
          title="Delete Product"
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
            <p className="text-[17px] font-extrabold text-t-primary">{product.name}</p>
            <p className="text-[14px] font-semibold text-t-secondary">
              Are you sure you want to delete this product? This cannot be undone.
            </p>
          </div>
        </GlassSheet>
      ) : null}
    </div>
  );
}
