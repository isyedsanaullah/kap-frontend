import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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

export default function MobileStockPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { openAddStock } = useMobileActions();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState(searchParams.get('filter') === 'low' ? 'low' : 'out');
  const [page, setPage] = useState(1);

  const loadStock = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedProducts();
        setProducts(Array.isArray(cached) ? cached : []);
        return;
      }
      const res = await service.getProducts({ limit: 5000 });
      const list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
      setProducts(list);
    } catch {
      const cached = await getCachedProducts().catch(() => []);
      if (Array.isArray(cached) && cached.length) {
        setProducts(cached);
      } else {
        pop.error('Could not load stock');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStock(false);
    const onRefresh = () => loadStock(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadStock]);

  const counts = useMemo(() => {
    let out = 0;
    let low = 0;
    let inStock = 0;
    let totalUnits = 0;
    for (const p of products) {
      const s = Number(p.stock) || 0;
      totalUnits += Math.max(0, s);
      if (s <= 0) out += 1;
      else if (s < LOW_THRESHOLD) low += 1;
      else inStock += 1;
    }
    return { out, low, inStock, all: products.length, totalUnits };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        const s = Number(p.stock) || 0;
        if (tab === 'out' && s > 0) return false;
        if (tab === 'low' && (s <= 0 || s >= LOW_THRESHOLD)) return false;
        if (tab === 'in' && s < LOW_THRESHOLD) return false;
        if (!q) return true;
        return (
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q) ||
          String(p.dimensions || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
  }, [products, search, tab]);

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
        placeholder="Search stock items..."
        onRefresh={() => loadStock(true)}
        refreshing={refreshing}
        onAdd={() => openAddStock()}
        addLabel="Add stock"
      />

      <MobileListChips
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(1);
        }}
        options={[
          { id: 'out', label: 'Out', count: counts.out },
          { id: 'low', label: 'Low', count: counts.low },
          { id: 'in', label: 'In stock', count: counts.inStock },
          { id: 'all', label: 'All', count: counts.all },
        ]}
      />

      {!loading && (
        <MobileListSummary
          items={[
            { label: 'Out of stock', value: fmt(counts.out) },
            { label: 'Low stock', value: fmt(counts.low) },
            { label: 'Units', value: fmt(counts.totalUnits) },
          ]}
        />
      )}

      {loading ? (
        <MobileListSkeleton count={5} />
      ) : pageItems.length === 0 ? (
        <MobileListEmpty
          title={tab === 'out' ? 'No out-of-stock items' : 'No matching items'}
          subtitle={search ? 'Try a different search term.' : 'Everything looks stocked here.'}
        />
      ) : (
        <div className="space-y-2.5">
          {pageItems.map((p) => {
            const stock = Number(p.stock) || 0;
            const tag =
              stock <= 0
                ? { text: 'Out of stock', cls: 'mlist-tag--due' }
                : stock < LOW_THRESHOLD
                  ? { text: `${stock} left`, cls: 'mlist-tag--warn' }
                  : { text: `${stock} units`, cls: 'mlist-tag--ok' };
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
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`mlist-tag ${tag.cls} tabular-nums`}>{tag.text}</span>
                    <span className="text-[11.5px] font-semibold text-t-tertiary tabular-nums">
                      PKR {fmt(p.buyPrice)}
                    </span>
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
