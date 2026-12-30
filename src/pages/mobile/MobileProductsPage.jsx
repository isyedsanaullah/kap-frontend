import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { getCachedProducts } from '../../db/localDB';
import { useMobileActions } from '../../context/mobileActionsContext';
import {
  ListActionSvg,
  MobileListChips,
  MobileListEmpty,
  MobileListSearchBar,
  MobileListSkeleton,
  MobileListSummary,
} from './MobileListPrimitives';
import MobilePagination from './MobilePagination';
import { pop } from './pop';

const PAGE_SIZE = 20;
const LOW_THRESHOLD = 5;
const fmt = (v) => (Number(v) || 0).toLocaleString();

export default function MobileProductsPage() {
  const navigate = useNavigate();
  const { openAddProduct, openAddStock } = useMobileActions();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const loadProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedProducts();
        setProducts(Array.isArray(cached) ? cached : []);
        return;
      }
      const res = await service.getProducts({ page: 1, limit: 5000 });
      const list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
      setProducts(list);
    } catch {
      const cached = await getCachedProducts().catch(() => []);
      if (Array.isArray(cached) && cached.length) {
        setProducts(cached);
      } else {
        pop.error('Could not load products');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
    const onRefresh = () => loadProducts(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadProducts]);

  const counts = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    for (const p of products) {
      const s = Number(p.stock) || 0;
      if (s <= 0) out += 1;
      else if (s < LOW_THRESHOLD) low += 1;
      else inStock += 1;
    }
    return { all: products.length, inStock, low, out };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const s = Number(p.stock) || 0;
      if (filter === 'in' && s < LOW_THRESHOLD) return false;
      if (filter === 'low' && (s <= 0 || s >= LOW_THRESHOLD)) return false;
      if (filter === 'out' && s > 0) return false;
      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.dimensions || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <MobileListSearchBar
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Search product or category..."
        onRefresh={() => loadProducts(true)}
        refreshing={refreshing}
        onAdd={() => openAddProduct()}
        addLabel="Add product"
      />

      <MobileListChips
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setPage(1);
        }}
        options={[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'in', label: 'In stock', count: counts.inStock },
          { id: 'low', label: 'Low', count: counts.low },
          { id: 'out', label: 'Out', count: counts.out },
        ]}
      />

      {!loading && (
        <MobileListSummary
          items={[
            { label: 'Products', value: fmt(counts.all) },
            { label: 'Low', value: fmt(counts.low) },
            { label: 'Out', value: fmt(counts.out) },
          ]}
        />
      )}

      {loading ? (
        <MobileListSkeleton count={5} />
      ) : pageItems.length === 0 ? (
        <MobileListEmpty
          title="No products found"
          subtitle={search ? 'Try a different search term.' : 'Tap + to add a product.'}
        />
      ) : (
        <div className="space-y-2.5">
          {pageItems.map((p) => {
            const stock = Number(p.stock) || 0;
            const tag =
              stock <= 0
                ? { text: 'Out', cls: 'mlist-tag--due' }
                : stock < LOW_THRESHOLD
                  ? { text: `${stock} low`, cls: 'mlist-tag--warn' }
                  : { text: `${stock} qty`, cls: 'mlist-tag--ok' };
            const meta = [p.category, p.dimensions].filter(Boolean).join(' · ');

            return (
              <div
                key={p._id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/products/${p._id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/products/${p._id}`);
                  }
                }}
                className="mlist-card is-tap"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-t-primary truncate">
                    {p.name || 'Product'}
                  </p>
                  {meta && (
                    <p className="text-[12px] text-t-secondary mt-0.5 truncate">{meta}</p>
                  )}
                  <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                    <span className="text-[12px] font-bold text-t-primary tabular-nums">
                      PKR {fmt(p.buyPrice)}
                    </span>
                    <span className={`mlist-tag ${tag.cls} tabular-nums`}>{tag.text}</span>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`Add stock for ${p.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddStock(p);
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="knc-icon-btn shrink-0"
                >
                  <ListActionSvg name="stock" size={17} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <MobilePagination
          currentPage={current}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </div>
  );
}
