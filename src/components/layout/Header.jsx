import { useState, useEffect, useCallback } from 'react';
import {
  Add01Icon,
  MoneyReceive01Icon,
  Moon02Icon,
  Notification03Icon,
  Search01Icon,
  Sun03Icon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';
import { useTheme } from '../../providers/themeContext';
import { usePWASync } from '../../hooks/usePWASync';
import service from '../../api/service';
import HeaderSearch from './HeaderSearch';
import SyncStatusPill from './SyncStatusPill';
import NotificationsDrawer from './NotificationsDrawer';
import ProfileMenu from './ProfileMenu';

/**
 * Core 2.0 Fixed Top Header for KAP
 */
export default function Header({
  pageTitle = 'Dashboard',
  user,
  searchRoutes = [],
  sidebarCompact = false,
  sidebarOpen = false,
  onToggleSidebar,
  onNavigate,
  onSignOut,
  onUnreadCountChange,
}) {
  const { theme, toggleTheme } = useTheme();
  const { isOnline, isSyncing, lastSyncedAt, pendingCount } = usePWASync();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotif, setLoadingNotif] = useState(false);

  const isAdmin = user?.role === 'admin';

  const fetchUnread = useCallback(async () => {
    if (!isOnline) return;
    try {
      const res = await service.getUnreadCount();
      const cnt = Number(res?.count ?? 0);
      setUnreadCount(cnt);
      onUnreadCountChange?.(cnt);
    } catch {
      // ignore offline/transient errors
    }
  }, [isOnline, onUnreadCountChange]);

  const fetchNotifications = useCallback(async () => {
    if (!isOnline) return;
    setLoadingNotif(true);
    try {
      const res = await service.getNotifications({ limit: 10 });
      if (Array.isArray(res)) setNotifications(res);
    } catch {
      // ignore errors
    } finally {
      setLoadingNotif(false);
    }
  }, [isOnline]);

  useEffect(() => {
    fetchUnread();
    const id = setInterval(fetchUnread, 60000);
    return () => clearInterval(id);
  }, [fetchUnread]);

  const handleOpenNotifs = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (next) {
      fetchNotifications();
      fetchUnread();
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await service.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => {
        const next = Math.max(0, c - 1);
        onUnreadCountChange?.(next);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await service.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      onUnreadCountChange?.(0);
    } catch {
      // ignore
    }
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <>
      <header
        className={`fixed top-0 right-0 left-0 z-20 bg-b-surface1/95 backdrop-blur-md transition-[left,background-color] duration-250 ease-out ${
          sidebarCompact ? 'xl:left-22' : 'xl:left-85 max-4xl:xl:left-70 max-3xl:xl:left-60'
        }`}
      >
        <div className="center-with-sidebar flex items-center justify-between h-22 max-md:h-18 gap-3">
          {/* Left: Two-Bar Animated Collapse/Drawer Button + Title */}
          <div className="flex items-center gap-3.5 max-md:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Close navigation drawer' : sidebarCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`group relative flex flex-col items-center justify-center size-12 max-md:size-10 rounded-full bg-b-surface2 border border-s-subtle shadow-widget transition-all shrink-0 cursor-pointer gap-[5px] before:content-[''] before:w-4.5 before:h-[1.5px] before:rounded-full before:bg-t-secondary before:transition-all after:content-[''] after:w-4.5 after:h-[1.5px] after:rounded-full after:bg-t-secondary after:transition-all hover:before:bg-t-primary hover:after:bg-t-primary ${
                sidebarOpen
                  ? 'max-xl:before:translate-y-[3.25px] max-xl:before:rotate-45 max-xl:after:-translate-y-[3.25px] max-xl:after:-rotate-45'
                  : ''
              } ${sidebarCompact ? 'xl:before:w-3 xl:before:-translate-x-0.5 xl:after:w-4.5 xl:after:translate-x-0.5' : ''}`}
            />

            <div className="min-w-0">
              <h1 className="truncate text-h5 max-md:text-h6 text-t-primary leading-tight">{pageTitle}</h1>
              <p className="hidden sm:block text-caption text-t-tertiary truncate">{todayLabel}</p>
            </div>
          </div>

          {/* Right: Desktop Quick Actions + Sync + Search + Theme + Bell + Avatar */}
          <div className="flex items-center gap-2 max-md:gap-1.5 shrink-0">
            <div className="hidden lg:flex items-center gap-2 mr-1">
              <Button size="sm" variant="primary" icon={Add01Icon} onClick={() => onNavigate?.('/sales/new')}>
                New Sale
              </Button>
              <Button size="sm" variant="white" icon={Add01Icon} onClick={() => onNavigate?.('/products/new')}>
                Product
              </Button>
              <Button size="sm" variant="white" icon={MoneyReceive01Icon} onClick={() => onNavigate?.('/payment-history?receive=1')}>
                Receive ₨
              </Button>
            </div>

            <SyncStatusPill
              isOnline={isOnline}
              isSyncing={isSyncing}
              lastSyncedAt={lastSyncedAt}
              pendingCount={pendingCount}
            />

            <div className="hidden md:block">
              <HeaderSearch routes={searchRoutes} onNavigate={onNavigate} />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((p) => !p)}
              aria-label="Search"
              className="md:hidden flex items-center justify-center size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary shadow-widget cursor-pointer"
            >
              <HugeIcon icon={Search01Icon} size={18} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex items-center justify-center size-12 max-md:size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget transition-all cursor-pointer"
            >
              <HugeIcon icon={theme === 'dark' ? Sun03Icon : Moon02Icon} size={18} tone="primary" />
            </button>

            <button
              type="button"
              onClick={handleOpenNotifs}
              aria-label="Open notifications"
              className="relative flex items-center justify-center size-12 max-md:size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget transition-all cursor-pointer"
            >
              <HugeIcon icon={Notification03Icon} size={18} />
              {unreadCount > 0 && (
                <span
                  className="absolute right-2.5 top-2.5 size-2.5 rounded-full ring-2 ring-b-surface2"
                  style={{ background: 'var(--accent, var(--primary-01))' }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              aria-label="Open user profile menu"
              className="relative flex items-center justify-center size-12 max-md:size-10 rounded-full p-0.5 transition-transform active:scale-95 cursor-pointer"
              style={{ background: 'var(--accent, var(--primary-01))' }}
            >
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-b-surface2 border-2 border-b-surface2">
                <span
                  className="flex h-full w-full items-center justify-center text-sub-title-2 font-bold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  {initials}
                </span>
              </div>
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="md:hidden absolute top-[calc(100%+0.5rem)] left-3 right-3 z-50 p-2 rounded-3xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up">
            <HeaderSearch
              routes={searchRoutes}
              autoFocus
              onNavigate={onNavigate}
              onCloseMobile={() => setMobileSearchOpen(false)}
            />
          </div>
        )}
      </header>

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        items={notifications}
        loading={loadingNotif}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        onViewAll={() => {
          setNotifOpen(false);
          onNavigate?.('/notifications');
        }}
      />

      <ProfileMenu
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        isAdmin={isAdmin}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />
    </>
  );
}
