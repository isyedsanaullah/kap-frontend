import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getAppPortalRoot } from '../../providers/themeContext';

/** Shared phone modal: full-screen glass page. Mounted = open. */
export default function GlassSheet({ title, onClose, children }) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  const portalRoot = getAppPortalRoot() || document.body;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="kglass bg-b-surface1/60 text-t-primary">
      <div className="kglass-page">
        <header className="kglass-head">
          <h2 className="text-[28px] font-extrabold tracking-tight">{title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="kglass-close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="kglass-scroll">{children}</div>
      </div>
    </div>,
    portalRoot
  );
}
