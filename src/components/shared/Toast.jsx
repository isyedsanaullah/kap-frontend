import { useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';
import { ToastContext } from './toastContext';

const VARIANT_STYLES = {
  success: 'border-[#289A48]/35 bg-b-surface2 text-t-primary',
  error: 'border-[#DC2626]/35 bg-b-surface2 text-t-primary',
  warning: 'border-[#F97316]/35 bg-b-surface2 text-t-primary',
  info: 'border-primary-01/35 bg-b-surface2 text-t-primary',
};

const ICON_TONE = {
  success: 'success',
  error: 'danger',
  warning: 'warning',
  info: 'accent',
};

let toastSeq = 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, variant = 'info', duration = 3500) => {
      if (!message) return;
      const id = ++toastSeq;
      setItems((prev) => [...prev.slice(-3), { id, message, variant }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      showToast,
      dismiss,
      toast: {
        success: (msg, ms) => showToast(msg, 'success', ms),
        error: (msg, ms) => showToast(msg, 'error', ms),
        warning: (msg, ms) => showToast(msg, 'warning', ms),
        info: (msg, ms) => showToast(msg, 'info', ms),
      },
    }),
    [showToast, dismiss]
  );

  const portalRoot = typeof document !== 'undefined' ? getAppPortalRoot() : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {items.length > 0 &&
        portalRoot &&
        createPortal(
          <div
            aria-live="polite"
            className="fixed z-[140] max-lg:bottom-22 max-lg:inset-x-3 lg:top-22 lg:right-6 flex flex-col gap-2 lg:w-96 pointer-events-none"
          >
            {items.map((item) => (
              <div
                key={item.id}
                role="status"
                className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-3xl border shadow-dropdown animate-slide-up ${
                  VARIANT_STYLES[item.variant] || VARIANT_STYLES.info
                }`}
              >
                <HugeIcon
                  icon={item.variant === 'success' ? CheckmarkCircle02Icon : AlertCircleIcon}
                  size={20}
                  tone={ICON_TONE[item.variant] || 'accent'}
                />
                <p className="text-body-2 font-medium flex-1 min-w-0 break-words">{item.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-full text-t-tertiary hover:text-t-primary cursor-pointer shrink-0"
                >
                  <HugeIcon icon={Cancel01Icon} size={15} tone="inherit" />
                </button>
              </div>
            ))}
          </div>,
          portalRoot
        )}
    </ToastContext.Provider>
  );
}

export default ToastProvider;
