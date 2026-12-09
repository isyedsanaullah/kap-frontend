import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DashboardSquare01Icon, Home01Icon, PackageIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/sidebarState';
import { useOffline } from '../../context/OfflineContext';
import HeaderProvider from '../../context/HeaderProvider';
import { MobileActionsContext } from '../../context/mobileActionsContext';
import useIsMobile from '../../hooks/useIsMobile';
import service from '../../api/service';
import Sidebar from './Sidebar';
import Header from './Header';
import ContentArea from './ContentArea';
import { DashboardFooter } from './Footers';
import MobileBottomBar from './MobileBottomBar';
import MobileMoreSheet from './MobileMoreSheet';
import NotificationsDrawer from './NotificationsDrawer';
import PopHost from '../../pages/mobile/PopToast';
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
const MobileSearchSheet = lazy(() => import('../mobile/MobileSearchSheet'));
const MobileAddStockSheet = lazy(() => import('../mobile/MobileAddStockSheet'));
const MobileAddCustomerSheet = lazy(() => import('../mobile/MobileAddCustomerSheet'));
const MobileAddProductModal = lazy(() => import('../../pages/mobile/MobileAddProductModal'));
const MobileExportModal = lazy(() => import('../../pages/mobile/MobileExportModal'));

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
      openSearch: () => openSheet('search', null),
      openAddStock: (product = null) => openSheet('stock', product),
      openAddCustomer: () => openSheet('customer', null),
      openAddProduct: () => openSheet('product', null),
      openExport: () => {
        if (isAdmin) openSheet('export', null);
      },
      closeSheet,
    }),
    [openSheet, closeSheet, isAdmin]
  );

  const handleToggleNotifs = useCallback(() => {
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
  }, [fetchNotifications, fetchUnread, setMoreOpen]);

  const handleToggleProfile = useCallback(
    (anchor = 'top') => {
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

  const avatarUrl = user?.avatarUrl || company?.ownerImage || '';

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleMobilePdfExport = useCallback(
    async (id, { from, to }) => {
      if (!isOnline) throw new Error('Offline');
      let blob;
      let filename;
      if (id === 'sales') {
        blob = await service.exportSalesPDF({ fromDate: from, toDate: to });
        filename = `sales-report-${from}-to-${to}.pdf`;
      } else if (id === 'payments') {
        blob = await service.exportPaymentsPDF({ fromDate: from, toDate: to });
        filename = `payments-report-${from}-to-${to}.pdf`;
      } else if (id === 'stock') {
        blob = await service.exportProductsPDF();
        filename = `stock-inventory-${to}.pdf`;
      } else {
        throw new Error(`Unknown export report: ${id}`);
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    [isOnline]
  );

  return (
    <HeaderProvider>
      <MobileActionsContext.Provider value={mobileActions}>
        <div
          className={`relative min-h-dvh overflow-x-clip bg-b-surface1 text-t-primary transition-[padding,background-color,color] duration-250 ease-out ${
            !isMobile
              ? compact
                ? 'xl:pl-22'
                : 'xl:pl-85 max-4xl:xl:pl-70 max-3xl:xl:pl-60'
              : ''
          }`}
        >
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
            homePath={effectiveHomePath}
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

          <div className="lg:pt-22 pt-0 pb-8 max-md:pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]">
            <main className="center-with-sidebar pt-2 max-md:pt-1">
              <ContentArea>
                <RouteErrorBoundary>
                  <AppRoutes homePath={effectiveHomePath} isMobile={isMobile} />
                </RouteErrorBoundary>
                {!isMobile && <DashboardFooter isOnline={isOnline} />}
              </ContentArea>
            </main>
          </div>

          <MobileBottomBar
            homeTab={homeTab}
            activePath={location.pathname}
            searchOpen={activeSheet.type === 'search'}
            notifOpen={notifOpen}
            profileOpen={profileOpen}
            unreadCount={unreadCount}
            pendingCount={pendingCount}
            avatarUrl={avatarUrl}
            initials={initials}
            onNavigate={navigate}
            onOpenSearch={() => openSheet('search')}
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

          <Suspense fallback={null}>
            {activeSheet.type === 'receive' && (
              <MobileReceivePaymentModal
                open
                manageHistory={false}
                initialCustomer={activeSheet.payload}
                onClose={closeSheet}
              />
            )}
            {activeSheet.type === 'search' && (
              <MobileSearchSheet
                open
                manageHistory={false}
                onClose={closeSheet}
                onNavigate={navigate}
                onSelectAddStock={(product) => openSheet('stock', product)}
                onSelectReceivePayment={(customer) => openSheet('receive', customer)}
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
            {isAdmin && activeSheet.type === 'export' && (
              <MobileExportModal onClose={closeSheet} onDownload={handleMobilePdfExport} />
            )}
          </Suspense>

          {isMobile && <PopHost />}
        </div>
      </MobileActionsContext.Provider>
    </HeaderProvider>
  );
}
