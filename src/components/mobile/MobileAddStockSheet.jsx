import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Layers01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheProduct, getCachedProducts } from '../../db/localDB';
import { BottomSheet, Button, Field, Label } from '../ui';
import { AlertBox } from '../shared/AlertBox';
import { EmptyState } from '../shared/EmptyState';
import { HugeIcon } from '../icons/HugeIcon';
import { useToast } from '../shared/toastContext';

const fmt = (v) => (Number(v) || 0).toLocaleString();

const stockBadge = (stock) => {
  const s = Number(stock) || 0;
  if (s <= 0) return { label: 'Out of Stock', variant: 'red' };
  if (s < 5) return { label: `Low (${s})`, variant: 'yellow' };
  return { label: `${fmt(s)} in stock`, variant: 'green' };
};

/**
 * 1-Tap Mobile Add Stock Bottom Sheet
 * Uses a single BottomSheet shell across product picking and restock entry
 * so Android Back navigation never collides between stacked sheets.
 */
export default function MobileAddStockSheet({ open = true, initialProduct = null, manageHistory = true, onClose }) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();
  const { toast } = useToast();

  const [selectedProduct, setSelectedProduct] = useState(initialProduct);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(!initialProduct);
  const [search, setSearch] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const searchInputRef = useRef(null);
  const qtyInputRef = useRef(null);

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
    if (!open) return undefined;
    if (!selectedProduct) {
      loadProducts();
      const t = setTimeout(() => searchInputRef.current?.focus(), 100);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => qtyInputRef.current?.focus(), 100);
    return () => clearTimeout(t);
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
  const hasQuantity = qty > 0;
  const currentStock = Number(selectedProduct?.stock) || 0;
  const newStock = currentStock + (hasQuantity ? qty : 0);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting || !selectedProduct) return;

    if (!qty || qty <= 0) {
      setError('Please enter a positive quantity.');
      qtyInputRef.current?.focus();
      return;
    }

    setError('');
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
        toast.info('Stock update saved as offline draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      const updated = await service.addStock(selectedProduct._id, payload);
      await cacheProduct(updated?.product || { ...selectedProduct, stock: newStock });
      toast.success(`Added ${qty} units to ${selectedProduct.name}`);
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to add stock. Try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      title={selectedProduct ? selectedProduct.name : 'Add Stock'}
      subtitle={
        selectedProduct
          ? selectedProduct.category
            ? `Add Stock • ${selectedProduct.category}`
            : 'Restock product units'
          : 'Select a product to restock'
      }
      maxHeightClass="max-h-[90dvh]"
      footer={
        selectedProduct ? (
          <div className="flex items-center justify-between gap-2.5 w-full">
            <Button
              type="button"
              variant="stroke"
              icon={ArrowLeft01Icon}
              disabled={submitting}
              onClick={() => {
                setSelectedProduct(null);
                setQuantity('');
                setNote('');
                setError('');
              }}
            >
              Change
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="stroke" disabled={submitting} onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="mobile-add-stock-form"
                variant="primary"
                icon={Add01Icon}
                loading={submitting}
                disabled={submitting || !hasQuantity}
              >
                {submitting ? 'Adding...' : isOnline ? `Add ${hasQuantity ? qty : ''} Units` : 'Save Draft'}
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {!selectedProduct ? (
        <div className="space-y-3.5">
          <div className="relative flex items-center h-12 px-4 rounded-3xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary focus-within:border-s-focus">
            <HugeIcon icon={Search01Icon} size={18} className="mr-2.5 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part name, category, dimensions..."
              aria-label="Search product to restock"
              className="w-full min-w-0 bg-transparent outline-none placeholder:text-t-tertiary"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear product search"
                className="p-1 rounded-full text-t-secondary hover:text-t-primary cursor-pointer"
              >
                <HugeIcon icon={Cancel01Icon} size={15} tone="inherit" />
              </button>
            )}
          </div>

          {!isOnline && (
            <AlertBox
              variant="info"
              title="Offline Mode"
              description="Stock additions offline queue in Offline Drafts until connected."
            />
          )}

          {loadingProducts ? (
            <div className="space-y-2 py-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-2xl bg-b-surface1 animate-pulse border border-s-subtle"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={Layers01Icon}
              title="No matching products"
              description="Try another name, category, or dimension."
            />
          ) : (
            <div className="space-y-2">
              {filteredProducts.map((p) => {
                const badge = stockBadge(p.stock);
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      setSelectedProduct(p);
                      setQuantity('');
                      setNote('');
                      setError('');
                    }}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle hover:border-s-highlight text-left active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sub-title-2 font-bold text-t-primary truncate">
                        {p.name}
                      </p>
                      <p className="text-caption text-t-secondary truncate mt-0.5">
                        {[p.category, p.dimensions, `PKR ${fmt(p.buyPrice)}`]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Label variant={badge.variant}>{badge.label}</Label>
                      <HugeIcon icon={ArrowRight01Icon} size={16} tone="muted" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <form id="mobile-add-stock-form" onSubmit={handleSubmit} className="space-y-5">
          {/* Stock Preview Strip */}
          <div className="grid grid-cols-3 divide-x divide-s-subtle rounded-2xl bg-b-surface1 border border-s-subtle overflow-hidden">
            {[
              { label: 'Current', value: currentStock, cls: 'text-t-primary' },
              { label: 'Adding', value: hasQuantity ? `+${qty}` : '+—', cls: 'text-primary-01' },
              {
                label: 'New Total',
                value: hasQuantity ? newStock : '—',
                cls: 'text-[#1E7B3A] dark:text-[#3DBE63]',
              },
            ].map(({ label, value, cls }) => (
              <div key={label} className="py-3.5 px-2 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
                  {label}
                </p>
                <p className={`text-h6 font-mono font-bold tabular-nums ${cls}`}>{value}</p>
              </div>
            ))}
          </div>

          {error && <AlertBox variant="danger" title="Invalid Stock Input" description={error} />}

          <div>
            <label
              htmlFor="mobile-add-stock-qty"
              className="flex items-center mb-2 text-button text-t-primary"
            >
              <span>
                Quantity <span className="text-[#DC2626] ml-0.5">*</span>
              </span>
            </label>
            <div className="relative">
              <input
                ref={qtyInputRef}
                id="mobile-add-stock-qty"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                disabled={submitting}
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError('');
                }}
                placeholder="e.g. 50"
                className="w-full h-12 pl-4.5 pr-16 bg-b-surface1 border border-s-stroke2 rounded-full text-body-2 text-t-primary outline-none transition-all hover:border-s-highlight focus:border-s-focus focus:shadow-input-typing placeholder:text-t-tertiary disabled:opacity-60"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-caption text-t-tertiary font-semibold">
                units
              </span>
            </div>
          </div>

          <Field
            textarea
            id="mobile-add-stock-note"
            rows={3}
            label="Note (optional)"
            value={note}
            disabled={submitting}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for restocking, supplier info, etc."
          />
        </form>
      )}
    </BottomSheet>
  );
}
