/**
 * Shared calm frosted-glass primitives for phone list views:
 * All Sales, All Customers, All Products, Stock, All Payments.
 * Icons are strictly for action controls — zero icons inside list card content.
 */

export function ListActionSvg({ name, size = 17, className = '' }) {
  const paths = {
    plus: 'M12 5v14M5 12h14',
    refresh: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
    close: 'M6 6l12 12M18 6L6 18',
    payment: 'M3 7h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 4h18M7 15h4',
    stock: 'M3.5 10h17v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V10ZM12 2.5v5.5M9.2 5.2h5.6',
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d={paths[name] || paths.plus}
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MobileListSearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  onRefresh,
  refreshing = false,
  onAdd,
  addLabel = 'Add',
}) {
  return (
    <div className="mlist-search-row">
      <div className="mlist-search">
        <ListActionSvg name="search" size={16} />
        <input
          type="text"
          enterKeyHint="search"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange?.('')}
            className="mlist-search-clear"
          >
            <ListActionSvg name="close" size={15} />
          </button>
        ) : null}
      </div>

      {onRefresh && (
        <button
          type="button"
          aria-label="Refresh list"
          disabled={refreshing}
          onClick={onRefresh}
          className="knc-icon-btn shrink-0"
        >
          <ListActionSvg
            name="refresh"
            size={17}
            className={refreshing ? 'kai-spin' : ''}
          />
        </button>
      )}

      {onAdd && (
        <button
          type="button"
          aria-label={addLabel}
          onClick={onAdd}
          className="knc-icon-btn shrink-0"
        >
          <ListActionSvg name="plus" size={18} />
        </button>
      )}
    </div>
  );
}

export function MobileListChips({ options = [], value, onChange }) {
  return (
    <div className="mlist-chips no-scrollbar" role="tablist" aria-label="Filter list">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(opt.id)}
            className={`mlist-chip ${active ? 'is-on' : ''}`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="mlist-chip-count">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function MobileListSummary({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="mlist-summary">
      {items.map((item) => (
        <div key={item.label} className="mlist-summary-item">
          <span className="mlist-summary-label">{item.label}</span>
          <span className="mlist-summary-val">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export function MobileListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-2.5" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="mlist-skel" />
      ))}
    </div>
  );
}

export function MobileListEmpty({ title = 'No records found', subtitle = '' }) {
  return (
    <div className="mlist-empty">
      <p className="text-[14.5px] font-bold text-t-primary">{title}</p>
      {subtitle && <p className="text-[12.5px] text-t-secondary mt-1">{subtitle}</p>}
    </div>
  );
}
