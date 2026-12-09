import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';

/**
 * Portaled Custom Select Dropdown
 */
export function Select({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select option...',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 180 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      const maxH = 260;
      const spaceBelow = window.innerHeight - r.bottom;
      const top = spaceBelow < maxH && r.top > spaceBelow ? Math.max(8, r.top - Math.min(maxH, 220) - 6) : r.bottom + 6;
      const left = Math.min(r.left, Math.max(8, window.innerWidth - Math.max(r.width, 180) - 8));
      setCoords({ top, left, width: r.width });
    };
    update();
    const onOutside = (e) => {
      if (btnRef.current && !btnRef.current.contains(e.target) && menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const selectedOpt = options.find((o) => (typeof o === 'object' ? o.id === value : o === value));
  const displayLabel = selectedOpt ? (typeof selectedOpt === 'object' ? selectedOpt.name : selectedOpt) : null;
  const portalRoot = typeof document !== 'undefined' ? getAppPortalRoot() : null;

  return (
    <div className={`relative ${className}`.trim()}>
      {label && <label className="flex items-center mb-2 text-button text-t-primary">{label}</label>}
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex justify-between items-center w-full h-12 pl-4.5 pr-3.5 border rounded-3xl text-body-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open ? 'bg-b-surface2 border-s-focus shadow-widget' : 'bg-b-surface2 border-s-stroke2 hover:border-s-highlight'
        }`}
      >
        <span className={displayLabel ? 'text-t-primary truncate' : 'text-t-tertiary truncate'}>
          {displayLabel || placeholder}
        </span>
        <HugeIcon icon={ArrowDown01Icon} size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        portalRoot &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px`, minWidth: `${coords.width}px` }}
            className="z-[125] max-h-64 overflow-y-auto p-2 rounded-[1.25rem] bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up custom-drawer-scrollbar"
          >
            {options.map((opt) => {
              const id = typeof opt === 'object' ? opt.id : opt;
              const name = typeof opt === 'object' ? opt.name : opt;
              const isSelected = id === value;
              return (
                <button
                  key={id === '' ? '__empty__' : String(id)}
                  type="button"
                  onClick={() => {
                    onChange?.(id);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-left text-body-2 cursor-pointer ${
                    isSelected
                      ? 'bg-b-highlight text-t-primary font-semibold'
                      : 'text-t-secondary hover:bg-b-highlight/60 hover:text-t-primary'
                  }`}
                >
                  <span className="truncate">{name}</span>
                  {isSelected && <span className="size-2 rounded-full shrink-0 ml-2" style={{ background: 'var(--accent, var(--primary-01))' }} />}
                </button>
              );
            })}
          </div>,
          portalRoot
        )}
    </div>
  );
}

export default Select;
