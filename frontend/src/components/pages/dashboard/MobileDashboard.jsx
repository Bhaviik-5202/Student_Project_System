import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'motion/react';
import RecentActivity from './RecentActivity';
import ProgressVisualization from './ProgressVisualization';
import SystemMetrics from './SystemMetrics';
import { toast } from 'react-hot-toast';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { useMobileMenu } from '../../../context/MobileMenuContext';
import { getQuickAccessShortcuts, MENU_TONES } from '../../../config/mobileMenus';
import {
  Bell as BellIcon,
  CalendarDays,
  Check as CheckIcon,
  CheckCircle2 as CheckCircleIcon,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderKanban,
  LayoutGrid,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';

/**
 * MobileAlerts - Clean compact action center using live NotificationContext
 */
const MobileAlerts = ({ navigate }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotificationsContext();
  const visible = notifications.slice(0, 4);

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      toast.success('All alerts marked as read');
    } catch {
      toast.error('Failed to mark alerts as read');
    }
  };

  if (visible.length === 0) return null;

  return (
    <section className='space-y-2.5'>
      <div className='flex items-center justify-between px-1'>
        <div className='flex items-center gap-2'>
          <h2 className='text-[12px] font-extrabold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400'>
            Updates & Alerts
          </h2>
          {unreadCount > 0 && (
            <span className='inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'>
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 ? (
          <button
            type='button'
            onClick={handleMarkAllRead}
            className='no-touch-target inline-flex items-center gap-1 text-[12px] font-bold text-blue-600 dark:text-blue-400'
          >
            <CheckIcon className='h-3.5 w-3.5' />
            Mark read
          </button>
        ) : (
          <button
            type='button'
            onClick={() => navigate('/notifications')}
            className='no-touch-target text-[12px] font-bold text-amber-600 dark:text-amber-400'
          >
            View all
          </button>
        )}
      </div>

      <div className='overflow-hidden rounded-3xl border border-slate-200/75 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
        {visible.map((notif, idx) => {
          const isUnread = !notif.read;
          return (
            <button
              key={notif._id || notif.id || idx}
              type='button'
              onClick={() => markAsRead(notif._id || notif.id)}
              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/70 ${idx !== visible.length - 1
                  ? 'border-b border-slate-100 dark:border-slate-800/80'
                  : ''
                }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isUnread
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  }`}
              >
                <BellIcon className='h-4 w-4' />
              </div>
              <div className='min-w-0 flex-1'>
                <p
                  className={`truncate text-[13.5px] leading-tight ${isUnread
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-600 dark:text-slate-400'
                    }`}
                >
                  {notif.title || notif.message || 'Notification'}
                </p>
                {notif.title && notif.message && (
                  <p className='mt-0.5 line-clamp-1 text-[12px] text-slate-500 dark:text-slate-400'>
                    {notif.message}
                  </p>
                )}
              </div>
              {isUnread && (
                <span className='mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500' />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};

MobileAlerts.propTypes = {
  navigate: PropTypes.func.isRequired,
};

const MobileDashboard = ({
  user,
  isLoading,
  handleRefresh,
  dashboardData,
  upcomingDeadlines = [],
  todayMeetings = [],
  projectProgressData = [],
  statsData = {},
  recentActivities = [],
  navigate,
}) => {
  const { openAllMenus } = useMobileMenu();
  const [showAllAgenda, setShowAllAgenda] = useState(false);

  const userRole = user?.role || 'student';

  const quickShortcuts = useMemo(
    () => getQuickAccessShortcuts(userRole),
    [userRole]
  );

  // Format today header cleanly: e.g. "21 Dec 2026 • Mon"
  const formattedToday = useMemo(() => {
    const now = new Date();
    const day = now.getDate();
    const month = now.toLocaleDateString('en-US', { month: 'short' });
    const year = now.getFullYear();
    const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
    return `${day} ${month} ${year} • ${weekday}`;
  }, []);

  // Build unified schedule list (prefer today's meetings, fall back to upcoming deadlines)
  const agendaItems = useMemo(() => {
    if (todayMeetings.length > 0) {
      return todayMeetings.map((m, idx) => ({
        id: m.id || `m-${idx}`,
        title: m.title || 'Scheduled Meeting',
        timePrimary: m.time || 'Today',
        timeSecondary: m.type ? String(m.type).replace(/_/g, ' ') : 'Meeting',
        location: m.location || 'Academic Venue',
        tag: m.participants ? `${m.participants} members` : 'Meeting',
        badge: 'M',
        badgeTone:
          'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
        path: m.id ? `/meetings/${m.id}` : '/meetings',
      }));
    }
    return upcomingDeadlines.map((d, idx) => ({
      id: d.id || `d-${idx}`,
      title: d.title || 'Upcoming Milestone',
      timePrimary: d.due || d.date || 'Upcoming',
      timeSecondary:
        typeof d.daysLeft === 'number'
          ? d.daysLeft <= 0
            ? 'Due today'
            : `${d.daysLeft}d left`
          : 'Deadline',
      location: d.projectTitle || 'Project Deliverable',
      tag: d.status ? String(d.status).replace(/_/g, ' ') : d.priority || 'Task',
      badge: d.status === 'completed' ? '✓' : 'P',
      badgeTone:
        d.status === 'completed'
          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
          : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
      path: '/timeline',
    }));
  }, [todayMeetings, upcomingDeadlines]);

  const visibleAgenda = showAllAgenda ? agendaItems : agendaItems.slice(0, 2);
  const hiddenAgendaCount = Math.max(0, agendaItems.length - 2);

  // Average progress badge for Schedule card header
  const avgProgress = useMemo(() => {
    if (projectProgressData.length > 0) {
      const total = projectProgressData.reduce(
        (acc, p) => acc + (Number(p.progress) || 0),
        0
      );
      return `${Math.round(total / projectProgressData.length)}%`;
    }
    if (typeof statsData.completionRate === 'number') {
      return `${Math.round(statsData.completionRate)}%`;
    }
    return agendaItems.length > 0 ? `${agendaItems.length} due` : 'Clear';
  }, [projectProgressData, statsData.completionRate, agendaItems.length]);

  // Role spotlight card data (compact summary + 3-column metrics row)
  const spotlight = useMemo(() => {
    const stats = dashboardData?.stats || [];
    const pick = (i, fallbackLabel, fallbackVal) => ({
      label: stats[i]?.title?.replace(/^(Total|My|Active)\s+/i, '') || fallbackLabel,
      value: stats[i]?.value ?? fallbackVal,
      onClick: stats[i]?.onClick,
    });

    if (userRole === 'admin') {
      return {
        sectionTitle: 'System Overview',
        title: 'Administrator Console',
        subtitle: `${statsData.pendingApprovals ?? 0} pending approvals • Live oversight`,
        icon: ShieldCheck,
        iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
        path: '/admin-dashboard',
        metrics: [
          pick(0, 'Projects', 0),
          pick(1, 'Students', 0),
          pick(2, 'Faculty', 0),
        ],
      };
    }

    if (userRole === 'faculty') {
      return {
        sectionTitle: 'Mentorship',
        title: 'Guided Projects Workspace',
        subtitle: `${statsData.pendingReviews ?? 0} reviews pending • Active guidance`,
        icon: Users,
        iconBg: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
        path: '/projects',
        metrics: [
          pick(0, 'Projects', 0),
          pick(1, 'Students', 0),
          pick(2, 'Reviews', 0),
        ],
      };
    }

    const formattedStatus = statsData.projectStatus
      ? String(statsData.projectStatus)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase())
      : 'Pending Allocation';

    return {
      sectionTitle: 'Project Overview',
      title: projectProgressData[0]?.name || 'My Academic Project',
      subtitle: `${user?.department || 'Department'} • ${formattedStatus}`,
      icon: FolderKanban,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
      path: '/projects',
      metrics: [
        { label: 'Projects', value: statsData.myProjects ?? 0 },
        { label: 'Meetings', value: todayMeetings.length },
        { label: 'Milestones', value: statsData.myMilestones ?? 0 },
      ],
    };
  }, [
    dashboardData?.stats,
    projectProgressData,
    statsData,
    todayMeetings.length,
    user?.department,
    userRole,
  ]);

  const SpotlightIcon = spotlight.icon;

  return (
    <div className='flex w-full max-w-full flex-col space-y-5 overflow-x-hidden pb-6 pt-1'>
      {/* 1. Search Menu Launcher Pill */}
      <button
        type='button'
        onClick={() => openAllMenus('')}
        aria-label='Search Menu'
        className='flex w-full items-center gap-3 rounded-2xl border border-slate-200/85 bg-white px-4 py-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-transform active:scale-[0.985] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'
      >
        <Search className='h-4.5 w-4.5 shrink-0 text-amber-500 dark:text-amber-400' />
        <span className='flex-1 text-[15px] font-medium text-slate-400 dark:text-slate-500'>
          Search Menu
        </span>
        <span className='rounded-lg bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400'>
          All
        </span>
      </button>

      {/* 2. Quick Access Circular Icon Strip + Pinned "All Menus" Pop Button */}
      <div className='flex items-start gap-2'>
        {/* Scrollable Quick Shortcuts */}
        <div className='no-scrollbar flex flex-1 items-start gap-3 overflow-x-auto py-1 pr-1'>
          {quickShortcuts.map((item) => {
            const Icon = item.icon;
            const tone = MENU_TONES[item.tone] || MENU_TONES.blue;
            return (
              <motion.button
                key={item.path}
                type='button'
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate(item.path)}
                className='no-touch-target flex w-[62px] shrink-0 flex-col items-center gap-1.5 text-center'
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full ring-1 ring-inset ${tone.tile} ${tone.ring}`}
                >
                  <Icon className='h-5.5 w-5.5 stroke-[1.9]' />
                </div>
                <span className='line-clamp-2 text-[11px] font-bold leading-tight text-slate-700 dark:text-slate-200'>
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Hairline Divider + Pinned All Menus Button */}
        <div className='flex shrink-0 items-start gap-2.5 pl-1 py-1'>
          <div className='mt-2 h-10 w-px bg-slate-200/90 dark:bg-slate-800' />
          <motion.button
            type='button'
            whileTap={{ scale: 0.86 }}
            onClick={() => openAllMenus('')}
            aria-label='Open All Menus'
            className='no-touch-target flex w-[62px] flex-col items-center gap-1.5 text-center'
          >
            <div className='flex h-14 w-14 items-center justify-center rounded-full bg-white text-amber-500 shadow-[0_4px_14px_rgba(245,158,11,0.18)] ring-1 ring-amber-200/80 dark:bg-slate-900 dark:text-amber-400 dark:ring-amber-500/35'>
              <LayoutGrid className='h-6 w-6 stroke-[2.1]' />
            </div>
            <span className='text-[11px] font-extrabold leading-tight text-slate-800 dark:text-slate-100'>
              All Menus
            </span>
          </motion.button>
        </div>
      </div>

      {/* 3. Today's Schedule / Connected Vertical Timeline Card */}
      <section className='space-y-2.5'>
        <div className='flex items-center justify-between px-1'>
          <h2 className='text-[12px] font-extrabold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400'>
            Today&apos;s Schedule
          </h2>
          <button
            type='button'
            onClick={() =>
              navigate(todayMeetings.length > 0 ? '/meetings' : '/timeline')
            }
            className='no-touch-target text-[12.5px] font-bold text-amber-600 dark:text-amber-400'
          >
            View all
          </button>
        </div>

        <div className='rounded-3xl border border-slate-200/75 bg-white p-4 shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          {/* Date Header Row */}
          <div className='mb-4 flex items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => navigate('/meetings/calendar')}
              className='no-touch-target flex min-w-0 items-center gap-2 text-left'
            >
              <CalendarDays className='h-4.5 w-4.5 shrink-0 text-amber-500' />
              <span className='truncate text-[13.5px] font-extrabold text-slate-900 dark:text-white'>
                {formattedToday}
              </span>
              <ChevronRight className='h-4 w-4 shrink-0 text-slate-400' />
            </button>

            <div className='flex shrink-0 items-center gap-2'>
              {user?.semester && userRole === 'student' && (
                <span className='hidden min-[390px]:inline text-[11.5px] font-semibold text-slate-500 dark:text-slate-400'>
                  {user.semester}
                </span>
              )}
              <span className='rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'>
                {avgProgress}
              </span>
            </div>
          </div>

          {agendaItems.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-2 py-6 text-center'>
              <div className='flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <CheckCircleIcon className='h-5.5 w-5.5' />
              </div>
              <p className='text-[13.5px] font-bold text-slate-800 dark:text-slate-200'>
                Your schedule is clear today
              </p>
              <p className='text-[12px] text-slate-500 dark:text-slate-400'>
                No meetings or urgent milestones due.
              </p>
            </div>
          ) : (
            <div className='space-y-3'>
              {visibleAgenda.map((item, idx) => {
                const isLast = idx === visibleAgenda.length - 1;
                return (
                  <div key={item.id} className='flex items-stretch gap-2.5'>
                    {/* Left Time Column */}
                    <div className='w-[64px] shrink-0 pt-2.5 text-right'>
                      <p className='text-[12px] font-extrabold leading-tight text-slate-800 dark:text-slate-100'>
                        {item.timePrimary}
                      </p>
                      <p className='mt-0.5 truncate text-[10.5px] font-medium capitalize text-slate-400 dark:text-slate-500'>
                        {item.timeSecondary}
                      </p>
                    </div>

                    {/* Vertical Timeline Rail */}
                    <div className='flex flex-col items-center pt-3'>
                      <span className='h-3 w-3 shrink-0 rounded-full border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900' />
                      {!isLast && (
                        <span className='mt-1 w-[2px] flex-1 bg-slate-200 dark:bg-slate-800' />
                      )}
                    </div>

                    {/* Right Event Card */}
                    <button
                      type='button'
                      onClick={() => navigate(item.path)}
                      className='flex-1 min-w-0 rounded-2xl border border-slate-200/80 bg-slate-50/40 px-3.5 py-2.5 text-left transition-transform active:scale-[0.985] dark:border-slate-800 dark:bg-slate-800/40'
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <p className='truncate text-[13.5px] font-extrabold text-slate-900 dark:text-white'>
                          {item.title}
                        </p>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-black ${item.badgeTone}`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div className='mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-slate-500 dark:text-slate-400'>
                        <span className='inline-flex items-center gap-1 truncate max-w-[140px]'>
                          <MapPin className='h-3 w-3 shrink-0' />
                          <span className='truncate'>{item.location}</span>
                        </span>
                        <span className='inline-flex items-center gap-1 capitalize'>
                          <Tag className='h-3 w-3 shrink-0' />
                          {item.tag}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}

              {hiddenAgendaCount > 0 && (
                <button
                  type='button'
                  onClick={() => setShowAllAgenda((prev) => !prev)}
                  className='no-touch-target mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[12.5px] font-bold text-amber-600 transition-colors active:bg-amber-50 dark:text-amber-400 dark:active:bg-amber-500/10'
                >
                  {showAllAgenda ? (
                    <>
                      Show Less
                      <ChevronUp className='h-4 w-4' />
                    </>
                  ) : (
                    <>
                      Show More ({hiddenAgendaCount})
                      <ChevronDown className='h-4 w-4' />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 4. Spotlight Card with 3-Column Metrics Bar */}
      <section className='space-y-2.5'>
        <div className='flex items-center gap-3 px-1'>
          <h2 className='text-[12px] font-extrabold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400'>
            {spotlight.sectionTitle}
          </h2>
          <div className='h-px flex-1 bg-slate-200/80 dark:bg-slate-800' />
        </div>

        <div className='overflow-hidden rounded-3xl border border-slate-200/75 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <button
            type='button'
            onClick={() => navigate(spotlight.path)}
            className='flex w-full items-center gap-3.5 p-4 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/60'
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${spotlight.iconBg}`}
            >
              <SpotlightIcon className='h-6 w-6' />
            </div>
            <div className='min-w-0 flex-1'>
              <p className='truncate text-[14.5px] font-extrabold text-slate-900 dark:text-white'>
                {spotlight.title}
              </p>
              <p className='mt-0.5 truncate text-[12px] font-medium text-slate-500 dark:text-slate-400'>
                {spotlight.subtitle}
              </p>
            </div>
            <ChevronRight className='h-4.5 w-4.5 shrink-0 text-slate-400' />
          </button>

          <div className='grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 py-3 dark:divide-slate-800 dark:border-slate-800'>
            {spotlight.metrics.map((m, idx) => (
              <button
                key={idx}
                type='button'
                onClick={m.onClick || (() => navigate(spotlight.path))}
                className='no-touch-target flex flex-col items-center justify-center px-2 py-0.5 text-center'
              >
                <span className='truncate text-[16px] font-black text-slate-900 dark:text-white'>
                  {m.value}
                </span>
                <span className='mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                  {m.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Compact Updates & Alerts */}
      <MobileAlerts navigate={navigate} />

      {/* 6. Project Progress */}
      <section className='space-y-2.5'>
        <div className='flex items-center justify-between px-1'>
          <h2 className='text-[12px] font-extrabold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400'>
            Project Progress
          </h2>
          <button
            type='button'
            onClick={() => navigate('/projects')}
            className='no-touch-target text-[12.5px] font-bold text-amber-600 dark:text-amber-400'
          >
            View all
          </button>
        </div>
        <div className='overflow-hidden rounded-3xl border border-slate-200/75 bg-white p-4 shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <ProgressVisualization
            projects={projectProgressData}
            userRole={userRole}
          />
        </div>
      </section>

      {/* 7. System Telemetry (Admin only renders meaningful metrics) */}
      {userRole === 'admin' && (
        <div className='w-full overflow-hidden'>
          <SystemMetrics stats={statsData} />
        </div>
      )}

      {/* 8. Recent Activity */}
      <div className='w-full overflow-hidden rounded-3xl border border-slate-200/75 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
        <RecentActivity activities={recentActivities} userRole={userRole} />
      </div>

      {/* Refresh Pill + Subtle Footer Caption */}
      <div className='flex flex-col items-center gap-2 pt-1'>
        <button
          type='button'
          onClick={handleRefresh}
          disabled={isLoading}
          className='no-touch-target inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-[12px] font-bold text-slate-600 shadow-xs transition-transform active:scale-95 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Syncing...' : 'Refresh Dashboard'}
        </button>
        <p className='text-[11px] font-semibold text-slate-400 dark:text-slate-500'>
          Student Project System • Mobile View
        </p>
      </div>
    </div>
  );
};

MobileDashboard.propTypes = {
  user: PropTypes.object,
  timeOfDay: PropTypes.string,
  greeting: PropTypes.string,
  isLoading: PropTypes.bool,
  handleRefresh: PropTypes.func.isRequired,
  dashboardData: PropTypes.object.isRequired,
  upcomingDeadlines: PropTypes.array,
  todayMeetings: PropTypes.array,
  projectProgressData: PropTypes.array,
  statsData: PropTypes.object,
  recentActivities: PropTypes.array,
  navigate: PropTypes.func.isRequired,
};

export default MobileDashboard;
