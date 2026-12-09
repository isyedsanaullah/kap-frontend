import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAppPortalRoot } from '../../providers/themeContext';
import { subscribePop } from './pop';

function StatusIcon({ kind }) {
  if (kind === 'downloaded') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M12 4v10m0 0l-4-4m4 4l4-4M5 18h14"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'deleted') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'error') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="#fff" strokeWidth="2.2" />
        <path d="M12 8v5m0 3.5v.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'info') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="#fff" strokeWidth="2.2" />
        <path d="M12 11v5m0-8.5v.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'draft') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 .5 8.97H7Z"
          stroke="#fff"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M12 11v3l2 1.2" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PopItem({ item, onDismiss }) {
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!reducedMotion || paused) return undefined;
    const timer = window.setTimeout(() => onDismiss(item.id), 4000);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss, paused, reducedMotion]);

  return (
    <div
      role={item.kind === 'error' ? 'alert' : 'status'}
      className="kpt"
      style={{ '--c': item.color }}
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerCancel={() => setPaused(false)}
    >
      <span className="kpt-icon">
        <StatusIcon kind={item.kind} />
      </span>
      <span className="flex-1 text-[14px] font-bold leading-snug">{item.text}</span>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="kpt-x"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      </button>
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="kpt-timer"
          onAnimationEnd={() => onDismiss(item.id)}
        />
      )}
    </div>
  );
}

/** Phone 3D notification stack. Render once inside AppShell for mobile view. */
export default function PopHost() {
  const [items, setItems] = useState([]);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  useEffect(() => {
    return subscribePop((item) => {
      setItems((prev) => prev.slice(-3).concat(item));
    });
  }, []);

  if (items.length === 0) return null;

  const portalRoot = getAppPortalRoot() || document.body;

  return createPortal(
    <div aria-live="polite" className="kpt-stack">
      {items.map((item) => (
        <PopItem key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>,
    portalRoot
  );
}
