import { useState } from 'react';
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import MobilePagination from '../../pages/mobile/MobilePagination';

/**
 * Core 2.0 Pill Pagination (desktop: numbered pills + Go-to jump; mobile: compact prev/next)
 */
export function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems,
  pageSize,
  onPageChange,
  className = '',
}) {
  const [jumpInput, setJumpInput] = useState('');

  if (!totalPages || totalPages <= 1) return null;

  const from = totalItems && pageSize ? (currentPage - 1) * pageSize + 1 : null;
  const to = totalItems && pageSize ? Math.min(currentPage * pageSize, totalItems) : null;

  const getPages = () => {
    const pages = new Set([1, totalPages]);
    for (let i = Math.max(1, currentPage - 1); i <= Math.min(totalPages, currentPage + 1); i += 1) {
      pages.add(i);
    }
    const sorted = [...pages].sort((a, b) => a - b);
    const result = [];
    for (let i = 0; i < sorted.length; i += 1) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('...');
      result.push(sorted[i]);
    }
    return result;
  };

  const handleJump = (e) => {
    e.preventDefault();
    const num = parseInt(jumpInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
      onPageChange?.(num);
      setJumpInput('');
    }
  };

  return (
    <>
      <MobilePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={onPageChange}
        className={className}
      />

      <div className={`hidden md:flex flex-row items-center justify-between gap-3 bg-b-surface2 border border-s-subtle px-5 py-3.5 rounded-3xl shadow-widget ${className}`.trim()}>
      <div className="text-caption text-t-secondary font-medium order-2 sm:order-1">
        {from && to && totalItems ? (
          <>
            Showing <span className="text-t-primary font-bold tabular-nums">{from}–{to}</span> of{' '}
            <span className="text-t-primary font-bold tabular-nums">{totalItems}</span>
          </>
        ) : (
          <>
            Page <span className="text-[var(--accent-text)] font-bold tabular-nums">{currentPage}</span> of{' '}
            <span className="text-t-primary font-bold tabular-nums">{totalPages}</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 order-1 sm:order-2">
        <button
          type="button"
          onClick={() => currentPage > 1 && onPageChange?.(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="flex items-center justify-center size-9 rounded-full border border-s-stroke2 bg-b-surface1 text-t-secondary hover:text-t-primary disabled:opacity-40 cursor-pointer"
        >
          <HugeIcon icon={ArrowLeft01Icon} size={16} tone="inherit" />
        </button>

        <span className="md:hidden px-2.5 text-caption font-bold tabular-nums text-t-primary">
          {currentPage} / {totalPages}
        </span>

        <div className="hidden md:flex items-center gap-1">
          {getPages().map((p, idx) =>
            p === '...' ? (
              <span key={`e-${idx}`} className="px-2 text-t-tertiary font-mono text-caption">
                ...
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange?.(p)}
                className={`size-9 rounded-full text-caption font-bold tabular-nums border transition-all cursor-pointer ${
                  currentPage === p
                    ? 'bg-primary-01 text-white dark:text-[#101010] border-primary-01 shadow-widget'
                    : 'bg-b-surface1 border-s-subtle text-t-secondary hover:text-t-primary'
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => currentPage < totalPages && onPageChange?.(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className="flex items-center justify-center size-9 rounded-full border border-s-stroke2 bg-b-surface1 text-t-secondary hover:text-t-primary disabled:opacity-40 cursor-pointer"
        >
          <HugeIcon icon={ArrowRight01Icon} size={16} tone="inherit" />
        </button>

        <form onSubmit={handleJump} className="hidden sm:flex items-center gap-1.5 ml-2 border-l border-s-subtle pl-3">
          <span className="text-[11px] uppercase font-bold tracking-wider text-t-tertiary">Go</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder={String(currentPage)}
            aria-label="Jump to page"
            className="w-13 h-9 text-center text-caption font-bold tabular-nums bg-b-surface1 border border-s-stroke2 rounded-full text-t-primary outline-none focus:border-s-focus"
          />
          <button
            type="submit"
            className="px-3 h-9 text-[11px] font-bold uppercase tracking-wider bg-b-surface1 border border-s-stroke2 text-[var(--accent-text)] hover:bg-b-highlight rounded-full cursor-pointer"
          >
            Jump
          </button>
        </form>
      </div>
      </div>
    </>
  );
}

export default Pagination;
