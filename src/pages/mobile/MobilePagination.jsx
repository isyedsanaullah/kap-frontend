import { useRef, useState } from 'react';
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

const THRESHOLD = 40;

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
  const start = useRef(null);
  const armed = useRef(false);
  const [drag, setDrag] = useState(0);

  if (!totalPages || totalPages <= 1) return null;

  const hasRange = Boolean(totalItems && pageSize);
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  const go = (step) => {
    if (step < 0 ? !canPrev : !canNext) return;
    navigator.vibrate?.(6);
    onPageChange?.(currentPage + step);
  };

  const reset = () => {
    start.current = null;
    armed.current = false;
    setDrag(0);
  };

  const onTouchMove = (e) => {
    if (!start.current) return;
    const dx = e.touches[0].clientX - start.current.x;
    const dy = e.touches[0].clientY - start.current.y;
    if (Math.abs(dy) > Math.abs(dx)) {
      armed.current = false;
      setDrag(0);
      return;
    }
    const allowed = dx < 0 ? canNext : canPrev;
    const ready = allowed && Math.abs(dx) >= THRESHOLD;
    if (ready && !armed.current) navigator.vibrate?.(4);
    armed.current = ready;
    setDrag(Math.max(-56, Math.min(56, allowed ? dx : dx * 0.15)));
  };

  const onTouchEnd = () => {
    const step = armed.current ? (drag < 0 ? 1 : -1) : 0;
    reset();
    if (step) go(step);
  };

  const key = (step, icon, label, enabled) => (
    <button
      type="button"
      onClick={() => go(step)}
      disabled={!enabled}
      aria-label={label}
      className="kmini size-12 shrink-0 grid place-items-center bg-b-surface1 text-t-primary disabled:opacity-35 cursor-pointer"
    >
      <HugeIcon icon={icon} size={20} tone="inherit" />
    </button>
  );

  return (
    <div
      onTouchStart={(e) => {
        start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={reset}
      className={`md:hidden flex items-center gap-3 touch-pan-y select-none ${className}`.trim()}
    >
      {key(-1, ArrowLeft01Icon, 'Previous page', canPrev)}

      <div className="flex-1 min-w-0 text-center">
        <div className="kpage-track bg-b-surface2">
          <span aria-hidden="true" className="text-t-tertiary">‹‹</span>
          <span
            aria-live="polite"
            className={`kpage-knob bg-b-surface1 text-t-primary ${drag ? 'is-dragging' : ''} ${
              Math.abs(drag) >= THRESHOLD ? 'is-armed' : ''
            }`}
            style={{ transform: `translateX(${drag}px)` }}
          >
            {currentPage} / {totalPages}
          </span>
          <span aria-hidden="true" className="text-t-tertiary">››</span>
        </div>
        <p className="mt-1.5 text-[11px] font-semibold tabular-nums text-t-secondary">
          {hasRange
            ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, totalItems)} of ${totalItems}`
            : 'Slide to switch'}
        </p>
      </div>

      {key(1, ArrowRight01Icon, 'Next page', canNext)}
    </div>
  );
}
