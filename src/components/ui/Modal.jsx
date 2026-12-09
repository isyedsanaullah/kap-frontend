import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Cancel01Icon, AlertCircleIcon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';

function useModalEffects(open, onClose, panelRef) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = 'hidden';

    const t = setTimeout(() => {
      const focusable = panelRef.current?.querySelector(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
      );
      (focusable || panelRef.current)?.focus?.();
    }, 20);

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevActive?.focus?.();
    };
  }, [open, onClose, panelRef]);
}

/**
 * Right-Side Slide-Over Modal / Drawer
 */
export function SlideOverModal({
  open = false,
  onClose,
  title,
  subtitle,
  icon,
  width = 'w-full sm:max-w-lg md:max-w-xl',
  footer,
  children,
}) {
  const panelRef = useRef(null);
  useModalEffects(open, onClose, panelRef);

  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const content = (
    <div role="dialog" aria-modal="true" aria-label={title || 'Slide-over panel'} className="fixed inset-0 z-[120] flex justify-end">
      <div
        className="fixed inset-0 bg-b-surface1/75 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 flex flex-col h-full max-h-dvh ${width} bg-b-surface2 text-t-primary border-l border-s-subtle shadow-dropdown animate-slide-left overflow-hidden outline-none`}
      >
        <div className="flex items-center justify-between gap-4 px-7 max-md:px-5 py-6 max-md:py-4 border-b border-s-subtle bg-b-surface2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="flex items-center justify-center size-11 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 shrink-0">
                <HugeIcon icon={icon} size={20} active />
              </div>
            )}
            <div className="min-w-0">
              {title && <h3 className="text-h6 text-t-primary font-bold truncate">{title}</h3>}
              {subtitle && <p className="mt-0.5 text-caption text-t-secondary truncate">{subtitle}</p>}
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="flex items-center justify-center size-11 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget cursor-pointer shrink-0"
            >
              <HugeIcon icon={Cancel01Icon} size={18} tone="inherit" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-7 max-md:px-5 py-6 max-md:py-4 custom-drawer-scrollbar">
          {children}
        </div>

        {footer && (
          <div className="px-7 max-md:px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-s-subtle bg-b-surface2/90 backdrop-blur-xs shrink-0 flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return portalRoot ? createPortal(content, portalRoot) : content;
}

/**
 * Centered In-Place Modal
 */
export function CenteredModal({
  open = false,
  onClose,
  title,
  subtitle,
  icon = AlertCircleIcon,
  tone = 'accent',
  maxWidth = 'max-w-lg',
  footer,
  children,
}) {
  const panelRef = useRef(null);
  useModalEffects(open, onClose, panelRef);

  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const iconToneClass =
    tone === 'danger'
      ? 'bg-[#DC2626]/12 border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171]'
      : tone === 'warning'
        ? 'bg-[#F97316]/12 border-[#F97316]/25 text-[#B45309] dark:text-[#FB923C]'
        : 'bg-b-surface1 border-s-subtle';

  const content = (
    <div role="dialog" aria-modal="true" aria-label={title || 'Dialog'} className="fixed inset-0 z-[120] flex items-center justify-center p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-b-surface1/75 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full ${maxWidth} p-7 max-md:p-5 rounded-4xl bg-b-surface2 text-t-primary border border-s-subtle shadow-dropdown animate-slide-up outline-none`}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className={`flex items-center justify-center size-11 rounded-2xl border shrink-0 ${iconToneClass}`}>
                <HugeIcon icon={icon} size={20} active={tone === 'accent'} tone={tone === 'accent' ? 'default' : 'inherit'} />
              </div>
            )}
            <div className="min-w-0">
              {title && <h3 className="text-h6 text-t-primary font-bold truncate">{title}</h3>}
              {subtitle && <p className="mt-0.5 text-caption text-t-secondary">{subtitle}</p>}
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex items-center justify-center size-10 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary shadow-widget cursor-pointer shrink-0"
            >
              <HugeIcon icon={Cancel01Icon} size={18} tone="inherit" />
            </button>
          )}
        </div>

        <div>{children}</div>

        {footer && <div className="mt-6 pt-4 border-t border-s-subtle flex items-center justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );

  return portalRoot ? createPortal(content, portalRoot) : content;
}
