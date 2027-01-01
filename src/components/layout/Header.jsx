import { useEffect, useRef, useState } from 'react';
import {
  Add01Icon,
  ArrowLeft01Icon,
  Cancel01Icon,
  Menu01Icon,
  MoneyReceive01Icon,
  Notification03Icon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  RefreshIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';
import { usePWASync } from '../../hooks/usePWASync';
import { useOffline } from '../../context/OfflineContext';
import { useAppUpdate } from '../../context/appUpdateContext';
import { useHeaderConfig } from '../../context/headerContext';
import { pop } from '../../pages/mobile/pop';
import HeaderSearch from './HeaderSearch';
import SyncStatusPill from './SyncStatusPill';
import ExportDropdown from './ExportDropdown';

/**
 * Core 2.0 Top Header for KAP
 * - Fixed on desktop (lg+), non-fixed on mobile (< 1024px) so it scrolls normally
 * - Dashboard retains its dedicated overview/search/shortcut header (minus standalone theme button)
 * - All other routes render a dynamic action bar: Page Title | Refresh | Export (PDF/Excel) | Primary Action | Bell | Owner Avatar
 */
export default function Header({
  pageTitle = 'Dashboard',
  isDashboard = false,
  isMobile = false,
  hideMobileBack = false,
  isMobileProfile = false,
  isMobileSettings = false,
  isMobileDrafts = false,
  isMobileSaleDetail = false,
  homePath = '/dashboard',
  user,
  company = null,
  avatarUrl = '',
  searchRoutes = [],
  sidebarCompact = false,
  sidebarOpen = false,
  unreadCount = 0,
  onToggleSidebar,
  onToggleNotifs,
  onToggleProfile,
  onNavigate,
}) {
  const { isOnline, isSyncing, lastSyncedAt, pendingCount } = usePWASync();
  const {
    isOnline: offlineOnline,
    pendingCount: draftPending,
    failedCount: draftFailed,
    syncing: draftSyncing,
    cacheSyncing,
    downloading,
    syncPercent,
    syncAll,
    downloadAll,
    checkAndSyncNewData,
    fetchSyncEstimate,
  } = useOffline();
  const headerConfig = useHeaderConfig();
  const { updateAvailable, updating, applyUpdate } = useAppUpdate();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [manualChecking, setManualChecking] = useState(false);
  const [showBigTick, setShowBigTick] = useState(false);
  const tickTimerRef = useRef(null);
  const showAvatarImg = Boolean(avatarUrl) && failedAvatarUrl !== avatarUrl;

  useEffect(() => {
    return () => {
      if (tickTimerRef.current) window.clearTimeout(tickTimerRef.current);
    };
  }, []);

  const effectiveOnline = isOnline && offlineOnline;
  const draftCount = draftPending + draftFailed;
  const combinedSyncing = isSyncing || draftSyncing || cacheSyncing || downloading;

  const handleMobileSyncClick = async () => {
    if (!effectiveOnline) {
      pop.error('Offline');
      return;
    }
    if (manualChecking || combinedSyncing) return;

    const startMs = Date.now();
    setManualChecking(true);
    setShowBigTick(false);
    if (tickTimerRef.current) window.clearTimeout(tickTimerRef.current);

    let hadFailure = false;
    try {
      if (draftCount > 0) {
        const res = await syncAll();
        if (res?.failCount > 0) {
          hadFailure = true;
          pop.error(`${res.failCount} failed`);
        }
      } else {
        await checkAndSyncNewData({ silent: false });
        await fetchSyncEstimate?.();
      }
    } catch {
      hadFailure = true;
    } finally {
      const elapsed = Date.now() - startMs;
      if (elapsed < 550) {
        await new Promise((resolve) => setTimeout(resolve, 550 - elapsed));
      }
      setManualChecking(false);
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      if (!hadFailure) {
        setShowBigTick(true);
        tickTimerRef.current = window.setTimeout(() => {
          setShowBigTick(false);
        }, 1250);
      }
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

  const resolvedTitle = !isDashboard && headerConfig?.title ? headerConfig.title : pageTitle;

  const handleBack = () => {
    if (headerConfig?.backTo) {
      if (typeof headerConfig.backTo === 'function') headerConfig.backTo();
      else onNavigate?.(headerConfig.backTo);
      return;
    }
    if (isMobile) {
      onNavigate?.(homePath);
    }
  };

  const renderNotificationsAndAvatar = () => (
    <div className="hidden md:flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onToggleNotifs}
        aria-label="Open notifications"
        className="relative flex items-center justify-center size-11 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget transition-all cursor-pointer"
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
        onClick={onToggleProfile}
        aria-label="Open user profile menu"
        className="relative flex items-center justify-center size-11 rounded-full p-0.5 transition-transform active:scale-95 cursor-pointer"
        style={{ background: 'var(--accent, var(--primary-01))' }}
      >
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-b-surface2 border-2 border-b-surface2">
          {showAvatarImg ? (
            <img
              src={avatarUrl}
              alt={user?.name || 'Owner profile'}
              className="size-full object-cover"
              onError={() => setFailedAvatarUrl(avatarUrl)}
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center text-sub-title-2 font-bold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              {initials}
            </span>
          )}
        </div>
      </button>
    </div>
  );

  return (
    <header
      className={`lg:fixed lg:top-0 lg:right-0 lg:left-0 relative z-20 transition-[left,background-color] duration-250 ease-out ${
        isMobile ? 'bg-transparent' : 'bg-b-surface1/95 backdrop-blur-md'
      } ${
        sidebarCompact ? 'xl:left-22' : 'xl:left-85 max-4xl:xl:left-70 max-3xl:xl:left-60'
      }`}
    >
      <div className="center-with-sidebar flex items-center justify-between min-h-22 max-md:min-h-16 py-2 gap-3">
        {/* Left: Desktop Sidebar Toggle + Back (mobile inner pages or custom backTo) + Page Title */}
        <div className="flex items-center gap-3 max-md:gap-2 min-w-0">
          {!isMobile && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Close navigation drawer' : sidebarCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarOpen ? 'Close menu' : sidebarCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex items-center justify-center size-11 max-md:size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget transition-colors shrink-0 cursor-pointer"
            >
              <HugeIcon
                icon={sidebarCompact ? PanelLeftOpenIcon : PanelLeftCloseIcon}
                size={18}
                className="hidden xl:block"
              />
              <HugeIcon
                icon={sidebarOpen ? Cancel01Icon : Menu01Icon}
                size={18}
                className="xl:hidden"
              />
            </button>
          )}

          {!isDashboard && !hideMobileBack && (headerConfig?.backTo || isMobile) && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              title="Go back"
              className={`flex items-center justify-center size-10 rounded-full border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget transition-colors shrink-0 cursor-pointer ${
                isMobile ? 'bg-b-surface2/60 backdrop-blur-md' : 'bg-b-surface2'
              }`}
            >
              <HugeIcon icon={ArrowLeft01Icon} size={17} />
            </button>
          )}

          <div className="min-w-0">
            <h1 className="truncate text-h5 max-md:text-h6 text-t-primary leading-tight">
              {isMobile && isDashboard
                ? company?.shortcut?.trim() || company?.shopName?.trim() || 'Shop'
                : resolvedTitle}
            </h1>
            {isDashboard && (
              <p className="hidden sm:block text-caption text-t-tertiary truncate">{todayLabel}</p>
            )}
          </div>
        </div>

        {/* Right Side: Dashboard Mode vs Dynamic Per-Page Action Bar */}
        {isDashboard ? (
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

            {isMobile && updateAvailable && (
              <button
                type="button"
                disabled={updating}
                onClick={() => {
                  navigator.vibrate?.(8);
                  applyUpdate();
                }}
                aria-label="Update app now"
                title="Update app now"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full ksync-glass ksync-glass--update text-[#0B4D94] dark:text-[#93c5fd] text-[12px] font-extrabold cursor-pointer active:scale-95 transition-transform disabled:opacity-65"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={updating ? 'kai-spin' : ''}
                >
                  {updating ? (
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  ) : (
                    <>
                      <path d="M12 3v12" />
                      <path d="m7 10 5 5 5-5" />
                      <path d="M5 20h14" />
                    </>
                  )}
                </svg>
                <span>{updating ? 'Updating...' : 'Update Now'}</span>
              </button>
            )}

            <SyncStatusPill
              isOnline={isMobile ? effectiveOnline : isOnline}
              isSyncing={combinedSyncing}
              isChecking={isMobile && manualChecking}
              showBigTick={isMobile && showBigTick}
              lastSyncedAt={lastSyncedAt}
              pendingCount={isMobile ? draftCount || pendingCount : pendingCount}
              needsSync={isMobile && draftCount > 0}
              draftCount={isMobile ? draftCount : 0}
              syncPercent={syncPercent}
              onSyncClick={isMobile ? handleMobileSyncClick : null}
              isMobile={isMobile}
            />

            <div className="hidden md:block">
              <HeaderSearch routes={searchRoutes} onNavigate={onNavigate} />
            </div>

            {!isMobile && (
              <button
                type="button"
                onClick={() => setMobileSearchOpen((p) => !p)}
                aria-label="Search"
                className="md:hidden flex items-center justify-center size-10 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary shadow-widget cursor-pointer"
              >
                <HugeIcon icon={Search01Icon} size={18} />
              </button>
            )}

            {renderNotificationsAndAvatar()}
          </div>
        ) : (
          <div className="flex items-center gap-2 max-md:gap-1.5 shrink-0">
            {isMobileProfile ? (
              <button
                type="button"
                onClick={() => {
                  navigator.vibrate?.(6);
                  onNavigate?.('/settings');
                }}
                aria-label="Settings and devices"
                title="Settings & Devices"
                className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2/60 backdrop-blur-md text-t-primary cursor-pointer"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <rect
                    x="3"
                    y="4"
                    width="11"
                    height="16"
                    rx="2.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path d="M7.5 17h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <g className="kprof-gear-spin-sm">
                    <circle cx="17" cy="10" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.9" />
                    <path
                      d="M17 5.8v1.1M17 13.1v1.1M12.8 10h1.1M20.1 10h1.1M14 7l.8.8M19.2 12.2l.8.8M20 7l-.8.8M14.8 12.2 14 13"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </g>
                </svg>
              </button>
            ) : isMobileSettings ? (
              headerConfig?.hasRefresh && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.vibrate?.(6);
                    headerConfig?.onRefresh?.();
                  }}
                  disabled={Boolean(headerConfig?.refreshing)}
                  aria-label="Refresh settings"
                  title="Refresh"
                  className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2/60 backdrop-blur-md text-t-primary cursor-pointer disabled:opacity-55"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    className={headerConfig?.refreshing ? 'kai-spin' : ''}
                  >
                    <path
                      d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )
            ) : isMobileDrafts ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.vibrate?.(6);
                    if (!effectiveOnline) {
                      pop.error('Offline');
                      return;
                    }
                    downloadAll?.();
                  }}
                  disabled={downloading || !effectiveOnline}
                  aria-label="Download offline data"
                  title="Download Offline Data"
                  className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2/60 backdrop-blur-md text-t-primary cursor-pointer disabled:opacity-45"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                    <path
                      d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <g className={downloading ? 'kdraft-dl-arrow' : ''}>
                      <path
                        d="M12 4v11m0 0-4-4m4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </svg>
                </button>

                {headerConfig?.hasRefresh && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.vibrate?.(6);
                      headerConfig?.onRefresh?.();
                    }}
                    disabled={Boolean(headerConfig?.refreshing)}
                    aria-label="Refresh drafts"
                    title="Refresh"
                    className="kprof-gear-btn size-11 grid place-items-center bg-b-surface2/60 backdrop-blur-md text-t-primary cursor-pointer disabled:opacity-55"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      aria-hidden="true"
                      className={headerConfig?.refreshing ? 'kai-spin' : ''}
                    >
                      <path
                        d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}
              </div>
            ) : isMobileSaleDetail ? (
              headerConfig?.extraActions
            ) : (
              (isMobile || !isOnline || combinedSyncing || pendingCount > 0) && (
                <SyncStatusPill
                  isOnline={isMobile ? effectiveOnline : isOnline}
                  isSyncing={combinedSyncing}
                  lastSyncedAt={lastSyncedAt}
                  pendingCount={isMobile ? draftCount || pendingCount : pendingCount}
                  needsSync={isMobile && draftCount > 0}
                  draftCount={isMobile ? draftCount : 0}
                  syncPercent={syncPercent}
                  onSyncClick={isMobile ? handleMobileSyncClick : null}
                  isMobile={isMobile}
                />
              )
            )}

            {!isMobileSettings && !isMobileDrafts && !isMobileSaleDetail && headerConfig?.hasRefresh && (
              <Button
                type="button"
                variant="stroke"
                size="sm"
                icon={RefreshIcon}
                loading={Boolean(headerConfig.refreshing)}
                onClick={headerConfig.onRefresh}
                aria-label="Refresh page"
              >
                <span className="max-md:hidden">Refresh</span>
              </Button>
            )}

            {!isMobileSaleDetail && headerConfig?.exportOptions?.length > 0 && (
              <ExportDropdown options={headerConfig.exportOptions} />
            )}

            {!isMobileSaleDetail && headerConfig?.extraActions}

            {!isMobileDrafts && !isMobileSaleDetail && headerConfig?.primaryAction && (
              <Button
                type="button"
                variant={headerConfig.primaryAction.variant || 'primary'}
                size="sm"
                icon={headerConfig.primaryAction.icon}
                loading={Boolean(headerConfig.primaryAction.loading)}
                disabled={Boolean(headerConfig.primaryAction.disabled)}
                onClick={headerConfig.primaryAction.onClick}
              >
                {headerConfig.primaryAction.shortLabel ? (
                  <>
                    <span className="max-sm:hidden">{headerConfig.primaryAction.label}</span>
                    <span className="sm:hidden">{headerConfig.primaryAction.shortLabel}</span>
                  </>
                ) : (
                  headerConfig.primaryAction.label
                )}
              </Button>
            )}

            {renderNotificationsAndAvatar()}
          </div>
        )}
      </div>

      {isDashboard && mobileSearchOpen && (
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
  );
}
