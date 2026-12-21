import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';
import {
  LayoutDashboard,
  FolderKanban,
  CalendarDays,
  BookOpen,
  LayoutGrid,
} from 'lucide-react';

/**
 * BottomNav Component
 *
 * Floating frosted-glass bottom navigation dock for mobile view (< 768px)
 * shown on the authenticated Dashboard page only. Displays all four main
 * sections (Dashboard, Project Management Catalog, Meeting Management,
 * Resource Library) with icons and visible labels alongside the All Menus launcher.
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

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isDashboardPage =
    normalizedPath === '/dashboard' || normalizedPath === '/';

  if (!user || AUTH_PAGES.includes(normalizedPath) || !isDashboardPage) {
    return null;
  }

  const navItems = [
    {
      label: 'Dashboard',
      fullTitle: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Projects',
      fullTitle: 'Project Management Catalog',
      path: '/projects',
      icon: FolderKanban,
    },
    {
      label: 'Meetings',
      fullTitle: 'Meeting Management',
      path: '/meetings',
      icon: CalendarDays,
    },
    {
      label: 'Library',
      fullTitle: 'Resource Library',
      path: '/resources',
      icon: BookOpen,
    },
  ];

  const checkIsActive = (itemPath) => {
    if (isAllMenusOpen) return false;
    if (itemPath === '/dashboard') {
      return normalizedPath === '/dashboard' || normalizedPath === '/';
    }
    return normalizedPath.startsWith(itemPath);
  };

  return (
    <div
      className='block md:hidden fixed bottom-0 left-0 right-0 z-[100] pointer-events-none'
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)',
      }}
    >
      <div className='mx-2.5 pointer-events-auto flex justify-center'>
        <nav
          aria-label='Mobile Bottom Navigation'
          className='grid w-full max-w-[440px] grid-cols-5 items-center gap-0.5 rounded-[22px] border border-white/80 bg-white/88 px-1.5 py-1.5 shadow-[0_12px_34px_-10px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/88 dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = checkIsActive(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={item.fullTitle}
                aria-label={item.fullTitle}
                aria-current={isActive ? 'page' : undefined}
                className='no-touch-target relative flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-center transition-transform active:scale-92'
              >
                {isActive && (
                  <motion.span
                    layoutId='mobile-bottom-nav-pill'
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className='absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 ring-1 ring-inset ring-indigo-200/70 dark:from-blue-500/20 dark:to-indigo-500/20 dark:ring-indigo-400/30'
                    aria-hidden='true'
                  />
                )}
                <Icon
                  className={`relative z-10 h-[19px] w-[19px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-indigo-600 stroke-[2.3] dark:text-indigo-300'
                      : 'text-slate-500 stroke-[1.8] dark:text-slate-400'
                  }`}
                  aria-hidden='true'
                />
                <span
                  className={`relative z-10 w-full truncate text-[10px] leading-none tracking-[-0.01em] transition-colors ${
                    isActive
                      ? 'font-bold text-indigo-700 dark:text-indigo-200'
                      : 'font-semibold text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          {/* All Menus Launcher (kept reachable from Dashboard) */}
          <motion.button
            type='button'
            whileTap={{ scale: 0.9 }}
            onClick={() => openAllMenus()}
            title='All Menus'
            aria-label='All Menus'
            aria-expanded={isAllMenusOpen}
            className='no-touch-target relative flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-center'
          >
            {isAllMenusOpen && (
              <motion.span
                layoutId='mobile-bottom-nav-pill'
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className='absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-sm'
                aria-hidden='true'
              />
            )}
            <motion.span
              animate={{ rotate: isAllMenusOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className='relative z-10 flex items-center justify-center'
            >
              <LayoutGrid
                className={`h-[19px] w-[19px] shrink-0 transition-colors ${
                  isAllMenusOpen
                    ? 'text-white stroke-[2.25]'
                    : 'text-blue-600 stroke-[2] dark:text-blue-400'
                }`}
                aria-hidden='true'
              />
            </motion.span>
            <span
              className={`relative z-10 w-full truncate text-[10px] leading-none tracking-[-0.01em] transition-colors ${
                isAllMenusOpen
                  ? 'font-bold text-white'
                  : 'font-semibold text-blue-600 dark:text-blue-400'
              }`}
            >
              Menus
            </span>
          </motion.button>
        </nav>
      </div>
    </div>
  );
});

BottomNav.displayName = 'BottomNav';

export default BottomNav;
