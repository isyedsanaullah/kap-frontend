import { createContext, useContext } from 'react';

const noop = () => {};

export const MobileActionsContext = createContext({
  openReceivePayment: noop,
  openSearch: noop,
  openAddStock: noop,
  openAddCustomer: noop,
  openAddProduct: noop,
  openExport: noop,
  closeSheet: noop,
});

export function useMobileActions() {
  return useContext(MobileActionsContext);
}
