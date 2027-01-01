import { createContext, useContext } from 'react';

export const AppUpdateContext = createContext({
  updateAvailable: false,
  checking: false,
  updating: false,
  currentVersion: '2.39.5',
  currentBuildId: '',
  currentCommit: 'dev',
  latestVersion: null,
  latestBuildId: null,
  alertDismissed: false,
  checkForUpdate: async () => ({ online: true, updateAvailable: false, latestVersion: null }),
  applyUpdate: async () => {},
  dismissAlert: () => {},
});

export const useAppUpdate = () => useContext(AppUpdateContext);
