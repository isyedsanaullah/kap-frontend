import { useState, useEffect, useRef, memo } from 'react';
import { Search01Icon, Cancel01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Attached Header Search Dropdown with Ctrl+K shortcut.
 */
const HeaderSearch = memo(function HeaderSearch({ routes = [], onNavigate, autoFocus, onCloseMobile }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const filtered = query.trim()
    ? routes.filter((r) => r.label.toLowerCase().includes(query.toLowerCase()))
    : routes.slice(0, 8);

  useEffect(() => {
    if (!autoFocus) return undefined;
    const t = setTimeout(() => {
      inputRef.current?.focus();
      setOpen(true);
    }, 60);
    return () => clearTimeout(t);
  }, [autoFocus]);

  useEffect(() => {
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        onCloseMobile?.();
      }
    };
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === 'Escape') {
        setOpen(false);
        onCloseMobile?.();
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [onCloseMobile]);

  const handleSelect = (to) => {
    onNavigate?.(to);
    setOpen(false);
    setQuery('');
    onCloseMobile?.();
  };

  return (
    <div ref={containerRef} className="relative w-full md:w-auto">
      <div className="relative flex items-center w-full md:w-64 lg:w-72 h-11 px-4 rounded-3xl bg-b-surface2 border border-s-subtle text-body-2 text-t-primary focus-within:border-s-focus focus-within:bg-b-surface1 shadow-widget transition-all">
        <HugeIcon icon={Search01Icon} size={18} tone="default" className="mr-2.5 pointer-events-none" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search pages..."
          aria-label="Search pages and shortcuts"
          className="min-w-0 flex-1 bg-transparent text-body-2 text-t-primary outline-none placeholder:text-t-secondary"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-1 rounded-full text-t-tertiary hover:text-t-primary cursor-pointer"
          >
            <HugeIcon icon={Cancel01Icon} size={16} />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex shrink-0 items-center rounded-lg bg-b-surface1 px-2 py-0.5 font-mono text-[11px] font-medium text-t-tertiary border border-s-subtle">
            Ctrl K
          </kbd>
        )}
      </div>

      {open && (
        <div className="absolute top-[calc(100%+0.5rem)] right-0 z-50 w-full sm:w-84 p-3 rounded-3xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up max-h-[60vh] overflow-y-auto custom-drawer-scrollbar">
          <div className="px-3 py-1.5 text-caption font-semibold text-t-tertiary uppercase tracking-wider">
            {query.trim() ? 'Matching Pages' : 'Quick Navigation'}
          </div>
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-body-2 text-t-tertiary">No matching pages found</p>
          ) : (
            <div className="space-y-1 mt-1">
              {filtered.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleSelect(item.to)}
                  className="group flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-b-highlight cursor-pointer"
                >
                  <div className="flex items-center justify-center size-8 rounded-xl bg-b-surface1 border border-s-subtle shrink-0">
                    <HugeIcon icon={ArrowRight01Icon} size={14} className="group-hover:text-[var(--accent,var(--primary-01))]" />
                  </div>
                  <span className="truncate text-sub-title-2 text-t-secondary group-hover:text-t-primary">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default HeaderSearch;
