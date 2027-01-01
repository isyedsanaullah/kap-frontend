import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DashboardSquare01Icon, Home01Icon, PackageIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/sidebarState';
import { useOffline } from '../../context/OfflineContext';
import { useAppUpdate } from '../../context/appUpdateContext';
import { getMeta } from '../../db/localDB';
import { cacheCompanySnapshot } from '../../utils/offlineMedia';
import HeaderProvider from '../../context/HeaderProvider';
import { MobileActionsContext } from '../../context/mobileActionsContext';
import useIsMobile from '../../hooks/useIsMobile';
import service from '../../api/service';
import Sidebar from './Sidebar';
import Header from './Header';
import MobilePullToRefresh from './MobilePullToRefresh';
import ContentArea from './ContentArea';
import { DashboardFooter } from './Footers';
import MobileBottomBar from './MobileBottomBar';
import MobileMoreSheet from './MobileMoreSheet';
import NotificationsDrawer from './NotificationsDrawer';
import PopHost from '../../pages/mobile/PopToast';
import MobileHomeBg from '../../pages/mobile/MobileHomeBg';
import MobileUpdateAlert from '../../pages/mobile/MobileUpdateAlert';
import ProfileMenu from './ProfileMenu';
import RouteErrorBoundary from './RouteErrorBoundary';
import AppRoutes from './AppRoutes';
import {
  getMoreRoutes,
  getNavItems,
  getPageTitle,
  getSearchRoutes,
} from './navConfig';

const MobileReceivePaymentModal = lazy(() => import('../../pages/mobile/MobileReceivePaymentModal'));
const MobileAddStockSheet = lazy(() => import('../mobile/MobileAddStockSheet'));
const MobileAddCustomerSheet = lazy(() => import('../mobile/MobileAddCustomerSheet'));
const MobileAddProductModal = lazy(() => import('../../pages/mobile/MobileAddProductModal'));

const MAIN_MOBILE_PATHS = new Set([
  '/dashboard',
  '/search',
  '/sales/new',
  '/notifications',
  '/profile',
]);

/**
 * AppShell — Core 2.0 Application Shell for KAP
 * - Desktop / Tablet (>= 768px): Full collapsible Sidebar, Header, Dashboard & all routes unchanged
 * - Phone (< 768px): Clean Action-First shell without sidebar drawer or More grid,
 *   5-slot MobileBottomBar (Home, Search, + Sale, Alerts, Profile), and focused action sheets.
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
  const { currentVersion } = useAppUpdate();
  const isMobile = useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState('top');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const [activeSheet, setActiveSheet] = useState({ type: null, payload: null });

  const sheetClosedByPopRef = useRef(false);

  const role = user?.role || 'employee';
  const isAdmin = role === 'admin';
  const homePath = isAdmin ? '/dashboard' : '/products';
  const effectiveHomePath = isMobile ? '/dashboard' : homePath;
  const isDashboard = location.pathname === '/dashboard';
  const hideMobileBack = isMobile && MAIN_MOBILE_PATHS.has(location.pathname);
  const isMobileProfile = isMobile && location.pathname === '/profile';
  const isMobileSettings =
    isMobile && (location.pathname === '/settings' || location.pathname === '/setting');
  const isMobileDrafts = isMobile && location.pathname === '/drafts';
  const isMobileSaleDetail =
    isMobile &&
    ((/^\/sales\/[^/]+$/.test(location.pathname) && location.pathname !== '/sales/new') ||
      (/^\/products\/[^/]+$/.test(location.pathname) && location.pathname !== '/products/new') ||
      /^\/customers\/[^/]+$/.test(location.pathname));
  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    let active = true;
    setCompany(null);
    const fetchCompany = async () => {
      const cached = await getMeta('company_profile').catch(() => null);
      if (active && cached) setCompany((prev) => prev || cached);
      if (!navigator.onLine) return;
      try {
        const res = await service.getCompany();
        if (active && res) {
          const enriched = await cacheCompanySnapshot(res, cached);
          if (active) setCompany(enriched || res);
        }
      } catch {
        // ignore offline errors; cached snapshot remains active
      }
    };
    fetchCompany();
    window.addEventListener('company-updated', fetchCompany);
    return () => {
      active = false;
      window.removeEventListener('company-updated', fetchCompany);
    };
  }, [user?.id, user?.email]);

  useEffect(() => {
    const shortcut = company?.shortcut?.trim();
    const shopName = company?.shopName?.trim();
    if (shortcut && shopName) {
      document.title = `${shortcut} · ${shopName}`;
    } else if (shopName || shortcut) {
      document.title = shopName || shortcut;
    }
  }, [company?.shortcut, company?.shopName]);

  const footerAppName =
    company?.shortcut?.trim() && company?.shopName?.trim()
      ? `${company.shortcut.trim()} · ${company.shopName.trim()}`
      : company?.shopName?.trim() || company?.shortcut?.trim() || 'Shop';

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

  // Single history guard for all 5 mobile action sheets so Search -> Add Stock / Receive
  // transitions smoothly and Android Back closes the open sheet without leaving the route.
  const isActionSheetOpen = Boolean(activeSheet.type);
  useEffect(() => {
    if (!isActionSheetOpen) return undefined;
    sheetClosedByPopRef.current = false;
    window.history.pushState({ ...(window.history.state || {}), __kapActionSheet: true }, '');

    const onPopState = () => {
      if (!window.history.state?.__kapActionSheet) {
        sheetClosedByPopRef.current = true;
        setActiveSheet({ type: null, payload: null });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (!sheetClosedByPopRef.current && window.history.state?.__kapActionSheet) {
        window.history.back();
      }
    };
  }, [isActionSheetOpen]);

  const closeSheet = useCallback(() => {
    setActiveSheet({ type: null, payload: null });
  }, []);

  const openSheet = useCallback(
    (type, payload = null) => {
      setNotifOpen(false);
      setProfileOpen(false);
      setMoreOpen(false);
      setActiveSheet({ type, payload });
    },
    [setMoreOpen]
  );

  const mobileActions = useMemo(
    () => ({
      openReceivePayment: (customer = null) => openSheet('receive', customer),
      openSearch: () => {
        setNotifOpen(false);
        setProfileOpen(false);
        setMoreOpen(false);
        setActiveSheet({ type: null, payload: null });
        navigate('/search');
      },
      openAddStock: (product = null) => openSheet('stock', product),
      openAddCustomer: () => openSheet('customer', null),
      openAddProduct: () => openSheet('product', null),
      openExport: () => {
        if (!isAdmin) return;
        setNotifOpen(false);
        setProfileOpen(false);
        setMoreOpen(false);
        setActiveSheet({ type: null, payload: null });
        navigate('/export-reports');
      },
      closeSheet,
    }),
    [openSheet, closeSheet, isAdmin, navigate, setMoreOpen]
  );

  const handleToggleNotifs = useCallback(() => {
    if (isMobile) {
      setNotifOpen(false);
      setProfileOpen(false);
      setMoreOpen(false);
      setActiveSheet({ type: null, payload: null });
      navigate('/notifications');
      return;
    }
    setNotifOpen((prev) => {
      const next = !prev;
      if (next) {
        setProfileOpen(false);
        setMoreOpen(false);
        setActiveSheet({ type: null, payload: null });
        fetchNotifications();
        fetchUnread();
      }
      return next;
    });
  }, [isMobile, navigate, fetchNotifications, fetchUnread, setMoreOpen]);

  useEffect(() => {
    window.addEventListener('kap-notifs-changed', fetchUnread);
    return () => window.removeEventListener('kap-notifs-changed', fetchUnread);
  }, [fetchUnread]);

  const handleToggleProfile = useCallback(
    (anchor = 'top') => {
      if (isMobile) {
        setNotifOpen(false);
        setProfileOpen(false);
        setMoreOpen(false);
        setActiveSheet({ type: null, payload: null });
        navigate('/profile');
        return;
      }
      setProfileAnchor(anchor);
      setProfileOpen((prev) => {
        const next = !prev;
        if (next) {
          setNotifOpen(false);
          setMoreOpen(false);
          setActiveSheet({ type: null, payload: null });
        }
        return next;
      });
    },
    [isMobile, navigate, setMoreOpen]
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
      isMobile
        ? { to: '/dashboard', label: 'Home', icon: Home01Icon }
        : isAdmin
          ? { to: '/dashboard', label: 'Dashboard', icon: DashboardSquare01Icon }
          : { to: '/products', label: 'Products', icon: PackageIcon },
    [isMobile, isAdmin]
  );

  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  const avatarUrl =
    user?.avatarUrl ||
    (!isOnline ? company?.ownerImageDataUrl || company?.ownerImage : company?.ownerImage || company?.ownerImageDataUrl) ||
    '';

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <HeaderProvider>
      <MobileActionsContext.Provider value={mobileActions}>
        <div
          className={`relative min-h-dvh overflow-x-clip bg-b-surface1 text-t-primary transition-[padding,background-color,color] duration-250 ease-out ${
            isMobile ? 'mhome-page' : ''
          } ${
            !isMobile
              ? compact
                ? 'xl:pl-22'
                : 'xl:pl-85 max-4xl:xl:pl-70 max-3xl:xl:pl-60'
              : ''
          }`}
        >
          {isMobile && <MobileHomeBg />}

          {!isMobile && (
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
          )}

          {!isMobile && mobileOpen && (
            <div
              className="fixed inset-0 z-30 bg-b-surface1/75 backdrop-blur-xs xl:hidden transition-opacity"
              onClick={closeSidebar}
              aria-hidden="true"
            />
          )}

          <Header
            pageTitle={pageTitle}
            isDashboard={isDashboard}
            isMobile={isMobile}
            hideMobileBack={hideMobileBack}
            isMobileProfile={isMobileProfile}
            isMobileSettings={isMobileSettings}
            isMobileDrafts={isMobileDrafts}
            isMobileSaleDetail={isMobileSaleDetail}
            homePath={effectiveHomePath}
            user={user}
            company={company}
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

          {isMobile && <MobilePullToRefresh />}

          {isMobile && <MobileUpdateAlert />}

          <div className="relative z-[1] lg:pt-22 pt-0 pb-8 max-md:pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]">
            <main className="center-with-sidebar pt-2 max-md:pt-1">
              <ContentArea>
                <RouteErrorBoundary>
                  <AppRoutes homePath={effectiveHomePath} isMobile={isMobile} company={company} />
                </RouteErrorBoundary>
                {!isMobile && (
                  <DashboardFooter
                    appName={footerAppName}
                    isOnline={isOnline}
                    version={`v${currentVersion}`}
                  />
                )}
              </ContentArea>
            </main>
          </div>

          <MobileBottomBar
            homeTab={homeTab}
            activePath={location.pathname}
            searchOpen={location.pathname === '/search'}
            notifOpen={location.pathname === '/notifications'}
            profileOpen={location.pathname === '/profile'}
            unreadCount={unreadCount}
            pendingCount={pendingCount}
            avatarUrl={avatarUrl}
            initials={initials}
            onNavigate={navigate}
            onOpenSearch={mobileActions.openSearch}
            onToggleNotifs={handleToggleNotifs}
            onToggleProfile={() => handleToggleProfile('bottom')}
          />

          {!isMobile && (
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
          )}

          {!isMobile && (
            <NotificationsDrawer
              open={notifOpen}
              onClose={() => setNotifOpen(false)}
              items={notifications}
              loading={loadingNotif}
              hideViewAll={isMobile}
              onMarkRead={handleMarkRead}
              onMarkAllRead={handleMarkAllRead}
              onViewAll={() => {
                setNotifOpen(false);
                navigate('/notifications');
              }}
            />
          )}

          {!isMobile && (
            <ProfileMenu
              open={profileOpen}
              onClose={() => setProfileOpen(false)}
              user={user}
              avatarUrl={avatarUrl}
              isAdmin={isAdmin}
              anchor={profileAnchor}
              pendingCount={pendingCount}
              showDraftsLink={isMobile || pendingCount > 0}
              onNavigate={navigate}
              onSignOut={handleSignOut}
            />
          )}

          <Suspense fallback={null}>
            {activeSheet.type === 'receive' && (
              <MobileReceivePaymentModal
                open
                manageHistory={false}
                initialCustomer={activeSheet.payload}
                onClose={closeSheet}
              />
            )}
            {activeSheet.type === 'stock' && (
              <MobileAddStockSheet
                open
                manageHistory={false}
                initialProduct={activeSheet.payload}
                onClose={closeSheet}
              />
            )}
            {activeSheet.type === 'customer' && (
              <MobileAddCustomerSheet open manageHistory={false} onClose={closeSheet} />
            )}
            {activeSheet.type === 'product' && (
              <MobileAddProductModal open manageHistory={false} onClose={closeSheet} />
            )}
          </Suspense>

          {isMobile && <PopHost />}
        </div>
      </MobileActionsContext.Provider>
    </HeaderProvider>
  );
}
