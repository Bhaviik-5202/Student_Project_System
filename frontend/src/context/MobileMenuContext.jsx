import { createContext, useCallback, useContext, useState } from 'react';
import PropTypes from 'prop-types';

const MobileMenuContext = createContext({
  isOpen: false,
  initialQuery: '',
  openAllMenus: () => { },
  closeAllMenus: () => { },
});

export const MobileMenuProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');

  const openAllMenus = useCallback((query = '') => {
    setInitialQuery(typeof query === 'string' ? query : '');
    setIsOpen(true);
  }, []);

  const closeAllMenus = useCallback(() => {
    setIsOpen(false);
    setInitialQuery('');
  }, []);

  return (
    <MobileMenuContext.Provider
      value={{ isOpen, initialQuery, openAllMenus, closeAllMenus }}
    >
      {children}
    </MobileMenuContext.Provider>
  );
};

MobileMenuProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useMobileMenu = () => useContext(MobileMenuContext);
