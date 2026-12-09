import { useEffect, useState } from 'react';
import { Add01Icon, Home01Icon, Notification03Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Android-Style Fixed Mobile Bottom Navigation Bar (< 768px)
 * Five focused slots:
 * 1) Home (Mobile Action Hub)
 * 2) Search (Products price/stock & Customers due balance lookup)
 * 3) Center Raised Primary FAB -> Create Sale (/sales/new)
 * 4) Alerts (unread badge -> drawer)
 * 5) Profile (owner avatar -> popover with Theme, Offline Drafts, Settings, Sign Out)
 */
export default function MobileBottomBar({
  homeTab,
  activePath = '/dashboard',
  searchOpen = false,
  notifOpen = false,
  profileOpen = false,
  unreadCount = 0,
  pendingCount = 0,
  avatarUrl = '',
  initials = 'U',
  onNavigate,
  onOpenSearch,
  onToggleNotifs,
  onToggleProfile,
}) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const showAvatarImg = Boolean(avatarUrl) && failedAvatarUrl !== avatarUrl;

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const onResize = () => {
      setKeyboardOpen(window.innerHeight - vv.height > 150);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  if (keyboardOpen) {
    return null;
  }

  const primaryHome = homeTab || { to: '/dashboard', label: 'Home', icon: Home01Icon };
  const isHomeActive =
    !searchOpen &&
    !notifOpen &&
    !profileOpen &&
    (activePath === primaryHome.to ||
      (primaryHome.to !== '/' && activePath.startsWith(`${primaryHome.to}/`)));

  const handleHomeTap = () => {
    if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
    if (isHomeActive) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onNavigate?.(primaryHome.to);
    }
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] bg-b-surface2/95 backdrop-blur-md border-t border-s-stroke2 shadow-dropdown grid grid-cols-5 items-center"
    >
      {/* 1. Home */}
      <button
        type="button"
        onClick={handleHomeTap}
        aria-current={isHomeActive ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-12 min-h-12 px-1 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          isHomeActive ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`flex items-center justify-center w-12 h-8 rounded-full transition-all duration-200 ${
            isHomeActive ? 'bg-[var(--accent-soft)] scale-100' : 'scale-95 bg-transparent'
          }`}
        >
          <HugeIcon icon={primaryHome.icon || Home01Icon} size={20} active={isHomeActive} />
        </span>
        <span className="text-[11px] leading-none tracking-tight truncate max-w-full">
          {primaryHome.label}
        </span>
      </button>

      {/* 2. Quick Search (Price / Stock / Customer Due) */}
      <button
        type="button"
        onClick={() => {
          if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
          onOpenSearch?.();
        }}
        aria-label="Quick search products and customers"
        aria-expanded={searchOpen}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-12 min-h-12 px-1 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          searchOpen ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-all ${
            searchOpen ? 'bg-[var(--accent-soft)]' : ''
          }`}
        >
          <HugeIcon icon={Search01Icon} size={20} active={searchOpen} />
        </span>
        <span className="text-[11px] leading-none tracking-tight">Search</span>
      </button>

      {/* 3. Center Raised Primary Shortcut: Create Sale */}
      <div className="flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
            onNavigate?.('/sales/new');
          }}
          aria-label="Create Sale"
          className="flex items-center justify-center size-14 -mt-6 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] ring-4 ring-b-surface1 shadow-dropdown transition-transform active:scale-95 cursor-pointer"
        >
          <HugeIcon icon={Add01Icon} size={24} tone="inherit" />
        </button>
        <span className="text-[10px] font-semibold text-t-primary leading-none mt-1">
          + Sale
        </span>
      </div>

      {/* 4. Notifications */}
      <button
        type="button"
        onClick={() => {
          if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
          onToggleNotifs?.();
        }}
        aria-label="Open notifications"
        aria-expanded={notifOpen}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-12 min-h-12 px-1 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          notifOpen ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-all ${
            notifOpen ? 'bg-[var(--accent-soft)]' : ''
          }`}
        >
          <HugeIcon icon={Notification03Icon} size={20} active={notifOpen} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-2 min-w-4 h-4 px-1 rounded-full bg-[var(--accent,var(--primary-01))] text-[var(--accent-fg)] text-[10px] font-bold flex items-center justify-center leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
        <span className="text-[11px] leading-none tracking-tight">Alerts</span>
      </button>

      {/* 5. Owner / User Profile */}
      <button
        type="button"
        onClick={() => {
          if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
          onToggleProfile?.();
        }}
        aria-label="Open user profile menu"
        aria-expanded={profileOpen}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-12 min-h-12 px-1 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          profileOpen ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`relative flex items-center justify-center size-8 rounded-full p-0.5 transition-all ${
            profileOpen ? 'ring-2 ring-[var(--accent,var(--primary-01))]' : ''
          }`}
          style={{ background: 'var(--accent, var(--primary-01))' }}
        >
          <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-b-surface2 border border-b-surface2">
            {showAvatarImg ? (
              <img
                src={avatarUrl}
                alt="Account avatar"
                className="size-full object-cover"
                onError={() => setFailedAvatarUrl(avatarUrl)}
              />
            ) : (
              <span
                className="flex size-full items-center justify-center text-[11px] font-bold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                {initials}
              </span>
            )}
          </span>
          {pendingCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-[#F97316] ring-2 ring-b-surface2" />
          )}
        </span>
        <span className="text-[11px] leading-none tracking-tight">Profile</span>
      </button>
    </nav>
  );
}
