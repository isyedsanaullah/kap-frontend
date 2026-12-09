import { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { Cancel01Icon, ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot } from '../../providers/themeContext';
import SidebarFooter from './SidebarFooter';
import service from '../../api/service';

const isRouteActive = (itemTo, activePath) => {
  if (!itemTo || !activePath) return false;
  const cleanPath = activePath.length > 1 ? activePath.replace(/\/+$/, '') : activePath;
  const cleanItem = itemTo.length > 1 ? itemTo.replace(/\/+$/, '') : itemTo;
  return cleanPath === cleanItem || (cleanItem !== '/' && cleanPath.startsWith(`${cleanItem}/`));
};

/**
 * Core 2.0 Collapsible Tree Sidebar for KAP
 * - Fixed on desktop (lg+), normal non-fixed scroll on mobile (< 1024px)
 * - Invisible internal scrollbar (.no-scrollbar) while preserving smooth scroll
 */
const Sidebar = memo(function Sidebar({
  navItems = [],
  activePath = '/dashboard',
  homePath = '/dashboard',
  onNavigate,
  mobileOpen = false,
  onClose,
  compact = false,
  isOnline = true,
  pendingCount = 0,
  company: externalCompany = null,
}) {
  const isCompactDesktop = Boolean(compact && !mobileOpen);
  const [fetchedCompany, setFetchedCompany] = useState(null);
  const [version, setVersion] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchCompany = async () => {
      try {
        const res = await service.getCompany();
        if (active && res) setFetchedCompany(res);
      } catch {
        // fallback branding
      }
    };
    if (!externalCompany) {
      fetchCompany();
      window.addEventListener('company-updated', fetchCompany);
    }
    service
      .getVersion()
      .then((v) => {
        if (active && v) setVersion(v);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (!externalCompany) {
        window.removeEventListener('company-updated', fetchCompany);
      }
    };
  }, [externalCompany]);

  const company = externalCompany || fetchedCompany;

  const activeCategoryId = useMemo(() => {
    for (const item of navItems) {
      if (Array.isArray(item.children) && item.children.some((c) => isRouteActive(c.to, activePath))) {
        return item.id;
      }
    }
    return null;
  }, [navItems, activePath]);

  const [expandedMap, setExpandedMap] = useState(() =>
    activeCategoryId ? { [activeCategoryId]: true } : { inventory: true }
  );
  const [prevCatId, setPrevCatId] = useState(activeCategoryId);
  if (activeCategoryId !== prevCatId) {
    setPrevCatId(activeCategoryId);
    if (activeCategoryId && !expandedMap[activeCategoryId]) {
      setExpandedMap((prev) => ({ ...prev, [activeCategoryId]: true }));
    }
  }

  const toggleCategory = useCallback((id) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const [flyoutCategory, setFlyoutCategory] = useState(null);
  const [flyoutRect, setFlyoutRect] = useState(null);
  const [tooltip, setTooltip] = useState(null);
  const closeTimerRef = useRef(null);

  const clearTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openFlyout = (item, el) => {
    clearTimer();
    setTooltip(null);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setFlyoutCategory(item);
    setFlyoutRect({
      top: Math.max(16, Math.min(rect.top, window.innerHeight - 300)),
      left: rect.right + 12,
    });
  };

  const scheduleCloseFlyout = () => {
    clearTimer();
    closeTimerRef.current = setTimeout(() => setFlyoutCategory(null), 150);
  };

  const handleItemClick = (e, to) => {
    e.preventDefault();
    onNavigate?.(to);
    setFlyoutCategory(null);
    onClose?.();
  };

  const portalRoot = typeof document !== 'undefined' ? getAppPortalRoot() : null;
  const shopName = company?.shopName || 'Karachi Auto Parts';
  const shortcut = company?.shortcut || 'KAP';

  return (
    <aside
      aria-label="Sidebar navigation"
      data-sidebar-compact={isCompactDesktop ? 'true' : 'false'}
      className={`lg:fixed lg:top-0 lg:left-0 lg:bottom-0 max-lg:absolute max-lg:top-0 max-lg:left-0 max-lg:bottom-auto max-lg:min-h-dvh z-40 flex flex-col bg-b-surface1 text-t-primary transition-[width,transform,background-color] duration-250 ease-out ${
        isCompactDesktop
          ? 'xl:w-22 xl:px-3 xl:py-5 max-xl:w-76 max-xl:p-5 max-md:p-3'
          : 'w-85 p-5 max-4xl:w-70 max-3xl:w-60 max-xl:w-76 max-md:p-3'
      } ${mobileOpen ? 'translate-x-0 shadow-dropdown' : 'max-xl:-translate-x-full max-xl:pointer-events-none xl:translate-x-0'}`}
    >
      {/* Brand Row */}
      <div className={`flex items-center gap-2 mb-5 ${isCompactDesktop ? 'xl:justify-center' : 'justify-between'}`}>
        <a
          href={homePath}
          onClick={(e) => handleItemClick(e, homePath)}
          className="inline-flex items-center gap-2.5 min-w-0 rounded-2xl focus-visible:outline-none"
        >
          <span
            className="flex items-center justify-center size-10 rounded-2xl text-white font-bold text-sm shadow-widget shrink-0 overflow-hidden"
            style={{ background: company?.logo ? 'var(--backgrounds-surface2)' : 'var(--accent, var(--primary-01))' }}
          >
            {company?.logo ? (
              <img src={company.logo} alt={shortcut} className="w-full h-full object-contain p-1" />
            ) : (
              shortcut.slice(0, 3)
            )}
          </span>
          {!isCompactDesktop && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-h6 font-bold tracking-tight text-t-primary">{shortcut}</span>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-text)]">
                  PARTS
                </span>
              </div>
              <p className="text-[11px] text-t-secondary truncate max-w-44">{shopName}</p>
            </div>
          )}
        </a>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="xl:hidden flex items-center justify-center size-11 rounded-full bg-b-surface2 text-t-secondary hover:text-t-primary shadow-widget cursor-pointer shrink-0"
        >
          <HugeIcon icon={Cancel01Icon} size={20} tone="primary" />
        </button>
      </div>

      {/* Scrollable Nav (invisible scrollbar) */}
      <nav
        aria-label="Main navigation"
        className={`flex flex-col grow overflow-y-auto py-1 no-scrollbar ${
          isCompactDesktop ? 'xl:items-center xl:gap-2' : 'gap-1 -mx-2 px-2'
        }`}
      >
        {navItems.map((item) => {
          if (!Array.isArray(item.children)) {
            const active = isRouteActive(item.to, activePath);
            return (
              <a
                key={item.id || item.to}
                href={item.to}
                onClick={(e) => handleItemClick(e, item.to)}
                onMouseEnter={(e) => {
                  if (!isCompactDesktop) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setTooltip({ label: item.label, top: r.top + r.height / 2, left: r.right + 12 });
                }}
                onMouseLeave={() => setTooltip(null)}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center shrink-0 gap-3 rounded-xl text-button transition-colors ${
                  isCompactDesktop ? 'xl:w-12 xl:h-12 xl:justify-center xl:px-0 px-3 h-12' : 'h-12 px-3'
                } ${active ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'}`}
              >
                {active && (
                  <div className="absolute inset-0 gradient-menu rounded-xl shadow-depth-menu">
                    <div className="absolute inset-0.25 bg-b-pop rounded-[0.6875rem]" />
                    <span
                      className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full z-2"
                      style={{ background: 'var(--accent, var(--primary-01))' }}
                    />
                  </div>
                )}
                <HugeIcon icon={item.icon} size={20} active={active} className="relative z-2" />
                {!isCompactDesktop && <span className="relative z-2 truncate mr-auto">{item.label}</span>}
                {!isCompactDesktop && item.badge != null && (
                  <span className="relative z-2 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#F97316]/15 text-[#B45309] dark:text-[#FB923C] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </a>
            );
          }

          const isCatActive = activeCategoryId === item.id;
          const isOpen = Boolean(expandedMap[item.id]);

          if (isCompactDesktop) {
            const isFlyoutOpen = flyoutCategory?.id === item.id;
            return (
              <div
                key={item.id}
                className="relative flex items-center justify-center"
                onMouseEnter={(e) => openFlyout(item, e.currentTarget)}
                onMouseLeave={scheduleCloseFlyout}
              >
                <button
                  type="button"
                  aria-label={item.label}
                  onClick={(e) => (isFlyoutOpen ? setFlyoutCategory(null) : openFlyout(item, e.currentTarget))}
                  className={`group relative flex items-center justify-center w-12 h-12 rounded-xl transition-colors cursor-pointer ${
                    isCatActive || isFlyoutOpen ? 'text-t-primary' : 'text-t-secondary hover:text-t-primary'
                  }`}
                >
                  {(isCatActive || isFlyoutOpen) && (
                    <div className="absolute inset-0 gradient-menu rounded-xl shadow-depth-menu">
                      <div className="absolute inset-0.25 bg-b-pop rounded-[0.6875rem]" />
                      {isCatActive && (
                        <span
                          className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full z-2"
                          style={{ background: 'var(--accent, var(--primary-01))' }}
                        />
                      )}
                    </div>
                  )}
                  <HugeIcon icon={item.icon} size={20} active={isCatActive || isFlyoutOpen} className="relative z-2" />
                </button>
              </div>
            );
          }

          return (
            <div key={item.id} className="relative flex flex-col">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleCategory(item.id)}
                className={`group relative flex items-center gap-3 w-full h-12 px-3 rounded-xl text-button transition-colors cursor-pointer ${
                  isCatActive ? 'text-t-primary font-semibold' : isOpen ? 'text-t-primary font-medium' : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                {isCatActive && !isOpen && (
                  <div className="absolute inset-0 gradient-menu rounded-xl shadow-depth-menu">
                    <div className="absolute inset-0.25 bg-b-pop rounded-[0.6875rem]" />
                    <span
                      className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full z-2"
                      style={{ background: 'var(--accent, var(--primary-01))' }}
                    />
                  </div>
                )}
                <HugeIcon icon={item.icon} size={20} active={isCatActive} className="relative z-2" />
                <span className="relative z-2 truncate text-left">{item.label}</span>
                <HugeIcon
                  icon={ArrowDown01Icon}
                  size={16}
                  tone={isOpen ? 'primary' : 'default'}
                  className={`relative z-2 ml-auto transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="relative flex flex-col pl-9 pt-0.5 pb-1 before:pointer-events-none before:absolute before:top-0 before:left-[1.4375rem] before:bottom-10 before:w-[1.5px] before:bg-s-stroke2">
                    {item.children.map((child) => {
                      const childActive = isRouteActive(child.to, activePath);
                      return (
                        <div key={child.to} className="relative">
                          <div
                            className="pointer-events-none absolute top-0 -left-[0.8125rem] bottom-[calc(50%-0.75px)] w-[0.8125rem] border-l border-b border-s-stroke2 rounded-bl-[10px]"
                            aria-hidden="true"
                          />
                          <a
                            href={child.to}
                            onClick={(e) => handleItemClick(e, child.to)}
                            aria-current={childActive ? 'page' : undefined}
                            className={`group relative flex items-center gap-2.5 h-11 px-3 rounded-xl text-button transition-colors ${
                              childActive ? 'text-t-primary font-semibold' : 'text-t-secondary hover:text-t-primary'
                            }`}
                          >
                            {childActive && (
                              <div className="absolute inset-0 gradient-menu rounded-xl shadow-depth-menu">
                                <div className="absolute inset-0.25 bg-b-pop rounded-[0.6875rem]" />
                                <span
                                  className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full z-2"
                                  style={{ background: 'var(--accent, var(--primary-01))' }}
                                />
                              </div>
                            )}
                            <span className="relative z-2 truncate mr-auto">{child.label}</span>
                            {child.badge != null && (
                              <span className="relative z-2 px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-b-surface2 text-t-secondary tabular-nums">
                                {child.badge}
                              </span>
                            )}
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <SidebarFooter compact={isCompactDesktop} isOnline={isOnline} pendingCount={pendingCount} version={version} />

      {isCompactDesktop &&
        tooltip &&
        !flyoutCategory &&
        portalRoot &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: `${tooltip.top}px`, left: `${tooltip.left}px`, transform: 'translateY(-50%)' }}
            className="pointer-events-none fixed z-[109] px-3 py-1.5 rounded-xl bg-b-surface2 text-caption font-semibold text-t-primary shadow-dropdown border border-s-subtle whitespace-nowrap"
          >
            {tooltip.label}
          </div>,
          portalRoot
        )}

      {isCompactDesktop &&
        flyoutCategory &&
        flyoutRect &&
        portalRoot &&
        createPortal(
          <div
            role="menu"
            onMouseEnter={clearTimer}
            onMouseLeave={scheduleCloseFlyout}
            style={{ top: `${flyoutRect.top}px`, left: `${flyoutRect.left}px` }}
            className="fixed z-[108] w-64 p-3 rounded-3xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-fade-in"
          >
            <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
              <HugeIcon icon={flyoutCategory.icon} size={16} active />
              <span className="text-sub-title-2 font-semibold text-t-primary">{flyoutCategory.label}</span>
            </div>
            <div className="space-y-1">
              {flyoutCategory.children.map((child) => {
                const childActive = isRouteActive(child.to, activePath);
                return (
                  <a
                    key={child.to}
                    href={child.to}
                    role="menuitem"
                    onClick={(e) => handleItemClick(e, child.to)}
                    className={`flex items-center justify-between h-10 px-3 rounded-xl text-button transition-colors ${
                      childActive ? 'bg-b-pop text-t-primary font-semibold shadow-widget' : 'text-t-secondary hover:bg-b-highlight hover:text-t-primary'
                    }`}
                  >
                    <span className="truncate">{child.label}</span>
                    {child.badge != null && (
                      <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-b-surface1 text-t-secondary tabular-nums">
                        {child.badge}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>,
          portalRoot
        )}
    </aside>
  );
});

export default Sidebar;
