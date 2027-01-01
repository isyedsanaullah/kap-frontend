import { useMemo } from 'react';
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { ChangeIcon, IconActionButton } from './ActionIcons';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const AMBER = 'text-[#a9581a] dark:text-[#fbbf24]';

/**
 * Top customer search & selection for Phone Create Sale.
 */
export default function MobileSaleCustomerField({
  saleCustomerMode = 'fixed',
  isWalkIn = false,
  onChangeSaleType,
  walkInName = '',
  onChangeWalkInName,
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
      .filter((c) => [c.name, c.phone, c.companyName].some((v) => v?.toLowerCase().includes(q)))
      .slice(0, 20);
  }, [customers, search]);

  const modeToggle =
    saleCustomerMode === 'both' ? (
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Customer type">
        <button
          type="button"
          aria-pressed={!isWalkIn}
          onClick={() => {
            navigator.vibrate?.(6);
            onChangeSaleType?.('fixed');
          }}
          className={`kf-key !min-h-[46px] text-[13px] font-extrabold cursor-pointer ${
            !isWalkIn ? 'kf-on' : 'bg-b-surface2 text-t-primary'
          }`}
        >
          Fixed Customer
        </button>
        <button
          type="button"
          aria-pressed={isWalkIn}
          onClick={() => {
            navigator.vibrate?.(6);
            onChangeSaleType?.('walkin');
          }}
          className={`kf-key !min-h-[46px] text-[13px] font-extrabold cursor-pointer ${
            isWalkIn ? 'kf-on' : 'bg-b-surface2 text-t-primary'
          }`}
        >
          Walk-in Sale
        </button>
      </div>
    ) : null;

  if (isWalkIn) {
    return (
      <div className="space-y-2.5">
        {modeToggle}
        <div className="kf-field bg-b-surface2">
          <label htmlFor="cs-walkin-name" className="block text-caption text-t-secondary">
            Customer name (optional)
          </label>
          <input
            id="cs-walkin-name"
            type="text"
            value={walkInName}
            onChange={(e) => onChangeWalkInName?.(e.target.value)}
            placeholder="Walk-in Customer (optional)"
            className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        <p className="px-1 text-[12px] font-semibold text-t-secondary">
          Direct invoice &amp; full payment · No customer record saved
        </p>
      </div>
    );
  }

  if (selectedCustomer) {
    const due = Number(selectedCustomer.dueRemainings) || 0;
    return (
      <div className="space-y-2.5">
        {modeToggle}
        <div className="kf-field kf-row bg-b-surface2">
          <div className="min-w-0 flex-1">
            <span className="block text-[17px] font-extrabold text-t-primary truncate">{selectedCustomer.name}</span>
            <span className={`block text-[13px] font-bold tabular-nums ${due > 0 ? AMBER : 'text-t-secondary'}`}>
              {due > 0 ? `Due PKR ${fmt(due)}` : 'Clear'}
            </span>
          </div>
          <IconActionButton label="Change customer" variant="neutral" icon={<ChangeIcon />} onClick={onClear} className="!min-h-11 !min-w-11 !px-3" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {modeToggle}
      <div className={`kf-field ksearch bg-b-surface2 ${error ? 'kf-err' : ''}`}>
        <HugeIcon icon={Search01Icon} size={19} className="shrink-0 text-t-secondary" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search customer"
          aria-label="Search customer by name, phone or company"
          className="h-11 w-full min-w-0 bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
        />
        {search ? (
          <button type="button" onClick={() => onSearchChange?.('')} aria-label="Clear customer search" className="size-11 shrink-0 grid place-items-center text-t-secondary">
            <HugeIcon icon={Cancel01Icon} size={17} tone="inherit" />
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="px-1 text-[13px] font-bold text-[#dc2626]">{error}</p>
      ) : null}

      {loading ? (
        [1, 2, 3].map((i) => <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/75 animate-pulse" />)
      ) : filtered.length === 0 ? (
        <p className="py-4 text-center text-[14px] font-semibold text-t-secondary">No matching customers.</p>
      ) : (
        filtered.map((c) => {
          const due = Number(c.dueRemainings) || 0;
          return (
            <button
              key={c._id}
              type="button"
              onClick={() => {
                navigator.vibrate?.(6);
                onSelect?.(c);
              }}
              className="kcalm-row bg-b-surface2 w-full text-left flex items-center gap-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-t-primary truncate">{c.name}</span>
                <span className="block text-[12px] text-t-secondary truncate">{c.companyName || c.phone}</span>
              </span>
              <span className={`text-[13px] font-bold tabular-nums ${due > 0 ? AMBER : 'text-t-secondary'}`}>
                {due > 0 ? `PKR ${fmt(due)}` : 'Clear'}
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}
