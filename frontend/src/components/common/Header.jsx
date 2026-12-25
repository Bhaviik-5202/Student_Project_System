import { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useNotificationsContext } from '../../context/NotificationContext';
import { useMobileMenu } from '../../context/MobileMenuContext';
import { isAdminOrSuperAdmin } from '../../config/roles';
import Calendar from '../ui/Calendar';
import HeaderIcon from './header/HeaderIcon';
import appLogo from '../../assets/images/logo.png';
import SearchBar from './header/SearchBar';
import NotificationMenu from './header/NotificationMenu';
import UserMenu from './header/UserMenu';
import QuickAddMenu from './header/QuickAddMenu';
import {
  ArrowLeft,
  Plus,
  FolderKanban,
  UserPlus,
  CalendarPlus,
  Settings,
  PlusCircle,
  UploadCloud,
  CalendarDays,
  FolderOpen,
  LayoutGrid,
} from 'lucide-react';
/**
 * Header Component
 *
 * Main application header featuring global search (Ctrl+K), quick
 * role-based action menus, notification alerts, an integrated
 * project calendar, and user profile management.
 */
const Header = memo(
  ({
    isScrolled = false,
    clearNotifications = () => { },
  }) => {
    const { user, logout } = useAuth();
    const { isDarkMode, toggleTheme } = useTheme();
    const {
      openProfileDrawer,
      isProfileDrawerOpen,
      openAllMenus,
      isOpen: isAllMenusOpen,
    } = useMobileMenu();
    const navigate = useNavigate();
    const location = useLocation();

    // Dropdown states
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showQuickAdd, setShowQuickAdd] = useState(false);
    const [showCalendar, setShowCalendar] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);

    // Refs for outside click handling
    const userMenuRef = useRef(null);
    const notificationsRef = useRef(null);
    const quickAddRef = useRef(null);
    const calendarRef = useRef(null);

    // Global notifications context
    const {
      notifications,
      unreadCount,
      markAllAsRead,
      deleteNotification,
      clearNotificationsState,
    } = useNotificationsContext();

    const AUTH_PAGES = [
      '/',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
      '/verify-otp',
    ];
    const isAuthPage = AUTH_PAGES.includes(location.pathname);
    const isDashboardPage =
      location.pathname === '/dashboard' || location.pathname === '/';
    const shouldShowNotifications = Boolean(user) && !isAuthPage;

    const closeAllDropdowns = useCallback(() => {
      setShowUserMenu(false);
      setShowNotifications(false);
      setShowQuickAdd(false);
      setShowCalendar(false);
      setShowSearch(false);
    }, []);

    const handleLogout = useCallback(() => {
      closeAllDropdowns();
      logout(true, {
        onConfirm: () => {
          if (clearNotificationsState) {
            clearNotificationsState();
          }
          if (clearNotifications) {
            clearNotifications();
          }
        },
      });
    }, [
      closeAllDropdowns,
      clearNotificationsState,
      clearNotifications,
      logout,
    ]);

    // Outside click handler
    useEffect(() => {
      const handleClickOutside = (event) => {
        if (userMenuRef.current && !userMenuRef.current.contains(event.target))
          setShowUserMenu(false);
        if (
          notificationsRef.current &&
          !notificationsRef.current.contains(event.target)
        )
          setShowNotifications(false);
        if (quickAddRef.current && !quickAddRef.current.contains(event.target))
          setShowQuickAdd(false);
        if (calendarRef.current && !calendarRef.current.contains(event.target))
          setShowCalendar(false);
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
      const handleKeyDown = (event) => {
        if (event.key === 'Escape') closeAllDropdowns();
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
          event.preventDefault();
          setShowSearch(true);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [closeAllDropdowns]);

    // Close on route change
    useEffect(() => {
      closeAllDropdowns();
    }, [location.pathname, closeAllDropdowns]);

    const getRoleLabel = useCallback(() => {
      const roles = {
        admin: 'Administrator',
        faculty: 'Faculty Member',
        student: 'Student',
      };
      return roles[user?.role] || 'User';
    }, [user?.role]);

    const getUserInitials = useCallback(() => {
      if (!user?.name) return 'U';
      const parts = user.name.trim().split(/\s+/);
      return (parts[0][0] + (parts[1] ? parts[1][0] : ''))
        .toUpperCase()
        .slice(0, 2);
    }, [user?.name]);

    const mobileSubtitle = useMemo(() => {
      if (!user) return '';
      if (user.role === 'student') {
        const parts = [
          user.enrollmentNumber,
          user.department,
          user.semester,
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(' • ') : 'Student Account';
      }
      if (user.role === 'faculty') {
        const parts = [
          user.facultyId,
          user.designation || 'Faculty Guide',
          user.department,
        ].filter(Boolean);
        return parts.join(' • ');
      }
      return user.department
        ? `Administrator • ${user.department}`
        : 'Administrator • System Console';
    }, [user]);

    useEffect(() => {
      setAvatarFailed(false);
    }, [user?.avatar]);

    const getPageTitle = useCallback(() => {
      const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
      if (cleanPath === '/' || cleanPath === '/dashboard') return 'Dashboard';

      const exactTitles = {
        '/admin-dashboard': 'Admin Dashboard',
        '/projects': 'Projects',
        '/projects/dashboard': 'Project Stats',
        '/projects/new': 'New Project',
        '/project-types': 'Project Types',
        '/project-types/new': 'New Project Type',
        '/project-groups': 'Project Groups',
        '/guide-allocation': 'Guide Allocation',
        '/students': 'Students',
        '/staff': 'Staff',
        '/staff/new': 'Add Staff',
        '/user-management': 'User Management',
        '/user-management/new': 'Add User',
        '/permissions': 'Permissions',
        '/system-settings': 'System Settings',
        '/backup': 'Backups',
        '/audit-log': 'Audit Log',
        '/batch-operations': 'Batch Operations',
        '/meetings': 'Meetings',
        '/meetings/calendar': 'Calendar',
        '/meetings/new': 'Schedule Meeting',
        '/resources': 'Library',
        '/documents': 'Documents',
        '/templates': 'Templates',
        '/resources/tutorials': 'Tutorials',
        '/resource-upload': 'Upload Resource',
        '/analytics': 'Analytics',
        '/analytics/performance': 'Performance',
        '/analytics/progress': 'Progress',
        '/analytics/usage': 'Usage Stats',
        '/analytics/visualizations': 'Visualizations',
        '/grade': 'Grades',
        '/analytics/grades': 'Grades',
        '/timeline': 'Timeline',
        '/gantt': 'Gantt Chart',
        '/milestones': 'Milestones',
        '/roadmap': 'Roadmap',
        '/sprint-planner': 'Sprint Planner',
        '/timeline-editor': 'Timeline Editor',
        '/reports': 'Reports',
        '/export': 'Export Data',
        '/notifications': 'Notifications',
        '/profile': 'Profile',
        '/profile-settings': isAdminOrSuperAdmin(user)
          ? 'Edit Profile'
          : 'Change Password',
        '/settings': 'Settings',
        '/teams': 'Teams',
        '/help': 'Help Center',
        '/faq': 'FAQ',
        '/user-guide': 'User Guide',
        '/about': 'About Us',
        '/contact': 'Contact Us',
        '/docs': 'Documentation',
        '/status': 'System Status',
        '/privacy': 'Privacy Policy',
        '/terms': 'Terms',
        '/feedback': 'Feedback',
      };

      if (exactTitles[cleanPath]) return exactTitles[cleanPath];
      if (/^\/projects\/[^/]+\/edit$/.test(cleanPath)) return 'Edit Project';
      if (/^\/projects\/[^/]+$/.test(cleanPath)) return 'Project Details';
      if (/^\/meetings\/[^/]+\/edit$/.test(cleanPath)) return 'Edit Meeting';
      if (/^\/meetings\/[^/]+$/.test(cleanPath)) return 'Meeting Details';
      if (/^\/resources\/[^/]+$/.test(cleanPath)) return 'Resource Details';
      if (/^\/students\/[^/]+\/edit$/.test(cleanPath)) return 'Edit Student';
      if (/^\/staff\/[^/]+\/edit$/.test(cleanPath)) return 'Edit Staff';
      if (/^\/user-management\/[^/]+\/edit$/.test(cleanPath)) return 'Edit User';
      if (/^\/project-types\/[^/]+\/edit$/.test(cleanPath)) return 'Edit Type';
      if (cleanPath.startsWith('/milestones/')) return 'Milestones';
      if (cleanPath.startsWith('/timeline-editor/')) return 'Timeline Editor';

      const last = cleanPath.split('/').pop() || 'Dashboard';
      return last.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    }, [location.pathname, user]);

    const handleMobileBack = useCallback(() => {
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/dashboard');
      }
    }, [navigate]);

    const quickAddActions = useMemo(() => {
      if (user?.role === 'admin') {
        return [
          {
            icon: FolderKanban,
            label: 'New Project Architecture',
            color: 'text-blue-600',
            bgColor: 'bg-blue-100 dark:bg-blue-900/40',
            path: '/project-types',
          },
          {
            icon: UserPlus,
            label: 'Add System User',
            color: 'text-indigo-600',
            bgColor: 'bg-indigo-100 dark:bg-indigo-900/40',
            path: '/user-management/new',
          },
          {
            icon: CalendarPlus,
            label: 'Schedule Meeting',
            color: 'text-green-600',
            bgColor: 'bg-green-100 dark:bg-green-900/40',
            path: '/meetings/new',
          },
          {
            icon: Settings,
            label: 'System Settings',
            color: 'text-amber-600',
            bgColor: 'bg-amber-100 dark:bg-amber-900/40',
            path: '/system-settings',
          },
        ];
      }

      if (user?.role === 'faculty') {
        return [
          {
            icon: PlusCircle,
            label: 'New Student Project',
            color: 'text-blue-600',
            bgColor: 'bg-blue-100 dark:bg-blue-900/40',
            path: '/projects/new',
          },
          {
            icon: CalendarPlus,
            label: 'Schedule Consultation',
            color: 'text-green-600',
            bgColor: 'bg-green-100 dark:bg-green-900/40',
            path: '/meetings/new',
          },
          {
            icon: UploadCloud,
            label: 'Upload Resource',
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-100 dark:bg-emerald-900/40',
            path: '/resource-upload',
          },
        ];
      }

      // Student quick links
      return [
        {
          icon: FolderKanban,
          label: 'My Assigned Project',
          color: 'text-blue-600',
          bgColor: 'bg-blue-100 dark:bg-blue-900/40',
          path: '/projects',
        },
        {
          icon: CalendarDays,
          label: 'My Meetings',
          color: 'text-indigo-600',
          bgColor: 'bg-indigo-100 dark:bg-indigo-900/40',
          path: '/meetings',
        },
        {
          icon: FolderOpen,
          label: 'Browse Resources',
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-100 dark:bg-emerald-900/40',
          path: '/resources',
        },
      ];
    }, [user?.role]);

    const handleQuickAction = useCallback(
      (path) => {
        setShowQuickAdd(false);
        navigate(path);
      },
      [navigate]
    );

    const Dropdown = ({ isOpen, children, className = '' }) => {
      if (!isOpen) return null;
      return (
        <div
          className={`dropdown-enter z-[9999] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-slate-800 ${className}`}
        >
          {children}
        </div>
      );
    };

    return (
      <>
        <header
          className={`${
            isDashboardPage
              ? 'sticky h-[68px]'
              : 'hidden md:block'
          } md:relative top-0 z-[100] md:h-16 w-full transition-all duration-300 ${isScrolled
              ? 'bg-white/95 backdrop-blur-md shadow-sm dark:bg-slate-900/95'
              : 'bg-white border-b border-gray-200/70 md:border-gray-200/80 dark:bg-slate-900 dark:border-slate-800'
            }`}
        >
          <div className='h-full w-full px-3 sm:px-4 lg:px-6'>
            <div className='flex h-full items-center justify-between gap-2 sm:gap-4'>
              {/* Logo (Desktop) / Full Profile Header (Mobile Dashboard) / Minimal Navbar (Other Mobile Pages) */}
              <div className='flex min-w-0 flex-1 items-center gap-2 md:flex-none'>
                {/* Desktop & Tablet Logo Link */}
                <Link
                  to='/dashboard'
                  className='group hidden md:flex items-center gap-3'
                >
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200/80 transition-transform duration-200 group-hover:scale-105 dark:bg-slate-800/90 dark:ring-slate-700/80'>
                    <img
                      src={appLogo}
                      alt='Student Project System Logo'
                      className='h-full w-full object-contain'
                      draggable={false}
                    />
                  </div>
                  <div>
                    <h1 className='text-base font-bold leading-tight text-gray-900 dark:text-white'>
                      Student Project System
                    </h1>
                    <p className='text-xs font-medium text-gray-500 dark:text-gray-400'>
                      {getPageTitle()}
                    </p>
                  </div>
                </Link>

                {isDashboardPage ? (
                  /* Mobile Dashboard — Full App Header (Avatar opens slide-in drawer) */
                  <button
                    type='button'
                    onClick={openProfileDrawer}
                    aria-label='Open profile navigation menu'
                    aria-expanded={isProfileDrawerOpen}
                    className='no-touch-target flex min-w-0 items-center gap-3 rounded-xl py-1 pr-2 text-left active:scale-[0.97] transition-transform md:hidden'
                  >
                    {user?.avatar && !avatarFailed ? (
                      <img
                        src={user.avatar}
                        alt={user?.name || 'User avatar'}
                        onError={() => setAvatarFailed(true)}
                        className='h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-blue-100 dark:ring-slate-700'
                      />
                    ) : (
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-extrabold text-white shadow-sm ring-2 ring-blue-100 dark:ring-slate-700'>
                        {getUserInitials()}
                      </div>
                    )}
                    <div className='min-w-0'>
                      <p className='truncate text-[14.5px] font-bold leading-tight text-slate-900 dark:text-white'>
                        {user?.name || 'Student Project'}
                      </p>
                      <p className='mt-0.5 truncate text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400'>
                        {mobileSubtitle}
                      </p>
                    </div>
                  </button>
                ) : (
                  /* Other Mobile Pages — Ultra-compact Minimal Navbar */
                  <div className='flex min-w-0 flex-1 items-center gap-2 md:hidden'>
                    <button
                      type='button'
                      onClick={handleMobileBack}
                      aria-label='Go back'
                      className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-700 transition-transform active:scale-90 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    >
                      <ArrowLeft className='h-4.5 w-4.5 stroke-[2.25]' />
                    </button>
                    <span className='truncate text-[15px] font-bold tracking-tight text-slate-900 dark:text-white'>
                      {getPageTitle()}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className='flex items-center gap-1.5 sm:gap-2.5'>
                {/* Mobile Non-Dashboard Minimal Controls: All Menus + Compact Profile */}
                {!isDashboardPage && (
                  <div className='flex items-center gap-1.5 md:hidden'>
                    <button
                      type='button'
                      onClick={() => openAllMenus()}
                      aria-label='All Menus'
                      aria-expanded={isAllMenusOpen}
                      className='no-touch-target flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition-transform active:scale-90 dark:bg-blue-500/15 dark:text-blue-400'
                    >
                      <LayoutGrid className='h-4 w-4 stroke-[2.2]' />
                    </button>
                    <button
                      type='button'
                      onClick={openProfileDrawer}
                      aria-label='Open profile menu'
                      aria-expanded={isProfileDrawerOpen}
                      className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-200 transition-transform active:scale-90 dark:ring-slate-700'
                    >
                      {user?.avatar && !avatarFailed ? (
                        <img
                          src={user.avatar}
                          alt={user?.name || 'User avatar'}
                          onError={() => setAvatarFailed(true)}
                          className='h-full w-full object-cover'
                        />
                      ) : (
                        <span className='flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-extrabold text-white'>
                          {getUserInitials()}
                        </span>
                      )}
                    </button>
                  </div>
                )}
                {user?.role === 'admin' && (
                  <div className='relative hidden md:block' ref={quickAddRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setShowQuickAdd(!showQuickAdd);
                      }}
                      className={`rounded-xl p-2.5 transition-all ${showQuickAdd ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-800  dark:hover:bg-gray-800'}`}
                      aria-label='Quick Actions'
                    >
                      <Plus className='h-5 w-5' />
                    </button>
                    <Dropdown
                      isOpen={showQuickAdd}
                      className='absolute right-0 top-full mt-2 w-60 origin-top-right'
                    >
                      <QuickAddMenu
                        actions={quickAddActions}
                        onActionClick={handleQuickAction}
                      />
                    </Dropdown>
                  </div>
                )}

                <div className='relative hidden md:block' ref={calendarRef}>
                  <button
                    onClick={() => {
                      closeAllDropdowns();
                      setShowCalendar(!showCalendar);
                    }}
                    className={`rounded-xl p-2.5 transition-all ${showCalendar ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-800  dark:hover:bg-gray-800'}`}
                    aria-label='Calendar'
                  >
                    <HeaderIcon name='calendar-days' size='w-5 h-5' />
                  </button>
                  {showCalendar && (
                    <div className='animate-dropdown absolute right-0 top-full z-50 mt-2'>
                      <Calendar
                        onDateClick={(date) => {
                          setShowCalendar(false);
                          navigate(
                            `/meetings?date=${date.toISOString().split('T')[0]}`
                          );
                        }}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={toggleTheme}
                  className={`${
                    isDashboardPage ? 'flex' : 'hidden md:flex'
                  } h-10 w-10 md:h-auto md:w-auto items-center justify-center rounded-full md:rounded-xl border border-slate-200/80 bg-slate-50 md:border-transparent md:bg-transparent p-2 md:p-2.5 text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/80 md:dark:bg-transparent dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 active:scale-95 transition-transform`}
                  aria-label='Toggle theme'
                >
                  <HeaderIcon
                    name={isDarkMode ? 'sun' : 'moon'}
                    size='w-4.5 h-4.5 md:w-5 md:h-5'
                  />
                </button>

                {shouldShowNotifications && (
                  <div
                    className={`relative ${
                      isDashboardPage ? 'block' : 'hidden md:block'
                    }`}
                    ref={notificationsRef}
                  >
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setShowNotifications(!showNotifications);
                      }}
                      className={`relative flex h-10 w-10 md:h-auto md:w-auto items-center justify-center rounded-full md:rounded-xl border md:border-transparent p-2 md:p-2.5 transition-all active:scale-95 ${showNotifications ? 'border-blue-200 bg-blue-100 text-blue-600 dark:border-blue-800 dark:bg-blue-900/40' : 'border-slate-200/80 bg-slate-50 md:bg-transparent text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/80 md:dark:bg-transparent dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                      aria-label='Notifications'
                    >
                      <HeaderIcon name='bell' size='w-4.5 h-4.5 md:w-5 md:h-5' />
                      {unreadCount > 0 && (
                        <span className='absolute -right-0.5 -top-0.5 flex h-4.5 w-4.5 md:h-5 md:w-5'>
                          <span className='relative inline-flex h-4.5 w-4.5 md:h-5 md:w-5 items-center justify-center rounded-full bg-red-500 text-[9.5px] md:text-[10px] font-bold text-white shadow-sm'>
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </span>
                        </span>
                      )}
                    </button>
                    <Dropdown
                      isOpen={showNotifications}
                      className='fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:top-full sm:mt-2 sm:right-0 sm:w-[380px] md:w-96 origin-top-right max-h-[85vh] overflow-y-auto'
                    >
                      <NotificationMenu
                        notifications={notifications}
                        unreadCount={unreadCount}
                        onMarkAllAsRead={() => {
                          markAllAsRead();
                          setShowNotifications(false);
                        }}
                        onClose={() => setShowNotifications(false)}
                        onDelete={deleteNotification}
                      />
                    </Dropdown>
                  </div>
                )}

                <div className='relative hidden md:block' ref={userMenuRef}>
                  <button
                    onClick={() => {
                      closeAllDropdowns();
                      setShowUserMenu(!showUserMenu);
                    }}
                    className='flex items-center gap-2 sm:gap-3 rounded-xl p-1 hover:bg-gray-100 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500/50 active:scale-95 transition-transform'
                  >
                    <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md sm:shadow-lg sm:h-10 sm:w-10 shrink-0'>
                      <span className='text-sm font-bold text-white'>
                        {getUserInitials()}
                      </span>
                    </div>
                    <div className='hidden text-left lg:block'>
                      <p className='max-w-[100px] truncate text-sm font-semibold text-gray-900 dark:text-white'>
                        {user?.name || 'User'}
                      </p>
                      <p className='max-w-[100px] truncate text-xs text-gray-500 dark:text-gray-400'>
                        {getRoleLabel()}
                      </p>
                    </div>
                  </button>
                  <Dropdown
                    isOpen={showUserMenu}
                    className='fixed left-4 right-4 top-[68px] sm:absolute sm:left-auto sm:top-full sm:mt-2 sm:right-0 sm:w-64 origin-top-right'
                  >
                    <UserMenu
                      user={user}
                      initials={getUserInitials()}
                      onLogout={handleLogout}
                      onClose={() => setShowUserMenu(false)}
                    />
                  </Dropdown>
                </div>
              </div>
            </div>
          </div>
        </header>

        {showSearch && (
          <div
            className='fixed inset-0 z-[200] flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-sm'
            onClick={(e) =>
              e.target === e.currentTarget && setShowSearch(false)
            }
          >
            <div className='animate-dropdown w-full max-w-lg rounded-2xl border border-gray-100 bg-white dark:bg-slate-900 p-4 shadow-2xl dark:border-gray-700 dark:bg-gray-800'>
              <div className='mb-4 flex items-center justify-between'>
                <h3 className='flex items-center gap-2 font-semibold text-gray-900 dark:text-white'>
                  <HeaderIcon
                    name='magnifying-glass'
                    className='text-blue-500'
                    size='w-3.5 h-3.5'
                  />
                  Search
                </h3>
                <button
                  onClick={() => setShowSearch(false)}
                  className='rounded-xl p-2 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-800 '
                >
                  <HeaderIcon name='xmark' size='w-5 h-5' />
                </button>
              </div>
              <SearchBar
                onSearch={(q) => {
                  setShowSearch(false);
                }}
                isMobile={true}
              />
            </div>
          </div>
        )}
      </>
    );
  }
);

Header.displayName = 'Header';

Header.propTypes = {
  isScrolled: PropTypes.bool,
  clearNotifications: PropTypes.func,
};

export default Header;
