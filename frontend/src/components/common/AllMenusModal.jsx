import { memo, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';
import { getMobileMenuSections, MENU_TONES } from '../../config/mobileMenus';

/**
 * AllMenusModal
 *
 * Full-screen mobile menus overlay opened from the bottom navigation
 * "All Menus" button with a smooth, polished transition animation.
 */
const AllMenusModal = memo(() => {
  const { user, logout } = useAuth();
  const { isOpen, closeAllMenus } = useMobileMenu();
  const navigate = useNavigate();
  const location = useLocation();
  const scrollContainerRef = useRef(null);

  const userRole = user?.role || 'student';

  // Always start All Menus at the exact same scroll position on every page
  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [isOpen]);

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
    setTimeout(() => logout(), 160);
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
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className='fixed inset-0 z-[400] flex h-[100dvh] w-screen md:hidden bg-[#F6F8FC] dark:bg-slate-950'
          role='dialog'
          aria-modal='true'
          aria-label='All Menus'
        >
          <motion.div
            key='all-menus-panel'
            initial={{ opacity: 0, scale: 0.92, y: 42 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 28 }}
            transition={{
              type: 'spring',
              stiffness: 340,
              damping: 32,
              mass: 0.85,
            }}
            className='flex h-[100dvh] w-full flex-col bg-[#F6F8FC] dark:bg-slate-950 origin-bottom'
            style={{ willChange: 'transform, opacity' }}
          >
            {/* Clean Minimal Top Header (no search bar) */}
            <div
              className='sticky top-0 z-20 border-b border-slate-200/75 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/95'
              style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
            >
              <div className='flex items-center justify-between px-4 py-3.5'>
                <div className='flex items-center gap-2.5'>
                  <button
                    type='button'
                    onClick={closeAllMenus}
                    aria-label='Close Menus'
                    className='no-touch-target flex h-10 w-10 items-center justify-center rounded-full text-slate-800 transition-transform active:scale-90 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                  >
                    <ArrowLeft className='h-5 w-5 stroke-[2.2]' />
                  </button>
                  <div className='flex items-baseline gap-2'>
                    <h2 className='mobile-dash-heading font-bold tracking-tight text-slate-900 dark:text-white leading-none'>
                      All Menus
                    </h2>
                    <span className='text-[11px] font-semibold text-slate-400 dark:text-slate-500'>
                      {totalCount} items
                    </span>
                  </div>
                </div>

                <span className='inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600 ring-1 ring-inset ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'>
                  {roleBadgeLabel}
                </span>
              </div>
            </div>

            {/* Scrollable Categorized Icon Tile Grid */}
            <div
              ref={scrollContainerRef}
              className='no-scrollbar flex-1 overflow-y-auto px-4 pt-5'
              style={{
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)',
              }}
            >
              <div className='space-y-6'>
                {sections.map((section, sIdx) => (
                  <motion.section
                    key={section.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: 0.05 + Math.min(sIdx * 0.04, 0.24),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <h3 className='mb-3 px-1 text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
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
                            className={`flex min-h-[100px] flex-col items-center justify-center gap-2.5 rounded-2xl bg-white p-3 text-center shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition-colors dark:bg-slate-900 dark:shadow-none ${
                              isActive
                                ? `ring-2 ${tone.ring} border border-transparent`
                                : 'border border-slate-200/70 hover:border-slate-300 dark:border-slate-800'
                            }`}
                          >
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone.tile}`}
                            >
                              <Icon className='h-5 w-5 stroke-[2]' />
                            </div>
                            <span className='line-clamp-2 text-[11.5px] font-semibold leading-[1.25] text-slate-800 dark:text-slate-100'>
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
