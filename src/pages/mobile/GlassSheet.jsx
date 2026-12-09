import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getAppPortalRoot } from '../../providers/themeContext';
import { useVisibleViewport } from './useVisibleViewport';

/** Shared phone modal: full-screen glass page. Mounted = open. */
export default function GlassSheet({
  title,
  onClose,
  subheader = null,
  footer = null,
  dock = null,
  manageHistory = false,
  children,
}) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const closedByPopRef = useRef(false);
  const viewportBox = useVisibleViewport();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!manageHistory) return undefined;
    closedByPopRef.current = false;
    window.history.pushState({ kapGlassSheet: true }, '');
    const handlePop = () => {
      closedByPopRef.current = true;
      onCloseRef.current?.();
    };
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      if (!closedByPopRef.current && window.history.state?.kapGlassSheet) {
        window.history.back();
      }
    };
  }, [manageHistory]);

  const portalRoot = getAppPortalRoot() || document.body;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={viewportBox || undefined}
      className="kglass bg-b-surface1/60 text-t-primary"
    >
      <div className="kglass-page">
        <header className="kglass-head">
          <h2 className="text-[28px] font-extrabold tracking-tight">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            disabled={!onClose}
            onClick={onClose}
            aria-label="Close"
            className="kglass-close disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="#fff"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>
        {subheader ? <div className="kglass-sub">{subheader}</div> : null}
        <div className="kglass-scroll">{children}</div>
        {footer ? <footer className="kglass-foot">{footer}</footer> : null}
        {dock ? <div className="kglass-dock">{dock}</div> : null}
      </div>
    </div>,
    portalRoot
  );
}
