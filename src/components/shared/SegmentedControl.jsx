import { HugeIcon } from '../icons/HugeIcon';

/**
 * SegmentedControl — Pill filter/range switcher (scrolls horizontally on narrow phones)
 */
export function SegmentedControl({ items = [], value, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1.5 rounded-full bg-b-depth2 border border-s-subtle shadow-widget ${className}`.trim()}
    >
      {items.map((item) => {
        const id = typeof item === 'object' ? item.id ?? item.value : item;
        const label = typeof item === 'object' ? item.label : item;
        const icon = typeof item === 'object' ? item.icon : undefined;
        const count = typeof item === 'object' ? item.count : undefined;
        const active = id === value;

        return (
          <button
            key={String(id)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(id)}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full text-caption font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              active
                ? 'bg-b-surface2 text-t-primary shadow-widget border border-s-subtle'
                : 'border border-transparent text-t-secondary hover:text-t-primary'
            }`}
          >
            {icon && <HugeIcon icon={icon} size={15} active={active} />}
            <span>{label}</span>
            {count !== undefined && (
              <span
                className={`px-1.5 py-0.25 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                  active ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-b-surface1 text-t-tertiary'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
