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

// Tactile 3D floating card styles (5px solid bottom edge that shrinks to 1px on tap)
const TACTILE_STYLE = `
  .sps-3d-tile {
    box-shadow: 0 5px 0 #C7D4F2, 0 12px 24px -10px rgba(37, 99, 235, 0.18);
    transition: transform 90ms ease-out, box-shadow 90ms ease-out, border-color 150ms ease;
  }
  .sps-3d-tile:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 #C7D4F2, 0 4px 10px -4px rgba(37, 99, 235, 0.18);
  }
  .dark .sps-3d-tile {
    box-shadow: 0 5px 0 #0F172A, 0 12px 26px -10px rgba(0, 0, 0, 0.65);
  }
  .dark .sps-3d-tile:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 #0F172A, 0 4px 12px -4px rgba(0, 0, 0, 0.55);
  }

  .sps-3d-hero-active {
    background: linear-gradient(135deg, #1D4ED8 0%, #3730A3 58%, #4338CA 100%);
    box-shadow: 0 5px 0 #172554, 0 18px 34px -12px rgba(29, 78, 216, 0.5);
    transition: transform 90ms ease-out, box-shadow 90ms ease-out;
  }
  .sps-3d-hero-active:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 #172554, 0 6px 16px -6px rgba(29, 78, 216, 0.42);
  }

  .sps-3d-back {
    box-shadow: 0 4px 0 #C7D4F2, 0 8px 18px -6px rgba(37, 99, 235, 0.18);
    transition: transform 90ms ease-out, box-shadow 90ms ease-out;
  }
  .sps-3d-back:active {
    transform: translateY(3px);
    box-shadow: 0 1px 0 #C7D4F2, 0 3px 8px -3px rgba(37, 99, 235, 0.16);
  }
  .dark .sps-3d-back {
    box-shadow: 0 4px 0 #0F172A, 0 8px 18px -6px rgba(0, 0, 0, 0.55);
  }
  .dark .sps-3d-back:active {
    transform: translateY(3px);
    box-shadow: 0 1px 0 #0F172A, 0 3px 8px -3px rgba(0, 0, 0, 0.45);
  }

  .sps-3d-logout {
    box-shadow: 0 5px 0 #FECDD3, 0 12px 22px -10px rgba(225, 29, 72, 0.22);
    transition: transform 90ms ease-out, box-shadow 90ms ease-out;
  }
  .sps-3d-logout:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 #FECDD3, 0 4px 10px -4px rgba(225, 29, 72, 0.18);
  }
  .dark .sps-3d-logout {
    box-shadow: 0 5px 0 #4C0519, 0 12px 22px -10px rgba(0, 0, 0, 0.6);
  }
  .dark .sps-3d-logout:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 #4C0519, 0 4px 10px -4px rgba(0, 0, 0, 0.45);
  }

  .sps-3d-search {
    box-shadow: 0 4px 18px -8px rgba(37, 99, 235, 0.14);
  }
  .dark .sps-3d-search {
    box-shadow: 0 4px 18px -8px rgba(0, 0, 0, 0.45);
  }

  @media (prefers-reduced-motion: reduce) {
    .sps-3d-tile,
    .sps-3d-hero-active,
    .sps-3d-back,
    .sps-3d-logout {
      transition: none !important;
    }
    .sps-3d-tile:active,
    .sps-3d-hero-active:active,
    .sps-3d-back:active,
    .sps-3d-logout:active {
      transform: none !important;
    }
  }
`;

/**
 * AllMenusModal
 *
 * Full-screen mobile All Menus view styled with calm 3D frosted-glass cards.
 * Uses consistent minimal neutral icons with subtle highlighting reserved strictly
 * for the active/selected route.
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

  // Always start at the top and reset search when opened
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
          const haystack = `${item.label} ${item.keywords || ''} ${section.title}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [sections, normalizedQuery]);

  const workspaceSection = filteredSections.find((s) => s.id === 'workspace');
  const dashboardItem = workspaceSection?.items.find(
    (item) => item.path === '/dashboard'
  );
  const otherWorkspaceItems =
    workspaceSection?.items.filter((item) => item.path !== '/dashboard') || [];
  const otherSections = filteredSections.filter((s) => s.id !== 'workspace');

  const hasResults =
    Boolean(dashboardItem) ||
    otherWorkspaceItems.length > 0 ||
    otherSections.length > 0;

  const isDashboardActive =
    normalizedPath === '/dashboard' || normalizedPath === '/';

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

  const cardMotion = (delay = 0) =>
    prefersReducedMotion
      ? { initial: false, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.24,
            delay: Math.min(delay, 0.22),
            ease: [0.22, 1, 0.36, 1],
          },
        };

  if (typeof document === 'undefined' || !user || isAuthRoute) return null;

  const modalContent = (
    <AnimatePresence>
      {shouldRenderOpen && (
        <motion.div
          key='all-menus-backdrop'
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.14 }}
          className='fixed inset-0 z-[400] flex h-[100dvh] w-screen md:hidden bg-[#F1F5F9] dark:bg-slate-950'
          role='dialog'
          aria-modal='true'
          aria-label='All menus'
        >
          <style>{TACTILE_STYLE}</style>

          <motion.div
            key='all-menus-panel'
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 18, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.99 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
            className='relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F1F5F9] dark:bg-slate-950'
          >
            {/* Ambient Soft Glows — clipped strictly inside modal */}
            <div
              className='pointer-events-none absolute inset-0 overflow-hidden'
              aria-hidden='true'
            >
              <div className='absolute -right-24 -top-20 h-72 w-72 rounded-full bg-indigo-400/22 blur-[85px] dark:bg-indigo-600/20' />
              <div className='absolute -left-24 top-[38%] h-72 w-72 rounded-full bg-cyan-300/26 blur-[85px] dark:bg-cyan-500/14' />
              <div className='absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-blue-400/20 blur-[90px] dark:bg-blue-600/18' />
            </div>

            {/* Scrollable All Menus Content */}
            <div
              ref={scrollContainerRef}
              className='no-scrollbar relative z-10 flex-1 overflow-y-auto px-4'
              style={{
                paddingTop: 'calc(env(safe-area-inset-top, 0px) + 14px)',
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)',
              }}
            >
              <div className='space-y-4'>
                {/* 1. Clean Header (no sps-page-header class) */}
                <div className='flex items-center justify-between gap-3 pt-1'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <button
                      type='button'
                      onClick={closeAllMenus}
                      aria-label='Close all menus'
                      className='sps-3d-back flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-white bg-white/85 text-[#0F172A] backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-white'
                    >
                      <ArrowLeft className='h-5 w-5 stroke-[2.25]' />
                    </button>
                    <h2 className='truncate text-[22px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-white leading-none'>
                      All menus
                    </h2>
                  </div>

                  <span className='inline-flex shrink-0 items-center rounded-full bg-[#0F172A] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wide text-white shadow-sm dark:bg-white/15 dark:text-white dark:ring-1 dark:ring-white/25'>
                    {roleBadgeLabel}
                  </span>
                </div>

                {/* 2. Single Clean Search Container */}
                <div className='sps-3d-search flex h-[48px] items-center gap-2.5 rounded-[16px] border border-slate-200/85 bg-white/85 px-3.5 backdrop-blur-md transition-colors focus-within:border-blue-400 dark:border-slate-700/80 dark:bg-slate-900/80 dark:focus-within:border-blue-400/70'>
                  <Search
                    className='h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500'
                    aria-hidden='true'
                  />
                  <input
                    type='search'
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${totalCount} menus`}
                    aria-label={`Search ${totalCount} menus`}
                    className='all-menus-search flex-1 text-[14px] font-medium text-[#0F172A] placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500'
                  />
                  {searchQuery && (
                    <button
                      type='button'
                      onClick={() => setSearchQuery('')}
                      aria-label='Clear search'
                      className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 active:scale-95 dark:bg-slate-800 dark:text-slate-300'
                    >
                      <X className='h-3.5 w-3.5' />
                    </button>
                  )}
                </div>

                {/* Empty Result State */}
                {!hasResults ? (
                  <motion.div
                    {...cardMotion(0)}
                    className='sps-3d-tile flex flex-col items-center justify-center rounded-[20px] border border-white bg-white/75 px-6 py-10 text-center backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/75'
                  >
                    <div className='mb-3 flex h-11 w-11 items-center justify-center rounded-[12px] border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'>
                      <SearchX className='h-5 w-5' />
                    </div>
                    <p className='text-[15px] font-extrabold text-[#0F172A] dark:text-white'>
                      No menus found
                    </p>
                    <p className='mt-1 text-[12.5px] font-medium text-slate-500 dark:text-slate-400'>
                      Nothing matches &ldquo;{searchQuery.trim()}&rdquo;. Try a different keyword.
                    </p>
                    <button
                      type='button'
                      onClick={() => setSearchQuery('')}
                      className='mt-4 min-h-[44px] rounded-[14px] bg-[#0F172A] px-5 text-[12.5px] font-bold text-white active:scale-95 dark:bg-blue-600'
                    >
                      Clear search
                    </button>
                  </motion.div>
                ) : (
                  <>
                    {/* 3. Dashboard Hero Card (highlighted only when active) */}
                    {dashboardItem && (
                      <motion.button
                        type='button'
                        onClick={() => handleSelect(dashboardItem.path)}
                        {...cardMotion(0.02)}
                        aria-current={isDashboardActive ? 'page' : undefined}
                        className={`relative flex min-h-[76px] w-full items-center justify-between overflow-hidden rounded-[20px] border px-5 py-4 text-left ${
                          isDashboardActive
                            ? 'sps-3d-hero-active border-blue-400/40 text-white'
                            : 'sps-3d-tile border-white bg-white/75 text-[#0F172A] backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/75 dark:text-white'
                        }`}
                      >
                        <div className='relative z-10 min-w-0'>
                          <div className='text-[18px] font-extrabold tracking-[-0.02em] leading-tight'>
                            {dashboardItem.label}
                          </div>
                          <div
                            className={`mt-0.5 text-[12.5px] font-medium ${
                              isDashboardActive
                                ? 'text-blue-100/95'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Your workspace home
                          </div>
                        </div>
                        <div
                          className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${
                            isDashboardActive
                              ? 'bg-white/18 text-white ring-1 ring-white/25'
                              : 'border border-slate-200/80 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <dashboardItem.icon className='h-5 w-5 stroke-[1.9]' />
                        </div>
                      </motion.button>
                    )}

                    {/* 4. Other Workspace Menus in a 4-Column Row */}
                    {otherWorkspaceItems.length > 0 && (
                      <div className='grid grid-cols-4 gap-2 pt-0.5'>
                        {otherWorkspaceItems.map((item, idx) => {
                          const Icon = item.icon;
                          const isActive = normalizedPath === item.path;
                          return (
                            <motion.button
                              key={`ws-${item.path}`}
                              type='button'
                              onClick={() => handleSelect(item.path)}
                              aria-current={isActive ? 'page' : undefined}
                              {...cardMotion(0.04 + idx * 0.02)}
                              className={`sps-3d-tile flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[20px] border px-1.5 py-2.5 text-center backdrop-blur-md ${
                                isActive
                                  ? 'border-blue-500/60 bg-white/95 ring-2 ring-blue-500/18 dark:border-blue-400/60 dark:bg-slate-800/90 dark:ring-blue-400/20'
                                  : 'border-white bg-white/70 dark:border-slate-700/70 dark:bg-slate-900/70'
                              }`}
                            >
                              <div
                                className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] border transition-colors ${
                                  isActive
                                    ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                                    : 'border-slate-200/75 bg-slate-100/90 text-slate-600 dark:border-slate-700/75 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                <Icon className='h-[18px] w-[18px] stroke-[1.85]' />
                              </div>
                              <span
                                className={`line-clamp-2 w-full text-[10.5px] font-bold leading-[1.2] ${
                                  isActive
                                    ? 'text-blue-700 dark:text-blue-300'
                                    : 'text-[#0F172A] dark:text-slate-100'
                                }`}
                              >
                                {item.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}

                    {/* 5. Every Other Section as Heading + 3-Column Floating Tile Grid */}
                    <div className='space-y-5 pt-2'>
                      {otherSections.map((section, sIdx) => (
                        <section key={section.id} className='space-y-3'>
                          <h3 className='px-0.5 text-[15px] font-extrabold tracking-[-0.015em] text-[#0F172A] dark:text-white'>
                            {section.title}
                          </h3>

                          <div className='grid grid-cols-3 gap-2.5'>
                            {section.items.map((item, iIdx) => {
                              const Icon = item.icon;
                              const isActive = normalizedPath === item.path;
                              return (
                                <motion.button
                                  key={`${section.id}-${item.path}`}
                                  type='button'
                                  onClick={() => handleSelect(item.path)}
                                  aria-current={isActive ? 'page' : undefined}
                                  {...cardMotion(
                                    0.06 + Math.min(sIdx * 0.025 + iIdx * 0.01, 0.18)
                                  )}
                                  className={`sps-3d-tile flex min-h-[104px] flex-col items-center justify-center gap-2.5 rounded-[20px] border px-2 py-3 text-center backdrop-blur-md ${
                                    isActive
                                      ? 'border-blue-500/60 bg-white/95 ring-2 ring-blue-500/18 dark:border-blue-400/60 dark:bg-slate-800/90 dark:ring-blue-400/20'
                                      : 'border-white bg-white/70 dark:border-slate-700/70 dark:bg-slate-900/70'
                                  }`}
                                >
                                  <div
                                    className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] border transition-colors ${
                                      isActive
                                        ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                                        : 'border-slate-200/75 bg-slate-100/90 text-slate-600 dark:border-slate-700/75 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                  >
                                    <Icon className='h-[18px] w-[18px] stroke-[1.85]' />
                                  </div>
                                  <span
                                    className={`line-clamp-2 w-full text-[11.5px] font-bold leading-[1.22] ${
                                      isActive
                                        ? 'text-blue-700 dark:text-blue-300'
                                        : 'text-[#0F172A] dark:text-slate-100'
                                    }`}
                                  >
                                    {item.label}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </section>
                      ))}
                    </div>
                  </>
                )}

                {/* 6. Sign Out Button */}
                <div className='pt-3'>
                  <button
                    type='button'
                    onClick={handleLogout}
                    className='sps-3d-logout flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[20px] border border-rose-200 bg-rose-50/85 px-4 py-3 text-[14px] font-extrabold text-rose-600 backdrop-blur-md dark:border-rose-900/60 dark:bg-rose-950/55 dark:text-rose-300'
                  >
                    <LogOut className='h-[18px] w-[18px] stroke-[2.1]' />
                    Sign Out
                  </button>
                  <p className='mt-4 text-center text-[11px] font-semibold text-slate-500/80 dark:text-slate-500'>
                    Student Project System • {roleBadgeLabel} Access
                  </p>
                </div>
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
