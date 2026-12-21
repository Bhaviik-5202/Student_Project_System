import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'motion/react';
import RecentActivity from './RecentActivity';
import ProgressVisualization from './ProgressVisualization';
import SystemMetrics from './SystemMetrics';
import { toast } from 'react-hot-toast';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { getQuickAccessShortcuts } from '../../../config/mobileMenus';
import { AnimatedList, NotificationCard } from '../../ui/AnimatedList';
import { timeAgo } from '../../../utils/helpers';
import {
  AlertTriangle,
  CalendarDays,
  Check as CheckIcon,
  CheckCircle2 as CheckCircleIcon,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderKanban,
  Info,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
  XCircle,
} from 'lucide-react';

const getAlertVisual = (type) => {
  switch ((type || '').toLowerCase()) {
    case 'success':
      return { color: '#00C9A7', label: 'Success', Icon: CheckCircleIcon };
    case 'warning':
      return { color: '#FFB800', label: 'Warning', Icon: AlertTriangle };
    case 'error':
      return { color: '#FF3D71', label: 'Alert', Icon: XCircle };
    default:
      return { color: '#1E86FF', label: 'Update', Icon: Info };
  }
};

/**
 * MobileAlerts - Animated NotificationCard stack backed by NotificationContext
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
      <div className='flex items-center justify-between px-0.5'>
        <div className='flex items-center gap-2'>
          <h2 className='text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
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
            className='no-touch-target inline-flex items-center gap-1 text-[12px] font-semibold text-blue-600 dark:text-blue-400'
          >
            <CheckIcon className='h-3.5 w-3.5' />
            Mark read
          </button>
        ) : (
          <button
            type='button'
            onClick={() => navigate('/notifications')}
            className='no-touch-target text-[12px] font-semibold text-blue-600 dark:text-blue-400'
          >
            View all
          </button>
        )}
      </div>

      <AnimatedList delay={220} className='gap-3'>
        {visible.map((notif, idx) => {
          const id = notif._id || notif.id || idx;
          const visual = getAlertVisual(notif.type);
          const AlertIcon = visual.Icon;
          return (
            <NotificationCard
              key={id}
              fullWidth
              name={notif.title || visual.label}
              description={notif.message || notif.title}
              time={timeAgo(notif.createdAt || notif.time)}
              color={visual.color}
              unread={!notif.read}
              icon={<AlertIcon size={18} strokeWidth={2.2} />}
              onClick={() => markAsRead(notif._id || notif.id)}
            />
          );
        })}
      </AnimatedList>
    </section>
  );
};

MobileAlerts.propTypes = {
  navigate: PropTypes.func.isRequired,
};

const QUICK_CARD_THEMES = {
  blue: {
    card: 'bg-gradient-to-br from-blue-50 to-blue-100/55 border-blue-200/60 dark:from-blue-500/15 dark:to-blue-900/10 dark:border-blue-500/25',
    icon: 'bg-white/85 text-blue-600 shadow-xs dark:bg-slate-900/60 dark:text-blue-400',
    chevron: 'text-blue-400/80 dark:text-blue-400/60',
  },
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50 to-emerald-100/55 border-emerald-200/60 dark:from-emerald-500/15 dark:to-emerald-900/10 dark:border-emerald-500/25',
    icon: 'bg-white/85 text-emerald-600 shadow-xs dark:bg-slate-900/60 dark:text-emerald-400',
    chevron: 'text-emerald-400/80 dark:text-emerald-400/60',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50 to-amber-100/55 border-amber-200/60 dark:from-amber-500/15 dark:to-amber-900/10 dark:border-amber-500/25',
    icon: 'bg-white/85 text-amber-600 shadow-xs dark:bg-slate-900/60 dark:text-amber-400',
    chevron: 'text-amber-400/80 dark:text-amber-400/60',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50 to-rose-100/55 border-rose-200/60 dark:from-rose-500/15 dark:to-rose-900/10 dark:border-rose-500/25',
    icon: 'bg-white/85 text-rose-600 shadow-xs dark:bg-slate-900/60 dark:text-rose-400',
    chevron: 'text-rose-400/80 dark:text-rose-400/60',
  },
  purple: {
    card: 'bg-gradient-to-br from-purple-50 to-purple-100/55 border-purple-200/60 dark:from-purple-500/15 dark:to-purple-900/10 dark:border-purple-500/25',
    icon: 'bg-white/85 text-purple-600 shadow-xs dark:bg-slate-900/60 dark:text-purple-400',
    chevron: 'text-purple-400/80 dark:text-purple-400/60',
  },
  indigo: {
    card: 'bg-gradient-to-br from-indigo-50 to-indigo-100/55 border-indigo-200/60 dark:from-indigo-500/15 dark:to-indigo-900/10 dark:border-indigo-500/25',
    icon: 'bg-white/85 text-indigo-600 shadow-xs dark:bg-slate-900/60 dark:text-indigo-400',
    chevron: 'text-indigo-400/80 dark:text-indigo-400/60',
  },
};

const FALLBACK_QUICK_ORDER = ['blue', 'emerald', 'amber', 'rose'];

const MobileDashboard = ({
  user,
  timeOfDay,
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
  const [showAllAgenda, setShowAllAgenda] = useState(false);

  const userRole = user?.role || 'student';
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'User';

  const quickShortcuts = useMemo(
    () => getQuickAccessShortcuts(userRole).slice(0, 4),
    [userRole]
  );

  // Format concise date line: e.g. "Mon, 21 Dec 2026"
  const formattedDateLine = useMemo(() => {
    const now = new Date();
    const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
    const day = now.getDate();
    const month = now.toLocaleDateString('en-US', { month: 'short' });
    const year = now.getFullYear();
    return `${weekday}, ${day} ${month} ${year}`;
  }, []);

  const roleBadge =
    userRole === 'admin'
      ? 'Admin'
      : userRole === 'faculty'
        ? 'Faculty'
        : 'Student';

  const greetingLabel = timeOfDay || 'Welcome back';

  // Unified agenda list (today's meetings first, otherwise upcoming deadlines)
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

  // Role spotlight card with 3-column metrics strip
  const spotlight = useMemo(() => {
    const stats = dashboardData.stats || [];
    const pick = (i, fallbackLabel, fallbackVal) => ({
      label:
        stats[i]?.title?.replace(/^(Total|My|Active)\s+/i, '') || fallbackLabel,
      value: stats[i]?.value ?? fallbackVal,
      onClick: stats[i]?.onClick,
    });

    if (userRole === 'admin') {
      return {
        sectionTitle: 'Overview',
        title: 'Administrator Console',
        subtitle: `${statsData.pendingApprovals ?? 0} pending approvals • Live oversight`,
        icon: ShieldCheck,
        iconBg:
          'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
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
        sectionTitle: 'Overview',
        title: 'Guided Projects Workspace',
        subtitle: `${statsData.pendingReviews ?? 0} reviews pending • Active guidance`,
        icon: Users,
        iconBg:
          'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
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
      sectionTitle: 'Overview',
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
    dashboardData.stats,
    projectProgressData,
    statsData,
    todayMeetings.length,
    user?.department,
    userRole,
  ]);

  const SpotlightIcon = spotlight.icon;

  return (
    <div className='flex w-full max-w-full flex-col space-y-5 overflow-x-hidden pb-6 pt-1'>
      {/* 1. Compact, Minimal & Modern Mobile Dashboard Heading */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className='flex items-center justify-between gap-3 px-0.5 pt-1'
      >
        <div className='min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
              <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
              {roleBadge}
            </span>
            <span className='text-slate-300 dark:text-slate-700'>•</span>
            <span className='text-[11px] font-medium text-slate-400 dark:text-slate-500'>
              {formattedDateLine}
            </span>
          </div>
          <h1 className='mobile-dash-heading mt-0.5 truncate font-bold text-slate-900 dark:text-white'>
            {greetingLabel},{' '}
            <span className='text-blue-600 dark:text-blue-400'>
              {firstName}
            </span>
          </h1>
        </div>

        <motion.button
          type='button'
          whileTap={{ scale: 0.88 }}
          onClick={handleRefresh}
          disabled={isLoading}
          aria-label='Refresh Dashboard'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200/85 bg-white text-slate-600 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-colors active:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
          />
        </motion.button>
      </motion.div>

      {/* 2. Quick Access — Clean 2×2 Grid (4 Boxes, No Scrollbar, No Extra All Menus) */}
      <section className='space-y-2.5'>
        <h2 className='px-0.5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
          Quick Access
        </h2>
        <div className='grid grid-cols-2 gap-3'>
          {quickShortcuts.map((item, idx) => {
            const Icon = item.icon;
            const theme =
              QUICK_CARD_THEMES[item.tone] ||
              QUICK_CARD_THEMES[FALLBACK_QUICK_ORDER[idx % 4]];
            return (
              <motion.button
                key={item.path}
                type='button'
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate(item.path)}
                className={`no-touch-target flex flex-col items-start gap-3 rounded-2xl border p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all dark:shadow-none ${theme.card}`}
              >
                <div className='flex w-full items-center justify-between'>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl backdrop-blur-sm ${theme.icon}`}
                  >
                    <Icon className='h-5 w-5 stroke-[2]' />
                  </div>
                  <ChevronRight className={`h-4 w-4 ${theme.chevron}`} />
                </div>
                <div className='min-w-0 w-full'>
                  <p className='truncate text-[14px] font-bold leading-tight text-slate-900 dark:text-white'>
                    {item.label}
                  </p>
                  {item.subtitle && (
                    <p className='mt-0.5 truncate text-[11.5px] font-medium text-slate-600/80 dark:text-slate-300/70'>
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. Role Spotlight Card with 3-Column Metrics Strip */}
      <section className='space-y-2.5'>
        <div className='flex items-center gap-3 px-0.5'>
          <h2 className='text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
            {spotlight.sectionTitle}
          </h2>
          <div className='h-px flex-1 bg-slate-200/80 dark:bg-slate-800' />
        </div>

        <div className='overflow-hidden rounded-3xl border border-slate-200/75 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <button
            type='button'
            onClick={() => navigate(spotlight.path)}
            className='flex w-full items-center gap-3.5 p-4 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/60'
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${spotlight.iconBg}`}
            >
              <SpotlightIcon className='h-5.5 w-5.5' />
            </div>
            <div className='min-w-0 flex-1'>
              <p className='truncate text-[14px] font-bold text-slate-900 dark:text-white'>
                {spotlight.title}
              </p>
              <p className='mt-0.5 truncate text-[12px] font-medium text-slate-500 dark:text-slate-400'>
                {spotlight.subtitle}
              </p>
            </div>
            <ChevronRight className='h-4.5 w-4.5 shrink-0 text-slate-300 dark:text-slate-600' />
          </button>

          <div className='grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 py-3 dark:divide-slate-800 dark:border-slate-800'>
            {spotlight.metrics.map((m, idx) => (
              <button
                key={idx}
                type='button'
                onClick={m.onClick || (() => navigate(spotlight.path))}
                className='no-touch-target flex flex-col items-center justify-center px-2 py-0.5 text-center'
              >
                <span className='truncate text-[16px] font-extrabold text-slate-900 dark:text-white'>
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

      {/* 4. Today's Schedule / Connected Vertical Timeline Card */}
      <section className='space-y-2.5'>
        <div className='flex items-center justify-between px-0.5'>
          <h2 className='text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
            Today&apos;s Schedule
          </h2>
          <button
            type='button'
            onClick={() =>
              navigate(todayMeetings.length > 0 ? '/meetings' : '/timeline')
            }
            className='no-touch-target text-[12px] font-semibold text-blue-600 dark:text-blue-400'
          >
            View all
          </button>
        </div>

        <div className='rounded-3xl border border-slate-200/75 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.035)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <div className='mb-3.5 flex items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => navigate('/meetings/calendar')}
              className='no-touch-target flex min-w-0 items-center gap-2 text-left'
            >
              <CalendarDays className='h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400' />
              <span className='truncate text-[13px] font-bold text-slate-900 dark:text-white'>
                {formattedDateLine}
              </span>
              <ChevronRight className='h-3.5 w-3.5 shrink-0 text-slate-400' />
            </button>

            <span className='shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'>
              {avgProgress}
            </span>
          </div>

          {agendaItems.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-1.5 py-5 text-center'>
              <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <CheckCircleIcon className='h-5 w-5' />
              </div>
              <p className='text-[13.5px] font-semibold text-slate-800 dark:text-slate-200'>
                Clear schedule today
              </p>
              <p className='text-[12px] text-slate-400 dark:text-slate-500'>
                No meetings or urgent milestones due.
              </p>
            </div>
          ) : (
            <div className='space-y-3'>
              {visibleAgenda.map((item, idx) => {
                const isLast = idx === visibleAgenda.length - 1;
                return (
                  <div key={item.id} className='flex items-stretch gap-2.5'>
                    <div className='w-[64px] shrink-0 pt-2.5 text-right'>
                      <p className='text-[12px] font-bold leading-tight text-slate-800 dark:text-slate-100'>
                        {item.timePrimary}
                      </p>
                      <p className='mt-0.5 truncate text-[10.5px] font-medium capitalize text-slate-400 dark:text-slate-500'>
                        {item.timeSecondary}
                      </p>
                    </div>

                    <div className='flex flex-col items-center pt-3'>
                      <span className='h-2.5 w-2.5 shrink-0 rounded-full border-2 border-blue-400 bg-white dark:border-blue-500 dark:bg-slate-900' />
                      {!isLast && (
                        <span className='mt-1 w-[2px] flex-1 bg-slate-200 dark:bg-slate-800' />
                      )}
                    </div>

                    <button
                      type='button'
                      onClick={() => navigate(item.path)}
                      className='flex-1 min-w-0 rounded-2xl border border-slate-200/75 bg-slate-50/50 px-3.5 py-2.5 text-left transition-transform active:scale-[0.985] dark:border-slate-800 dark:bg-slate-800/40'
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <p className='truncate text-[13.5px] font-bold text-slate-900 dark:text-white'>
                          {item.title}
                        </p>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${item.badgeTone}`}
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
                  className='no-touch-target mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[12.5px] font-semibold text-blue-600 transition-colors active:bg-blue-50 dark:text-blue-400 dark:active:bg-blue-500/10'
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

      {/* 5. Compact Updates & Alerts */}
      <MobileAlerts navigate={navigate} />

      {/* 6. Project Progress */}
      <section className='space-y-2.5'>
        <div className='flex items-center justify-between px-0.5'>
          <h2 className='text-[11.5px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400'>
            Project Progress
          </h2>
          <button
            type='button'
            onClick={() => navigate('/projects')}
            className='no-touch-target text-[12px] font-semibold text-blue-600 dark:text-blue-400'
          >
            View all
          </button>
        </div>
        <div className='overflow-hidden rounded-3xl border border-slate-200/75 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.035)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <ProgressVisualization
            projects={projectProgressData}
            userRole={userRole}
          />
        </div>
      </section>

      {/* 7. System Telemetry (Admin only) */}
      {userRole === 'admin' && (
        <div className='w-full overflow-hidden'>
          <SystemMetrics stats={statsData} />
        </div>
      )}

      {/* 8. Recent Activity */}
      <div className='w-full overflow-hidden rounded-3xl border border-slate-200/75 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
        <RecentActivity activities={recentActivities} userRole={userRole} />
      </div>

      {/* Subtle Footer Caption */}
      <p className='pt-1 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500'>
        Student Project System • Mobile View
      </p>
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
