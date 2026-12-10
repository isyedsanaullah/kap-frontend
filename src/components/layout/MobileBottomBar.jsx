import { useEffect, useState } from 'react';
import { Add01Icon, Home01Icon, Notification03Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

const tap = (action) => () => {
  if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
  action?.();
};

function Tab({ label, active, children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`kbar-tab relative flex flex-col items-center justify-center gap-1.5 min-w-12 min-h-12 px-1 rounded-2xl cursor-pointer ${
        active ? 'is-on text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
      }`}
    >
      {children}
      <span className="text-[11px] leading-none tracking-tight truncate max-w-full">{label}</span>
    </button>
  );
}

/**
 * Fixed Mobile Bottom Navigation Bar (< 768px), 3D keys
 * Home, Search, raised + Sale button, Alerts, Profile.
 * Paired CSS: Section 8 in client/src/index.css (.kbar, .kbar-key, .kbar-fab)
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
  const isSearchActive = searchOpen || activePath === '/search';
  const isHomeActive =
    !isSearchActive &&
    !notifOpen &&
    !profileOpen &&
    (activePath === primaryHome.to ||
      (primaryHome.to !== '/' && activePath.startsWith(`${primaryHome.to}/`)));

  const handleHomeTap = tap(() => {
    if (isHomeActive) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onNavigate?.(primaryHome.to);
    }
  });

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="kbar md:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] bg-b-surface2/95 backdrop-blur-md border-t border-s-stroke2 grid grid-cols-5 items-center"
    >
      <Tab
        label={primaryHome.label}
        active={isHomeActive}
        onClick={handleHomeTap}
        aria-current={isHomeActive ? 'page' : undefined}
      >
        <span className="kbar-key">
          <HugeIcon icon={primaryHome.icon || Home01Icon} size={20} active={isHomeActive} />
        </span>
      </Tab>

      <Tab
        label="Search"
        active={isSearchActive}
        onClick={tap(onOpenSearch)}
        aria-label="Quick search products and customers"
        aria-expanded={isSearchActive}
      >
        <span className="kbar-key">
          <HugeIcon icon={Search01Icon} size={20} active={isSearchActive} />
        </span>
      </Tab>

      <div className="flex flex-col items-center justify-center">
        <span className="-mt-7 rounded-full ring-4 ring-b-surface1">
          <button
            type="button"
            onClick={tap(() => onNavigate?.('/sales/new'))}
            aria-label="Create Sale"
            className="kbar-fab flex items-center justify-center size-14 rounded-full text-[var(--btn-primary-fg)] cursor-pointer"
          >
            <HugeIcon icon={Add01Icon} size={26} tone="inherit" />
          </button>
        </span>
        <span className="text-[10px] font-semibold text-t-primary leading-none mt-2">+ Sale</span>
      </div>

      <Tab
        label="Alerts"
        active={notifOpen}
        onClick={tap(onToggleNotifs)}
        aria-label="Open notifications"
        aria-expanded={notifOpen}
      >
        <span className="kbar-key">
          <HugeIcon icon={Notification03Icon} size={20} active={notifOpen} />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-1 min-w-4 h-4 px-1 rounded-full bg-[var(--accent,var(--primary-01))] text-[var(--accent-fg)] text-[10px] font-bold flex items-center justify-center leading-none shadow-md">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
      </Tab>

      <Tab
        label="Profile"
        active={profileOpen}
        onClick={tap(onToggleProfile)}
        aria-label="Open user profile menu"
        aria-expanded={profileOpen}
      >
        <span
          className={`kbar-avatar relative flex items-center justify-center size-8 rounded-full p-0.5 ${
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
      </Tab>
    </nav>
  );
}
