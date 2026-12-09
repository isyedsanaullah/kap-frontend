import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';

/**
 * Mobile / Tablet Swipeable Bottom Sheet (Android Material-3 feel)
 * Includes Android Back button (popstate) dismissal without leaving the active route.
 */
export function BottomSheet({
  open = false,
  onClose,
  title,
  subtitle,
  footer,
  maxHeightClass = 'max-h-[85dvh]',
  manageHistory = true,
  children,
}) {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef(null);
  const sheetId = useId();
  const onCloseRef = useRef(onClose);
  const closedByPopRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (manageHistory) {
      closedByPopRef.current = false;
      window.history.pushState({ ...(window.history.state || {}), __kapSheet: sheetId }, '');
    }

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    const onPopState = () => {
      if (manageHistory && window.history.state?.__kapSheet !== sheetId) {
        closedByPopRef.current = true;
        onCloseRef.current?.();
      }
    };

    window.addEventListener('keydown', onKey);
    if (manageHistory) window.addEventListener('popstate', onPopState);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      if (manageHistory) {
        window.removeEventListener('popstate', onPopState);
        if (!closedByPopRef.current && window.history.state?.__kapSheet === sheetId) {
          window.history.back();
        }
      }
    };
  }, [open, sheetId, manageHistory]);

  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const onTouchStart = (e) => {
    startYRef.current = e.touches[0].clientY;
  };
  const onTouchMove = (e) => {
    if (startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) setDragY(delta);
  };
  const onTouchEnd = () => {
    if (dragY > 80) {
      setDragY(0);
      startYRef.current = null;
      onClose?.();
    } else {
      setDragY(0);
      startYRef.current = null;
    }
  };

  const content = (
    <div role="dialog" aria-modal="true" aria-label={title || 'Bottom sheet'} className="fixed inset-0 z-[120] flex items-end justify-center">
      <div
        className="fixed inset-0 bg-b-surface1/75 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        onClick={(e) => e.stopPropagation()}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`relative z-10 flex flex-col w-full max-w-2xl ${maxHeightClass} rounded-t-4xl bg-b-surface2 text-t-primary border-t border-x border-s-subtle shadow-dropdown animate-sheet-up overflow-hidden transition-transform`}
      >
        {/* Drag Handle */}
        <div
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          className="flex flex-col items-center pt-3 pb-2 cursor-grab active:cursor-grabbing shrink-0"
        >
          <span className="w-10 h-1.5 rounded-full bg-s-stroke2" aria-hidden="true" />
        </div>

        {(title || onClose) && (
          <div className="flex items-center justify-between gap-3 px-5 pb-3 border-b border-s-subtle shrink-0">
            <div className="min-w-0">
              {title && <h3 className="text-h6 font-bold text-t-primary truncate">{title}</h3>}
              {subtitle && <p className="text-caption text-t-secondary truncate mt-0.5">{subtitle}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="flex items-center justify-center size-10 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary cursor-pointer shrink-0"
              >
                <HugeIcon icon={Cancel01Icon} size={18} tone="inherit" />
              </button>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 custom-drawer-scrollbar">{children}</div>

        <div className="pb-safe shrink-0">
          {footer && <div className="px-5 py-3.5 border-t border-s-subtle bg-b-surface2/95 flex items-center justify-end gap-2.5">{footer}</div>}
        </div>
      </div>
    </div>
  );

  return portalRoot ? createPortal(content, portalRoot) : content;
}

export default BottomSheet;
