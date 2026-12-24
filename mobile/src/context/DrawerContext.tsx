import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type ActiveDrawer = 'notifications' | 'profile' | null;

interface DrawerContextValue {
  activeDrawer: ActiveDrawer;
  openNotifications: () => void;
  openProfile: () => void;
  closeDrawer: () => void;
}

const DrawerContext = createContext<DrawerContextValue | undefined>(undefined);

export const DrawerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);

  const openNotifications = useCallback(() => setActiveDrawer('notifications'), []);
  const openProfile = useCallback(() => setActiveDrawer('profile'), []);
  const closeDrawer = useCallback(() => setActiveDrawer(null), []);

  const value = useMemo(
    () => ({
      activeDrawer,
      openNotifications,
      openProfile,
      closeDrawer,
    }),
    [activeDrawer, openNotifications, openProfile, closeDrawer]
  );

  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>;
};

export function useDrawer(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error('useDrawer must be used within DrawerProvider');
  }
  return ctx;
}
