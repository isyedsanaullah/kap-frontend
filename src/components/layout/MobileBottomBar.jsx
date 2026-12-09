import { useEffect, useState } from 'react';
import { Add01Icon, Menu01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { shouldHideBottomBar } from './navConfig';

/**
 * Android-Style Mobile Bottom Navigation & Shortcut Bar (< 1024px)
 * Features Material-3 active indicator pill, raised center Quick-Actions FAB,
 * badge dot on More, >= 48x48px touch targets, and auto-hide on keyboard or full-screen form routes.
 */
export default function MobileBottomBar({
  tabs = [],
  activePath = '/dashboard',
  quickOpen = false,
  moreOpen = false,
  badgeCount = 0,
  onNavigate,
  onToggleQuick,
  onOpenMore,
}) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const onResize = () => {
      setKeyboardOpen(window.innerHeight - vv.height > 150);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  if (shouldHideBottomBar(activePath) || keyboardOpen) {
    return null;
  }

  const leftTabs = tabs.slice(0, 2);
  const rightTab = tabs[2];

  const handleTabTap = (to, isActive) => {
    if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
    if (isActive) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onNavigate?.(to);
    }
  };

  const renderTab = (tab) => {
    if (!tab) return null;
    const active = activePath === tab.to || (tab.to !== '/' && activePath.startsWith(`${tab.to}/`));
    return (
      <button
        key={tab.to}
        type="button"
        onClick={() => handleTabTap(tab.to, active)}
        aria-current={active ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-14 min-h-12 px-2 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          active ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`flex items-center justify-center w-14 h-8 rounded-full transition-all duration-200 ${
            active ? 'bg-[var(--accent-soft)] scale-100' : 'scale-95 bg-transparent'
          }`}
        >
          <HugeIcon icon={tab.icon} size={20} active={active} />
        </span>
        <span className="text-[11px] leading-none tracking-tight">{tab.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] bg-b-surface2/95 backdrop-blur-md border-t border-s-stroke2 shadow-dropdown grid grid-cols-5 items-center"
    >
      {leftTabs.map(renderTab)}

      {/* Center Raised Quick Actions FAB */}
      <div className="flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
            onToggleQuick?.();
          }}
          aria-label="Quick actions"
          aria-expanded={quickOpen}
          className="flex items-center justify-center size-14 -mt-6 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] ring-4 ring-b-surface1 shadow-dropdown transition-transform active:scale-95 cursor-pointer"
        >
          <HugeIcon
            icon={Add01Icon}
            size={24}
            tone="inherit"
            className={`transition-transform duration-200 ${quickOpen ? 'rotate-45' : ''}`}
          />
        </button>
      </div>

      {renderTab(rightTab)}

      <button
        type="button"
        onClick={() => {
          if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
          onOpenMore?.();
        }}
        aria-label="Open full navigation menu"
        aria-expanded={moreOpen}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-14 min-h-12 px-2 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          moreOpen ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`relative flex items-center justify-center w-14 h-8 rounded-full transition-all ${
            moreOpen ? 'bg-[var(--accent-soft)]' : ''
          }`}
        >
          <HugeIcon icon={Menu01Icon} size={20} active={moreOpen} />
          {badgeCount > 0 && (
            <span className="absolute top-1 right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center leading-none">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </span>
        <span className="text-[11px] leading-none tracking-tight">More</span>
      </button>
    </nav>
  );
}
