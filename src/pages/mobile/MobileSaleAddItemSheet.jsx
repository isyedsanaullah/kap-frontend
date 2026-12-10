import { useCallback, useMemo, useRef, useState } from 'react';
import { ChangeIcon, ConfirmIcon, IconActionButton } from './ActionIcons';
import GlassSheet from './GlassSheet';
import NumberPad from './NumberPad';
import { formatDisplayNumber } from './numberPadUtils';
import { scrollFieldIntoView } from './useVisibleViewport';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * 3D Glass modal for adding a Catalog Product OR a Custom Product to a phone sale.
 * Ends with a single animated Tick icon button in the footer.
 */
export default function MobileSaleAddItemSheet({
  open,
  products = [],
  loadingProducts = false,
  onAddMyProduct,
  onAddCustomProduct,
  onClose,
}) {
  const [mode, setMode] = useState('catalog'); // 'catalog' | 'custom'
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState(null);

  const [salePrice, setSalePrice] = useState('');
  const [qty, setQty] = useState('1');

  const [customName, setCustomName] = useState('');
  const [customCost, setCustomCost] = useState('');
  const [customDimension, setCustomDimension] = useState('');

  const [activePad, setActivePad] = useState(null); // null | 'salePrice' | 'qty' | 'customCost'
  const [fieldErrors, setFieldErrors] = useState({});

  const priceRef = useRef(null);
  const qtyRef = useRef(null);
  const costRef = useRef(null);
  const nameRef = useRef(null);
  const dimRef = useRef(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 30);
    return products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.dimensions?.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [products, search]);

  const handlePadChange = useCallback(
    (nextRaw) => {
      if (activePad === 'salePrice') {
        setSalePrice(nextRaw);
        setFieldErrors((p) => ({ ...p, salePrice: '' }));
      } else if (activePad === 'qty') {
        setQty(nextRaw);
        setFieldErrors((p) => ({ ...p, qty: '' }));
      } else if (activePad === 'customCost') {
        setCustomCost(nextRaw);
        setFieldErrors((p) => ({ ...p, customCost: '' }));
      }
    },
    [activePad]
  );

  const openNumPad = (key, ref) => {
    setActivePad(key);
    scrollFieldIntoView(ref?.current);
  };

  const resetAll = () => {
    setSearch('');
    setPicked(null);
    setSalePrice('');
    setQty('1');
    setCustomName('');
    setCustomCost('');
    setCustomDimension('');
    setActivePad(null);
    setFieldErrors({});
  };

  const handleConfirm = () => {
    const errs = {};
    const pNum = Number(salePrice);
    const qNum = Number(qty);

    if (mode === 'catalog') {
      if (!picked) return;
      if (salePrice === '' || !Number.isFinite(pNum) || pNum < 0) {
        errs.salePrice = 'Enter valid price.';
      }
      if (!qty || !Number.isFinite(qNum) || qNum < 1 || !Number.isInteger(qNum)) {
        errs.qty = 'Min qty is 1.';
      }
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        setActivePad(errs.salePrice ? 'salePrice' : 'qty');
        return;
      }
      onAddMyProduct?.({
        product: picked._id,
        quantitySold: qNum,
        salePrice: pNum,
        originalPrice: Number(picked.buyPrice) || 0,
      });
      resetAll();
      onClose?.();
      return;
    }

    const cNum = customCost === '' ? 0 : Number(customCost);
    if (!customName.trim()) errs.customName = 'Product name required.';
    if (customCost !== '' && (!Number.isFinite(cNum) || cNum < 0)) {
      errs.customCost = 'Invalid cost.';
    }
    if (salePrice === '' || !Number.isFinite(pNum) || pNum < 0) {
      errs.salePrice = 'Enter valid price.';
    }
    if (!qty || !Number.isFinite(qNum) || qNum < 1 || !Number.isInteger(qNum)) {
      errs.qty = 'Min qty is 1.';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setActivePad(null);
      if (errs.customName) scrollFieldIntoView(nameRef.current);
      return;
    }

    onAddCustomProduct?.({
      name: customName.trim(),
      dimension: customDimension.trim(),
      quantitySold: qNum,
      salePrice: pNum,
      originalPrice: cNum,
    });
    resetAll();
    onClose?.();
  };

  if (!open) return null;

  const subheader = (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { id: 'catalog', label: 'Catalog' },
          { id: 'custom', label: 'Custom' },
        ].map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                navigator.vibrate?.(6);
                setMode(tab.id);
                setPicked(null);
                setActivePad(null);
                setFieldErrors({});
                if (tab.id === 'custom') {
                  setSalePrice('');
                  setQty('1');
                }
              }}
              className={`kf-key !min-h-11 text-[14px] ${
                active ? 'kf-on' : 'bg-b-surface2 text-t-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {mode === 'catalog' && !picked ? (
        <div className="kf-field bg-b-surface2 flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search part, category or dimension"
            className="w-full bg-transparent text-[15px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear product search"
              className="w-9 h-9 shrink-0 grid place-items-center text-t-secondary"
            >
              ×
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  const canConfirm = mode === 'custom' || Boolean(picked);

  const footer = (
    <>
      {mode === 'catalog' && picked ? (
        <IconActionButton
          label="Change product"
          variant="neutral"
          icon={<ChangeIcon />}
          onClick={() => {
            setPicked(null);
            setActivePad(null);
            setFieldErrors({});
          }}
        />
      ) : null}
      {canConfirm ? (
        <IconActionButton
          label="Add item"
          variant="primary"
          icon={<ConfirmIcon />}
          onClick={handleConfirm}
          className="flex-1"
        />
      ) : null}
    </>
  );

  const activeValue =
    activePad === 'salePrice'
      ? salePrice
      : activePad === 'qty'
        ? qty
        : activePad === 'customCost'
          ? customCost
          : '';

  const dock = activePad ? (
    <NumberPad
      open
      value={activeValue}
      decimals={activePad === 'qty' ? 0 : 2}
      onChange={handlePadChange}
      onDone={() => setActivePad(null)}
    />
  ) : null;

  return (
    <GlassSheet
      title="Add Product"
      manageHistory
      subheader={subheader}
      footer={canConfirm ? footer : null}
      dock={dock}
      onDismissPad={activePad ? () => setActivePad(null) : null}
      onClose={() => {
        resetAll();
        onClose?.();
      }}
    >
      {mode === 'catalog' ? (
        !picked ? (
          loadingProducts ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/75 animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <p className="py-8 text-center text-[15px] font-semibold text-t-secondary">
              No matching products.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredProducts.map((p) => {
                const s = Number(p.stock) || 0;
                const secondary = [p.category, p.dimensions, `Buy ${fmt(p.buyPrice)}`]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      navigator.vibrate?.(6);
                      setPicked(p);
                      setSalePrice(p.buyPrice ? String(p.buyPrice) : '');
                      setQty('1');
                      setFieldErrors({});
                    }}
                    className="kcalm-row bg-b-surface2 w-full text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold text-t-primary truncate">
                        {p.name}
                      </span>
                      <span className="block text-[12px] text-t-secondary truncate mt-0.5">
                        {secondary}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-[13px] font-bold tabular-nums ${
                        s <= 0
                          ? 'text-[#dc2626]'
                          : s < 5
                            ? 'text-[#a9581a] dark:text-[#fbbf24]'
                            : 'text-[#0f6b4f] dark:text-[#34d399]'
                      }`}
                    >
                      {s <= 0 ? 'Out' : `${fmt(s)}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-4">
            <div className="kf-field bg-b-surface2">
              <span className="block text-caption text-t-secondary">Product</span>
              <span className="block mt-1 text-[17px] font-extrabold text-t-primary truncate">
                {picked.name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div
                  ref={priceRef}
                  data-numpad-field="true"
                  onClick={() => openNumPad('salePrice', priceRef)}
                  className={`kf-field bg-b-surface2 cursor-pointer ${
                    fieldErrors.salePrice ? 'kf-err' : activePad === 'salePrice' ? 'kf-active' : ''
                  }`}
                >
                  <label htmlFor="sai-price" className="block text-caption text-t-secondary">
                    Sale price
                  </label>
                  <input
                    id="sai-price"
                    type="text"
                    inputMode="none"
                    readOnly
                    value={formatDisplayNumber(salePrice)}
                    onFocus={() => openNumPad('salePrice', priceRef)}
                    placeholder="0"
                    className="mt-1 w-full bg-transparent text-[20px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none cursor-pointer"
                  />
                </div>
                {fieldErrors.salePrice ? (
                  <p role="alert" className="mt-1 px-1 text-[12px] font-bold text-[#dc2626]">
                    {fieldErrors.salePrice}
                  </p>
                ) : null}
              </div>

              <div>
                <div
                  ref={qtyRef}
                  data-numpad-field="true"
                  onClick={() => openNumPad('qty', qtyRef)}
                  className={`kf-field bg-b-surface2 cursor-pointer ${
                    fieldErrors.qty ? 'kf-err' : activePad === 'qty' ? 'kf-active' : ''
                  }`}
                >
                  <label htmlFor="sai-qty" className="block text-caption text-t-secondary">
                    Qty
                  </label>
                  <input
                    id="sai-qty"
                    type="text"
                    inputMode="none"
                    readOnly
                    value={formatDisplayNumber(qty)}
                    onFocus={() => openNumPad('qty', qtyRef)}
                    placeholder="1"
                    className="mt-1 w-full bg-transparent text-[20px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none cursor-pointer"
                  />
                </div>
                {fieldErrors.qty ? (
                  <p role="alert" className="mt-1 px-1 text-[12px] font-bold text-[#dc2626]">
                    {fieldErrors.qty}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div
            ref={nameRef}
            className={`kf-field bg-b-surface2 ${fieldErrors.customName ? 'kf-err' : ''}`}
          >
            <label htmlFor="sai-custom-name" className="block text-caption text-t-secondary">
              Custom product name
            </label>
            <input
              id="sai-custom-name"
              type="text"
              value={customName}
              onFocus={() => {
                setActivePad(null);
                scrollFieldIntoView(nameRef.current);
              }}
              onChange={(e) => {
                setCustomName(e.target.value);
                setFieldErrors((p) => ({ ...p, customName: '' }));
              }}
              placeholder="Item name"
              className="mt-1 w-full bg-transparent text-[17px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>
          {fieldErrors.customName ? (
            <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
              {fieldErrors.customName}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div
                ref={costRef}
                data-numpad-field="true"
                onClick={() => openNumPad('customCost', costRef)}
                className={`kf-field bg-b-surface2 cursor-pointer ${
                  fieldErrors.customCost ? 'kf-err' : activePad === 'customCost' ? 'kf-active' : ''
                }`}
              >
                <label htmlFor="sai-custom-cost" className="block text-caption text-t-secondary">
                  Buy price
                </label>
                <input
                  id="sai-custom-cost"
                  type="text"
                  inputMode="none"
                  readOnly
                  value={formatDisplayNumber(customCost)}
                  onFocus={() => openNumPad('customCost', costRef)}
                  placeholder="0"
                  className="mt-1 w-full bg-transparent text-[19px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none cursor-pointer"
                />
              </div>
            </div>

            <div>
              <div
                ref={priceRef}
                data-numpad-field="true"
                onClick={() => openNumPad('salePrice', priceRef)}
                className={`kf-field bg-b-surface2 cursor-pointer ${
                  fieldErrors.salePrice ? 'kf-err' : activePad === 'salePrice' ? 'kf-active' : ''
                }`}
              >
                <label htmlFor="sai-custom-sale" className="block text-caption text-t-secondary">
                  Sale price
                </label>
                <input
                  id="sai-custom-sale"
                  type="text"
                  inputMode="none"
                  readOnly
                  value={formatDisplayNumber(salePrice)}
                  onFocus={() => openNumPad('salePrice', priceRef)}
                  placeholder="0"
                  className="mt-1 w-full bg-transparent text-[19px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div
                ref={qtyRef}
                data-numpad-field="true"
                onClick={() => openNumPad('qty', qtyRef)}
                className={`kf-field bg-b-surface2 cursor-pointer ${
                  fieldErrors.qty ? 'kf-err' : activePad === 'qty' ? 'kf-active' : ''
                }`}
              >
                <label htmlFor="sai-custom-qty" className="block text-caption text-t-secondary">
                  Qty
                </label>
                <input
                  id="sai-custom-qty"
                  type="text"
                  inputMode="none"
                  readOnly
                  value={formatDisplayNumber(qty)}
                  onFocus={() => openNumPad('qty', qtyRef)}
                  placeholder="1"
                  className="mt-1 w-full bg-transparent text-[19px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none cursor-pointer"
                />
              </div>
            </div>

            <div ref={dimRef} className="kf-field bg-b-surface2">
              <label htmlFor="sai-custom-dim" className="block text-caption text-t-secondary">
                Dimension
              </label>
              <input
                id="sai-custom-dim"
                type="text"
                value={customDimension}
                onFocus={() => {
                  setActivePad(null);
                  scrollFieldIntoView(dimRef.current);
                }}
                onChange={(e) => setCustomDimension(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </GlassSheet>
  );
}
