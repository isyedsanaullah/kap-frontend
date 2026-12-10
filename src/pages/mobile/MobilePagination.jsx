import { useRef } from 'react';
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

/**
 * Phone-only swipeable Pagination (`< 768px`).
 * No page-jump search input; slide horizontally or tap prev/next to turn pages.
 */
export default function MobilePagination({
  currentPage = 1,
  totalPages = 1,
  totalItems,
  pageSize,
  onPageChange,
  className = '',
}) {
  const touchStartX = useRef(null);

  if (!totalPages || totalPages <= 1) return null;

  const from = totalItems && pageSize ? (currentPage - 1) * pageSize + 1 : null;
  const to = totalItems && pageSize ? Math.min(currentPage * pageSize, totalItems) : null;

  const goPrev = () => {
    if (currentPage > 1) {
      navigator.vibrate?.(6);
      onPageChange?.(currentPage - 1);
    }
  };

  const goNext = () => {
    if (currentPage < totalPages) {
      navigator.vibrate?.(6);
      onPageChange?.(currentPage + 1);
    }
  };

  return (
    <div
      onTouchStart={(e) => {
        touchStartX.current = e.touches?.[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches?.[0]?.clientX;
        const dx = typeof endX === 'number' ? endX - touchStartX.current : 0;
        touchStartX.current = null;
        if (dx <= -40) goNext();
        else if (dx >= 40) goPrev();
      }}
      className={`md:hidden flex items-center justify-between gap-3 bg-b-surface2 border border-s-subtle px-4 py-3 rounded-3xl shadow-widget select-none ${className}`.trim()}
    >
      <button
        type="button"
        onClick={goPrev}
        disabled={currentPage <= 1}
        aria-label="Previous page"
        className="flex items-center justify-center w-11 h-11 rounded-2xl bg-b-surface1 border border-s-stroke2 text-t-primary disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
      >
        <HugeIcon icon={ArrowLeft01Icon} size={18} tone="inherit" />
      </button>

      <div className="text-center">
        <p className="text-[14px] font-extrabold tabular-nums text-t-primary">
          {currentPage} / {totalPages}
        </p>
        {from && to && totalItems ? (
          <p className="text-[11px] font-semibold tabular-nums text-t-secondary">
            {from}–{to} of {totalItems}
          </p>
        ) : (
          <p className="text-[11px] font-medium text-t-secondary">Slide to switch</p>
        )}
      </div>

      <button
        type="button"
        onClick={goNext}
        disabled={currentPage >= totalPages}
        aria-label="Next page"
        className="flex items-center justify-center w-11 h-11 rounded-2xl bg-b-surface1 border border-s-stroke2 text-t-primary disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
      >
        <HugeIcon icon={ArrowRight01Icon} size={18} tone="inherit" />
      </button>
    </div>
  );
}
