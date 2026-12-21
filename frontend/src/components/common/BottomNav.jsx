import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';
import {
  Home,
  FolderKanban,
  CalendarDays,
  BookOpen,
  LayoutGrid,
} from 'lucide-react';

/**
 * BottomNav Component
 *
 * Floating bottom navigation dock for mobile view (< 768px).
 * Provides 1-tap access to core sections plus the animated "All Menus" launcher.
 */
const BottomNav = memo(() => {
  const { user } = useAuth();
  const { isOpen: isAllMenusOpen, openAllMenus } = useMobileMenu();
  const location = useLocation();

  const AUTH_PAGES = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-otp',
  ];

  const BOTTOM_NAV_PAGES = [
    '/',
    '/dashboard',
    '/projects',
    '/meetings',
    '/resources',
  ];

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const shouldShowBottomNav = BOTTOM_NAV_PAGES.includes(normalizedPath);

  if (!user || AUTH_PAGES.includes(normalizedPath) || !shouldShowBottomNav) {
    return null;
  }

  const navItems = [
    { title: 'Home', path: '/dashboard', icon: Home },
    { title: 'Projects', path: '/projects', icon: FolderKanban },
    { title: 'Meetings', path: '/meetings', icon: CalendarDays },
    { title: 'Library', path: '/resources', icon: BookOpen },
  ];

  const checkIsActive = (itemPath) => {
    if (isAllMenusOpen) return false;
    if (itemPath === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/';
    }
    return location.pathname.startsWith(itemPath);
  };

  return (
    <div
      className='block md:hidden fixed bottom-0 left-0 right-0 z-[100] pointer-events-none'
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 14px)',
      }}
    >
      <div className='mx-3.5 mb-3 pointer-events-auto flex justify-center'>
        <nav
          aria-label='Mobile Navigation Dock'
          className='flex w-full max-w-[390px] items-center justify-between rounded-full border border-slate-200/80 bg-white/92 p-1.5 backdrop-blur-xl shadow-[0_10px_32px_rgba(15,23,42,0.12)] dark:border-slate-700/60 dark:bg-slate-900/92 dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)]'
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = checkIsActive(item.path);

            return (
              <NavLink
                key={item.title}
                to={item.path}
                aria-label={item.title}
                className={`relative flex items-center justify-center rounded-full transition-all duration-300 ease-out active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 px-3.5 py-2.5 text-white shadow-md shadow-blue-500/30'
                    : 'px-3 py-2.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`shrink-0 transition-all duration-300 ${
                    isActive
                      ? 'h-5 w-5 stroke-[2.3]'
                      : 'h-[21px] w-[21px] stroke-[1.8]'
                  }`}
                  aria-hidden='true'
                />
                <div
                  className={`overflow-hidden transition-all duration-300 ease-out ${
                    isActive
                      ? 'ml-1.5 max-w-[74px] opacity-100'
                      : 'max-w-0 opacity-0'
                  }`}
                >
                  <span className='whitespace-nowrap text-[12.5px] font-bold tracking-wide'>
                    {item.title}
                  </span>
                </div>
              </NavLink>
            );
          })}

          {/* Animated All Menus Launcher */}
          <motion.button
            type='button'
            whileTap={{ scale: 0.86 }}
            onClick={() => openAllMenus()}
            aria-label='All Menus'
            aria-expanded={isAllMenusOpen}
            className={`relative flex items-center justify-center rounded-full transition-all duration-300 ease-out ${
              isAllMenusOpen
                ? 'bg-blue-600 px-3.5 py-2.5 text-white shadow-md shadow-blue-500/30'
                : 'bg-blue-50 px-3 py-2.5 text-blue-600 ring-1 ring-inset ring-blue-200/80 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/30'
            }`}
          >
            <motion.span
              animate={{ rotate: isAllMenusOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className='flex items-center justify-center'
            >
              <LayoutGrid className='h-5 w-5 shrink-0 stroke-[2.15]' />
            </motion.span>
            {isAllMenusOpen && (
              <span className='ml-1.5 whitespace-nowrap text-[12.5px] font-bold tracking-wide'>
                Menus
              </span>
            )}
          </motion.button>
        </nav>
      </div>
    </div>
  );
});

BottomNav.displayName = 'BottomNav';

export default BottomNav;
