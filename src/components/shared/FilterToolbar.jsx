import { Add01Icon } from '@hugeicons/core-free-icons';
import { Button } from '../ui/Button';
import { SearchBar } from './SearchBar';

/**
 * FilterToolbar — Flexible Search + Slot Controls + Reset + Optional Primary Action
 */
export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  hasActiveFilters = false,
  onReset,
  primaryActionLabel,
  onPrimaryAction,
  children,
  className = '',
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`.trim()}>
      {onSearchChange !== undefined && (
        <SearchBar value={search} onChange={onSearchChange} placeholder={searchPlaceholder} className="max-w-md max-md:max-w-full" />
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {children}

        {hasActiveFilters && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="h-12 px-4 rounded-3xl bg-b-surface1 border border-s-subtle text-caption font-semibold text-t-secondary hover:text-t-primary cursor-pointer"
          >
            Reset
          </button>
        )}

        {primaryActionLabel && onPrimaryAction && (
          <Button variant="primary" icon={Add01Icon} onClick={onPrimaryAction}>
            {primaryActionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

export default FilterToolbar;
