import { createContext, useContext } from 'react';

export const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
  plan: null,
});

/**
 * Returns the portal root inside [data-app] so Modals, Drawers,
 * Select Popovers, and BottomSheets inherit theme CSS variables.
 */
export function getAppPortalRoot() {
  if (typeof document === 'undefined') return null;
  return document.getElementById('app-portal-root') || document.body;
}

export function useTheme() {
  return useContext(ThemeContext);
}
