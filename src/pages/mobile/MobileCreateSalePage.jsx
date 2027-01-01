import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedCustomers, getCachedProducts, getMeta } from '../../db/localDB';
import MobileCreateSaleAddItemSheet from './MobileSaleAddItemSheet';
import MobileSaleCustomerField from './MobileSaleCustomerField';
import MobileSaleItemsList from './MobileSaleItemsList';
import MobileSalePaymentBar from './MobileSalePaymentBar';
import NumberPad from './NumberPad';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const unwrap = (res, key) => {
  if (Array.isArray(res?.[key])) return res[key];
  if (Array.isArray(res?.data)) return res.data;
  return Array.isArray(res) ? res : [];
};

/**
 * Dedicated Phone Create Sale Page (`/sales/new` on `< 768px`).
 */
export default function MobileCreateSalePage() {
  const navigate = useNavigate();
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saleCustomerMode, setSaleCustomerMode] = useState('fixed');
  const [saleType, setSaleType] = useState('fixed');
  const [walkInName, setWalkInName] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [myProducts, setMyProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [addOpen, setAddOpen] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paidPadOpen, setPaidPadOpen] = useState(false);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [errors, setErrors] = useState({ customer: '', items: '' });
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const ignoreDismissUntilRef = useRef(0);
  const paidFieldRef = useRef(null);

  useEffect(() => {
    if (paidPadOpen) {
      ignoreDismissUntilRef.current = Date.now() + 420;
    }
  }, [paidPadOpen]);

  useEffect(() => {
    let active = true;
    const applyMode = (modeRaw) => {
      const mode = modeRaw === 'walkin' || modeRaw === 'both' ? modeRaw : 'fixed';
      setSaleCustomerMode(mode);
      setSaleType((prev) => {
        if (mode === 'fixed') return 'fixed';
        if (mode === 'walkin') return 'walkin';
        return prev;
      });
    };
    const loadMode = async () => {
      const cachedComp = await getMeta('company_profile').catch(() => null);
      if (active && cachedComp?.settings?.saleCustomerMode) {
        applyMode(cachedComp.settings.saleCustomerMode);
      }
      if (!navigator.onLine) return;
      try {
        const comp = await service.getCompany();
        if (active && comp) {
          applyMode(comp.settings?.saleCustomerMode);
        }
      } catch {
        // keep cached / default 'fixed'
      }
    };
    const load = async () => {
      setLoading(true);
      try {
        loadMode();
        if (!navigator.onLine) {
          const [cc, cp] = await Promise.all([getCachedCustomers(), getCachedProducts()]);
          if (!active) return;
          setCustomers(Array.isArray(cc) ? cc : []);
          setProducts(Array.isArray(cp) ? cp : []);
          return;
        }
        const [custRes, prodRes] = await Promise.allSettled([
          service.getCustomersForSale(),
          service.getProducts({ limit: 5000 }),
        ]);
        if (!active) return;
        setCustomers(
          custRes.status === 'fulfilled'
            ? unwrap(custRes.value, 'customers')
            : (await getCachedCustomers()) || []
        );
        setProducts(
          prodRes.status === 'fulfilled'
            ? unwrap(prodRes.value, 'products')
            : (await getCachedProducts()) || []
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    window.addEventListener('company-updated', loadMode);
    return () => {
      active = false;
      window.removeEventListener('company-updated', loadMode);
    };
  }, []);

  useEffect(() => {
    if (!paidPadOpen) return undefined;
    const onScroll = () => {
      if (Date.now() > ignoreDismissUntilRef.current) {
        setPaidPadOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (!e.target.closest('[data-numpad-field], [data-numpad], [data-sale-submit]')) {
        setPaidPadOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [paidPadOpen]);

  const productsById = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p._id] = p;
    });
    return map;
  }, [products]);

  const subtotalAmount = useMemo(
    () =>
      [
        ...myProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
        ...customProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
      ].reduce((a, b) => a + b, 0),
    [myProducts, customProducts]
  );

  const discountAmount = useMemo(() => {
    if (!discountEnabled) return 0;
    const raw = Number(discountValue) || 0;
    if (raw <= 0 || subtotalAmount <= 0) return 0;
    if (discountType === 'percent') {
      const pct = Math.min(100, Math.max(0, raw));
      return Math.round(((subtotalAmount * pct) / 100) * 100) / 100;
    }
    return Math.round(Math.min(subtotalAmount, Math.max(0, raw)) * 100) / 100;
  }, [discountEnabled, discountType, discountValue, subtotalAmount]);

  const totalAmount = useMemo(
    () => Math.max(0, Math.round((subtotalAmount - discountAmount) * 100) / 100),
    [subtotalAmount, discountAmount]
  );

  const isWalkIn =
    saleCustomerMode === 'walkin' || (saleCustomerMode === 'both' && saleType === 'walkin');

  useEffect(() => {
    if (isWalkIn && paidPadOpen) {
      setPaidPadOpen(false);
    }
  }, [isWalkIn, paidPadOpen]);

  const openPaidPad = useCallback(() => {
    if (isWalkIn) return;
    setPaidPadOpen(true);
    scrollFieldIntoView(paidFieldRef.current);
  }, [isWalkIn]);

  const handleSubmit = async () => {
    if (inFlightRef.current || submitting) return;

    const nextErr = {
      customer: !isWalkIn && !selectedCustomer ? 'Select a customer.' : '',
      items: !myProducts.length && !customProducts.length ? 'Add at least one product.' : '',
    };
    if (nextErr.customer || nextErr.items) {
      setErrors(nextErr);
      setPaidPadOpen(false);
      return;
    }

    const cleanWalkInName = walkInName.trim();
    const paid = isWalkIn ? totalAmount : Number(paidAmount) || 0;
    const due = isWalkIn ? 0 : Math.max(totalAmount - paid, 0);
    let lastDueDate = null;
    if (!isWalkIn && due > 0) {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      lastDueDate = d.toISOString().split('T')[0];
    }

    const payload = {
      customer: isWalkIn ? null : selectedCustomer._id,
      isWalkIn,
      walkInCustomerName: isWalkIn ? cleanWalkInName : '',
      paymentMethod,
      paidAmount: paid,
      lastDueDate,
      discountType: discountEnabled && discountAmount > 0 ? discountType : 'none',
      discountValue: discountEnabled && discountAmount > 0 ? Number(discountValue) || 0 : 0,
      myProducts: myProducts.map((r) => ({
        product: r.product,
        quantitySold: Number(r.quantitySold),
        salePrice: Number(r.salePrice),
        originalPrice: Number(r.originalPrice) || 0,
      })),
      customProducts: customProducts.map((r) => ({
        name: r.name,
        dimension: r.dimension || '',
        quantitySold: Number(r.quantitySold),
        salePrice: Number(r.salePrice),
        originalPrice: Number(r.originalPrice) || 0,
      })),
    };

    setErrors({ customer: '', items: '' });
    setPaidPadOpen(false);
    inFlightRef.current = true;
    setSubmitting(true);

    try {
      if (!isOnline) {
        const draftLabelName = isWalkIn
          ? cleanWalkInName || 'Walk-in Customer'
          : selectedCustomer.name;
        await addDraft(
          DRAFT_TYPES.CREATE_SALE,
          payload,
          `Sale PKR ${totalAmount.toLocaleString()} for ${draftLabelName}`
        );
        pop.draft('Saved as draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        navigate('/sales');
        return;
      }

      await service.createSale(payload);
      pop.added('Sale created');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      navigate('/sales');
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Something went wrong');
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className={`space-y-4 ${paidPadOpen ? 'pb-80' : 'pb-6'}`}>
      <MobileSaleCustomerField
        saleCustomerMode={saleCustomerMode}
        isWalkIn={isWalkIn}
        onChangeSaleType={(next) => {
          setSaleType(next);
          setErrors((e) => ({ ...e, customer: '' }));
          if (next === 'walkin') {
            setPaidPadOpen(false);
          }
        }}
        walkInName={walkInName}
        onChangeWalkInName={setWalkInName}
        customers={customers}
        loading={loading}
        selectedCustomer={selectedCustomer}
        search={customerSearch}
        error={errors.customer}
        onSearchChange={setCustomerSearch}
        onSelect={(c) => {
          setSelectedCustomer(c);
          setCustomerSearch('');
          setErrors((e) => ({ ...e, customer: '' }));
        }}
        onClear={() => {
          setSelectedCustomer(null);
          setCustomerSearch('');
        }}
      />

      <MobileSaleItemsList
        myProducts={myProducts}
        customProducts={customProducts}
        productsById={productsById}
        error={errors.items}
        onOpenAdd={() => {
          setPaidPadOpen(false);
          setAddOpen(true);
        }}
        onChangeMyQty={(idx, nextQty) =>
          setMyProducts((prev) =>
            prev.map((it, i) => (i === idx ? { ...it, quantitySold: nextQty } : it))
          )
        }
        onChangeCustomQty={(idx, nextQty) =>
          setCustomProducts((prev) =>
            prev.map((it, i) => (i === idx ? { ...it, quantitySold: nextQty } : it))
          )
        }
        onRemoveMy={(idx) => setMyProducts((prev) => prev.filter((_, i) => i !== idx))}
        onRemoveCustom={(idx) => setCustomProducts((prev) => prev.filter((_, i) => i !== idx))}
      />

      <MobileSalePaymentBar
        isWalkIn={isWalkIn}
        paymentMethod={paymentMethod}
        onChangeMethod={(m) => {
          setPaidPadOpen(false);
          setPaymentMethod(m);
        }}
        paidAmount={paidAmount}
        paidPadOpen={paidPadOpen}
        paidFieldRef={paidFieldRef}
        onOpenPaidPad={openPaidPad}
        subtotalAmount={subtotalAmount}
        discountEnabled={discountEnabled}
        onToggleDiscount={(next) => {
          setDiscountEnabled(next);
          if (!next) setDiscountValue('');
        }}
        discountType={discountType}
        onChangeDiscountType={setDiscountType}
        discountValue={discountValue}
        onChangeDiscountValue={setDiscountValue}
        discountAmount={discountAmount}
        totalAmount={totalAmount}
        submitting={submitting}
        isOnline={isOnline}
        onSubmit={handleSubmit}
        pad={
          paidPadOpen ? (
            <NumberPad
              open
              value={paidAmount}
              decimals={2}
              onChange={(nextRaw) => setPaidAmount(nextRaw === '' ? '0' : nextRaw)}
              onDone={() => setPaidPadOpen(false)}
            />
          ) : null
        }
      />

      <MobileCreateSaleAddItemSheet
        open={addOpen}
        products={products}
        loadingProducts={loading}
        onAddMyProduct={(item) => {
          setMyProducts((prev) => [...prev, item]);
          setErrors((e) => ({ ...e, items: '' }));
        }}
        onAddCustomProduct={(item) => {
          setCustomProducts((prev) => [...prev, item]);
          setErrors((e) => ({ ...e, items: '' }));
        }}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
}
