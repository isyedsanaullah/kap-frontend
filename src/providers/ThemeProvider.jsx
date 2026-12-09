import { useEffect, useState, useCallback, useMemo } from 'react';
import { ThemeContext } from './themeContext';

function getInitialTheme(storageKey) {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    return 'light';
  }
  return 'light';
}

export function ThemeProvider({ children, storageKey = 'theme' }) {
  const [theme, setThemeState] = useState(() => getInitialTheme(storageKey));

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#101010' : '#F1F1F1');
    }

    try {
      window.localStorage.setItem(storageKey, theme);
    } catch {
      return;
    }
  }, [theme, storageKey]);

  const setTheme = useCallback((nextTheme) => {
    if (nextTheme === 'light' || nextTheme === 'dark') {
      setThemeState(nextTheme);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
      plan: null,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export default ThemeProvider;
