// src/pages/sales/SaleEdit.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import service from '../../api/service';
import ContentArea from '../../components/layout/ContentArea';
import { usePageHeader } from '../../context/headerContext';
import { Button } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { useToast } from '../../components/shared/toastContext';
import SaleCustomerCard from '../../features/sales/components/SaleCustomerCard';
import SaleInventoryItemsCard from '../../features/sales/components/SaleInventoryItemsCard';
import SaleCustomItemsCard from '../../features/sales/components/SaleCustomItemsCard';
import SalePaymentSummaryCard from '../../features/sales/components/SalePaymentSummaryCard';

const newMyProduct = () => ({ product: '', quantitySold: 1, salePrice: 0, originalPrice: 0 });
const newCustomProd = () => ({ name: '', quantitySold: 1, salePrice: 0, originalPrice: 0 });

export default function SaleEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { toast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [saleCustomerMode, setSaleCustomerMode] = useState('fixed');
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [myProducts, setMyProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState(0);
  const [lastDueDate, setLastDueDate] = useState('');
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Load initial data */
  useEffect(() => {
    const load = async () => {
      try {
        const [custRes, prodRes, compRes] = await Promise.allSettled([
          service.getCustomersForSale(),
          service.getProducts({ limit: 9999 }),
          service.getCompany(),
        ]);
        if (custRes.status === 'rejected' || prodRes.status === 'rejected') {
          throw new Error('Failed to load data');
        }
        const custList = Array.isArray(custRes.value)
          ? custRes.value
          : Array.isArray(custRes.value?.customers)
            ? custRes.value.customers
            : Array.isArray(custRes.value?.data)
              ? custRes.value.data
              : [];
        setCustomers(custList);
        const prodList = Array.isArray(prodRes.value?.products)
          ? prodRes.value.products
          : Array.isArray(prodRes.value?.data)
            ? prodRes.value.data
            : Array.isArray(prodRes.value)
              ? prodRes.value
              : [];
        setProducts(prodList);

        const mode =
          compRes.status === 'fulfilled'
            ? compRes.value?.settings?.saleCustomerMode || 'fixed'
            : 'fixed';
        setSaleCustomerMode(mode);

        if (isEdit) {
          const sale = await service.getSaleById(id);
          if (!sale.customer) {
            setIsWalkIn(true);
            setWalkInName(sale.walkInCustomerName || '');
            setSelectedCustomer(null);
          } else {
            setIsWalkIn(false);
            setSelectedCustomer(sale.customer);
          }
          setMyProducts(
            sale.myProducts?.map((i) => ({
              product: i.product?._id || i.product,
              quantitySold: i.quantitySold,
              salePrice: i.salePrice,
              originalPrice: i.originalPrice ?? i.product?.buyPrice ?? 0,
            })) || []
          );
          setCustomProducts(sale.customProducts || []);
          setPaymentMethod(sale.paymentMethod || 'Cash');
          setPaidAmount(sale.paidAmount || 0);
          setLastDueDate(sale.lastDueDate ? sale.lastDueDate.split('T')[0] : '');
          if (Number(sale.discountAmount || 0) > 0 && sale.discountType && sale.discountType !== 'none') {
            setDiscountEnabled(true);
            setDiscountType(sale.discountType);
            setDiscountValue(String(sale.discountValue ?? ''));
          } else {
            setDiscountEnabled(false);
            setDiscountType('percent');
            setDiscountValue('');
          }
        } else {
          setIsWalkIn(mode === 'walkin');
        }
      } catch {
        setError('Failed to load data');
      }
    };
    load();
  }, [id, isEdit]);

  /* Live totals */
  const subtotalAmount = [
    ...myProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
    ...customProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
  ].reduce((a, b) => a + b, 0);

  const discountAmount = (() => {
    if (!discountEnabled) return 0;
    const raw = Number(discountValue) || 0;
    if (raw <= 0 || subtotalAmount <= 0) return 0;
    if (discountType === 'percent') {
      const pct = Math.min(100, Math.max(0, raw));
      return Math.round(((subtotalAmount * pct) / 100) * 100) / 100;
    }
    return Math.round(Math.min(subtotalAmount, Math.max(0, raw)) * 100) / 100;
  })();

  const totalAmount = Math.max(0, Math.round((subtotalAmount - discountAmount) * 100) / 100);

  const effectivePaidAmount = isWalkIn ? totalAmount : Number(paidAmount) || 0;
  const dueAmount = isWalkIn ? 0 : Math.max(totalAmount - effectivePaidAmount, 0);

  const paymentStatus = isWalkIn
    ? 'Fully Paid'
    : effectivePaidAmount >= totalAmount && totalAmount > 0
      ? 'Fully Paid'
      : effectivePaidAmount > 0
        ? 'Partial'
        : 'Unpaid';

  /* Row helpers */
  const updateMyProduct = (idx, key, val) =>
    setMyProducts((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: val } : r)));

  const updateCustomProduct = (idx, key, val) =>
    setCustomProducts((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: val } : r)));

  /* Filtered customers */
  const filteredCustomers = customers.filter((c) => {
    if (!customerSearch.trim()) return true;
    const q = customerSearch.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.companyName?.toLowerCase().includes(q)
    );
  });

  /* Submit */
  const handleSubmit = async () => {
    setError(null);
    if (!isWalkIn && !selectedCustomer) return setError('Please select a customer.');
    if (!myProducts.length && !customProducts.length) return setError('Add at least one product.');
    for (const r of myProducts) {
      if (!r.product) return setError('Select a product for every inventory row.');
      if (!r.quantitySold || r.quantitySold < 1) return setError('Quantity must be at least 1.');
      if (r.salePrice === '' || r.salePrice === null || Number(r.salePrice) < 0) {
        return setError('Sale price must be 0 or more.');
      }
    }

    // Auto-set due date to +7 days if there's a balance due but no date chosen
    const autoDate = isWalkIn
      ? null
      : (() => {
          if (lastDueDate) return lastDueDate;
          const due = Math.max(totalAmount - (Number(paidAmount) || 0), 0);
          if (due > 0) {
            const d = new Date();
            d.setDate(d.getDate() + 7);
            return d.toISOString().split('T')[0];
          }
          return null;
        })();

    const payload = {
      customer: isWalkIn ? null : selectedCustomer._id,
      isWalkIn,
      walkInCustomerName: isWalkIn ? walkInName.trim() : '',
      paymentMethod,
      paidAmount: isWalkIn ? totalAmount : Number(paidAmount) || 0,
      lastDueDate: autoDate,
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
        quantitySold: Number(r.quantitySold),
        salePrice: Number(r.salePrice),
        originalPrice: Number(r.originalPrice) || 0,
      })),
    };

    try {
      setLoading(true);
      if (isEdit) {
        await service.updateSale(id, payload);
        toast.success('Sale updated.');
      } else {
        await service.createSale(payload);
        toast.success('Sale created.');
      }
      navigate('/sales');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save sale.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const canSubmit =
    Boolean(isWalkIn || selectedCustomer) &&
    Boolean(myProducts.length || customProducts.length) &&
    !loading;

  usePageHeader({
    title: isEdit ? 'Edit Sale' : 'Create Sale',
    backTo: isEdit ? `/sales/${id}` : '/sales',
  });

  return (
    <ContentArea>
      {error && (
        <AlertBox
          variant="danger"
          title="Validation Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5">
          <SaleCustomerCard
            saleCustomerMode={saleCustomerMode}
            isWalkIn={isWalkIn}
            isEdit={isEdit}
            walkInName={walkInName}
            onToggleWalkIn={(val) => setIsWalkIn(Boolean(val))}
            onChangeWalkInName={setWalkInName}
            selectedCustomer={selectedCustomer}
            customerSearch={customerSearch}
            filteredCustomers={filteredCustomers}
            onChangeSearch={setCustomerSearch}
            onSelectCustomer={(c) => {
              setSelectedCustomer(c);
              setCustomerSearch('');
            }}
            onClearCustomer={() => {
              setSelectedCustomer(null);
              setCustomerSearch('');
            }}
          />

          <SaleInventoryItemsCard
            rows={myProducts}
            allProducts={products}
            onAddRow={() => setMyProducts((p) => [...p, newMyProduct()])}
            onChangeRow={updateMyProduct}
            onRemoveRow={(idx) => setMyProducts((p) => p.filter((_, i) => i !== idx))}
          />

          <SaleCustomItemsCard
            rows={customProducts}
            onAddRow={() => setCustomProducts((p) => [...p, newCustomProd()])}
            onChangeRow={updateCustomProduct}
            onRemoveRow={(idx) => setCustomProducts((p) => p.filter((_, i) => i !== idx))}
          />
        </div>

        <SalePaymentSummaryCard
          isEdit={isEdit}
          isWalkIn={isWalkIn}
          paymentMethod={paymentMethod}
          onChangePaymentMethod={setPaymentMethod}
          paidAmount={isWalkIn ? totalAmount : paidAmount}
          onChangePaidAmount={setPaidAmount}
          lastDueDate={lastDueDate}
          onChangeLastDueDate={setLastDueDate}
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
          dueAmount={dueAmount}
          paymentStatus={paymentStatus}
          itemCount={myProducts.length + customProducts.length}
          selectedCustomerName={
            isWalkIn ? walkInName.trim() || 'Walk-in Customer' : selectedCustomer?.name
          }
          canSubmit={canSubmit}
          loading={loading}
          onSubmit={handleSubmit}
        />
      </div>
    </ContentArea>
  );
}
