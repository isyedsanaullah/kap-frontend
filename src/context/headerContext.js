import { createContext, useContext, useEffect, useRef } from 'react';

export const HeaderStateContext = createContext(null);
export const HeaderDispatchContext = createContext(null);

export function useHeaderConfig() {
  return useContext(HeaderStateContext);
}

/**
 * Registers dynamic per-page header controls inside HeaderProvider.
 * Clears automatically when the page unmounts.
 */
export function usePageHeader(config) {
  const dispatch = useContext(HeaderDispatchContext);
  const latestRef = useRef(config);

  useEffect(() => {
    latestRef.current = config;
    if (!dispatch) return;

    dispatch.setHeaderConfig({
      title: config?.title ?? null,
      backTo: config?.backTo ?? null,
      hasRefresh: Boolean(config?.onRefresh),
      refreshing: Boolean(config?.refreshing),
      onRefresh: (...args) => latestRef.current?.onRefresh?.(...args),
      primaryAction: config?.primaryAction
        ? {
            label: config.primaryAction.label,
            shortLabel: config.primaryAction.shortLabel,
            icon: config.primaryAction.icon,
            variant: config.primaryAction.variant || 'primary',
            loading: Boolean(config.primaryAction.loading),
            disabled: Boolean(config.primaryAction.disabled),
            onClick: (...args) => latestRef.current?.primaryAction?.onClick?.(...args),
          }
        : null,
      exportOptions: Array.isArray(config?.exportOptions)
        ? config.exportOptions.map((opt, idx) => ({
            label: opt.label,
            icon: opt.icon,
            loading: Boolean(opt.loading),
            disabled: Boolean(opt.disabled),
            onClick: (...args) => latestRef.current?.exportOptions?.[idx]?.onClick?.(...args),
          }))
        : [],
      extraActions: config?.extraActions ?? null,
    });
  }, [dispatch, config]);

  useEffect(() => {
    return () => {
      dispatch?.clearHeaderConfig();
    };
  }, [dispatch]);
}
