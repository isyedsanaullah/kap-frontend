import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FilterHorizontalIcon, ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';

/**
 * Portaled Filter Dropdown Pill
 */
export function FilterDropdown({
  label = 'Filter',
  value = '',
  onChange,
  options = [],
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 170 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      const left = Math.min(r.left, Math.max(8, window.innerWidth - Math.max(r.width, 190) - 8));
      setCoords({ top: r.bottom + 6, left, width: Math.max(r.width, 180) });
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
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('resize', update);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeOpt = options.find((o) => o.id === value);
  const portalRoot = typeof document !== 'undefined' ? getAppPortalRoot() : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center gap-2 h-12 px-4 rounded-3xl border text-caption font-semibold transition-all cursor-pointer shadow-widget ${
          value
            ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent-text)]'
            : 'bg-b-surface2 border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight'
        } ${className}`.trim()}
      >
        <HugeIcon icon={FilterHorizontalIcon} size={16} active={Boolean(value)} />
        <span className="truncate max-w-40">{activeOpt?.name || label}</span>
        <HugeIcon icon={ArrowDown01Icon} size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        portalRoot &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px`, minWidth: `${coords.width}px` }}
            className="z-[115] max-h-64 overflow-y-auto p-2 rounded-[1.25rem] bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up custom-drawer-scrollbar"
          >
            {options.map((opt) => {
              const selected = opt.id === value;
              return (
                <button
                  key={opt.id === '' ? '__all__' : String(opt.id)}
                  type="button"
                  onClick={() => {
                    onChange?.(opt.id);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-left text-body-2 transition-colors cursor-pointer ${
                    selected ? 'bg-b-highlight text-t-primary font-semibold' : 'text-t-secondary hover:bg-b-highlight/60 hover:text-t-primary'
                  }`}
                >
                  <span className="truncate">{opt.name}</span>
                  {selected && <span className="size-2 rounded-full shrink-0 ml-2" style={{ background: 'var(--accent, var(--primary-01))' }} />}
                </button>
              );
            })}
          </div>,
          portalRoot
        )}
    </>
  );
}

export default FilterDropdown;
