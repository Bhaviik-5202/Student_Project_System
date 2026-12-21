import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import RecentActivity from './RecentActivity';
import ProgressVisualization from './ProgressVisualization';
import SystemMetrics from './SystemMetrics';
import { toast } from 'react-hot-toast';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { getQuickAccessShortcuts } from '../../../config/mobileMenus';
import {
  AnimatedList,
  NotificationCard,
  getNotificationVisualMeta,
} from '../../ui/AnimatedList';
import { timeAgo } from '../../../utils/helpers';
import {
  CalendarDays,
  Check as CheckIcon,
  CheckCircle2 as CheckCircleIcon,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderKanban,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';

/**
 * SectionEyebrow - Architectural section header with colored dot and hairline rule
 */
const SectionEyebrow = ({ title, dotClass = 'bg-blue-500', badge, action }) => (
  <div className='flex items-center gap-2 px-0.5'>
    <span
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
      aria-hidden='true'
    />
    <h2 className='shrink-0 text-[11px] font-bold uppercase tracking-[0.11em] text-slate-600 dark:text-slate-300'>
      {title}
    </h2>
    {badge}
    <span
      className='h-px flex-1 bg-slate-300/70 dark:bg-slate-700/70'
      aria-hidden='true'
    />
    {action}
  </div>
);

SectionEyebrow.propTypes = {
  title: PropTypes.string.isRequired,
  dotClass: PropTypes.string,
  badge: PropTypes.node,
  action: PropTypes.node,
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
    <section className='relative z-10 space-y-2.5'>
      <SectionEyebrow
        title='Updates & Alerts'
        dotClass='bg-rose-500'
        badge={
          unreadCount > 0 ? (
            <span className='inline-flex shrink-0 items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'>
              {unreadCount} new
            </span>
          ) : null
        }
        action={
          unreadCount > 0 ? (
            <button
              type='button'
              onClick={handleMarkAllRead}
              className='no-touch-target inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600 backdrop-blur-sm dark:bg-slate-900/60 dark:text-blue-400'
            >
              <CheckIcon className='h-3 w-3' aria-hidden='true' />
              Mark read
            </button>
          ) : (
            <button
              type='button'
              onClick={() => navigate('/notifications')}
              className='no-touch-target shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600 backdrop-blur-sm dark:bg-slate-900/60 dark:text-blue-400'
            >
              View all
            </button>
          )
        }
      />

      <AnimatedList delay={220} className='gap-3'>
        {visible.map((notif, idx) => {
          const id = notif._id || notif.id || idx;
          const visual = getNotificationVisualMeta(notif.type);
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
  const lastName = user?.name?.trim()?.split(/\s+/)[1] || 'User';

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

  // Interactive 3D tilt + specular sheen for transparent greeting hero card
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(30);
  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [9, -9]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 260,
    damping: 22,
  });
  const smoothGlowX = useSpring(glowX, { stiffness: 180, damping: 24 });
  const smoothGlowY = useSpring(glowY, { stiffness: 180, damping: 24 });
  const cardSheen = useMotionTemplate`radial-gradient(240px circle at ${smoothGlowX}% ${smoothGlowY}%, rgba(255, 255, 255, 0.52), rgba(99, 102, 241, 0.14) 42%, transparent 72%)`;

  const updateCardTilt = (clientX, clientY, currentTarget) => {
    const rect = currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);
    tiltX.set(px - 0.5);
    tiltY.set(py - 0.5);
    glowX.set(px * 100);
    glowY.set(py * 100);
  };

  const resetCardTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
    glowX.set(50);
    glowY.set(30);
  };

  return (
    <div className='relative flex w-full max-w-full flex-col space-y-5 overflow-x-clip pb-6 pt-1'>
      {/* Architectural Horizontal & Vertical Grid-Line Background (mobile only) */}
      <style>{`
        .sps-md-grid {
          background-image:
            linear-gradient(to right, rgba(71, 85, 105, 0.085) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(71, 85, 105, 0.085) 1px, transparent 1px),
            linear-gradient(to right, rgba(79, 70, 229, 0.09) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(79, 70, 229, 0.09) 1px, transparent 1px);
          background-size: 28px 28px, 28px 28px, 112px 112px, 112px 112px;
          background-position: -1px -1px;
        }
        .dark .sps-md-grid {
          background-image:
            linear-gradient(to right, rgba(148, 163, 184, 0.085) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.085) 1px, transparent 1px),
            linear-gradient(to right, rgba(129, 140, 248, 0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(129, 140, 248, 0.14) 1px, transparent 1px);
        }
      `}</style>
      <div
        aria-hidden='true'
        className='sps-md-grid pointer-events-none fixed inset-0 z-0 md:hidden'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-x-0 top-0 z-0 h-72 bg-gradient-to-b from-indigo-500/[0.06] via-blue-500/[0.03] to-transparent dark:from-indigo-500/[0.12] dark:via-blue-500/[0.05] md:hidden'
      />

      {/* 1. Interactive 3D Transparent Glass Greeting Card */}
      <div
        className='relative z-10 pt-1'
        style={{ perspective: '1000px' }}
      >
        {/* Floating translucent 3D depth orbs behind the glass card */}
        <motion.span
          aria-hidden='true'
          animate={{ x: [0, 14, 0], y: [0, -8, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className='pointer-events-none absolute -left-3 top-0 h-20 w-20 rounded-full bg-blue-500/25 blur-2xl dark:bg-blue-500/30'
        />
        <motion.span
          aria-hidden='true'
          animate={{ x: [0, -12, 0], y: [0, 10, 0], scale: [1, 1.12, 1] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
          className='pointer-events-none absolute -bottom-2 -right-2 h-24 w-24 rounded-full bg-indigo-500/25 blur-2xl dark:bg-indigo-400/25'
        />
        <motion.span
          aria-hidden='true'
          animate={{ x: [0, 8, -6, 0], y: [0, -6, 4, 0] }}
          transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
          className='pointer-events-none absolute right-16 top-0 h-14 w-14 rounded-full bg-cyan-400/25 blur-xl dark:bg-cyan-400/20'
        />

        <motion.div
          initial={{ opacity: 0, y: 14, rotateX: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          onPointerMove={(e) => updateCardTilt(e.clientX, e.clientY, e.currentTarget)}
          onPointerLeave={resetCardTilt}
          onPointerUp={resetCardTilt}
          onPointerCancel={resetCardTilt}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            if (touch) updateCardTilt(touch.clientX, touch.clientY, e.currentTarget);
          }}
          onTouchEnd={resetCardTilt}
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
            willChange: 'transform',
          }}
          className='relative rounded-[22px] border border-white/65 bg-white/35 p-4 backdrop-blur-xl [box-shadow:0_14px_34px_-14px_rgba(37,99,235,0.22),0_4px_12px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/15 dark:bg-slate-900/35 dark:[box-shadow:0_16px_38px_-14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)]'
        >
          {/* Clipped background effects layer so child translateZ keeps true 3D depth */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]'
          >
            {/* Pointer-reactive glass specular highlight */}
            <motion.div
              className='absolute inset-0 opacity-85 dark:opacity-40'
              style={{ background: cardSheen }}
            />

            {/* Subtle diagonal light sweep across glass surface */}
            <motion.div
              animate={{ x: ['-120%', '160%'] }}
              transition={{ duration: 5.5, repeat: Infinity, repeatDelay: 3.5, ease: [0.4, 0, 0.2, 1] }}
              className='absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent dark:via-white/10'
            />
          </div>

          {/* Floating 3D top metadata row */}
          <div
            className='relative z-10 flex items-center justify-between gap-2'
            style={{ transform: 'translateZ(20px)' }}
          >
            <span className='inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/45 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] text-slate-700 backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-slate-200'>
              <span className='relative flex h-2 w-2'>
                <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75' />
                <span className='relative inline-flex h-2 w-2 rounded-full bg-emerald-500' />
              </span>
              {roleBadge}
            </span>

            <span className='inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/35 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-slate-300'>
              <CalendarDays className='h-3 w-3 text-indigo-500 dark:text-indigo-300' aria-hidden='true' />
              {formattedDateLine}
            </span>
          </div>

          {/* Floating 3D greeting + elevated refresh button */}
          <div
            className='relative z-10 mt-3.5 flex items-end justify-between gap-3'
            style={{ transform: 'translateZ(28px)' }}
          >
            <div className='min-w-0 flex-1'>
              <p className='text-[11.5px] font-semibold tracking-[0.02em] text-slate-600 dark:text-slate-300'>
                {greetingLabel},
              </p>
              <h1 className='mobile-dash-heading mt-0.5 truncate bg-gradient-to-r from-blue-700 via-indigo-600 to-sky-600 bg-clip-text font-extrabold text-transparent dark:from-blue-300 dark:via-indigo-200 dark:to-cyan-300'>
                {firstName} {lastName}
              </h1>
            </div>

            <motion.button
              type='button'
              whileTap={{ scale: 0.86, rotate: -35 }}
              onClick={handleRefresh}
              disabled={isLoading}
              aria-label='Refresh Dashboard'
              className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/55 text-indigo-600 shadow-[0_6px_16px_-6px_rgba(37,99,235,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition-colors active:bg-white/75 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-indigo-200 dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.6)]'
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden='true'
              />
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* 2. Quick Access — Frosted 2×2 Architectural Grid (4 Distinct Light Tints) */}
      <section className='relative z-10 space-y-2.5'>
        <SectionEyebrow title='Quick Access' dotClass='bg-indigo-500' />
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
                className={`no-touch-target relative flex flex-col items-start gap-3 overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-md [box-shadow:0_6px_18px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all dark:[box-shadow:0_6px_18px_-10px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] ${theme.card}`}
              >
                <div className='flex w-full items-center justify-between'>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl backdrop-blur-sm ${theme.icon}`}
                  >
                    <Icon className='h-5 w-5 stroke-[2]' aria-hidden='true' />
                  </div>
                  <div className='flex items-center gap-1'>
                    <span className='font-mono text-[10px] font-bold text-slate-400/80 dark:text-slate-400/60'>
                      0{idx + 1}
                    </span>
                    <ChevronRight className={`h-4 w-4 ${theme.chevron}`} aria-hidden='true' />
                  </div>
                </div>
                <div className='min-w-0 w-full'>
                  <p className='truncate text-[14px] font-bold leading-tight text-slate-900 dark:text-white'>
                    {item.label}
                  </p>
                  {item.subtitle && (
                    <p className='mt-0.5 truncate text-[11.5px] font-medium text-slate-600/85 dark:text-slate-300/75'>
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. Role Spotlight Bento Card with 3-Column Metrics Strip */}
      <section className='relative z-10 space-y-2.5'>
        <SectionEyebrow
          title={spotlight.sectionTitle}
          dotClass='bg-blue-500'
        />

        <div className='overflow-hidden rounded-[22px] border border-white/75 bg-white/75 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70 dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'>
          <button
            type='button'
            onClick={() => navigate(spotlight.path)}
            className='flex w-full items-center gap-3.5 p-4 text-left transition-colors active:bg-white/60 dark:active:bg-slate-800/60'
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-xs ${spotlight.iconBg}`}
            >
              <SpotlightIcon className='h-5.5 w-5.5' aria-hidden='true' />
            </div>
            <div className='min-w-0 flex-1'>
              <p className='truncate text-[14px] font-bold text-slate-900 dark:text-white'>
                {spotlight.title}
              </p>
              <p className='mt-0.5 truncate text-[12px] font-medium text-slate-500 dark:text-slate-400'>
                {spotlight.subtitle}
              </p>
            </div>
            <ChevronRight className='h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
          </button>

          <div className='grid grid-cols-3 divide-x divide-slate-200/70 border-t border-slate-200/70 bg-slate-50/45 py-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/30'>
            {spotlight.metrics.map((m, idx) => (
              <button
                key={idx}
                type='button'
                onClick={m.onClick || (() => navigate(spotlight.path))}
                className='no-touch-target flex flex-col items-center justify-center px-2 py-0.5 text-center transition-opacity active:opacity-70'
              >
                <span className='truncate font-mono text-[16px] font-extrabold tabular-nums text-slate-900 dark:text-white'>
                  {m.value}
                </span>
                <span className='mt-0.5 truncate text-[10.5px] font-semibold uppercase tracking-[0.04em] text-slate-500 dark:text-slate-400'>
                  {m.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Today's Schedule / Connected Vertical Timeline Card */}
      <section className='relative z-10 space-y-2.5'>
        <SectionEyebrow
          title="Today's Schedule"
          dotClass='bg-emerald-500'
          action={
            <button
              type='button'
              onClick={() =>
                navigate(todayMeetings.length > 0 ? '/meetings' : '/timeline')
              }
              className='no-touch-target shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600 backdrop-blur-sm dark:bg-slate-900/60 dark:text-blue-400'
            >
              View all
            </button>
          }
        />

        <div className='rounded-[22px] border border-white/75 bg-white/75 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70 dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'>
          <div className='mb-3.5 flex items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => navigate('/meetings/calendar')}
              className='no-touch-target inline-flex min-w-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3 py-1.5 text-left backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-800/60'
            >
              <CalendarDays className='h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400' aria-hidden='true' />
              <span className='truncate text-[12px] font-bold text-slate-900 dark:text-white'>
                {formattedDateLine}
              </span>
              <ChevronRight className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
            </button>

            <span className='shrink-0 rounded-full border border-emerald-200/70 bg-emerald-50/90 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'>
              {avgProgress}
            </span>
          </div>

          {agendaItems.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-1.5 py-5 text-center'>
              <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <CheckCircleIcon className='h-5 w-5' aria-hidden='true' />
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
                      <p className='font-mono text-[11.5px] font-bold leading-tight tabular-nums text-slate-800 dark:text-slate-100'>
                        {item.timePrimary}
                      </p>
                      <p className='mt-0.5 truncate text-[10.5px] font-medium capitalize text-slate-400 dark:text-slate-500'>
                        {item.timeSecondary}
                      </p>
                    </div>

                    <div className='flex flex-col items-center pt-3'>
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full border-2 border-blue-500 bg-white dark:border-blue-400 dark:bg-slate-900 ${
                          idx === 0 ? 'ring-4 ring-blue-500/15' : ''
                        }`}
                      />
                      {!isLast && (
                        <span className='mt-1 w-0 flex-1 border-l border-dashed border-slate-300 dark:border-slate-700' />
                      )}
                    </div>

                    <button
                      type='button'
                      onClick={() => navigate(item.path)}
                      className='flex-1 min-w-0 rounded-2xl border border-slate-200/75 bg-white/65 px-3.5 py-2.5 text-left backdrop-blur-sm transition-transform active:scale-[0.985] dark:border-slate-700/70 dark:bg-slate-800/50'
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
                          <MapPin className='h-3 w-3 shrink-0' aria-hidden='true' />
                          <span className='truncate'>{item.location}</span>
                        </span>
                        <span className='inline-flex items-center gap-1 capitalize'>
                          <Tag className='h-3 w-3 shrink-0' aria-hidden='true' />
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
                  className='no-touch-target mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[12.5px] font-semibold text-blue-600 transition-colors active:bg-blue-50/70 dark:text-blue-400 dark:active:bg-blue-500/10'
                >
                  {showAllAgenda ? (
                    <>
                      Show Less
                      <ChevronUp className='h-4 w-4' aria-hidden='true' />
                    </>
                  ) : (
                    <>
                      Show More ({hiddenAgendaCount})
                      <ChevronDown className='h-4 w-4' aria-hidden='true' />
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
      <section className='relative z-10 space-y-2.5'>
        <SectionEyebrow
          title='Project Progress'
          dotClass='bg-amber-500'
          action={
            <button
              type='button'
              onClick={() => navigate('/projects')}
              className='no-touch-target shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600 backdrop-blur-sm dark:bg-slate-900/60 dark:text-blue-400'
            >
              View all
            </button>
          }
        />
        <div className='overflow-hidden rounded-[22px] border border-white/75 bg-white/75 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70 dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'>
          <ProgressVisualization
            projects={projectProgressData}
            userRole={userRole}
          />
        </div>
      </section>

      {/* 7. System Telemetry (Admin only) */}
      {userRole === 'admin' && (
        <div className='relative z-10 w-full overflow-hidden'>
          <SystemMetrics stats={statsData} />
        </div>
      )}

      {/* 8. Recent Activity */}
      <div className='relative z-10 w-full overflow-hidden rounded-[22px] border border-white/75 bg-white/75 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70 dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'>
        <RecentActivity activities={recentActivities} userRole={userRole} />
      </div>

      {/* Subtle Footer Caption */}
      <p className='relative z-10 pt-1 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500'>
        Student Project System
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
