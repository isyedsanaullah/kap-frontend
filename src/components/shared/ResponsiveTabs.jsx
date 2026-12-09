import { useState } from 'react';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * ResponsiveTabs — Desktop: Hugeicon + Label + Optional Count Badge;
 * Mobile (< md): Icon-only pills (with aria-label & title).
 */
export function ResponsiveTabs({
  items = [],
  value,
  onChange,
  fullWidthTray = true,
  alwaysShowLabels = false,
  className = '',
}) {
  const [internal, setInternal] = useState(items[0]?.id);
  const activeId = value !== undefined ? value : internal;

  const handleSelect = (id) => {
    setInternal(id);
    onChange?.(id);
  };

  return (
    <div
      role="tablist"
      aria-label="Section tabs"
      className={`${
        fullWidthTray
          ? 'w-full grid grid-flow-col auto-cols-fr gap-1.5 p-1.5 rounded-3xl bg-b-depth2 border border-s-subtle shadow-widget'
          : 'inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-b-depth2 border border-s-subtle'
      } ${className}`.trim()}
    >
      {items.map((tab) => {
        const isActive = tab.id === activeId;
        const hideOnMobile = tab.icon && !alwaysShowLabels;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={tab.label}
            title={tab.label}
            onClick={() => handleSelect(tab.id)}
            className={`group flex items-center justify-center gap-2 h-11 px-4 max-md:px-2 rounded-2xl text-sub-title-2 font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-b-surface2 text-t-primary shadow-widget border border-s-subtle'
                : 'border border-transparent text-t-secondary hover:text-t-primary hover:bg-b-surface1/60'
            }`}
          >
            {tab.icon && <HugeIcon icon={tab.icon} size={18} active={isActive} />}
            <span className={`${hideOnMobile ? 'max-md:hidden' : ''} truncate`}>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`${hideOnMobile ? 'max-md:hidden' : ''} px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums ${
                  isActive ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-b-surface1 text-t-secondary'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default ResponsiveTabs;
