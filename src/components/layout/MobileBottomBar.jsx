import { useEffect, useState } from 'react';
import { Add01Icon, Menu01Icon, Notification03Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Android-Style Fixed Mobile Bottom Navigation Bar (< 1024px)
 * The ONLY fixed chrome on mobile viewports:
 * 1) Dashboard / Home
 * 2) More (remaining routes drawer)
 * 3) Center Raised Primary FAB -> Create Sale (/sales/new)
 * 4) Notifications (unread badge -> drawer)
 * 5) Profile (owner avatar -> popover with Light/Dark mode, Profile, Settings, Sign Out)
 */
export default function MobileBottomBar({
  homeTab,
  activePath = '/dashboard',
  moreOpen = false,
  notifOpen = false,
  profileOpen = false,
  unreadCount = 0,
  moreBadgeCount = 0,
  avatarUrl = '',
  initials = 'U',
  onNavigate,
  onOpenMore,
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

  const primaryHome = homeTab || { to: '/dashboard', label: 'Dashboard' };
  const isHomeActive =
    activePath === primaryHome.to ||
    (primaryHome.to !== '/' && activePath.startsWith(`${primaryHome.to}/`));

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
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] bg-b-surface2/95 backdrop-blur-md border-t border-s-stroke2 shadow-dropdown grid grid-cols-5 items-center"
    >
      {/* 1. Dashboard / Home */}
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
          <HugeIcon icon={primaryHome.icon} size={20} active={isHomeActive} />
        </span>
        <span className="text-[11px] leading-none tracking-tight truncate max-w-full">
          {primaryHome.label}
        </span>
      </button>

      {/* 2. More */}
      <button
        type="button"
        onClick={() => {
          if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
          onOpenMore?.();
        }}
        aria-label="Open full navigation menu"
        aria-expanded={moreOpen}
        className={`relative flex flex-col items-center justify-center gap-1 min-w-12 min-h-12 px-1 rounded-2xl transition-transform active:scale-95 cursor-pointer ${
          moreOpen ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
        }`}
      >
        <span
          className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-all ${
            moreOpen ? 'bg-[var(--accent-soft)]' : ''
          }`}
        >
          <HugeIcon icon={Menu01Icon} size={20} active={moreOpen} />
          {moreBadgeCount > 0 && (
            <span className="absolute top-1 right-2 min-w-4 h-4 px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center leading-none">
              {moreBadgeCount > 9 ? '9+' : moreBadgeCount}
            </span>
          )}
        </span>
        <span className="text-[11px] leading-none tracking-tight">More</span>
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
          New Sale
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
          className={`flex items-center justify-center size-8 rounded-full p-0.5 transition-all ${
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
        </span>
        <span className="text-[11px] leading-none tracking-tight">Profile</span>
      </button>
    </nav>
  );
}
