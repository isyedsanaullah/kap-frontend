import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown01Icon, FileExportIcon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';
import { getAppPortalRoot } from '../../providers/themeContext';

/**
 * Header Export Dropdown — hosts "Export as PDF", "Export as Excel", etc.
 */
export default function ExportDropdown({ options = [] }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 16 });
  const btnWrapRef = useRef(null);
  const menuRef = useRef(null);

  const anyLoading = options.some((opt) => Boolean(opt.loading));
  const allDisabled = options.length === 0 || options.every((opt) => Boolean(opt.disabled));

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (btnWrapRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!options || options.length === 0) return null;

  const toggleOpen = () => {
    if (!open && btnWrapRef.current) {
      const rect = btnWrapRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
    setOpen((prev) => !prev);
  };

  const portalRoot = typeof document !== 'undefined' ? getAppPortalRoot() : null;

  return (
    <div ref={btnWrapRef} className="relative shrink-0">
      <Button
        type="button"
        variant="stroke"
        size="sm"
        icon={FileExportIcon}
        loading={anyLoading}
        disabled={allDisabled && !anyLoading}
        onClick={toggleOpen}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="max-sm:hidden">Export</span>
        <HugeIcon
          icon={ArrowDown01Icon}
          size={14}
          tone="inherit"
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </Button>

      {open &&
        portalRoot &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
            className="fixed z-[106] min-w-52 p-2 rounded-3xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up space-y-1"
          >
            {options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                role="menuitem"
                disabled={Boolean(opt.disabled) || Boolean(opt.loading)}
                onClick={() => {
                  setOpen(false);
                  opt.onClick?.();
                }}
                className="group flex w-full items-center gap-2.5 h-10 px-3 rounded-2xl text-button text-t-secondary hover:bg-b-highlight hover:text-t-primary disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                {opt.icon && <HugeIcon icon={opt.icon} size={17} />}
                <span className="truncate">{opt.loading ? 'Exporting...' : opt.label}</span>
              </button>
            ))}
          </div>,
          portalRoot
        )}
    </div>
  );
}
