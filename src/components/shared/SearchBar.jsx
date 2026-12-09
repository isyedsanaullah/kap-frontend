import { Search01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Pill Search Input Bar with Clear Button
 */
export function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search...',
  className = '',
}) {
  return (
    <div
      className={`relative flex items-center flex-1 min-w-[200px] h-12 px-4.5 rounded-3xl bg-b-surface2 border border-s-subtle text-body-2 text-t-primary focus-within:border-s-focus shadow-widget transition-all ${className}`.trim()}
    >
      <HugeIcon icon={Search01Icon} size={18} className="mr-2.5 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent outline-none placeholder:text-t-tertiary"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="p-1 rounded-full text-t-secondary hover:text-t-primary cursor-pointer shrink-0"
        >
          <HugeIcon icon={Cancel01Icon} size={15} tone="inherit" />
        </button>
      )}
    </div>
  );
}

export default SearchBar;
