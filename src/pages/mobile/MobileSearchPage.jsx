import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useMobileActions } from '../../context/mobileActionsContext';
import { getCachedCustomers, getCachedProducts, getCachedSales } from '../../db/localDB';
import MobileSearchBar from './MobileSearchBar';
import MobileSearchResults from './MobileSearchResults';
import MobileSearchShortcuts from './MobileSearchShortcuts';

/**
 * Dedicated Phone Search Page (`/search`, keeps MobileBottomBar visible).
 * Composes MobileSearchBar, 3 directory shortcuts (Customers / Sales / Products),
 * and searchable cards for Sales (invoice number), Customers, and Products.
 */
export default function MobileSearchPage() {
  const navigate = useNavigate();
  const { openReceivePayment, openAddStock } = useMobileActions();

  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (!navigator.onLine) {
        const [cp, cc, cs] = await Promise.all([
          getCachedProducts(),
          getCachedCustomers(),
          getCachedSales(),
        ]);
        setProducts(Array.isArray(cp) ? cp : []);
        setCustomers(Array.isArray(cc) ? cc : []);
        setSales(
          Array.isArray(cs)
            ? [...cs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            : []
        );
        return;
      }

      const [custRes, prodRes, salesRes] = await Promise.allSettled([
        service.getCustomersForSale(),
        service.getProducts({ limit: 5000 }),
        service.getSales({ page: 1, limit: 200 }),
      ]);

      if (custRes.status === 'fulfilled') {
        const raw = custRes.value;
        setCustomers(Array.isArray(raw?.customers) ? raw.customers : Array.isArray(raw) ? raw : []);
      } else {
        setCustomers((await getCachedCustomers()) || []);
      }

      if (prodRes.status === 'fulfilled') {
        const raw = prodRes.value;
        setProducts(Array.isArray(raw?.products) ? raw.products : Array.isArray(raw) ? raw : []);
      } else {
        setProducts((await getCachedProducts()) || []);
      }

      if (salesRes.status === 'fulfilled') {
        const raw = salesRes.value;
        setSales(Array.isArray(raw?.sales) ? raw.sales : Array.isArray(raw) ? raw : []);
      } else {
        const cachedSales = await getCachedSales().catch(() => []);
        setSales(
          Array.isArray(cachedSales)
            ? [...cachedSales].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            : []
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const onRefresh = () => loadData();
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadData]);

  const q = query.trim().toLowerCase();

  const matchedSales = useMemo(() => {
    if (!q) return sales.slice(0, 6);
    return sales
      .filter((s) => {
        const inv = (s.invoiceNumber || `INV-${String(s._id || '').slice(-6)}`).toLowerCase();
        return (
          inv.includes(q) ||
          String(s._id || '').toLowerCase().includes(q) ||
          s.customer?.name?.toLowerCase().includes(q) ||
          s.walkInCustomerName?.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [sales, q]);

  const matchedCustomers = useMemo(() => {
    const base = q
      ? customers.filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.phone?.toLowerCase().includes(q) ||
            c.companyName?.toLowerCase().includes(q)
        )
      : [...customers].sort(
          (a, b) => (Number(b.dueRemainings) || 0) - (Number(a.dueRemainings) || 0)
        );
    return base.slice(0, q ? 20 : 8);
  }, [customers, q]);

  const matchedProducts = useMemo(() => {
    const base = q
      ? products.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.category?.toLowerCase().includes(q) ||
            p.dimensions?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q)
        )
      : products;
    return base.slice(0, q ? 20 : 8);
  }, [products, q]);

  return (
    <div className="space-y-4">
      <MobileSearchBar
        query={query}
        onChange={setQuery}
        onClear={() => {
          setQuery('');
          inputRef.current?.focus();
        }}
        inputRef={inputRef}
      />

      <MobileSearchShortcuts
        onCustomers={() => navigate('/customers')}
        onSales={() => navigate('/sales')}
        onProducts={() => navigate('/products')}
      />

      <MobileSearchResults
        query={query}
        loading={loading}
        sales={matchedSales}
        customers={matchedCustomers}
        products={matchedProducts}
        onOpenSale={(s) => navigate(`/sales/${s._id}`)}
        onOpenCustomer={(c) => navigate(`/customers/${c._id}`)}
        onOpenProduct={(p) => navigate(`/products/${p._id}`)}
        onReceivePayment={(c) => openReceivePayment(c)}
        onAddStock={(p) => openAddStock(p)}
      />
    </div>
  );
}
