import { useEffect, useRef } from 'react';
import { pressKey } from './numberPadUtils';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Docked 3-column numeric keypad for phone money & quantity inputs.
 * Supports tap, light vibration, long-press backspace clear, and hardware keyboards.
 */
export default function NumberPad({ open, value, decimals = 2, onChange, onDone }) {
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onDoneRef = useRef(onDone);
  const clearTimerRef = useRef(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(
    () => () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      const isWritable =
        (tag === 'INPUT' && !document.activeElement.readOnly) ||
        (tag === 'TEXTAREA' && !document.activeElement.readOnly);
      if (isWritable) return;

      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        onChangeRef.current?.(pressKey(valueRef.current, e.key, decimals));
      } else if (e.key === '.' && decimals > 0) {
        e.preventDefault();
        onChangeRef.current?.(pressKey(valueRef.current, '.', decimals));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onChangeRef.current?.(pressKey(valueRef.current, 'back', decimals));
      } else if (e.key === 'Delete') {
        e.preventDefault();
        onChangeRef.current?.('');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onDoneRef.current?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, decimals]);

  if (!open) return null;

  const tap = (key) => {
    navigator.vibrate?.(6);
    onChange?.(pressKey(value, key, decimals));
  };

  const stopClearTimer = () => {
    if (clearTimerRef.current) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
  };

  const startClearTimer = () => {
    stopClearTimer();
    longPressedRef.current = false;
    clearTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      navigator.vibrate?.(14);
      onChange?.('');
    }, 450);
  };

  return (
    <div role="region" aria-label="Number keypad" className="kpad bg-b-surface2/95">
      <div className="kpad-top">
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            onDone?.();
          }}
          aria-label="Done"
          className="kpad-done"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="kpad-grid">
        {DIGITS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => tap(d)}
            className="kpad-key bg-b-surface1 text-t-primary"
          >
            {d}
          </button>
        ))}

        {decimals > 0 ? (
          <button
            type="button"
            onClick={() => tap('.')}
            aria-label="Decimal point"
            className="kpad-key bg-b-surface1 text-t-primary"
          >
            .
          </button>
        ) : (
          <div aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={() => tap('0')}
          className="kpad-key bg-b-surface1 text-t-primary"
        >
          0
        </button>

        <button
          type="button"
          aria-label="Backspace (hold to clear)"
          onPointerDown={startClearTimer}
          onPointerUp={stopClearTimer}
          onPointerLeave={stopClearTimer}
          onPointerCancel={stopClearTimer}
          onClick={() => {
            if (longPressedRef.current) {
              longPressedRef.current = false;
              return;
            }
            tap('back');
          }}
          className="kpad-key bg-b-surface1 text-t-primary"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
            <path
              d="M9 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-6-6 6-6Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M12.5 9.5l5 5M17.5 9.5l-5 5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
