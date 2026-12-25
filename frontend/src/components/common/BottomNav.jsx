import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
 * Translucent, glass-styled bottom navigation dock for mobile web (< 768px)
 * with smooth spring indicator transitions between tabs and the All Menus launcher.
 */
const BottomNav = memo(() => {
  const { user } = useAuth();
  const { isOpen: isAllMenusOpen, openAllMenus, closeAllMenus } = useMobileMenu();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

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
      return normalizedPath === '/dashboard' || normalizedPath === '/';
    }
    return normalizedPath.startsWith(itemPath);
  };

  const indicatorTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 420, damping: 32, mass: 0.75 };

  return (
    <div
      className='block md:hidden fixed bottom-0 left-0 right-0 z-[100] pointer-events-none'
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 10px)',
      }}
    >
      <div className='mx-3 mb-2.5 pointer-events-auto flex justify-center'>
        <nav
          aria-label='Mobile Navigation Dock'
          className='flex w-full max-w-[400px] items-center justify-between gap-1 rounded-full border border-slate-200/65 bg-white/75 p-1.5 backdrop-blur-2xl shadow-[0_6px_22px_rgba(15,23,42,0.08)] dark:border-slate-700/50 dark:bg-slate-900/74 dark:shadow-[0_8px_24px_rgba(0,0,0,0.34)]'
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = checkIsActive(item.path);

            return (
              <NavLink
                key={item.title}
                to={item.path}
                aria-label={item.title}
                className={`relative flex items-center justify-center rounded-full px-3.5 py-2.5 transition-colors duration-200 active:scale-95 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId='sps-bottom-nav-active'
                    transition={indicatorTransition}
                    className='absolute inset-0 rounded-full bg-gradient-to-r from-blue-600/95 to-indigo-600/95'
                    aria-hidden='true'
                  />
                )}

                <motion.span
                  animate={{ scale: isActive ? 1.05 : 1 }}
                  transition={indicatorTransition}
                  className='relative z-10 flex items-center justify-center'
                >
                  <Icon
                    className={
                      isActive
                        ? 'h-[19px] w-[19px] shrink-0 stroke-[2.2]'
                        : 'h-[20px] w-[20px] shrink-0 stroke-[1.75]'
                    }
                    aria-hidden='true'
                  />
                </motion.span>

                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.span
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, width: 'auto' }
                          : { opacity: 0, width: 0, marginLeft: 0 }
                      }
                      animate={{ opacity: 1, width: 'auto', marginLeft: 6 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0, width: 0 }
                          : { opacity: 0, width: 0, marginLeft: 0 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                      }
                      className='relative z-10 overflow-hidden whitespace-nowrap text-[12px] font-bold tracking-wide'
                    >
                      {item.title}
                    </motion.span>
                  )}
                </AnimatePresence>
              </NavLink>
            );
          })}

          {/* Translucent Animated All Menus Launcher */}
          <motion.button
            type='button'
            whileTap={{ scale: 0.9 }}
            onClick={() => (isAllMenusOpen ? closeAllMenus() : openAllMenus())}
            aria-label='All Menus'
            aria-expanded={isAllMenusOpen}
            className={`relative flex items-center justify-center rounded-full px-3 py-2.5 transition-colors duration-200 ${
              isAllMenusOpen
                ? 'text-white'
                : 'bg-blue-600/10 text-blue-600 hover:bg-blue-600/15 dark:bg-blue-400/15 dark:text-blue-300'
            }`}
          >
            {isAllMenusOpen && (
              <motion.span
                layoutId='sps-bottom-nav-active'
                transition={indicatorTransition}
                className='absolute inset-0 rounded-full bg-gradient-to-r from-blue-600/95 to-indigo-600/95'
                aria-hidden='true'
              />
            )}
            <motion.span
              animate={{ rotate: isAllMenusOpen ? 90 : 0 }}
              transition={indicatorTransition}
              className='relative z-10 flex items-center justify-center'
            >
              <LayoutGrid className='h-[19px] w-[19px] shrink-0 stroke-[2.1]' />
            </motion.span>
            <AnimatePresence initial={false}>
              {isAllMenusOpen && (
                <motion.span
                  initial={{ opacity: 0, width: 0, marginLeft: 0 }}
                  animate={{ opacity: 1, width: 'auto', marginLeft: 6 }}
                  exit={{ opacity: 0, width: 0, marginLeft: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                  className='relative z-10 overflow-hidden whitespace-nowrap text-[12px] font-bold tracking-wide'
                >
                  Menus
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </nav>
      </div>
    </div>
  );
});

BottomNav.displayName = 'BottomNav';

export default BottomNav;
