import { useState, useCallback, useMemo } from 'react';
import { HeaderStateContext, HeaderDispatchContext } from './headerContext';

function areActionsEqual(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.label === b.label &&
    a.shortLabel === b.shortLabel &&
    a.icon === b.icon &&
    a.variant === b.variant &&
    Boolean(a.loading) === Boolean(b.loading) &&
    Boolean(a.disabled) === Boolean(b.disabled)
  );
}

function areExportsEqual(a = [], b = []) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].label !== b[i].label ||
      a[i].icon !== b[i].icon ||
      Boolean(a[i].loading) !== Boolean(b[i].loading) ||
      Boolean(a[i].disabled) !== Boolean(b[i].disabled)
    ) {
      return false;
    }
  }
  return true;
}

function isSameHeaderConfig(prev, next) {
  if (!prev && !next) return true;
  if (!prev || !next) return false;
  return (
    prev.title === next.title &&
    prev.backTo === next.backTo &&
    Boolean(prev.hasRefresh) === Boolean(next.hasRefresh) &&
    Boolean(prev.refreshing) === Boolean(next.refreshing) &&
    prev.extraActions === next.extraActions &&
    areActionsEqual(prev.primaryAction, next.primaryAction) &&
    areExportsEqual(prev.exportOptions, next.exportOptions)
  );
}

export function HeaderProvider({ children }) {
  const [headerConfig, setHeaderConfigState] = useState(null);

  const setHeaderConfig = useCallback((next) => {
    setHeaderConfigState((prev) => (isSameHeaderConfig(prev, next) ? prev : next));
  }, []);

  const clearHeaderConfig = useCallback(() => {
    setHeaderConfigState(null);
  }, []);

  const dispatch = useMemo(
    () => ({ setHeaderConfig, clearHeaderConfig }),
    [setHeaderConfig, clearHeaderConfig]
  );

  return (
    <HeaderStateContext.Provider value={headerConfig}>
      <HeaderDispatchContext.Provider value={dispatch}>
        {children}
      </HeaderDispatchContext.Provider>
    </HeaderStateContext.Provider>
  );
}

export default HeaderProvider;
