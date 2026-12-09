import { createContext, useContext } from 'react';

export const ToastContext = createContext({
  showToast: () => {},
  toast: {
    success: () => {},
    error: () => {},
    info: () => {},
    warning: () => {},
  },
  dismiss: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}
