import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import service from '../../api/service';
import { getCachedCustomers } from '../../db/localDB';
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
const fmt = (v) => (Number(v) || 0).toLocaleString();

export default function MobileCustomersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openAddCustomer, openReceivePayment } = useMobileActions();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const loadCustomers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedCustomers();
        setCustomers(Array.isArray(cached) ? cached : []);
        return;
      }
      const res = await service.getCustomersForSale();
      const list = Array.isArray(res?.customers) ? res.customers : Array.isArray(res) ? res : [];
      setCustomers(list);
    } catch {
      const cached = await getCachedCustomers().catch(() => []);
      if (Array.isArray(cached) && cached.length) {
        setCustomers(cached);
      } else {
        pop.error('Could not load customers');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers(false);
    const onRefresh = () => loadCustomers(true);
    window.addEventListener('kap-mobile-refresh', onRefresh);
    return () => window.removeEventListener('kap-mobile-refresh', onRefresh);
  }, [loadCustomers]);

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      openAddCustomer();
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, openAddCustomer]);

  const counts = useMemo(() => {
    let withDue = 0;
    let clear = 0;
    let totalDue = 0;
    for (const c of customers) {
      const due = Number(c.dueRemainings) || 0;
      if (due > 0) {
        withDue += 1;
        totalDue += due;
      } else {
        clear += 1;
      }
    }
    return { all: customers.length, withDue, clear, totalDue };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        const due = Number(c.dueRemainings) || 0;
        if (filter === 'due' && due <= 0) return false;
        if (filter === 'clear' && due > 0) return false;
        if (!q) return true;
        return (
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.phone || '').toLowerCase().includes(q) ||
          String(c.companyName || '').toLowerCase().includes(q) ||
          String(c.address || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (Number(b.dueRemainings) || 0) - (Number(a.dueRemainings) || 0));
  }, [customers, search, filter]);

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
        placeholder="Search name, phone or shop..."
        onRefresh={() => loadCustomers(true)}
        refreshing={refreshing}
        onAdd={() => openAddCustomer()}
        addLabel="Add customer"
      />

      <MobileListChips
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setPage(1);
        }}
        options={[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'due', label: 'With due', count: counts.withDue },
          { id: 'clear', label: 'Clear', count: counts.clear },
        ]}
      />

      {!loading && (
        <MobileListSummary
          items={[
            { label: 'Customers', value: fmt(filtered.length) },
            { label: 'Total due', value: `PKR ${fmt(counts.totalDue)}` },
          ]}
        />
      )}

      {loading ? (
        <MobileListSkeleton count={5} />
      ) : pageItems.length === 0 ? (
        <MobileListEmpty
          title="No customers found"
          subtitle={search ? 'Try a different search term.' : 'Tap + to add a customer.'}
        />
      ) : (
        <div className="space-y-2.5">
          {pageItems.map((c) => {
            const due = Number(c.dueRemainings) || 0;
            const meta = [c.companyName, c.phone].filter(Boolean).join(' · ');

            return (
              <div
                key={c._id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/customers/${c._id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/customers/${c._id}`);
                  }
                }}
                className="mlist-card is-tap"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-t-primary truncate">
                    {c.name || 'Customer'}
                  </p>
                  {meta && (
                    <p className="text-[12px] text-t-secondary mt-0.5 truncate">{meta}</p>
                  )}
                  <div className="mt-1.5">
                    {due > 0 ? (
                      <span className="mlist-tag mlist-tag--due tabular-nums">
                        Due PKR {fmt(due)}
                      </span>
                    ) : (
                      <span className="mlist-tag mlist-tag--ok">Clear</span>
                    )}
                  </div>
                </div>

                {due > 0 && (
                  <button
                    type="button"
                    aria-label={`Receive payment from ${c.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openReceivePayment(c);
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="knc-icon-btn shrink-0"
                  >
                    <ListActionSvg name="payment" size={17} />
                  </button>
                )}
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
