import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheProduct, getCachedProducts } from '../../db/localDB';
import { AddUnitsIcon, ChangeIcon, IconActionButton, SaveDraftIcon } from '../../pages/mobile/ActionIcons';
import GlassSheet from '../../pages/mobile/GlassSheet';
import NumberPad from '../../pages/mobile/NumberPad';
import { formatDisplayNumber } from '../../pages/mobile/numberPadUtils';
import { pop } from '../../pages/mobile/pop';
import { scrollFieldIntoView } from '../../pages/mobile/useVisibleViewport';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Phone Add Stock modal (GlassSheet, calm rows, whole-number keypad, icon buttons).
 */
export default function MobileAddStockSheet({
  open = true,
  initialProduct = null,
  manageHistory = false,
  onClose,
}) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const [selectedProduct, setSelectedProduct] = useState(initialProduct);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(!initialProduct);
  const [search, setSearch] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [padOpen, setPadOpen] = useState(false);
  const [qtyError, setQtyError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const searchInputRef = useRef(null);
  const qtyFieldRef = useRef(null);
  const noteFieldRef = useRef(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      let list = [];
      if (navigator.onLine) {
        try {
          const res = await service.getProducts({ limit: 5000 });
          list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
        } catch {
          list = await getCachedProducts();
        }
      } else {
        list = await getCachedProducts();
      }
      setProducts(Array.isArray(list) ? list : []);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    if (!open || selectedProduct) return undefined;
    loadProducts();
    const timer = setTimeout(() => searchInputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [open, selectedProduct, loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...products].sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
    if (!q) return sorted.slice(0, 30);
    return sorted
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.dimensions?.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [products, search]);

  const qty = Number(quantity);
  const hasQuantity = Boolean(quantity) && Number.isFinite(qty) && qty > 0;
  const currentStock = Number(selectedProduct?.stock) || 0;
  const newStock = currentStock + (hasQuantity ? qty : 0);

  const handleQtyChange = useCallback((nextRaw) => {
    setQuantity(nextRaw);
    setQtyError('');
    setError('');
  }, []);

  const openQtyPad = () => {
    setPadOpen(true);
    scrollFieldIntoView(qtyFieldRef.current);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting || !selectedProduct) return;

    if (!quantity || !Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      setQtyError('Enter a whole number above 0.');
      setPadOpen(true);
      scrollFieldIntoView(qtyFieldRef.current);
      return;
    }

    setQtyError('');
    setError('');
    setPadOpen(false);
    inFlightRef.current = true;
    setSubmitting(true);

    const payload = { quantity: qty, note: note.trim() };

    try {
      if (!isOnline) {
        await addDraft(
          DRAFT_TYPES.ADD_STOCK,
          { productId: selectedProduct._id, ...payload },
          `Add ${qty} stock to ${selectedProduct.name}`
        );
        await cacheProduct({ ...selectedProduct, stock: newStock });
        pop.draft('Saved as draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      const updated = await service.addStock(selectedProduct._id, payload);
      await cacheProduct(updated?.product || { ...selectedProduct, stock: newStock });
      pop.added('Stock added');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Something went wrong';
      setError(msg);
      pop.error(msg);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const subheader = !selectedProduct ? (
    <div className="kf-field bg-b-surface2 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <label htmlFor="as-product-search" className="block text-caption text-t-secondary">
          Product
        </label>
        <input
          id="as-product-search"
          ref={searchInputRef}
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, category or dimension"
          className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
        />
      </div>
      {search ? (
        <button
          type="button"
          onClick={() => {
            setSearch('');
            searchInputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="w-11 h-11 shrink-0 grid place-items-center rounded-xl text-t-secondary active:scale-95"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </div>
  ) : null;

  const footer = selectedProduct ? (
    <>
      <IconActionButton
        label="Change"
        variant="neutral"
        icon={<ChangeIcon />}
        disabled={submitting}
        onClick={() => {
          setSelectedProduct(null);
          setQuantity('');
          setNote('');
          setPadOpen(false);
          setQtyError('');
          setError('');
        }}
      />
      <IconActionButton
        type="submit"
        form="mobile-add-stock-form"
        label={isOnline ? 'Add units' : 'Save draft'}
        variant={isOnline ? 'primary' : 'draft'}
        icon={isOnline ? <AddUnitsIcon /> : <SaveDraftIcon />}
        loading={submitting}
        className="flex-1"
      />
    </>
  ) : null;

  const dock = selectedProduct ? (
    <NumberPad
      open={padOpen}
      value={quantity}
      decimals={0}
      onChange={handleQtyChange}
      onDone={() => setPadOpen(false)}
    />
  ) : null;

  return (
    <GlassSheet
      title="Add Stock"
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      subheader={subheader}
      footer={footer}
      dock={dock}
      onDismissPad={padOpen ? () => setPadOpen(false) : null}
    >
      {!selectedProduct ? (
        loadingProducts ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/70 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="py-8 text-center text-[15px] font-semibold text-t-secondary">
            {search.trim() ? 'No matching products.' : 'No products found.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredProducts.map((p) => {
              const s = Number(p.stock) || 0;
              const secondary = [p.category, p.dimensions].filter(Boolean).join(' · ');
              return (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => {
                    navigator.vibrate?.(6);
                    setSelectedProduct(p);
                    setQuantity('');
                    setNote('');
                    setQtyError('');
                    setError('');
                    setPadOpen(false);
                  }}
                  className="kcalm-row bg-b-surface2 w-full text-left flex items-center justify-between gap-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-t-primary truncate">
                      {p.name}
                    </span>
                    {secondary ? (
                      <span className="block text-[13px] text-t-secondary truncate mt-0.5">
                        {secondary}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    {s <= 0 ? (
                      <span className="text-[13px] font-bold text-[#dc2626] dark:text-[#f87171]">
                        Out
                      </span>
                    ) : s < 5 ? (
                      <span className="text-[13px] font-bold text-[#a9581a] dark:text-[#fbbf24]">
                        {fmt(s)} left
                      </span>
                    ) : (
                      <span className="text-[13px] font-semibold text-t-secondary">{fmt(s)}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <form id="mobile-add-stock-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="kf-field bg-b-surface2">
            <span className="block text-caption text-t-secondary">Product</span>
            <span className="block mt-1 text-[17px] font-extrabold text-t-primary truncate">
              {selectedProduct.name}
            </span>
          </div>

          <div className="kf-field bg-b-surface2 grid grid-cols-3 text-center divide-x divide-s-subtle">
            <div className="px-2">
              <span className="block text-[11px] font-semibold text-t-secondary">Current</span>
              <span className="block mt-0.5 text-[16px] font-extrabold tabular-nums text-t-primary">
                {fmt(currentStock)}
              </span>
            </div>
            <div className="px-2">
              <span className="block text-[11px] font-semibold text-t-secondary">Adding</span>
              <span className="block mt-0.5 text-[16px] font-extrabold tabular-nums text-[#3649a8] dark:text-[#93c5fd]">
                {hasQuantity ? `+${fmt(qty)}` : '—'}
              </span>
            </div>
            <div className="px-2">
              <span className="block text-[11px] font-semibold text-t-secondary">New Total</span>
              <span className="block mt-0.5 text-[16px] font-extrabold tabular-nums text-[#0f6b4f] dark:text-[#34d399]">
                {hasQuantity ? fmt(newStock) : '—'}
              </span>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-[14px] font-bold text-[#dc2626]">
              {error}
            </p>
          ) : null}

          <div
            ref={qtyFieldRef}
            data-numpad-field="true"
            onClick={openQtyPad}
            className={`kf-field bg-b-surface2 cursor-pointer ${
              qtyError ? 'kf-err' : padOpen ? 'kf-active' : ''
            }`}
          >
            <label htmlFor="as-qty-input" className="block text-caption text-t-secondary">
              Units to add
            </label>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <input
                id="as-qty-input"
                type="text"
                inputMode="none"
                readOnly
                value={formatDisplayNumber(quantity)}
                onFocus={openQtyPad}
                placeholder="0"
                aria-invalid={Boolean(qtyError)}
                className="w-full min-w-0 bg-transparent text-[24px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
              />
              <span className="shrink-0 text-[13px] font-semibold text-t-secondary">units</span>
            </div>
          </div>
          {qtyError ? (
            <p role="alert" className="-mt-2 px-1 text-[13px] font-bold text-[#dc2626]">
              {qtyError}
            </p>
          ) : null}

          <div ref={noteFieldRef} className="kf-field bg-b-surface2">
            <label htmlFor="as-note-input" className="block text-caption text-t-secondary">
              Note (optional)
            </label>
            <textarea
              id="as-note-input"
              rows={2}
              value={note}
              disabled={submitting}
              onFocus={() => {
                setPadOpen(false);
                scrollFieldIntoView(noteFieldRef.current);
              }}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note"
              className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none resize-none"
            />
          </div>
        </form>
      )}
    </GlassSheet>
  );
}
