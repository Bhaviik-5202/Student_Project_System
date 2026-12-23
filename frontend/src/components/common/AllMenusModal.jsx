import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, LogOut, Search, SearchX, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';
import { getMobileMenuSections } from '../../config/mobileMenus';

const AUTH_ROUTES = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-otp',
  '/admin/login',
  '/super-admin/login',
];

// Restrained stroke colors for bare icons (no circular or heavy backgrounds)
const ICON_COLORS = {
  blue: 'text-blue-600 dark:text-blue-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  purple: 'text-purple-600 dark:text-purple-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  teal: 'text-teal-600 dark:text-teal-400',
  slate: 'text-slate-600 dark:text-slate-300',
};

/**
 * AllMenusModal
 *
 * Clean, minimal mobile All Menus directory featuring uniform square tiles,
 * lightweight bare icons (no circular backgrounds or heavy shadows), crisp
 * contrast in Light & Dark modes, and instant search across accessible routes.
 */
const AllMenusModal = memo(() => {
  const { user, logout } = useAuth();
  const { isOpen, closeAllMenus } = useMobileMenu();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const scrollContainerRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');

  const userRole = user?.role || 'student';
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isAuthRoute =
    AUTH_ROUTES.includes(normalizedPath) ||
    normalizedPath.startsWith('/reset-password/');
  const shouldRenderOpen = Boolean(user) && !isAuthRoute && isOpen;

  // Reset scroll position and search query whenever opened
  useEffect(() => {
    if (!shouldRenderOpen) return undefined;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    const timer = setTimeout(() => {
      setSearchQuery('');
    }, 0);
    return () => clearTimeout(timer);
  }, [shouldRenderOpen]);

  // Close immediately on route change, logout, or auth route
  useEffect(() => {
    if (isOpen && (!user || isAuthRoute)) {
      closeAllMenus();
    }
  }, [isOpen, user, isAuthRoute, closeAllMenus]);

  useEffect(() => {
    if (isOpen) closeAllMenus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Close cleanly on browser back/forward or resizing to desktop/tablet
  useEffect(() => {
    if (!shouldRenderOpen) return undefined;

    const handlePopState = () => closeAllMenus();
    const mq = window.matchMedia('(min-width: 768px)');
    const handleMediaChange = (e) => {
      if (e.matches) closeAllMenus();
    };

    window.addEventListener('popstate', handlePopState);
    mq.addEventListener?.('change', handleMediaChange);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeAllMenus();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      mq.removeEventListener?.('change', handleMediaChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shouldRenderOpen, closeAllMenus]);

  const sections = useMemo(() => getMobileMenuSections(userRole), [userRole]);

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) return sections;
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const haystack =
            `${item.label} ${item.keywords || ''} ${section.title}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [sections, normalizedQuery]);

  const hasResults = filteredSections.length > 0;

  const handleSelect = (path) => {
    closeAllMenus();
    navigate(path);
  };

  const handleLogout = () => {
    closeAllMenus();
    setTimeout(() => logout(), 140);
  };

  const roleBadgeLabel =
    userRole === 'admin'
      ? 'Admin'
      : userRole === 'faculty'
        ? 'Faculty'
        : 'Student';

  if (typeof document === 'undefined' || !user || isAuthRoute) return null;

  const modalContent = (
    <AnimatePresence>
      {shouldRenderOpen && (
        <motion.div
          key='all-menus-backdrop'
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
          className='fixed inset-0 z-[400] flex h-[100dvh] w-screen bg-[#F6F7F9] dark:bg-slate-950 md:hidden'
          role='dialog'
          aria-modal='true'
          aria-label='All menus'
        >
          <motion.div
            key='all-menus-panel'
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className='relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F6F7F9] dark:bg-slate-950'
          >
            {/* Compact Sticky Top Bar (no duplicate safe-area-inset-top) */}
            <div className='shrink-0 border-b border-slate-200/80 bg-white px-4 pt-2.5 pb-3 dark:border-slate-800 dark:bg-slate-950'>
              <div className='flex items-center justify-between gap-2.5'>
                <div className='flex min-w-0 items-center gap-1'>
                  <button
                    type='button'
                    onClick={closeAllMenus}
                    aria-label='Back to home'
                    className='no-touch-target -ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                  >
                    <ArrowLeft className='h-5 w-5 stroke-[1.5]' />
                  </button>
                  <h2 className='truncate text-[18px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white'>
                    All Menus
                  </h2>
                </div>

                <span className='inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'>
                  <span className='h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400' />
                  {roleBadgeLabel}
                </span>
              </div>

              {/* Single Clean Flat Search Container */}
              <div className='mt-2.5 flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 transition-colors focus-within:border-indigo-400 focus-within:bg-white dark:border-slate-800 dark:bg-slate-900 dark:focus-within:border-indigo-500'>
                <Search
                  className='h-4 w-4 shrink-0 stroke-[1.6] text-slate-400 dark:text-slate-500'
                  aria-hidden='true'
                />
                <input
                  type='search'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${totalCount} menus…`}
                  aria-label={`Search ${totalCount} menus`}
                  className='all-menus-search flex-1 text-[13.5px] font-normal text-slate-900 placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500'
                />
                {searchQuery && (
                  <button
                    type='button'
                    onClick={() => setSearchQuery('')}
                    aria-label='Clear search'
                    className='no-touch-target flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  >
                    <X className='h-3.5 w-3.5 stroke-[1.75]' />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Clean Square-Grid Sections */}
            <div
              ref={scrollContainerRef}
              className='no-scrollbar flex-1 overflow-y-auto px-3.5 pt-3.5'
              style={{
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
              }}
            >
              {!hasResults ? (
                <div className='flex flex-col items-center justify-center rounded-lg border border-slate-200/80 bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900'>
                  <SearchX
                    className='mb-3 h-7 w-7 stroke-[1.5] text-slate-400 dark:text-slate-500'
                    aria-hidden='true'
                  />
                  <p className='text-[14.5px] font-semibold text-slate-900 dark:text-white'>
                    No menus found
                  </p>
                  <p className='mt-1 text-[12.5px] text-slate-500 dark:text-slate-400'>
                    Nothing matches &ldquo;{searchQuery.trim()}&rdquo;. Try
                    another keyword.
                  </p>
                  <button
                    type='button'
                    onClick={() => setSearchQuery('')}
                    className='no-touch-target mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-4 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className='space-y-5'>
                  {filteredSections.map((section) => (
                    <section key={section.id} className='space-y-2'>
                      <div className='flex items-center justify-between px-0.5'>
                        <h3 className='text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
                          {section.title}
                        </h3>
                        <span className='text-[10.5px] font-medium tabular-nums text-slate-400 dark:text-slate-500'>
                          {section.items.length}
                        </span>
                      </div>

                      <div className='grid grid-cols-3 gap-2'>
                        {section.items.map((item) => {
                          const Icon = item.icon;
                          const iconColor =
                            ICON_COLORS[item.tone] || ICON_COLORS.slate;
                          const isActive =
                            item.path === '/dashboard'
                              ? normalizedPath === '/dashboard' ||
                                normalizedPath === '/'
                              : normalizedPath === item.path;

                          return (
                            <button
                              key={`${section.id}-${item.path}`}
                              type='button'
                              onClick={() => handleSelect(item.path)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`relative flex aspect-square min-h-[96px] w-full flex-col items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                                isActive
                                  ? 'border-indigo-500/50 bg-indigo-50/75 dark:border-indigo-400/50 dark:bg-indigo-500/12'
                                  : 'border-slate-200/85 bg-white active:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:active:bg-slate-800/80'
                              }`}
                            >
                              {isActive && (
                                <span
                                  aria-hidden='true'
                                  className='absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400'
                                />
                              )}
                              <Icon
                                className={`h-6 w-6 shrink-0 stroke-[1.5] ${
                                  isActive
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : iconColor
                                }`}
                                aria-hidden='true'
                              />
                              <span
                                className={`line-clamp-2 w-full text-[11.5px] leading-[1.28] ${
                                  isActive
                                    ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                                    : 'font-medium text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* Clean Minimal Sign Out Action */}
              <div className='mt-6 border-t border-slate-200/80 pt-4 dark:border-slate-800'>
                <button
                  type='button'
                  onClick={handleLogout}
                  className='flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-rose-200/80 bg-white text-[13px] font-medium text-rose-600 transition-colors hover:bg-rose-50 active:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/30'
                >
                  <LogOut className='h-4 w-4 stroke-[1.6]' />
                  Sign Out
                </button>
                <p className='mt-3 text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500'>
                  Student Project System • {roleBadgeLabel}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
});

AllMenusModal.displayName = 'AllMenusModal';

export default AllMenusModal;
