import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Add01Icon,
  Cancel01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  Search01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { getCachedCustomers, getCachedProducts } from '../../db/localDB';
import { BottomSheet, Label } from '../ui';
import SegmentedControl from '../shared/SegmentedControl';
import { EmptyState } from '../shared/EmptyState';
import { HugeIcon } from '../icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();

const stockBadge = (stock) => {
  const s = Number(stock) || 0;
  if (s <= 0) return { label: 'Out of Stock', variant: 'red' };
  if (s < 5) return { label: `Low (${s})`, variant: 'yellow' };
  return { label: `${fmt(s)} in stock`, variant: 'green' };
};

/**
 * 1-Tap Counter Lookup Sheet (< 768px)
 * Quickly check product buy price / stock level or customer due balance,
 * with instant handoff to + Stock, Receive Payment, or detail pages.
 */
export default function MobileSearchSheet({
  open = true,
  manageHistory = true,
  onClose,
  onSelectAddStock,
  onSelectReceivePayment,
  onNavigate,
}) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all'); // 'all' | 'products' | 'customers'
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef(null);

  const loadLookupData = useCallback(async () => {
    setLoading(true);
    try {
      if (!navigator.onLine) {
        const [cp, cc] = await Promise.all([getCachedProducts(), getCachedCustomers()]);
        setProducts(Array.isArray(cp) ? cp : []);
        setCustomers(Array.isArray(cc) ? cc : []);
        return;
      }

      const [prodRes, custRes] = await Promise.allSettled([
        service.getProducts({ limit: 5000 }),
        service.getCustomersForSale(),
      ]);

      if (prodRes.status === 'fulfilled') {
        const raw = prodRes.value;
        setProducts(Array.isArray(raw?.products) ? raw.products : Array.isArray(raw) ? raw : []);
      } else {
        setProducts((await getCachedProducts()) || []);
      }

      if (custRes.status === 'fulfilled') {
        const rawC = custRes.value;
        setCustomers(
          Array.isArray(rawC?.customers) ? rawC.customers : Array.isArray(rawC) ? rawC : []
        );
      } else {
        setCustomers((await getCachedCustomers()) || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    loadLookupData();
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [open, loadLookupData]);

  const q = query.trim().toLowerCase();
  const limit = q ? 25 : 10;

  const matchedProducts = useMemo(() => {
    if (tab === 'customers') return [];
    const list = q
      ? products.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.category?.toLowerCase().includes(q) ||
            p.dimensions?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q)
        )
      : products;
    return list.slice(0, limit);
  }, [products, q, tab, limit]);

  const matchedCustomers = useMemo(() => {
    if (tab === 'products') return [];
    const list = q
      ? customers.filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.phone?.toLowerCase().includes(q) ||
            c.companyName?.toLowerCase().includes(q)
        )
      : [...customers].sort(
          (a, b) => (Number(b.dueRemainings) || 0) - (Number(a.dueRemainings) || 0)
        );
    return list.slice(0, limit);
  }, [customers, q, tab, limit]);

  const hasResults = matchedProducts.length > 0 || matchedCustomers.length > 0;

  return (
    <BottomSheet
      open={open}
      manageHistory={manageHistory}
      onClose={onClose}
      title="Quick Lookup"
      subtitle="Check prices, stock levels & customer balances"
      maxHeightClass="max-h-[90dvh]"
    >
      <div className="space-y-4">
        <div className="relative flex items-center h-12 px-4 rounded-3xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary focus-within:border-s-focus">
          <HugeIcon icon={Search01Icon} size={18} className="mr-2.5 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Part name, dimensions, category or customer..."
            aria-label="Quick search products and customers"
            className="w-full min-w-0 bg-transparent outline-none placeholder:text-t-tertiary"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="p-1 rounded-full text-t-secondary hover:text-t-primary cursor-pointer"
            >
              <HugeIcon icon={Cancel01Icon} size={15} tone="inherit" />
            </button>
          )}
        </div>

        <SegmentedControl
          value={tab}
          onChange={setTab}
          className="w-full"
          items={[
            { id: 'all', label: 'All' },
            { id: 'products', label: 'Products' },
            { id: 'customers', label: 'Customers' },
          ]}
        />

        {loading ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-18 rounded-2xl bg-b-surface1 animate-pulse border border-s-subtle"
              />
            ))}
          </div>
        ) : !hasResults ? (
          <EmptyState
            icon={Search01Icon}
            title="No matches found"
            description="Try searching by part name, dimensions, or customer phone."
          />
        ) : (
          <div className="space-y-5">
            {matchedProducts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-t-tertiary">
                    <HugeIcon icon={PackageIcon} size={14} tone="inherit" />
                    Products ({matchedProducts.length})
                  </span>
                </div>

                {matchedProducts.map((p) => {
                  const badge = stockBadge(p.stock);
                  return (
                    <div
                      key={p._id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.();
                          onNavigate?.(`/products/${p._id}`);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-sub-title-2 font-bold text-t-primary truncate">
                          {p.name}
                        </p>
                        <p className="text-caption text-t-secondary truncate mt-0.5">
                          {[p.category, p.dimensions].filter(Boolean).join(' • ') || 'Catalog SKU'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <span className="font-mono text-caption font-bold text-t-primary tabular-nums">
                            PKR {fmt(p.buyPrice)}
                          </span>
                          <Label variant={badge.variant} className="!h-5 !text-[10px]">
                            {badge.label}
                          </Label>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectAddStock?.(p)}
                        className="inline-flex items-center gap-1 px-3 h-9 rounded-full bg-b-surface2 border border-s-stroke2 text-caption font-semibold text-t-primary hover:border-s-highlight shrink-0 cursor-pointer"
                      >
                        <HugeIcon icon={Add01Icon} size={14} tone="inherit" />
                        Stock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {matchedCustomers.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-t-tertiary">
                    <HugeIcon icon={UserGroupIcon} size={14} tone="inherit" />
                    Customers ({matchedCustomers.length})
                  </span>
                </div>

                {matchedCustomers.map((c) => {
                  const due = Number(c.dueRemainings) || 0;
                  return (
                    <div
                      key={c._id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.();
                          onNavigate?.(`/customers/${c._id}`);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-sub-title-2 font-bold text-t-primary truncate">
                          {c.name}
                        </p>
                        <p className="text-caption text-t-secondary truncate mt-0.5">
                          {c.companyName || c.phone || 'Customer account'}
                        </p>
                        <div className="mt-1.5">
                          <Label variant={due > 0 ? 'yellow' : 'green'} className="!h-5 !text-[10px]">
                            {due > 0 ? `Due PKR ${fmt(due)}` : 'Balance Clear'}
                          </Label>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectReceivePayment?.(c)}
                        className="inline-flex items-center gap-1 px-3 h-9 rounded-full bg-[var(--accent-soft)] text-caption font-semibold text-[var(--accent-text)] shrink-0 cursor-pointer"
                      >
                        <HugeIcon icon={MoneyReceive01Icon} size={14} tone="inherit" />
                        Receive
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
