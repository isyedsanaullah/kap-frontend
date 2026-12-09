import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/sidebarState';
import { useOffline } from '../../context/OfflineContext';
import Sidebar from './Sidebar';
import Header from './Header';
import ContentArea from './ContentArea';
import { DashboardFooter } from './Footers';
import MobileBottomBar from './MobileBottomBar';
import QuickActionsSheet from './QuickActionsSheet';
import MobileMoreSheet from './MobileMoreSheet';
import RouteErrorBoundary from './RouteErrorBoundary';
import AppRoutes from './AppRoutes';
import {
  getMobileTabs,
  getMoreRoutes,
  getNavItems,
  getPageTitle,
  getQuickActions,
  getSearchRoutes,
  shouldHideBottomBar,
} from './navConfig';

/**
 * AppShell — Core 2.0 Application Shell for KAP
 * Integrates collapsible Sidebar, fixed Header, ContentArea, Footer, and Android MobileBottomBar + Sheets.
 */
export default function AppShell() {
  const { user, logout } = useAuth();
  const {
    mobileOpen,
    compact,
    moreOpen,
    quickOpen,
    toggleSidebar,
    closeSidebar,
    setMoreOpen,
    setQuickOpen,
  } = useSidebar();
  const { isOnline, pendingCount } = useOffline();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const role = user?.role || 'employee';
  const homePath = role === 'admin' ? '/dashboard' : '/products';
  const pageTitle = getPageTitle(location.pathname);
  const hideBottomBar = shouldHideBottomBar(location.pathname);

  const navItems = useMemo(() => getNavItems(role, pendingCount, unreadCount), [role, pendingCount, unreadCount]);
  const mobileTabs = useMemo(() => getMobileTabs(role), [role]);
  const quickActions = useMemo(() => getQuickActions(role, pendingCount), [role, pendingCount]);
  const moreRoutes = useMemo(() => getMoreRoutes(role, pendingCount, unreadCount), [role, pendingCount, unreadCount]);
  const searchRoutes = useMemo(() => getSearchRoutes(role), [role]);

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div
      className={`min-h-dvh overflow-x-clip bg-b-surface1 text-t-primary transition-[padding,background-color,color] duration-250 ease-out ${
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
        user={user}
        searchRoutes={searchRoutes}
        sidebarCompact={compact}
        sidebarOpen={mobileOpen}
        onToggleSidebar={toggleSidebar}
        onNavigate={navigate}
        onSignOut={handleSignOut}
        onUnreadCountChange={setUnreadCount}
      />

      <div
        className={`pt-22 max-md:pt-18 ${
          hideBottomBar ? 'pb-8' : 'pb-8 max-lg:pb-[calc(6rem+env(safe-area-inset-bottom,0px))]'
        }`}
      >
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
        tabs={mobileTabs}
        activePath={location.pathname}
        quickOpen={quickOpen}
        moreOpen={moreOpen}
        badgeCount={pendingCount + unreadCount}
        onNavigate={navigate}
        onToggleQuick={() => {
          setMoreOpen(false);
          setQuickOpen((p) => !p);
        }}
        onOpenMore={() => {
          setQuickOpen(false);
          setMoreOpen(true);
        }}
      />

      <QuickActionsSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        actions={quickActions}
        onNavigate={navigate}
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
    </div>
  );
}
