import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  LogOut,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';
import { getMobileMenuSections, MENU_TONES } from '../../config/mobileMenus';

/**
 * AllMenusModal
 *
 * Full-screen mobile menus overlay opened via a spring pop animation.
 * Gives the user instant searchable access to every route/feature
 * authorized for their role (Admin / Faculty / Student).
 */
const AllMenusModal = memo(() => {
  const { user, logout } = useAuth();
  const { isOpen, initialQuery, closeAllMenus } = useMobileMenu();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const userRole = user?.role || 'student';

  // Sync initialQuery when opening
  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery || '');
      const focusTimer = setTimeout(() => {
        if (initialQuery) inputRef.current?.focus();
      }, 220);
      return () => clearTimeout(focusTimer);
    }
    return undefined;
  }, [isOpen, initialQuery]);

  // Close on route change
  useEffect(() => {
    if (isOpen) closeAllMenus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Lock body scroll & support Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeAllMenus();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeAllMenus]);

  const sections = useMemo(() => getMobileMenuSections(userRole), [userRole]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q) ||
            (item.keywords || '').toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, query]);

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections]
  );

  const handleSelect = (path) => {
    closeAllMenus();
    navigate(path);
  };

  const handleLogout = () => {
    closeAllMenus();
    setTimeout(() => logout(), 120);
  };

  const roleBadgeLabel =
    userRole === 'admin'
      ? 'Admin'
      : userRole === 'faculty'
        ? 'Faculty'
        : 'Student';

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key='all-menus-backdrop'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className='fixed inset-0 z-[400] flex md:hidden bg-slate-900/35 backdrop-blur-sm'
          role='dialog'
          aria-modal='true'
          aria-label='All Menus'
        >
          <motion.div
            key='all-menus-panel'
            initial={{ opacity: 0, scale: 0.88, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 30,
              mass: 0.8,
            }}
            className='flex h-[100dvh] w-full flex-col bg-[#F6F8FC] dark:bg-slate-950 origin-bottom'
            style={{ willChange: 'transform, opacity' }}
          >
            {/* Top Header */}
            <div
              className='sticky top-0 z-20 border-b border-slate-200/70 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/95'
              style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
            >
              <div className='flex items-center justify-between px-4 py-3'>
                <div className='flex items-center gap-2.5'>
                  <button
                    type='button'
                    onClick={closeAllMenus}
                    aria-label='Close Menus'
                    className='flex h-10 w-10 items-center justify-center rounded-full text-slate-800 transition-transform active:scale-90 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                  >
                    <ArrowLeft className='h-5 w-5 stroke-[2.25]' />
                  </button>
                  <div className='flex items-baseline gap-2'>
                    <h2 className='text-[20px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none'>
                      Menus
                    </h2>
                    <span className='text-[11px] font-bold text-slate-400 dark:text-slate-500'>
                      {totalCount} items
                    </span>
                  </div>
                </div>

                <span className='inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600 ring-1 ring-inset ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'>
                  {roleBadgeLabel}
                </span>
              </div>

              {/* Search Menu Bar */}
              <div className='px-4 pb-3.5'>
                <div className='relative flex items-center'>
                  <Search
                    className='pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-amber-500 dark:text-amber-400'
                    aria-hidden='true'
                  />
                  <input
                    ref={inputRef}
                    type='search'
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder='Search Menu'
                    aria-label='Search Menu'
                    className='all-menus-search w-full rounded-2xl border border-slate-200/90 bg-slate-50/90 py-2.5 pl-11 pr-11 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-800'
                  />
                  {query && (
                    <button
                      type='button'
                      onClick={() => {
                        setQuery('');
                        inputRef.current?.focus();
                      }}
                      aria-label='Clear menu search'
                      className='no-touch-target absolute right-3 flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-600 transition-transform active:scale-90 dark:bg-slate-700 dark:text-slate-300'
                    >
                      <X className='h-3.5 w-3.5' />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Scrollable Categorized Icon Tile Grid */}
            <div
              className='flex-1 overflow-y-auto px-4 pt-5'
              style={{
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)',
              }}
            >
              {filteredSections.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-20 text-center'>
                  <div className='mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'>
                    <SearchX className='h-7 w-7' />
                  </div>
                  <p className='text-[15px] font-bold text-slate-800 dark:text-slate-200'>
                    No menus match &ldquo;{query}&rdquo;
                  </p>
                  <p className='mt-1 text-[13px] text-slate-500 dark:text-slate-400'>
                    Try searching for projects, meetings, reports, or settings.
                  </p>
                  <button
                    type='button'
                    onClick={() => setQuery('')}
                    className='mt-4 rounded-xl bg-blue-600 px-4 py-2 text-[13px] font-bold text-white shadow-sm transition-transform active:scale-95'
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                <div className='space-y-6'>
                  {filteredSections.map((section, sIdx) => (
                    <motion.section
                      key={section.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: Math.min(sIdx * 0.035, 0.22),
                        ease: 'easeOut',
                      }}
                    >
                      <h3 className='mb-3 px-1 text-[12px] font-extrabold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400'>
                        {section.title}
                      </h3>

                      <div className='grid grid-cols-3 gap-2.5'>
                        {section.items.map((item) => {
                          const Icon = item.icon;
                          const tone = MENU_TONES[item.tone] || MENU_TONES.blue;
                          const isActive = location.pathname === item.path;

                          return (
                            <motion.button
                              key={`${section.id}-${item.path}`}
                              type='button'
                              whileTap={{ scale: 0.92 }}
                              onClick={() => handleSelect(item.path)}
                              className={`flex min-h-[104px] flex-col items-center justify-center gap-2.5 rounded-2xl bg-white p-3 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-colors dark:bg-slate-900 dark:shadow-none ${isActive
                                  ? `ring-2 ${tone.ring} border-transparent`
                                  : 'border border-slate-200/70 hover:border-slate-300 dark:border-slate-800'
                                }`}
                            >
                              <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone.tile}`}
                              >
                                <Icon className='h-5.5 w-5.5 stroke-[2]' />
                              </div>
                              <span className='line-clamp-2 text-[11.5px] font-semibold leading-[1.28] text-slate-800 dark:text-slate-100'>
                                {item.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.section>
                  ))}

                  {/* Account Sign Out Action */}
                  <div className='pt-2'>
                    <button
                      type='button'
                      onClick={handleLogout}
                      className='flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/90 py-3.5 text-[14px] font-bold text-rose-600 transition-transform active:scale-[0.98] dark:border-rose-900/40 dark:bg-rose-500/10 dark:text-rose-400'
                    >
                      <LogOut className='h-4.5 w-4.5' />
                      Sign Out
                    </button>
                    <p className='mt-4 text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500'>
                      Student Project System • {roleBadgeLabel} Access
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
});

AllMenusModal.displayName = 'AllMenusModal';

export default AllMenusModal;
