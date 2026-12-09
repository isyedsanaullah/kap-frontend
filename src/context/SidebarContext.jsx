import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { SidebarContext } from './sidebarState';

const COMPACT_KEY = 'kap-sidebar-compact';

function getInitialCompact() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(COMPACT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function SidebarProvider({ children }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compact, setCompact] = useState(getInitialCompact);
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  // Close mobile overlays cleanly when navigating
  useEffect(() => {
    const t = setTimeout(() => {
      setMobileOpen(false);
      setMoreOpen(false);
      setQuickOpen(false);
    }, 0);
    return () => clearTimeout(t);
  }, [location.pathname, location.search]);

  // Lock background scroll while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const toggleSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches) {
      setCompact((prev) => {
        const next = !prev;
        try {
          window.localStorage.setItem(COMPACT_KEY, String(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    } else {
      setMobileOpen((prev) => !prev);
    }
  }, []);

  const openSidebar = useCallback(() => setMobileOpen(true), []);
  const closeSidebar = useCallback(() => setMobileOpen(false), []);

  const value = useMemo(
    () => ({
      isOpen: mobileOpen,
      mobileOpen,
      compact,
      moreOpen,
      quickOpen,
      setIsOpen: setMobileOpen,
      setMobileOpen,
      setCompact,
      setMoreOpen,
      setQuickOpen,
      toggleSidebar,
      openSidebar,
      closeSidebar,
    }),
    [mobileOpen, compact, moreOpen, quickOpen, toggleSidebar, openSidebar, closeSidebar]
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export default SidebarProvider;
