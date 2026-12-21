import { createContext, useCallback, useContext, useState } from 'react';
import PropTypes from 'prop-types';

const MobileMenuContext = createContext({
  isOpen: false,
  initialQuery: '',
  openAllMenus: () => {},
  closeAllMenus: () => {},
  isProfileDrawerOpen: false,
  openProfileDrawer: () => {},
  closeProfileDrawer: () => {},
  toggleProfileDrawer: () => {},
});

export const MobileMenuProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);

  const openAllMenus = useCallback((query = '') => {
    setIsProfileDrawerOpen(false);
    setInitialQuery(typeof query === 'string' ? query : '');
    setIsOpen(true);
  }, []);

  const closeAllMenus = useCallback(() => {
    setIsOpen(false);
    setInitialQuery('');
  }, []);

  const openProfileDrawer = useCallback(() => {
    setIsOpen(false);
    setIsProfileDrawerOpen(true);
  }, []);

  const closeProfileDrawer = useCallback(() => {
    setIsProfileDrawerOpen(false);
  }, []);

  const toggleProfileDrawer = useCallback(() => {
    setIsOpen(false);
    setIsProfileDrawerOpen((prev) => !prev);
  }, []);

  return (
    <MobileMenuContext.Provider
      value={{
        isOpen,
        initialQuery,
        openAllMenus,
        closeAllMenus,
        isProfileDrawerOpen,
        openProfileDrawer,
        closeProfileDrawer,
        toggleProfileDrawer,
      }}
    >
      {children}
    </MobileMenuContext.Provider>
  );
};

MobileMenuProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useMobileMenu = () => useContext(MobileMenuContext);
