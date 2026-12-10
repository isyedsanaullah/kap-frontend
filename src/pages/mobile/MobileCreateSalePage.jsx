import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedCustomers, getCachedProducts } from '../../db/localDB';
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

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [myProducts, setMyProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [addOpen, setAddOpen] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paidPadOpen, setPaidPadOpen] = useState(false);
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
    const load = async () => {
      setLoading(true);
      try {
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
    return () => {
      active = false;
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

  const totalAmount = useMemo(
    () =>
      [
        ...myProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
        ...customProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
      ].reduce((a, b) => a + b, 0),
    [myProducts, customProducts]
  );

  const openPaidPad = useCallback(() => {
    setPaidPadOpen(true);
    scrollFieldIntoView(paidFieldRef.current);
  }, []);

  const handleSubmit = async () => {
    if (inFlightRef.current || submitting) return;

    const nextErr = {
      customer: !selectedCustomer ? 'Select a customer.' : '',
      items: !myProducts.length && !customProducts.length ? 'Add at least one product.' : '',
    };
    if (nextErr.customer || nextErr.items) {
      setErrors(nextErr);
      setPaidPadOpen(false);
      return;
    }

    const paid = Number(paidAmount) || 0;
    const due = Math.max(totalAmount - paid, 0);
    let lastDueDate = null;
    if (due > 0) {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      lastDueDate = d.toISOString().split('T')[0];
    }

    const payload = {
      customer: selectedCustomer._id,
      paymentMethod,
      paidAmount: paid,
      lastDueDate,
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
        await addDraft(
          DRAFT_TYPES.CREATE_SALE,
          payload,
          `Sale PKR ${totalAmount.toLocaleString()} for ${selectedCustomer.name}`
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
    <div className={`space-y-4 ${paidPadOpen ? 'pb-64' : 'pb-6'}`}>
      <MobileSaleCustomerField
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
        paymentMethod={paymentMethod}
        onChangeMethod={(m) => {
          setPaidPadOpen(false);
          setPaymentMethod(m);
        }}
        paidAmount={paidAmount}
        paidPadOpen={paidPadOpen}
        paidFieldRef={paidFieldRef}
        onOpenPaidPad={openPaidPad}
        totalAmount={totalAmount}
        submitting={submitting}
        isOnline={isOnline}
        onSubmit={handleSubmit}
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

      {paidPadOpen ? (
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <NumberPad
            open
            value={paidAmount}
            decimals={2}
            onChange={(nextRaw) => setPaidAmount(nextRaw === '' ? '0' : nextRaw)}
            onDone={() => setPaidPadOpen(false)}
          />
        </div>
      ) : null}
    </div>
  );
}
