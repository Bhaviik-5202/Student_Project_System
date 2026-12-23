import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { toast } from 'react-hot-toast';
import { CalendarCheck, ChevronRight, RefreshCw } from 'lucide-react';
import RecentActivity from './RecentActivity';
import ProgressVisualization from './ProgressVisualization';
import SystemMetrics from './SystemMetrics';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { getQuickAccessShortcuts } from '../../../config/mobileMenus';
import { AnimatedList, NotificationCard, getNotificationVisualMeta } from '../../ui/AnimatedList';
import { timeAgo } from '../../../utils/helpers';

const SURFACE =
  'overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';

const clean = (value) => String(value).replace(/_/g, ' ');

const Section = ({ title, action, onAction, children }) => (
  <section className='relative z-10'>
    <div className='mb-1 flex min-h-11 items-center justify-between gap-3'>
      <h2 className='mdash-title font-semibold text-slate-900 dark:text-white'>{title}</h2>
      {action && (
        <button
          type='button'
          onClick={onAction}
          className='no-touch-target min-h-11 pl-3 text-[13px] font-medium text-blue-700 dark:text-blue-300'
        >
          {action}
        </button>
      )}
    </div>
    {children}
  </section>
);

Section.propTypes = {
  title: PropTypes.string.isRequired,
  action: PropTypes.string,
  onAction: PropTypes.func,
  children: PropTypes.node,
};

const MobileAlerts = ({ navigate }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationsContext();
  const visible = notifications.slice(0, 4);

  const markAll = async () => {
    try {
      await markAllAsRead();
      toast.success('All alerts marked as read');
    } catch {
      toast.error('Failed to mark alerts as read');
    }
  };

  if (!visible.length) return null;

  return (
    <Section
      title={unreadCount > 0 ? `Alerts (${unreadCount} new)` : 'Alerts'}
      action={unreadCount > 0 ? 'Mark all read' : 'View all'}
      onAction={unreadCount > 0 ? markAll : () => navigate('/notifications')}
    >
      <AnimatedList delay={220} className='gap-2'>
        {visible.map((n, idx) => {
          const visual = getNotificationVisualMeta(n.type);
          const Icon = visual.Icon;
          return (
            <NotificationCard
              key={n._id || n.id || idx}
              fullWidth
              name={n.title || visual.label}
              description={n.message || n.title}
              time={timeAgo(n.createdAt || n.time)}
              color={visual.color}
              unread={!n.read}
              icon={<Icon size={18} strokeWidth={2} />}
              onClick={() => markAsRead(n._id || n.id)}
            />
          );
        })}
      </AnimatedList>
    </Section>
  );
};

MobileAlerts.propTypes = { navigate: PropTypes.func.isRequired };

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
  const [showAll, setShowAll] = useState(false);
  const role = user?.role || 'student';
  const name = user?.name?.trim() || 'User';
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const shortcuts = useMemo(() => getQuickAccessShortcuts(role).slice(0, 4), [role]);
  const hasMeetings = todayMeetings.length > 0;

  const agenda = hasMeetings
    ? todayMeetings.map((m, i) => ({
      id: m.id || `m-${i}`,
      title: m.title || 'Scheduled meeting',
      time: m.time || 'Today',
      note: clean(m.type || 'Meeting'),
      detail: m.location || 'Academic venue',
      path: m.id ? `/meetings/${m.id}` : '/meetings',
    }))
    : upcomingDeadlines.map((d, i) => ({
      id: d.id || `d-${i}`,
      title: d.title || 'Upcoming milestone',
      time: d.due || d.date || 'Soon',
      note:
        typeof d.daysLeft === 'number'
          ? d.daysLeft <= 0 ? 'Today' : `${d.daysLeft}d left`
          : 'Due',
      detail: [d.projectTitle || 'Project deliverable', clean(d.status || d.priority || '')]
        .filter(Boolean)
        .join(', '),
      path: '/timeline',
    }));

  const stats = dashboardData.stats || [];
  const pick = (i, label) => ({
    label: stats[i]?.title?.replace(/^(Total|My|Active)\s+/i, '') || label,
    value: stats[i]?.value ?? 0,
    onClick: stats[i]?.onClick,
  });

  let summary;
  if (role === 'admin') {
    summary = {
      title: 'Administrator console',
      subtitle: `${statsData.pendingApprovals ?? 0} pending approvals`,
      path: '/admin-dashboard',
      metrics: [pick(0, 'Projects'), pick(1, 'Students'), pick(2, 'Faculty')],
    };
  } else if (role === 'faculty') {
    summary = {
      title: 'Guided projects',
      subtitle: `${statsData.pendingReviews ?? 0} reviews pending`,
      path: '/projects',
      metrics: [pick(0, 'Projects'), pick(1, 'Students'), pick(2, 'Reviews')],
    };
  } else {
    const status = clean(statsData.projectStatus || 'pending allocation');
    summary = {
      title: projectProgressData[0]?.name || 'My academic project',
      subtitle: [user?.department, status].filter(Boolean).join(', '),
      path: '/projects',
      metrics: [
        { label: 'Projects', value: statsData.myProjects ?? 0 },
        { label: 'Meetings today', value: todayMeetings.length },
        { label: 'Milestones', value: statsData.myMilestones ?? 0 },
      ],
    };
  }

  return (
    <div className='mdash relative flex w-full flex-col space-y-5 overflow-x-clip pb-6 pt-1'>
      <div aria-hidden='true' className='pointer-events-none fixed inset-0 z-0 bg-slate-100 dark:bg-slate-950 md:hidden' />

      <div className='relative z-10 flex items-center justify-between gap-3'>
        <div className='min-w-0'>
          <div className='text-[13px] text-slate-600 dark:text-slate-400'>{today}</div>
          <h1 className='mobile-dash-heading truncate font-bold text-slate-900 dark:text-white'>
            {timeOfDay || 'Welcome back'}, {name.split(/\s+/)[0]}
          </h1>
        </div>
        <button
          type='button'
          onClick={handleRefresh}
          disabled={isLoading}
          aria-label='Refresh dashboard'
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden='true' />
        </button>
      </div>

      {/* The one strong element: project summary */}
      <div className='relative z-10 overflow-hidden rounded-2xl bg-[#172A53] text-white dark:ring-1 dark:ring-white/10'>
        <button
          type='button'
          onClick={() => navigate(summary.path)}
          className='flex w-full items-center gap-3 p-4 text-left active:bg-white/10'
        >
          <span className='min-w-0 flex-1'>
            <span className='block truncate text-[17px] font-semibold'>{summary.title}</span>
            <span className='mt-0.5 block truncate text-[13px] capitalize text-blue-200'>{summary.subtitle}</span>
          </span>
          <ChevronRight className='h-5 w-5 shrink-0 text-blue-200' aria-hidden='true' />
        </button>
        <div className='grid grid-cols-3 divide-x divide-white/15 border-t border-white/15'>
          {summary.metrics.map((m) => (
            <button
              key={m.label}
              type='button'
              onClick={m.onClick || (() => navigate(summary.path))}
              className='min-w-0 px-3 py-3 text-left active:bg-white/10'
            >
              <span className='block text-2xl font-bold tabular-nums'>{m.value}</span>
              <span className='block truncate text-[12px] text-blue-200'>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <Section title='Quick access'>
        <div className='grid grid-cols-2 gap-2'>
          {shortcuts.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              type='button'
              onClick={() => navigate(path)}
              className={`${SURFACE} flex min-h-14 items-center gap-2.5 p-3 text-left active:bg-slate-50 dark:active:bg-slate-800`}
            >
              <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'>
                <Icon className='h-[18px] w-[18px]' aria-hidden='true' />
              </span>
              <span className='line-clamp-2 min-w-0 text-[13px] font-medium leading-tight text-slate-900 dark:text-white'>{label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title={hasMeetings ? 'Today’s meetings' : 'Upcoming deadlines'}
        action='View all'
        onAction={() => navigate(hasMeetings ? '/meetings' : '/timeline')}
      >
        <div className={`${SURFACE} divide-y divide-slate-100 dark:divide-slate-800`}>
          {!agenda.length && (
            <div className='flex flex-col items-center gap-2 px-4 py-6 text-center'>
              <CalendarCheck className='h-6 w-6 text-emerald-600' aria-hidden='true' />
              <span className='text-[13px] text-slate-600 dark:text-slate-400'>No meetings or deadlines coming up.</span>
            </div>
          )}
          {(showAll ? agenda : agenda.slice(0, 3)).map((item) => (
            <button
              key={item.id}
              type='button'
              onClick={() => navigate(item.path)}
              className='flex w-full items-center gap-3 p-3 text-left active:bg-slate-50 dark:active:bg-slate-800'
            >
              <span className='w-[68px] shrink-0 border-r-2 border-blue-600 pr-2'>
                <span className='block truncate text-[13px] font-semibold tabular-nums text-slate-900 dark:text-white'>{item.time}</span>
                <span className='block truncate text-[11px] capitalize text-slate-500 dark:text-slate-400'>{item.note}</span>
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block truncate text-[14px] font-medium text-slate-900 dark:text-white'>{item.title}</span>
                <span className='block truncate text-[12px] text-slate-500 dark:text-slate-400'>{item.detail}</span>
              </span>
              <ChevronRight className='h-4 w-4 shrink-0 text-slate-400' aria-hidden='true' />
            </button>
          ))}
          {agenda.length > 3 && (
            <button
              type='button'
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              className='w-full py-2 text-[13px] font-medium text-blue-700 dark:text-blue-300'
            >
              {showAll ? 'Show less' : `Show ${agenda.length - 3} more`}
            </button>
          )}
        </div>
      </Section>

      <MobileAlerts navigate={navigate} />

      <Section title='Project progress' action='View all' onAction={() => navigate('/projects')}>
        <div className={`${SURFACE} p-4`}>
          <ProgressVisualization projects={projectProgressData} userRole={role} />
        </div>
      </Section>

      {role === 'admin' && (
        <div className='relative z-10 w-full overflow-hidden'>
          <SystemMetrics stats={statsData} />
        </div>
      )}

      <div className={`${SURFACE} relative z-10`}>
        <RecentActivity activities={recentActivities} userRole={role} />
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
