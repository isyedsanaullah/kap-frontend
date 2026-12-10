import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheProduct, getCachedProducts } from '../../db/localDB';
import { ConfirmIcon, IconActionButton, SaveDraftIcon } from './ActionIcons';
import GlassSheet from './GlassSheet';
import NumberPad from './NumberPad';
import { formatDisplayNumber } from './numberPadUtils';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const INITIAL = {
  name: '',
  category: '',
  buyPrice: '',
  stock: '',
  dimensions: '',
  description: '',
};

/**
 * Phone Add Product modal (GlassSheet, searchable categories, dual keypad tiles).
 * Desktop (`>= 768px`) continues using ProductNew and ProductFormFields untouched.
 */
export default function MobileAddProductModal({
  open = true,
  manageHistory = false,
  onClose,
}) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const [form, setForm] = useState(INITIAL);
  const [categories, setCategories] = useState([]);
  const [catOpen, setCatOpen] = useState(false);
  const [activePad, setActivePad] = useState(null); // null | 'buyPrice' | 'stock'
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const blurTimerRef = useRef(null);
  const nameFieldRef = useRef(null);
  const catFieldRef = useRef(null);
  const buyPriceFieldRef = useRef(null);
  const stockFieldRef = useRef(null);
  const dimFieldRef = useRef(null);
  const descFieldRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;

    const loadCategories = async () => {
      try {
        let list = await getCachedProducts();
        if ((!Array.isArray(list) || list.length === 0) && navigator.onLine) {
          const res = await service.getProducts({ limit: 5000 });
          list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
        }
        if (!active || !Array.isArray(list)) return;
        const distinct = Array.from(
          new Set(list.map((p) => (p.category || '').trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b));
        setCategories(distinct);
      } catch {
        // category suggestions are optional
      }
    };

    loadCategories();
    return () => {
      active = false;
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    };
  }, [open]);

  const filteredCategories = useMemo(() => {
    const q = form.category.trim().toLowerCase();
    if (!q) return categories.slice(0, 12);
    return categories.filter((c) => c.toLowerCase().includes(q)).slice(0, 12);
  }, [categories, form.category]);

  const handlePadChange = useCallback(
    (nextRaw) => {
      if (!activePad) return;
      setForm((prev) => ({ ...prev, [activePad]: nextRaw }));
      setFieldErrors((prev) => (prev[activePad] ? { ...prev, [activePad]: '' } : prev));
      setError('');
    },
    [activePad]
  );

  const openNumberField = (fieldName, fieldRef) => {
    setCatOpen(false);
    setActivePad(fieldName);
    scrollFieldIntoView(fieldRef.current);
  };

  const handleTextFocus = (fieldRef, isCategory = false) => {
    setActivePad(null);
    if (isCategory) {
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
      setCatOpen(true);
    } else {
      setCatOpen(false);
    }
    scrollFieldIntoView(fieldRef.current);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting) return;

    const buyPrice = Number(form.buyPrice);
    const hasStock = form.stock !== '';
    const stock = Number(form.stock);
    const nextErrors = {};

    if (!form.name.trim()) nextErrors.name = 'Product name is required.';
    if (!form.buyPrice || !Number.isFinite(buyPrice) || buyPrice <= 0) {
      nextErrors.buyPrice = 'Enter a positive buy price.';
    }
    if (!hasStock || !Number.isFinite(stock) || !Number.isInteger(stock)) {
      nextErrors.stock = 'Initial stock is required.';
    } else if (stock < 0) {
      nextErrors.stock = 'Stock cannot be negative.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setActivePad(null);
      if (nextErrors.name) scrollFieldIntoView(nameFieldRef.current);
      else if (nextErrors.buyPrice) scrollFieldIntoView(buyPriceFieldRef.current);
      else if (nextErrors.stock) scrollFieldIntoView(stockFieldRef.current);
      return;
    }

    setFieldErrors({});
    setError('');
    setActivePad(null);
    setCatOpen(false);
    inFlightRef.current = true;
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      buyPrice,
      stock,
      dimensions: form.dimensions.trim(),
      description: form.description.trim(),
    };

    try {
      if (!isOnline) {
        const localId = `draft_prod_${Date.now()}`;
        await cacheProduct({
          ...payload,
          _id: localId,
          _isDraft: true,
          createdAt: new Date().toISOString(),
        });
        await addDraft(
          DRAFT_TYPES.CREATE_PRODUCT,
          { ...payload, _tempId: localId },
          `New Product: ${payload.name}`
        );
        pop.draft('Saved as draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      const created = await service.createProduct(payload);
      await cacheProduct(created);
      pop.added('Product added');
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

  const footer = (
    <IconActionButton
      type="submit"
      form="mobile-add-product-form"
      label={isOnline ? 'Save' : 'Save draft'}
      variant={isOnline ? 'primary' : 'draft'}
      icon={isOnline ? <ConfirmIcon /> : <SaveDraftIcon />}
      loading={submitting}
      className="flex-1"
    />
  );

  const dock = activePad ? (
    <NumberPad
      open
      value={form[activePad]}
      decimals={activePad === 'buyPrice' ? 2 : 0}
      onChange={handlePadChange}
      onDone={() => setActivePad(null)}
    />
  ) : null;

  return (
    <GlassSheet
      title="Add Product"
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      footer={footer}
      dock={dock}
      onDismissPad={activePad ? () => setActivePad(null) : null}
    >
      <form id="mobile-add-product-form" onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <p role="alert" className="text-[14px] font-bold text-[#dc2626]">
            {error}
          </p>
        ) : null}

        <div
          ref={nameFieldRef}
          className={`kf-field bg-b-surface2 min-h-[68px] ${fieldErrors.name ? 'kf-err' : ''}`}
        >
          <label htmlFor="ap-name-input" className="block text-caption text-t-secondary">
            Product name
          </label>
          <input
            id="ap-name-input"
            type="text"
            value={form.name}
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.name)}
            onFocus={() => handleTextFocus(nameFieldRef)}
            onChange={(e) => {
              setForm((f) => ({ ...f, name: e.target.value }));
              setFieldErrors((prev) => (prev.name ? { ...prev, name: '' } : prev));
            }}
            placeholder="e.g. Excavator Bucket"
            className="mt-1 w-full bg-transparent text-[18px] font-extrabold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>
        {fieldErrors.name ? (
          <p role="alert" className="-mt-2 px-1 text-[13px] font-bold text-[#dc2626]">
            {fieldErrors.name}
          </p>
        ) : null}

        <div ref={catFieldRef} className="relative">
          <div className="kf-field bg-b-surface2 min-h-[56px]">
            <label htmlFor="ap-cat-input" className="block text-caption text-t-secondary">
              Category
            </label>
            <input
              id="ap-cat-input"
              type="text"
              value={form.category}
              disabled={submitting}
              autoComplete="off"
              onFocus={() => handleTextFocus(catFieldRef, true)}
              onBlur={() => {
                blurTimerRef.current = window.setTimeout(() => setCatOpen(false), 150);
              }}
              onChange={(e) => {
                setForm((f) => ({ ...f, category: e.target.value }));
                setCatOpen(true);
              }}
              placeholder="Search or enter category"
              className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
            />
          </div>

          {catOpen && filteredCategories.length > 0 ? (
            <div role="listbox" aria-label="Category suggestions" className="kcat-list bg-b-surface2">
              {filteredCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="option"
                  aria-selected={form.category.trim().toLowerCase() === cat.toLowerCase()}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    navigator.vibrate?.(6);
                    setForm((f) => ({ ...f, category: cat }));
                    setCatOpen(false);
                  }}
                  className="kcat-item w-full text-left text-[15px] font-semibold text-t-primary"
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div
              ref={buyPriceFieldRef}
              data-numpad-field="true"
              onClick={() => openNumberField('buyPrice', buyPriceFieldRef)}
              className={`kf-field bg-b-surface2 cursor-pointer ${
                fieldErrors.buyPrice ? 'kf-err' : activePad === 'buyPrice' ? 'kf-active' : ''
              }`}
            >
              <label htmlFor="ap-buy-input" className="block text-caption text-t-secondary">
                Buy price
              </label>
              <input
                id="ap-buy-input"
                type="text"
                inputMode="none"
                readOnly
                value={formatDisplayNumber(form.buyPrice)}
                onFocus={() => openNumberField('buyPrice', buyPriceFieldRef)}
                placeholder="0"
                aria-invalid={Boolean(fieldErrors.buyPrice)}
                className="mt-1 w-full bg-transparent text-[20px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
              />
            </div>
            {fieldErrors.buyPrice ? (
              <p role="alert" className="mt-1.5 px-1 text-[12px] font-bold text-[#dc2626]">
                {fieldErrors.buyPrice}
              </p>
            ) : null}
          </div>

          <div>
            <div
              ref={stockFieldRef}
              data-numpad-field="true"
              onClick={() => openNumberField('stock', stockFieldRef)}
              className={`kf-field bg-b-surface2 cursor-pointer ${
                fieldErrors.stock ? 'kf-err' : activePad === 'stock' ? 'kf-active' : ''
              }`}
            >
              <label htmlFor="ap-stock-input" className="block text-caption text-t-secondary">
                Initial stock
              </label>
              <input
                id="ap-stock-input"
                type="text"
                inputMode="none"
                readOnly
                value={formatDisplayNumber(form.stock)}
                onFocus={() => openNumberField('stock', stockFieldRef)}
                placeholder="0"
                aria-invalid={Boolean(fieldErrors.stock)}
                className="mt-1 w-full bg-transparent text-[20px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
              />
            </div>
            {fieldErrors.stock ? (
              <p role="alert" className="mt-1.5 px-1 text-[12px] font-bold text-[#dc2626]">
                {fieldErrors.stock}
              </p>
            ) : null}
          </div>
        </div>

        <div ref={dimFieldRef} className="kf-field bg-b-surface2">
          <label htmlFor="ap-dim-input" className="block text-caption text-t-secondary">
            Dimension (optional)
          </label>
          <input
            id="ap-dim-input"
            type="text"
            value={form.dimensions}
            disabled={submitting}
            onFocus={() => handleTextFocus(dimFieldRef)}
            onChange={(e) => setForm((f) => ({ ...f, dimensions: e.target.value }))}
            placeholder="e.g. 10x20x15"
            className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>

        <div ref={descFieldRef} className="kf-field bg-b-surface2">
          <label htmlFor="ap-desc-input" className="block text-caption text-t-secondary">
            Description (optional)
          </label>
          <textarea
            id="ap-desc-input"
            rows={3}
            value={form.description}
            disabled={submitting}
            onFocus={() => handleTextFocus(descFieldRef)}
            onChange={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
              setForm((f) => ({ ...f, description: e.target.value }));
            }}
            placeholder="Product notes or details"
            className="mt-1 w-full min-h-[72px] bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none resize-none overflow-hidden"
          />
        </div>
      </form>
    </GlassSheet>
  );
}
