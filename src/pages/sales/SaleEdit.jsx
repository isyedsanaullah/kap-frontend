// src/pages/sales/SaleEdit.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import service from '../../api/service';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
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
  const [myProducts, setMyProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState(0);
  const [lastDueDate, setLastDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Load initial data */
  useEffect(() => {
    const load = async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          service.getCustomersForSale(),
          service.getProducts({ limit: 9999 }),
        ]);
        const custList = Array.isArray(custRes)
          ? custRes
          : Array.isArray(custRes?.customers)
            ? custRes.customers
            : Array.isArray(custRes?.data)
              ? custRes.data
              : [];
        setCustomers(custList);
        const prodList = Array.isArray(prodRes?.products)
          ? prodRes.products
          : Array.isArray(prodRes?.data)
            ? prodRes.data
            : Array.isArray(prodRes)
              ? prodRes
              : [];
        setProducts(prodList);

        if (isEdit) {
          const sale = await service.getSaleById(id);
          setSelectedCustomer(sale.customer);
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
        }
      } catch {
        setError('Failed to load data');
      }
    };
    load();
  }, [id, isEdit]);

  /* Live totals */
  const totalAmount = [
    ...myProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
    ...customProducts.map((i) => (Number(i.salePrice) || 0) * (Number(i.quantitySold) || 0)),
  ].reduce((a, b) => a + b, 0);

  const dueAmount = Math.max(totalAmount - (Number(paidAmount) || 0), 0);

  const paymentStatus =
    Number(paidAmount) >= totalAmount && totalAmount > 0
      ? 'Fully Paid'
      : Number(paidAmount) > 0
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
    if (!selectedCustomer) return setError('Please select a customer.');
    if (!myProducts.length && !customProducts.length) return setError('Add at least one product.');
    for (const r of myProducts) {
      if (!r.product) return setError('Select a product for every inventory row.');
      if (!r.quantitySold || r.quantitySold < 1) return setError('Quantity must be at least 1.');
      if (r.salePrice === '' || r.salePrice === null || Number(r.salePrice) < 0) {
        return setError('Sale price must be 0 or more.');
      }
    }

    // Auto-set due date to +7 days if there's a balance due but no date chosen
    const autoDate = (() => {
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
      customer: selectedCustomer._id,
      paymentMethod,
      paidAmount: Number(paidAmount) || 0,
      lastDueDate: autoDate,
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

  const canSubmit = Boolean(selectedCustomer) && Boolean(myProducts.length || customProducts.length) && !loading;

  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <PageHeader
        breadcrumbs={
          isEdit
            ? [{ label: 'Sales', href: '/sales' }, { label: `Sale`, href: `/sales/${id}` }, { label: 'Edit' }]
            : [{ label: 'Sales', href: '/sales' }, { label: 'New Sale' }]
        }
        title={isEdit ? 'Edit Sale' : 'Create New Sale'}
        subtitle="Select customer, add inventory or custom items, and record payment"
        onNavigate={navigate}
        actions={
          <Button variant="stroke" size="sm" onClick={() => navigate('/sales')}>
            Back to Sales
          </Button>
        }
      />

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
          paymentMethod={paymentMethod}
          onChangePaymentMethod={setPaymentMethod}
          paidAmount={paidAmount}
          onChangePaidAmount={setPaidAmount}
          lastDueDate={lastDueDate}
          onChangeLastDueDate={setLastDueDate}
          totalAmount={totalAmount}
          dueAmount={dueAmount}
          paymentStatus={paymentStatus}
          itemCount={myProducts.length + customProducts.length}
          selectedCustomerName={selectedCustomer?.name}
          canSubmit={canSubmit}
          loading={loading}
          onSubmit={handleSubmit}
        />
      </div>
    </ContentArea>
  );
}
