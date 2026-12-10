import { useMemo } from 'react';
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { ChangeIcon, IconActionButton } from './ActionIcons';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Top customer search & selection section for Phone Create Sale (`/sales/new`).
 */
export default function MobileSaleCustomerField({
  customers = [],
  loading = false,
  selectedCustomer = null,
  search = '',
  error = '',
  onSearchChange,
  onSelect,
  onClear,
}) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return [...customers]
        .sort((a, b) => (Number(b.dueRemainings) || 0) - (Number(a.dueRemainings) || 0))
        .slice(0, 8);
    }
    return customers
      .filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q) ||
          c.companyName?.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [customers, search]);

  if (selectedCustomer) {
    const due = Number(selectedCustomer.dueRemainings) || 0;
    return (
      <div className="kf-field bg-b-surface2 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className="block text-caption text-t-secondary">Customer</span>
          <span className="block mt-0.5 text-[16px] font-extrabold text-t-primary truncate">
            {selectedCustomer.name}
          </span>
          {due > 0 ? (
            <span className="block text-[12px] font-bold tabular-nums text-[#a9581a] dark:text-[#fbbf24]">
              Due PKR {fmt(due)}
            </span>
          ) : null}
        </div>
        <IconActionButton
          label="Change customer"
          variant="neutral"
          icon={<ChangeIcon />}
          onClick={onClear}
          className="!min-h-11 !min-w-11 !px-3"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className={`kf-field bg-b-surface2 flex items-center gap-2 ${error ? 'kf-err' : ''}`}>
        <HugeIcon icon={Search01Icon} size={18} className="shrink-0 text-t-secondary" />
        <div className="min-w-0 flex-1">
          <label htmlFor="cs-customer-search" className="block text-caption text-t-secondary">
            Customer
          </label>
          <input
            id="cs-customer-search"
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search name, phone or company"
            className="mt-0.5 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {search ? (
          <button
            type="button"
            onClick={() => onSearchChange?.('')}
            aria-label="Clear customer search"
            className="size-11 shrink-0 grid place-items-center text-t-secondary cursor-pointer"
          >
            <HugeIcon icon={Cancel01Icon} size={17} tone="inherit" />
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="px-1 text-[13px] font-bold text-[#dc2626]">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/75 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-4 text-center text-[14px] font-semibold text-t-secondary">
          No matching customers.
        </p>
      ) : (
        <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5">
          {filtered.map((c) => {
            const due = Number(c.dueRemainings) || 0;
            const secondary = c.companyName || c.phone || '';
            return (
              <button
                key={c._id}
                type="button"
                onClick={() => {
                  navigator.vibrate?.(6);
                  onSelect?.(c);
                }}
                className="kcalm-row bg-b-surface2 w-full text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-t-primary truncate">
                    {c.name}
                  </span>
                  {secondary ? (
                    <span className="block text-[12px] text-t-secondary truncate mt-0.5">
                      {secondary}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  {due > 0 ? (
                    <span className="text-[13px] font-bold text-[#a9581a] dark:text-[#fbbf24]">
                      PKR {fmt(due)}
                    </span>
                  ) : (
                    <span className="text-[12px] font-medium text-t-secondary">Clear</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
