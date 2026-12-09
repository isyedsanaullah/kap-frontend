import { Checkbox } from '../ui/Checkbox';
import { SkeletonTable } from '../ui/Skeleton';
import { EmptyState } from './EmptyState';

const HIDE_CLASSES = {
  md: 'max-md:hidden',
  lg: 'max-lg:hidden',
};

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/**
 * Generic Responsive DataTable
 * - Renders desktop/tablet table (`md+`) and stacked mobile cards (`< md`) when `renderMobileCard` is provided.
 */
export function DataTable({
  columns = [],
  rows = [],
  rowKey = '_id',
  onRowClick,
  loading = false,
  emptyState,
  renderMobileCard,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  onToggleAll,
  className = '',
}) {
  const getKey = (row, idx) => (typeof rowKey === 'function' ? rowKey(row, idx) : row?.[rowKey] ?? idx);

  if (loading) {
    return <SkeletonTable rows={5} />;
  }

  if (!rows || rows.length === 0) {
    if (emptyState && typeof emptyState === 'object' && !emptyState.$$typeof) {
      return <EmptyState {...emptyState} />;
    }
    return emptyState || <EmptyState />;
  }

  const allSelected = selectable && rows.length > 0 && rows.every((r, idx) => selectedIds.includes(getKey(r, idx)));

  return (
    <div className={className}>
      {renderMobileCard && (
        <div className="md:hidden divide-y divide-s-subtle">
          {rows.map((row, idx) => (
            <div
              key={getKey(row, idx)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`p-4 ${onRowClick ? 'cursor-pointer active:bg-b-highlight/70 transition-colors' : ''}`}
            >
              {renderMobileCard(row, idx)}
            </div>
          ))}
        </div>
      )}

      <div className={`overflow-x-auto ${renderMobileCard ? 'hidden md:block' : ''}`}>
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-s-subtle text-caption font-semibold text-t-tertiary uppercase tracking-wider bg-b-depth2/50">
              {selectable && (
                <th className="py-3.5 pl-6 pr-2 w-10">
                  <Checkbox checked={allSelected} onChange={onToggleAll} ariaLabel="Select all rows" />
                </th>
              )}
              {columns.map((col, idx) => {
                const isFirst = !selectable && idx === 0;
                const isLast = idx === columns.length - 1;
                const hideCls = col.hideBelow ? HIDE_CLASSES[col.hideBelow] || '' : '';
                const alignCls = ALIGN_CLASSES[col.align || 'left'] || 'text-left';
                return (
                  <th
                    key={col.key || idx}
                    className={`py-3.5 px-3 ${isFirst ? 'pl-6' : ''} ${isLast ? 'pr-6' : ''} ${alignCls} ${hideCls} ${
                      col.headerClassName || ''
                    }`.trim()}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-s-subtle text-body-2">
            {rows.map((row, rIdx) => {
              const id = getKey(row, rIdx);
              const isSelected = selectable && selectedIds.includes(id);
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`group transition-colors ${onRowClick ? 'cursor-pointer hover:bg-b-highlight' : 'hover:bg-b-highlight/50'}`}
                >
                  {selectable && (
                    <td className="py-4 pl-6 pr-2" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={isSelected} onChange={() => onToggleSelect?.(id)} ariaLabel={`Select row ${id}`} />
                    </td>
                  )}
                  {columns.map((col, cIdx) => {
                    const isFirst = !selectable && cIdx === 0;
                    const isLast = cIdx === columns.length - 1;
                    const hideCls = col.hideBelow ? HIDE_CLASSES[col.hideBelow] || '' : '';
                    const alignCls = ALIGN_CLASSES[col.align || 'left'] || 'text-left';
                    return (
                      <td
                        key={col.key || cIdx}
                        className={`py-3.5 px-3 ${isFirst ? 'pl-6' : ''} ${isLast ? 'pr-6' : ''} ${alignCls} ${hideCls} ${
                          col.className || ''
                        }`.trim()}
                      >
                        {col.render ? col.render(row, rIdx) : row?.[col.key]}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
