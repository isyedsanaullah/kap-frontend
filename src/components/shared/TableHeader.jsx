import { Download04Icon } from '@hugeicons/core-free-icons';
import { Button } from '../ui/Button';

/**
 * TableHeader — Card Top Bar for Tables (Title, Count Pill, Selected Count, Export, Actions)
 */
export function TableHeader({
  title,
  totalCount,
  selectedCount = 0,
  onExport,
  actions,
  className = '',
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 px-6 max-md:px-4 py-4 border-b border-s-subtle bg-b-surface2 ${className}`.trim()}>
      <div className="flex items-center gap-2.5 min-w-0">
        {title && <h3 className="text-h6 text-t-primary truncate">{title}</h3>}
        {totalCount !== undefined && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-b-surface1 border border-s-subtle text-t-secondary tabular-nums">
            {totalCount}
          </span>
        )}
        {selectedCount > 0 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent-text)]">
            {selectedCount} selected
          </span>
        )}
      </div>

      {(onExport || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {onExport && (
            <Button size="sm" variant="white" icon={Download04Icon} onClick={onExport}>
              Export
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}

export default TableHeader;
