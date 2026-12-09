import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DashboardSquare01Icon, PackageIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/sidebarState';
import { useOffline } from '../../context/OfflineContext';
import HeaderProvider from '../../context/HeaderProvider';
import service from '../../api/service';
import Sidebar from './Sidebar';
import Header from './Header';
import ContentArea from './ContentArea';
import { DashboardFooter } from './Footers';
import MobileBottomBar from './MobileBottomBar';
import MobileMoreSheet from './MobileMoreSheet';
import NotificationsDrawer from './NotificationsDrawer';
import ProfileMenu from './ProfileMenu';
import RouteErrorBoundary from './RouteErrorBoundary';
import AppRoutes from './AppRoutes';
import {
  getMoreRoutes,
  getNavItems,
  getPageTitle,
  getSearchRoutes,
} from './navConfig';

/**
 * AppShell — Core 2.0 Application Shell for KAP
 * Coordinates HeaderProvider (dynamic per-page header), collapsible Sidebar,
 * Owner Profile Avatar & Theme Dropdown, Notifications Drawer, and fixed MobileBottomBar (< 1024px).
 */
export default function AppShell() {
  const { user, logout } = useAuth();
  const {
    mobileOpen,
    compact,
    moreOpen,
    toggleSidebar,
    closeSidebar,
    setMoreOpen,
  } = useSidebar();
  const { isOnline, pendingCount } = useOffline();
  const location = useLocation();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState('top');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotif, setLoadingNotif] = useState(false);

  const role = user?.role || 'employee';
  const isAdmin = role === 'admin';
  const homePath = isAdmin ? '/dashboard' : '/products';
  const isDashboard = location.pathname === '/dashboard';
  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    let active = true;
    const fetchCompany = async () => {
      try {
        const res = await service.getCompany();
        if (active && res) setCompany(res);
      } catch {
        // ignore
      }
    };
    fetchCompany();
    window.addEventListener('company-updated', fetchCompany);
    return () => {
      active = false;
      window.removeEventListener('company-updated', fetchCompany);
    };
  }, []);

  const fetchUnread = useCallback(async () => {
    if (!isOnline) return;
    try {
      const res = await service.getUnreadCount();
      setUnreadCount(Number(res?.count ?? 0));
    } catch {
      // ignore offline/transient errors
    }
  }, [isOnline]);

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
    const t = setTimeout(() => {
      fetchUnread();
    }, 0);
    const id = setInterval(fetchUnread, 60000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [fetchUnread]);

  const handleToggleNotifs = useCallback(() => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next) {
        setProfileOpen(false);
        setMoreOpen(false);
        fetchNotifications();
        fetchUnread();
      }
      return next;
    });
  }, [fetchNotifications, fetchUnread, setMoreOpen]);

  const handleToggleProfile = useCallback(
    (anchor = 'top') => {
      setProfileAnchor(anchor);
      setProfileOpen((prev) => {
        const next = !prev;
        if (next) {
          setNotifOpen(false);
          setMoreOpen(false);
        }
        return next;
      });
    },
    [setMoreOpen]
  );

  const handleMarkRead = async (id) => {
    try {
      await service.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await service.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const navItems = useMemo(() => getNavItems(role, pendingCount), [role, pendingCount]);
  const moreRoutes = useMemo(() => getMoreRoutes(role, pendingCount), [role, pendingCount]);
  const searchRoutes = useMemo(() => getSearchRoutes(role), [role]);

  const homeTab = useMemo(
    () =>
      isAdmin
        ? { to: '/dashboard', label: 'Dashboard', icon: DashboardSquare01Icon }
        : { to: '/products', label: 'Products', icon: PackageIcon },
    [isAdmin]
  );

  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  const avatarUrl = user?.avatarUrl || company?.ownerImage || '';

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <HeaderProvider>
      <div
        className={`relative min-h-dvh overflow-x-clip bg-b-surface1 text-t-primary transition-[padding,background-color,color] duration-250 ease-out ${
          compact ? 'xl:pl-22' : 'xl:pl-85 max-4xl:xl:pl-70 max-3xl:xl:pl-60'
        }`}
      >
        <Sidebar
          navItems={navItems}
          activePath={location.pathname}
          homePath={homePath}
          onNavigate={navigate}
          mobileOpen={mobileOpen}
          onClose={closeSidebar}
          compact={compact}
          isOnline={isOnline}
          pendingCount={pendingCount}
          company={company}
        />

        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-b-surface1/75 backdrop-blur-xs xl:hidden transition-opacity"
            onClick={closeSidebar}
            aria-hidden="true"
          />
        )}

        <Header
          pageTitle={pageTitle}
          isDashboard={isDashboard}
          user={user}
          avatarUrl={avatarUrl}
          searchRoutes={searchRoutes}
          sidebarCompact={compact}
          sidebarOpen={mobileOpen}
          unreadCount={unreadCount}
          onToggleSidebar={toggleSidebar}
          onToggleNotifs={handleToggleNotifs}
          onToggleProfile={() => handleToggleProfile('top')}
          onNavigate={navigate}
        />

        <div className="lg:pt-22 pt-0 pb-8 max-lg:pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]">
          <main className="center-with-sidebar pt-2 max-md:pt-1">
            <ContentArea>
              <RouteErrorBoundary>
                <AppRoutes homePath={homePath} />
              </RouteErrorBoundary>
              <DashboardFooter isOnline={isOnline} />
            </ContentArea>
          </main>
        </div>

        <MobileBottomBar
          homeTab={homeTab}
          activePath={location.pathname}
          moreOpen={moreOpen}
          notifOpen={notifOpen}
          profileOpen={profileOpen}
          unreadCount={unreadCount}
          moreBadgeCount={pendingCount}
          avatarUrl={avatarUrl}
          initials={initials}
          onNavigate={navigate}
          onOpenMore={() => {
            setNotifOpen(false);
            setProfileOpen(false);
            setMoreOpen(true);
          }}
          onToggleNotifs={handleToggleNotifs}
          onToggleProfile={() => handleToggleProfile('bottom')}
        />

        <MobileMoreSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          user={user}
          routes={moreRoutes}
          isOnline={isOnline}
          pendingCount={pendingCount}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />

        <NotificationsDrawer
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          items={notifications}
          loading={loadingNotif}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
          onViewAll={() => {
            setNotifOpen(false);
            navigate('/notifications');
          }}
        />

        <ProfileMenu
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          user={user}
          avatarUrl={avatarUrl}
          isAdmin={isAdmin}
          anchor={profileAnchor}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      </div>
    </HeaderProvider>
  );
}
