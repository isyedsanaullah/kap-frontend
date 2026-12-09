import { HugeIcon } from '../icons/HugeIcon';
import { Percentage } from './Percentage';

/**
 * StatStrip — Horizontal 4-Column Divided KPI Strip
 */
export function StatStrip({ items = [], className = '' }) {
  const colsClass =
    items.length === 3
      ? 'sm:grid-cols-3'
      : items.length === 2
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div
      className={`card p-6 max-md:p-4 grid grid-cols-1 ${colsClass} gap-0 divide-y sm:divide-y-0 sm:divide-x divide-s-subtle ${className}`.trim()}
    >
      {items.map((item, idx) => (
        <div
          key={item.label || idx}
          onClick={item.onClick}
          className={`py-4 first:pt-0 last:pb-0 sm:py-0 sm:px-6 sm:first:pl-0 sm:last:pr-0 flex items-start justify-between gap-4 ${
            item.onClick ? 'cursor-pointer group' : ''
          }`}
        >
          <div className="min-w-0 flex-1">
            <span className="text-sub-title-2 text-t-secondary truncate block mb-2">{item.label}</span>
            <div className="text-h4 max-md:text-h5 font-bold text-t-primary tabular-nums truncate">{item.value}</div>
            {(item.delta !== undefined || item.subtitle) && (
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {item.delta !== undefined && <Percentage value={item.delta} />}
                {item.subtitle && <span className="text-caption text-t-tertiary">{item.subtitle}</span>}
              </div>
            )}
          </div>
          {item.icon && (
            <div className="flex items-center justify-center size-12 shrink-0 rounded-full bg-b-surface1 border border-s-subtle">
              <HugeIcon icon={item.icon} size={22} tone={item.tone || 'brand'} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default StatStrip;
