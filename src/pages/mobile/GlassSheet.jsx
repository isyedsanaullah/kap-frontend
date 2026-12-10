import { useEffect, useId, useRef } from 'react';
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
  onDismissPad = null,
  manageHistory = false,
  children,
}) {
  const closeRef = useRef(null);
  const sheetId = useId();
  const onCloseRef = useRef(onClose);
  const closedByPopRef = useRef(false);
  const pushedHistoryRef = useRef(false);
  const backTimerRef = useRef(null);
  const ignoreScrollUntilRef = useRef(0);
  const touchStartYRef = useRef(null);
  const viewportBox = useVisibleViewport();
  const hasDismissPad = Boolean(onDismissPad);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (hasDismissPad) {
      ignoreScrollUntilRef.current = Date.now() + 420;
    }
  }, [hasDismissPad]);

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
    if (backTimerRef.current) {
      window.clearTimeout(backTimerRef.current);
      backTimerRef.current = null;
    }
    if (!pushedHistoryRef.current) {
      closedByPopRef.current = false;
      pushedHistoryRef.current = true;
      window.history.pushState({ ...(window.history.state || {}), kapGlassSheet: sheetId }, '');
    }
    const handlePop = () => {
      if (window.history.state?.kapGlassSheet !== sheetId) {
        closedByPopRef.current = true;
        pushedHistoryRef.current = false;
        onCloseRef.current?.();
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      backTimerRef.current = window.setTimeout(() => {
        backTimerRef.current = null;
        if (
          !closedByPopRef.current &&
          pushedHistoryRef.current &&
          window.history.state?.kapGlassSheet === sheetId
        ) {
          pushedHistoryRef.current = false;
          window.history.back();
        }
      }, 0);
    };
  }, [manageHistory, sheetId]);

  const portalRoot = getAppPortalRoot() || document.body;

  const dismissIfReady = () => {
    if (onDismissPad && Date.now() > ignoreScrollUntilRef.current) {
      onDismissPad();
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={viewportBox || undefined}
      className="kglass bg-b-surface1/60 text-t-primary"
    >
      <div
        className="kglass-page"
        onPointerDown={(e) => {
          if (
            onDismissPad &&
            !e.target.closest('[data-numpad-field], [data-numpad], .kglass-foot, .kglass-close')
          ) {
            onDismissPad();
          }
        }}
      >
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
        <div
          className="kglass-scroll"
          onScroll={dismissIfReady}
          onWheel={dismissIfReady}
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches?.[0]?.clientY ?? null;
          }}
          onTouchMove={(e) => {
            if (!onDismissPad || touchStartYRef.current === null) return;
            const y = e.touches?.[0]?.clientY;
            if (typeof y === 'number' && Math.abs(y - touchStartYRef.current) > 10) {
              touchStartYRef.current = null;
              onDismissPad();
            }
          }}
        >
          {children}
        </div>
        {footer ? <footer className="kglass-foot">{footer}</footer> : null}
        {dock ? <div className="kglass-dock">{dock}</div> : null}
      </div>
    </div>,
    portalRoot
  );
}
