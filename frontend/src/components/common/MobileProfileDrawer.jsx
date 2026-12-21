import { memo, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  FolderKanban,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useMobileMenu } from '../../context/MobileMenuContext';

/**
 * MobileProfileDrawer
 *
 * Mobile-only (< 768px) slide-in side navigation drawer triggered by
 * clicking the user's profile avatar in the mobile header.
 */
const MobileProfileDrawer = memo(() => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { isProfileDrawerOpen, closeProfileDrawer } = useMobileMenu();
  const navigate = useNavigate();
  const location = useLocation();
  const [avatarFailed, setAvatarFailed] = useState(false);

  const userRole = user?.role || 'student';

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar]);

  // Close on route change
  useEffect(() => {
    if (isProfileDrawerOpen) closeProfileDrawer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Lock body scroll and close on Escape
  useEffect(() => {
    if (!isProfileDrawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeProfileDrawer();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileDrawerOpen, closeProfileDrawer]);

  const initials = useMemo(() => {
    if (!user?.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : ''))
      .toUpperCase()
      .slice(0, 2);
  }, [user?.name]);

  const roleLabel =
    userRole === 'admin'
      ? 'Administrator'
      : userRole === 'faculty'
        ? 'Faculty Guide'
        : 'Student';

  const primaryLinks = useMemo(() => {
    const items = [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        tint: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
      },
      {
        label: 'Projects',
        path: '/projects',
        icon: FolderKanban,
        tint: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
      },
      {
        label: 'Meetings',
        path: '/meetings',
        icon: CalendarDays,
        tint: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
      },
      {
        label: 'Resources',
        path: '/resources',
        icon: BookOpen,
        tint: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
      },
    ];
    if (userRole === 'admin' || userRole === 'faculty') {
      items.push({
        label: 'Students',
        path: '/students',
        icon: GraduationCap,
        tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      });
    }
    if (userRole === 'admin') {
      items.push({
        label: 'Admin Panel',
        path: '/admin-dashboard',
        icon: Shield,
        tint: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
      });
    }
    return items;
  }, [userRole]);

  const accountLinks = [
    {
      label: 'Profile',
      subtitle: 'Personal & academic details',
      path: '/profile',
      icon: User,
      tint: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
    },
    {
      label: 'Settings',
      subtitle: 'Preferences & notifications',
      path: '/settings',
      icon: Settings,
      tint: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    },
    {
      label: 'Change Password',
      subtitle: 'Update account security',
      path: '/profile-settings',
      icon: KeyRound,
      tint: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    },
  ];

  const handleNavigate = (path) => {
    closeProfileDrawer();
    navigate(path);
  };

  const handleLogout = () => {
    closeProfileDrawer();
    setTimeout(() => logout(), 180);
  };

  const drawerContent = (
    <AnimatePresence>
      {isProfileDrawerOpen && (
        <div
          className='fixed inset-0 z-[450] flex md:hidden'
          role='dialog'
          aria-modal='true'
          aria-label='Profile Navigation Menu'
        >
          {/* Backdrop */}
          <motion.div
            key='profile-drawer-backdrop'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={closeProfileDrawer}
            className='fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]'
            aria-hidden='true'
          />

          {/* Slide-in Drawer Panel */}
          <motion.aside
            key='profile-drawer-panel'
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 36,
              mass: 0.85,
            }}
            className='relative z-10 flex h-[100dvh] w-[84%] max-w-[310px] flex-col bg-white shadow-2xl dark:bg-slate-950 border-r border-slate-200/80 dark:border-slate-800'
            style={{
              willChange: 'transform',
              paddingTop: 'env(safe-area-inset-top, 0px)',
            }}
          >
            {/* Header & User Identity */}
            <div className='border-b border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800/80'>
              <div className='mb-4 flex items-center justify-between'>
                <span className='text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500'>
                  Account Menu
                </span>
                <button
                  type='button'
                  onClick={closeProfileDrawer}
                  aria-label='Close Profile Menu'
                  className='no-touch-target flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform active:scale-90 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                >
                  <X className='h-4.5 w-4.5' />
                </button>
              </div>

              <div className='flex items-center gap-3.5'>
                {user?.avatar && !avatarFailed ? (
                  <img
                    src={user.avatar}
                    alt={user?.name || 'User avatar'}
                    onError={() => setAvatarFailed(true)}
                    className='h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-blue-100 dark:ring-slate-700'
                  />
                ) : (
                  <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[15px] font-extrabold text-white shadow-sm ring-2 ring-blue-100 dark:ring-slate-700'>
                    {initials}
                  </div>
                )}
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-[15px] font-bold text-slate-900 dark:text-white leading-tight'>
                    {user?.name || 'User'}
                  </p>
                  <p className='mt-0.5 truncate text-[12px] text-slate-500 dark:text-slate-400'>
                    {user?.email || roleLabel}
                  </p>
                  <span className='mt-1.5 inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[10.5px] font-bold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
                    {roleLabel}
                    {user?.semester && userRole === 'student'
                      ? ` • ${user.semester}`
                      : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Scrollable Navigation Sections */}
            <div className='no-scrollbar flex-1 overflow-y-auto px-3.5 py-4 space-y-5'>
              {/* Main Navigation */}
              <div>
                <p className='mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500'>
                  Navigation
                </p>
                <div className='space-y-1'>
                  {primaryLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.path === '/dashboard'
                        ? location.pathname === '/dashboard' ||
                          location.pathname === '/'
                        : location.pathname.startsWith(item.path);
                    return (
                      <button
                        key={item.path}
                        type='button'
                        onClick={() => handleNavigate(item.path)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                          isActive
                            ? 'bg-blue-50/90 text-blue-700 dark:bg-blue-500/12 dark:text-blue-300'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tint}`}
                        >
                          <Icon className='h-4.5 w-4.5 stroke-[2]' />
                        </div>
                        <span className='flex-1 text-[13.5px] font-semibold'>
                          {item.label}
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? 'text-blue-500 dark:text-blue-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account & Preferences */}
              <div>
                <p className='mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500'>
                  Account & Appearance
                </p>
                <div className='space-y-1'>
                  {accountLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    return (
                      <button
                        key={item.path}
                        type='button'
                        onClick={() => handleNavigate(item.path)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 dark:bg-slate-800/90 dark:text-white'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tint}`}
                        >
                          <Icon className='h-4.5 w-4.5 stroke-[2]' />
                        </div>
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-[13.5px] font-semibold leading-tight'>
                            {item.label}
                          </p>
                          <p className='mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500'>
                            {item.subtitle}
                          </p>
                        </div>
                        <ChevronRight className='h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600' />
                      </button>
                    );
                  })}

                  {/* Dark / Light Mode Toggle Row */}
                  <button
                    type='button'
                    onClick={toggleTheme}
                    aria-label='Toggle Dark or Light Mode'
                    className='flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left text-slate-700 transition-all active:scale-[0.98] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900'
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isDarkMode
                          ? 'bg-indigo-500/15 text-indigo-300'
                          : 'bg-sky-50 text-sky-600'
                      }`}
                    >
                      {isDarkMode ? (
                        <Moon className='h-4.5 w-4.5 stroke-[2]' />
                      ) : (
                        <Sun className='h-4.5 w-4.5 stroke-[2]' />
                      )}
                    </div>
                    <div className='min-w-0 flex-1'>
                      <p className='text-[13.5px] font-semibold leading-tight'>
                        {isDarkMode ? 'Dark Mode' : 'Light Mode'}
                      </p>
                      <p className='mt-0.5 text-[11px] text-slate-400 dark:text-slate-500'>
                        Tap to switch theme
                      </p>
                    </div>
                    <span
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                        isDarkMode ? 'bg-blue-600' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          isDarkMode ? 'translate-x-5.5' : 'translate-x-1'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Logout Footer */}
            <div
              className='border-t border-slate-100 bg-slate-50/70 px-4 pt-3.5 dark:border-slate-800/80 dark:bg-slate-900/50'
              style={{
                paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
              }}
            >
              <button
                type='button'
                onClick={handleLogout}
                className='flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200/80 bg-rose-50 py-3 text-[13.5px] font-bold text-rose-600 transition-transform active:scale-[0.97] dark:border-rose-900/40 dark:bg-rose-500/10 dark:text-rose-400'
              >
                <LogOut className='h-4.5 w-4.5' />
                Logout
              </button>
              <p className='mt-2.5 text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500'>
                Student Project System
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(drawerContent, document.body);
});

MobileProfileDrawer.displayName = 'MobileProfileDrawer';

export default MobileProfileDrawer;
