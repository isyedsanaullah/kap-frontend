import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

/**
 * Sticky top search bar for the Phone Search page (`< 768px`).
 */
export default function MobileSearchBar({ query, onChange, onClear, inputRef }) {
  return (
    <div className="sticky top-0 z-20 pt-1 pb-2 bg-b-surface1/95 backdrop-blur-md">
      <div className="flex items-center gap-2.5 h-12 px-4 rounded-2xl bg-b-surface2 border border-s-stroke2 text-t-primary focus-within:border-s-focus shadow-widget">
        <HugeIcon icon={Search01Icon} size={18} className="shrink-0 text-t-secondary" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Search customer, product or INV-..."
          aria-label="Search customers, products or sales invoice"
          className="w-full min-w-0 bg-transparent text-[15px] font-semibold text-t-primary placeholder:text-t-tertiary outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="w-9 h-9 -mr-1.5 shrink-0 grid place-items-center rounded-xl text-t-secondary hover:text-t-primary cursor-pointer"
          >
            <HugeIcon icon={Cancel01Icon} size={16} tone="inherit" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
